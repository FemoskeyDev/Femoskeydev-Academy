import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import styles from './MarkStage.module.css'

const HOLD_MS = 3200
const asset = (file: string) => `/images/about/${file}.webp`

/** The studio mark in each of its 3D materials, with the stage colour that sets it off. */
const looks = [
  { mark: 'mark-violet', tint: '#c8fdce' },
  { mark: 'mark-mint', tint: '#dfe7ff' },
  { mark: 'mark-ink', tint: '#fffacf' },
  { mark: 'mark-glass', tint: '#ffd5bf' },
]

/** The tools of the trade, around the mark. `x`/`y` place the centre (percent of the stage), `depth` sets how far a
 *  tool leans with the pointer. Phones use their own places. */
const tools = [
  { name: 'cursor', x: 15, y: 27, phone: [18, 17], size: 13, depth: 26, turn: -8 },
  { name: 'ring', x: 25, y: 74, phone: [22, 84], size: 15, depth: 14, turn: 10 },
  { name: 'asterisk', x: 34, y: 20, phone: [60, 12], size: 8.5, depth: 38, turn: 14 },
  { name: 'code', x: 84, y: 30, phone: [84, 26], size: 16, depth: 22, turn: 8 },
  { name: 'arrow', x: 72, y: 79, phone: [74, 86], size: 11, depth: 34, turn: -10 },
  { name: 'chat', x: 90, y: 72, phone: [86, 66], size: 11, depth: 16, turn: 6 },
]

/** The About page's opening: our 3D mark on a colour stage, with design and code tools floating around it. The tools
 *  burst out from behind the mark on arrival; then, every few seconds, the mark turns over into its next material
 *  and the stage changes colour with it. A mouse makes the whole scene lean. It runs only while on screen, and
 *  reduced motion shows one still composition. */
export function MarkStage() {
  const rootRef = useRef<HTMLDivElement>(null)
  const [look, setLook] = useState(0)
  const [inView, setInView] = useState(false)
  const [arrived, setArrived] = useState(false)
  const reduced = useReducedMotion()

  useEffect(() => {
    const root = rootRef.current
    if (!root || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting)
      if (entry.isIntersecting) setArrived(true)
    }, { threshold: .2 })
    observer.observe(root)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!inView || reduced) return
    const timer = window.setInterval(() => { if (!document.hidden) setLook(value => (value + 1) % looks.length) }, HOLD_MS)
    return () => window.clearInterval(timer)
  }, [inView, reduced])

  // Ease the lean towards the pointer, so the scene glides rather than tracks.
  useEffect(() => {
    const root = rootRef.current
    if (!root || reduced) return
    const target = { x: 0, y: 0 }, current = { x: 0, y: 0 }
    let frame = 0
    const tick = () => {
      current.x += (target.x - current.x) * .07
      current.y += (target.y - current.y) * .07
      root.style.setProperty('--lean-x', current.x.toFixed(4))
      root.style.setProperty('--lean-y', current.y.toFixed(4))
      frame = Math.abs(target.x - current.x) + Math.abs(target.y - current.y) > .002 ? requestAnimationFrame(tick) : 0
    }
    const aim = (x: number, y: number) => { target.x = x; target.y = y; if (!frame) frame = requestAnimationFrame(tick) }
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const bounds = root.getBoundingClientRect()
      aim((event.clientX - bounds.left) / bounds.width - .5, (event.clientY - bounds.top) / bounds.height - .5)
    }
    const leave = () => aim(0, 0)
    root.addEventListener('pointermove', move)
    root.addEventListener('pointerleave', leave)
    return () => { cancelAnimationFrame(frame); root.removeEventListener('pointermove', move); root.removeEventListener('pointerleave', leave) }
  }, [reduced])

  return <div ref={rootRef} className={styles.stage} data-arrived={arrived || reduced || undefined} data-paused={!inView || undefined} style={{ backgroundColor: looks[look].tint }}
    role="img" aria-label="The Femoskeydev mark in 3D, surrounded by design and code tools">
    {tools.map((tool, index) => <span key={tool.name} className={styles.tool} style={{
      '--x': `${tool.x}%`, '--y': `${tool.y}%`, '--phone-x': `${tool.phone[0]}%`, '--phone-y': `${tool.phone[1]}%`,
      '--size': tool.size, '--depth': `${tool.depth}px`, '--turn': `${tool.turn}deg`, '--i': index,
    } as CSSProperties}><span><img src={asset(tool.name)} alt="" draggable="false" /></span></span>)}
    <span className={styles.mark}>
      {looks.map(({ mark }, index) => <img key={mark} src={asset(mark)} alt="" draggable="false"
        data-state={index === look ? 'front' : index === (look + looks.length - 1) % looks.length ? 'leaving' : 'waiting'} />)}
    </span>
  </div>
}
