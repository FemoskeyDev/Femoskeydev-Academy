import Matter from 'matter-js'

export interface Piece {
  /** The element moved around the stage, and its soft shadow on the floor. */
  node: HTMLElement
  shadow: HTMLElement
  /** The outline, as [x, y] percentages of the element. */
  outline: number[][]
}

export interface Scene {
  /** Swaps a piece's outline, for when its picture changes shape. */
  reshape: (index: number, outline: number[][]) => void
  pause: () => void
  resume: () => void
  destroy: () => void
}

const STEP = 1000 / 60
const WALL = 600
const MAX_SPEED = 46
/** How long a finger rests on a piece before it lifts. A swipe is quicker, so it scrolls the page as usual. */
const TOUCH_HOLD_MS = 130
const { Bodies, Body, Bounds, Composite, Constraint, Engine, Query, Sleeping, Vector, Vertices } = Matter

/** Drops the pieces into the stage as real objects: they tumble, land and pile up. A mouse nudges whatever it passes
 *  through; a mouse or finger can pick a piece up, throw it, and let it fall. It draws only while something moves. */
export function createScene(stage: HTMLElement, pieces: Piece[], onPick: (index: number) => void): Scene {
  let width = stage.clientWidth, height = stage.clientHeight
  const engine = Engine.create({ enableSleeping: true, gravity: { x: 0, y: 1.15 }, positionIterations: 10, velocityIterations: 8 })
  let items: { body: Matter.Body; piece: Piece; centre: Matter.Vector }[] = []
  let held: { constraint: Matter.Constraint; index: number; pointer: number } | null = null
  let frame = 0, previous = 0, spare = 0, top = 10, running = true
  let pending = 0
  let last: { x: number; y: number; time: number } | null = null

  const corners = (piece: Piece) => piece.outline.map(([x, y]) => ({ x: x / 100 * piece.node.offsetWidth, y: y / 100 * piece.node.offsetHeight }))

  const draw = () => {
    for (const { body, piece, centre } of items) {
      piece.node.style.transform = `translate3d(${body.position.x - centre.x}px, ${body.position.y - centre.y}px, 0) rotate(${body.angle}rad)`
      const span = body.bounds.max.x - body.bounds.min.x
      const lift = Math.min(1, Math.max(0, height - body.bounds.max.y) / (height * .7))
      piece.shadow.style.transform = `translate3d(${(body.bounds.min.x + body.bounds.max.x) / 2}px, 0, 0) translateX(-50%) scaleX(${span / 100 * (1 - lift * .35)})`
      piece.shadow.style.opacity = String((1 - lift) ** 2)
    }
  }

  const tick = (time: number) => {
    // Fixed steps, so it falls at the same speed on 60Hz and 120Hz screens.
    spare += Math.min(time - (previous || time - STEP), 50)
    previous = time
    while (spare >= STEP) {
      for (const { body } of items) if (body.speed > MAX_SPEED) Body.setVelocity(body, Vector.mult(Vector.normalise(body.velocity), MAX_SPEED))
      Engine.update(engine, STEP)
      spare -= STEP
    }
    draw()
    if (running && (held || items.some(({ body }) => !body.isSleeping))) frame = requestAnimationFrame(tick)
    else { frame = 0; previous = 0; spare = 0 }
  }
  const wake = () => { if (running && !frame) frame = requestAnimationFrame(tick) }

  const release = () => {
    if (!held) return
    Composite.remove(engine.world, held.constraint)
    delete items[held.index]?.piece.node.dataset.held
    delete stage.dataset.grabbing
    if (stage.hasPointerCapture?.(held.pointer)) stage.releasePointerCapture(held.pointer)
    held = null
    wake()
  }

  const fill = () => {
    release()
    Composite.clear(engine.world, false)
    width = stage.clientWidth
    height = stage.clientHeight
    const solid = { isStatic: true, friction: .6, restitution: .2 }
    Composite.add(engine.world, [
      Bodies.rectangle(width / 2, height + WALL / 2, width + WALL * 2, WALL, solid),
      Bodies.rectangle(-WALL / 2, 0, WALL, height * 12, solid),
      Bodies.rectangle(width + WALL / 2, 0, WALL, height * 12, solid),
    ])
    // The first piece is the mark: it lands near the middle first and the tools rain down around it. They start clear
    // of each other, or they would push one another aside before anyone sees them.
    items = pieces.map((piece, index) => {
      const points = corners(piece)
      const body = Body.create({ vertices: points, position: Vertices.centre(points), friction: .45, frictionAir: .012, restitution: .34, density: .001, slop: .04, sleepThreshold: 45 })
      const centre = Vertices.centre(points)
      const lane = index === 0 ? .56 : ((index * 2.62) % 1) * .8 + .1
      Body.setPosition(body, { x: lane * width, y: index === 0 ? -piece.node.offsetHeight * .7 : -pieces[0].node.offsetHeight * 1.7 - index * height * .36 })
      Body.setAngle(body, index === 0 ? -.22 : Math.sin(index * 7.3) * .9)
      Body.setAngularVelocity(body, Math.sin(index * 3.1) * .05)
      piece.node.style.transformOrigin = `${centre.x}px ${centre.y}px`
      return { body, piece, centre }
    })
    Composite.add(engine.world, items.map(item => item.body))
    draw()
    wake()
  }

  const at = (event: PointerEvent) => {
    const box = stage.getBoundingClientRect()
    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }
  /** The topmost piece under the pointer; a finger may also land just beside one. */
  const under = (point: Matter.Vector, event: PointerEvent) => {
    const hits = Query.point(items.map(item => item.body), point)
    const found = items.map((item, index) => ({ index, z: Number(item.piece.node.style.zIndex) || index })).filter(({ index }) => hits.includes(items[index].body)).sort((a, b) => b.z - a.z)[0]
    if (found) return found.index
    return event.pointerType === 'mouse' ? -1 : items.findIndex(({ piece }) => piece.node.contains(event.target as Node))
  }

  const down = (event: PointerEvent) => {
    window.clearTimeout(pending)
    if (held || event.button !== 0) return
    const point = at(event), index = under(point, event)
    if (index < 0) return
    if (event.pointerType === 'mouse') { event.preventDefault(); lift(index, point, event.pointerId) }
    else pending = window.setTimeout(() => { if (running && !held) lift(index, point, event.pointerId) }, TOUCH_HOLD_MS)
  }
  const lift = (index: number, point: Matter.Vector, pointer: number) => {
    const { body, piece } = items[index]
    Sleeping.set(body, false)
    const constraint = Constraint.create({ pointA: point, bodyB: body, pointB: Vector.sub(point, body.position), length: 0, stiffness: .14, damping: .12 })
    held = { constraint, index, pointer }
    Composite.add(engine.world, constraint)
    piece.node.style.zIndex = String(++top)
    piece.node.dataset.held = ''
    stage.dataset.grabbing = ''
    try { stage.setPointerCapture?.(pointer) } catch { /* The finger has already left. */ }
    onPick(index)
    wake()
  }
  const move = (event: PointerEvent) => {
    const point = at(event)
    if (held) {
      if (event.pointerId !== held.pointer) return
      held.constraint.pointA = { x: Math.min(width, Math.max(0, point.x)), y: Math.min(height, Math.max(0, point.y)) }
      // Whatever rested on it must wake up and fall.
      const reach = items[held.index].body.bounds
      for (const { body } of items) if (body.isSleeping && Bounds.overlaps(body.bounds, { min: { x: reach.min.x - 20, y: reach.min.y - 20 }, max: { x: reach.max.x + 20, y: reach.max.y + 20 } })) Sleeping.set(body, false)
      return
    }
    if (event.pointerType !== 'mouse') return
    const index = under(point, event)
    if (index < 0) delete stage.dataset.over; else stage.dataset.over = ''
    // A passing mouse knocks the piece it goes through, harder the faster it moves.
    const time = event.timeStamp
    if (index >= 0 && last && time > last.time && time - last.time < 100) {
      const { body } = items[index], pace = STEP / (time - last.time)
      const push = { x: (point.x - last.x) * pace, y: (point.y - last.y) * pace }
      if (Vector.magnitude(push) > 3) {
        Sleeping.set(body, false)
        const capped = Vector.mult(Vector.normalise(push), Math.min(14, Vector.magnitude(push)) * .36)
        Body.setVelocity(body, Vector.add(body.velocity, capped))
        Body.setAngularVelocity(body, body.angularVelocity + Vector.cross(Vector.sub(point, body.position), capped) * .00006)
        wake()
      }
    }
    last = { ...point, time }
  }
  const up = (event: PointerEvent) => { window.clearTimeout(pending); if (held?.pointer === event.pointerId) release() }
  const hold = (event: Event) => { if (held && event.cancelable) event.preventDefault() }
  const leave = () => { last = null; delete stage.dataset.over }

  stage.addEventListener('pointerdown', down)
  stage.addEventListener('pointermove', move)
  stage.addEventListener('pointerup', up)
  stage.addEventListener('pointercancel', up)
  stage.addEventListener('lostpointercapture', up)
  stage.addEventListener('pointerleave', leave)
  stage.addEventListener('touchmove', hold, { passive: false })
  stage.addEventListener('contextmenu', hold)
  let settle = 0
  const resizer = new ResizeObserver(() => {
    window.clearTimeout(settle)
    settle = window.setTimeout(() => { if (Math.abs(stage.clientWidth - width) > 1 || Math.abs(stage.clientHeight - height) > 1) fill() }, 180)
  })
  resizer.observe(stage)
  fill()

  return {
    reshape(index, outline) {
      pieces[index].outline = outline
      const item = items[index], { body, piece } = item
      const points = corners(piece), centre = Vertices.centre(points), angle = body.angle
      // Keep the picture where it is: the balance point moves with the new outline.
      const shift = Vector.sub(centre, item.centre)
      const position = Vector.add(body.position, shift)
      Body.setAngle(body, 0)
      Body.setVertices(body, points)
      Body.setPosition(body, position)
      Body.setAngle(body, angle)
      item.centre = centre
      piece.node.style.transformOrigin = `${centre.x}px ${centre.y}px`
      for (const other of items) Sleeping.set(other.body, false)
      wake()
    },
    pause() { running = false; window.clearTimeout(pending); release(); cancelAnimationFrame(frame); frame = 0; previous = 0 },
    resume() { running = true; wake() },
    destroy() {
      this.pause()
      resizer.disconnect()
      window.clearTimeout(settle)
      stage.removeEventListener('pointerdown', down)
      stage.removeEventListener('pointermove', move)
      stage.removeEventListener('pointerup', up)
      stage.removeEventListener('pointercancel', up)
      stage.removeEventListener('lostpointercapture', up)
      stage.removeEventListener('pointerleave', leave)
      stage.removeEventListener('touchmove', hold)
      stage.removeEventListener('contextmenu', hold)
      Composite.clear(engine.world, false)
      Engine.clear(engine)
    },
  }
}
