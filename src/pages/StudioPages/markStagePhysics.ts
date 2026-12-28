import Matter from 'matter-js'

export interface Piece {
  /** The element moved around the stage, and its soft shadow on the floor. */
  node: HTMLElement
  shadow: HTMLElement
  /** The outline, as [x, y] percentages of the element, or 'round' for a true circle, which rolls smoothly. */
  outline: number[][] | 'round'
}

export interface Scene {
  pause: () => void
  resume: () => void
  destroy: () => void
}

// The world moves in small, even steps and each frame is drawn between the last two, so motion is just as smooth on a
// 60Hz screen as on a 120Hz one and never depends on how busy the browser is.
const STEP = 1000 / 120
const WALL = 600
/** Gravity and top speed are set by eye for large, soft, weighty objects. Speeds are pixels per 1/60s. */
const GRAVITY = .72
const MAX_SPEED = 24
/** When the first tool follows the mark in, and the gap between the rest, in ms. */
const FIRST_TOOL_MS = 620
const NEXT_TOOL_MS = 300
/** Where across the stage each piece comes in: the mark near the middle, the tools spread to either side of it. */
const LANES = [.56, .76, .3, .92, .17, .05, .84, .4]
/** How fast a passing mouse may push a light piece. Heavier pieces move less, the mark only stirs, and
 *  the ring gets half, because it rolls on by itself. */
const NUDGE_SPEED = 2.6
/** How long a finger rests on a piece before it lifts. A swipe is quicker, so it scrolls the page as usual. */
const TOUCH_HOLD_MS = 130
const { Bodies, Body, Bounds, Composite, Constraint, Engine, Query, Sleeping, Vector, Vertices } = Matter

interface Item { body: Matter.Body; piece: Piece; centre: Matter.Vector; enters: number; x: number; y: number; angle: number }

/** Drops the pieces into the stage as real objects: they tumble, land and pile up. A mouse gently stirs whatever it
 *  passes over; a mouse or finger can pick a piece up, throw it, and let it fall. It draws only while something moves. */
