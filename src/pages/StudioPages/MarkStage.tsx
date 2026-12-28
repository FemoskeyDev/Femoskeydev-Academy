import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import type { Scene } from './markStagePhysics'
import styles from './MarkStage.module.css'

const HOLD_MS = 5200
const asset = (file: string) => `/images/about/${file}.webp`

/** The studio mark in each of its 3D materials, the stage colour that sets it off, and its outline (percentages). */
const looks = [
  { mark: 'mark-violet', tint: '#c8fdce', outline: [[1, 96], [2, 15], [5, 6], [16, 0], [85, 0], [95, 6], [99, 21], [98, 99]] },
  { mark: 'mark-mint', tint: '#dfe7ff', outline: [[2, 89], [9, 16], [12, 8], [23, 0], [85, 0], [95, 6], [98, 17], [91, 99]] },
  { mark: 'mark-ink', tint: '#fffacf', outline: [[1, 82], [0, 78], [19, 20], [31, 11], [87, 11], [98, 17], [100, 25], [88, 89]] },
  { mark: 'mark-glass', tint: '#ffd5bf', outline: [[1, 18], [3, 9], [17, 0], [79, 0], [90, 9], [92, 16], [98, 90], [10, 100], [7, 97]] },
]

/** The tools of the trade that fall around the mark. `size` is a percentage of the stage; `x`/`y` (and `phone`) place
 *  them in the still version. */
const tools = [
  { name: 'cursor', x: 15, y: 27, phone: [18, 17], size: 12, outline: [[12, 1], [22, 5], [99, 59], [74, 94], [50, 100], [0, 84], [0, 81]] },
  { name: 'ring', x: 25, y: 74, phone: [22, 84], size: 14, outline: [[0, 49], [7, 26], [19, 12], [41, 1], [62, 1], [90, 19], [99, 39], [97, 66], [86, 83], [58, 99], [32, 98], [6, 76]] },
  { name: 'code', x: 84, y: 30, phone: [84, 26], size: 15, outline: [[28, 96], [1, 52], [1, 43], [27, 13], [61, 0], [67, 4], [99, 48], [98, 58], [69, 89], [37, 100]] },
  { name: 'arrow', x: 72, y: 79, phone: [74, 86], size: 11.5, outline: [[0, 88], [10, 9], [20, 0], [85, 0], [94, 9], [100, 67], [92, 78], [16, 99], [2, 95]] },
  { name: 'chat', x: 90, y: 72, phone: [86, 66], size: 12, outline: [[30, 100], [7, 72], [2, 59], [0, 21], [6, 5], [14, 0], [82, 0], [93, 6], [97, 15], [99, 61], [91, 72]] },
  { name: 'asterisk', x: 29, y: 17, phone: [60, 12], size: 10, outline: [[11, 19], [17, 13], [46, 0], [52, 0], [80, 12], [86, 17], [99, 45], [91, 79], [61, 98], [51, 99], [16, 86], [0, 55]] },
  { name: 'sparkle', x: 70, y: 15, phone: [36, 90], size: 9.5, outline: [[55, 100], [0, 52], [48, 0], [100, 47]] },
]

/** The About page's opening screen, edge to edge: our 3D mark and the tools of the trade drop past the headline
 *  (`children`) and pile up. A mouse knocks them about; a mouse, or a finger held for a moment, can lift one, throw it
 *  and let it fall. Every few seconds, and each time it is
 *  picked up, the mark turns over into its next material and the stage changes colour with it. It runs only while on
 *  screen; reduced motion shows one still composition. */
export function MarkStage({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [look, setLook] = useState(0)
  const [mode, setMode] = useState<'waiting' | 'live' | 'still'>('waiting')
  const reduced = useReducedMotion()

  useEffect(() => {
    const root = rootRef.current
    if (!root || reduced || !('IntersectionObserver' in window)) return
    let scene: Scene | null = null, asked = false, gone = false, visible = false, timer = 0, current = 0
    const turn = () => {
      current = (current + 1) % looks.length
      setLook(current)
      // The new outline arrives as the next material unfolds.
      window.setTimeout(() => { if (!gone) scene?.reshape(0, looks[current].outline) }, 380)
      schedule()
    }
    const schedule = () => {
      window.clearInterval(timer)
      timer = window.setInterval(() => { if (!document.hidden && !root.hasAttribute('data-grabbing')) turn() }, HOLD_MS)
    }
    const start = async () => {
      asked = true
      try {
        const [{ createScene }] = await Promise.all([import('./markStagePhysics'), ...[...root.querySelectorAll('img')].map(image => image.decode().catch(() => undefined))])
        // The site loader covers the first page: hold the fall until it lifts.
        while (!gone && document.documentElement.classList.contains('app-starting')) await new Promise(resolve => window.setTimeout(resolve, 80))
        if (gone) return
        const nodes = [...root.querySelectorAll<HTMLElement>('[data-piece]')], shadows = [...root.querySelectorAll<HTMLElement>('[data-shadow]')]
        setMode('live')
        root.dataset.mode = 'live' // Now, so the pieces are measured at their falling size.
        scene = createScene(root, nodes.map((node, index) => ({ node, shadow: shadows[index], outline: index ? tools[index - 1].outline : looks[0].outline })), index => { if (index === 0) turn() })
        if (visible) schedule(); else scene.pause()
      } catch { if (!gone) setMode('still') }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !asked) void start()
      if (visible) { scene?.resume(); if (scene) schedule() } else { scene?.pause(); window.clearInterval(timer) }
    }, { threshold: .2 })
    observer.observe(root)
    return () => { gone = true; observer.disconnect(); window.clearInterval(timer); scene?.destroy() }
  }, [reduced])

  return <div ref={rootRef} className={styles.stage} data-mode={reduced ? 'still' : mode} style={{ backgroundColor: looks[look].tint }}>
    {children}
    <div className={styles.pieces} role="img" aria-label="The Femoskeydev mark in 3D, in a pile of design and code tools">
    {[0, ...tools].map((_, index) => <span key={index} className={styles.shadow} data-shadow />)}
    <span className={styles.mark} data-piece>
      {looks.map(({ mark }, index) => <img key={mark} src={asset(mark)} alt="" draggable="false"
        data-state={index === look ? 'front' : index === (look + looks.length - 1) % looks.length ? 'leaving' : 'waiting'} />)}
    </span>
    {tools.map(tool => <span key={tool.name} className={styles.tool} data-piece style={{
      '--x': `${tool.x}%`, '--y': `${tool.y}%`, '--phone-x': `${tool.phone[0]}%`, '--phone-y': `${tool.phone[1]}%`, '--size': tool.size,
    } as CSSProperties}><img src={asset(tool.name)} alt="" draggable="false" /></span>)}
    </div>
  </div>
}