export function createScene(stage: HTMLElement, pieces: Piece[]): Scene {
  let width = stage.clientWidth, height = stage.clientHeight
  const engine = Engine.create({ enableSleeping: true, gravity: { x: 0, y: GRAVITY }, positionIterations: 10, velocityIterations: 8 })
  let items: Item[] = []
  let held: { constraint: Matter.Constraint; index: number; pointer: number } | null = null
  let frame = 0, previous = 0, spare = 0, clock = 0, entered = 0, lightest = 1, top = 10, running = true
  let pending = 0
  let last: { x: number; y: number; time: number } | null = null

  /** Draws every piece `part` of the way from its previous step to its current one. */
  const draw = (part = 1) => {
    for (const { body, piece, centre, x, y, angle } of items) {
      const dx = (body.position.x - x) * (part - 1), dy = (body.position.y - y) * (part - 1)
      piece.node.style.transform = `translate3d(${body.position.x + dx - centre.x}px, ${body.position.y + dy - centre.y}px, 0) rotate(${angle + (body.angle - angle) * part}rad)`
      const span = body.bounds.max.x - body.bounds.min.x
      const lift = Math.min(1, Math.max(0, height - body.bounds.max.y - dy) / (height * .7))
      piece.shadow.style.transform = `translate3d(${(body.bounds.min.x + body.bounds.max.x) / 2 + dx}px, 0, 0) translateX(-50%) scaleX(${span / 100 * (1 - lift * .35)})`
      piece.shadow.style.opacity = String((1 - lift) ** 2)
    }
  }

  const step = () => {
    clock += STEP
    // A piece waits its turn, and until the one before it has cleared the way in.
    const next = items[entered]
    if (next && next.enters <= clock && !items.some(({ body }, index) => index < entered && Bounds.overlaps(body.bounds, next.body.bounds))) {
      Composite.add(engine.world, next.body)
      entered++
    }
    for (const item of items) {
      item.x = item.body.position.x
      item.y = item.body.position.y
      item.angle = item.body.angle
      const speed = Body.getSpeed(item.body)
      if (speed > MAX_SPEED) Body.setVelocity(item.body, Vector.mult(Vector.normalise(item.body.velocity), MAX_SPEED))
    }
    Engine.update(engine, STEP)
  }

  const tick = (time: number) => {
    spare += Math.min(time - (previous || time - STEP), 50)
    previous = time
    while (spare >= STEP) { step(); spare -= STEP }
    if (running && (held || entered < items.length || items.some(({ body }) => !body.isSleeping))) {
      draw(spare / STEP)
      frame = requestAnimationFrame(tick)
    } else { draw(); frame = 0; previous = 0; spare = 0 }
  }
  const wake = () => { if (running && !frame) frame = requestAnimationFrame(tick) }

  const release = () => {
    if (!held) return
    Composite.remove(engine.world, held.constraint)
    items[held.index].body.frictionAir = pieces[held.index].outline === 'round' ? .009 : .006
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
    // The first piece is the mark: it lands near the middle first and the tools follow one by one. Each starts from
    // rest just above the stage, so none arrives faster than it would if someone let go of it there.
    items = pieces.map((piece, index) => {
      const w = piece.node.offsetWidth, h = piece.node.offsetHeight
      const round = piece.outline === 'round'
      const points = piece.outline === 'round' ? [] : piece.outline.map(([x, y]) => ({ x: x / 100 * w, y: y / 100 * h }))
      const centre = round ? { x: w / 2, y: h / 2 } : Vertices.centre(points)
      const material = { friction: .5, frictionStatic: .8, frictionAir: round ? .009 : .006, restitution: index === 0 ? .1 : .24, density: .001, slop: .04, sleepThreshold: 60 }
      const body = round ? Bodies.circle(0, 0, w / 2, material, 60) : Body.create({ ...material, vertices: points, position: centre })
      const reach = Math.hypot(w, h) * .52
      const start = { x: Math.max(reach, Math.min(width - reach, LANES[index % LANES.length] * width)), y: -reach }
      const angle = index === 0 ? -.12 : Math.sin(index * 7.3) * .7
      Body.setPosition(body, start)
      Body.setAngle(body, angle)
      Body.setAngularVelocity(body, Math.sin(index * 3.1) * .012)
      piece.node.style.transformOrigin = `${centre.x}px ${centre.y}px`
      return { body, piece, centre, enters: index === 0 ? 0 : FIRST_TOOL_MS + (index - 1) * NEXT_TOOL_MS, ...start, angle }
    })
    lightest = Math.min(...items.map(item => item.body.mass))
    clock = 0
    entered = 0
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
    body.frictionAir = .035 // A held piece swings and settles instead of whipping round.
    const constraint = Constraint.create({ pointA: point, bodyB: body, pointB: Vector.sub(point, body.position), length: 0, stiffness: .045, damping: .09 })
    held = { constraint, index, pointer }
    Composite.add(engine.world, constraint)
    piece.node.style.zIndex = String(++top)
    piece.node.dataset.held = ''
    stage.dataset.grabbing = ''
    try { stage.setPointerCapture?.(pointer) } catch { /* The finger has already left. */ }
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
    // A passing mouse leans on the piece it goes over: it eases the piece up to a gentle speed and never past it,
    // however many times it moves. A push off-centre turns the piece, as a fingertip would.
    const time = event.timeStamp
    if (index >= 0 && last && time > last.time && time - last.time < 100) {
      const { body } = items[index], moved = Vector.sub(point, last)
      const pace = Vector.magnitude(moved) * (1000 / 60) / (time - last.time)
      const direction = Vector.normalise(moved)
      const target = Math.min(pace * .25, NUDGE_SPEED * (pieces[index].outline === 'round' ? .5 : 1) * Math.min(1, lightest * 1.6 / body.mass))
      const velocity = Body.getVelocity(body), short = target - Vector.dot(velocity, direction)
      if (pace > 1.5 && short > 0) {
        const push = Vector.mult(direction, short * .3), arm = Vector.sub(point, body.position)
        Sleeping.set(body, false)
        Body.setVelocity(body, Vector.add(velocity, push))
        Body.setAngularVelocity(body, Body.getAngularVelocity(body) + Vector.cross(arm, push) / (body.area * 1.5))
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
