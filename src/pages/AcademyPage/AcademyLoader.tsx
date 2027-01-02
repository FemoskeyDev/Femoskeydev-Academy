import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { responsive } from '../../lib/images'
import styles from './AcademyLoader.module.css'

const SIZES = '(max-width: 700px) 85vw, 51vw'
const ASLEEP = responsive('/images/academy/green-33-sleeping.webp', 1200, SIZES)
const AWAKE = responsive('/images/academy/green-11-excited.webp', 1200, SIZES)

const MAX_WAIT_MS = 6000
const FLIGHT_MS = 900
const SEEN = 'academy-welcomed'
const WELCOME = ['Hi! Welcome to', 'Femoskeydev Academy'], WELCOME_BACK = ['Hi again!']

const pause = (ms: number) => new Promise<void>(resolve => window.setTimeout(resolve, ms))
/** Resolves when the picture can be shown; a picture that fails never holds the page back. */
const load = ({ src, srcSet, sizes }: { src: string; srcSet?: string; sizes?: string }) => {
  const image = new Image()
  if (sizes) image.sizes = sizes
  if (srcSet) image.srcset = srcSet
  image.src = src
  return image.decode?.().catch(() => undefined) ?? Promise.resolve()
}
const welcomedBefore = () => { try { return sessionStorage.getItem(SEEN) === '1' } catch { return false } }

/** A chat bubble that shows typing dots, then types its lines. Every letter is laid out from the start, so the bubble never changes size. */
function Bubble({ lines, dots }: { lines: string[]; dots: boolean }) {
  return <div className={styles.bubble} data-dots={dots || undefined}>
    {dots && <span className={styles.dots}><i /><i /><i /></span>}
    {lines.map((line, row) => {
      const before = lines.slice(0, row).join('').length
      return <p key={line}>{[...line].map((letter, i) => <span key={i} style={{ '--i': before + i } as CSSProperties}>{letter}</span>)}</p>
    })}
  </div>
}

/** The Academy's opening: the green mascot sleeps in the dark until the page is ready, wakes up, says hi, then hops
 *  into its own place in the hero. Later loads in the same visit get a short "Hi again!". */
export function AcademyLoader({ onReveal, onDismiss }: { onReveal: () => void; onDismiss: () => void }) {
  const [stage, setStage] = useState<'asleep' | 'awake' | 'leaving'>('asleep')
  const [again] = useState(welcomedBefore)
  const reduced = useReducedMotion()
  const loaderRef = useRef<HTMLDivElement>(null)
  const mascotRef = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ onReveal, onDismiss })
  useEffect(() => { callbacks.current = { onReveal, onDismiss } })

  // The hero's own green mascot stays hidden until this one has taken its place.
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.leadArriving = ''
    return () => { delete root.dataset.leadArriving }
  }, [])

  useEffect(() => {
    let active = true
    const root = document.documentElement

    const fly = () => {
      const mascot = mascotRef.current, target = document.querySelector<HTMLElement>('[data-lead] img')
      if (reduced || !mascot?.animate || !target || window.scrollY > 40) return
      const from = mascot.getBoundingClientRect(), to = target.getBoundingClientRect()
      const hero = target.closest('section')?.getBoundingClientRect()
      const x = to.left - from.left, y = to.top - from.top, scale = to.width / from.width
      mascot.animate([
        { transform: 'none', easing: 'cubic-bezier(.3,0,.4,1)' },
        { transform: `translate(${x * .12}px,${y * .12 - 46}px) scale(${1 + (scale - 1) * .12})`, offset: .3, easing: 'cubic-bezier(.45,0,.15,1)' },
        { transform: `translate(${x}px,${y}px) scale(${scale})` },
      ], { duration: FLIGHT_MS, fill: 'forwards' })
      // The hero crops its crew at its lower edge, which on upright tablets is halfway down the screen.
      const below = Math.max(0, window.innerHeight - (hero?.bottom ?? window.innerHeight))
      if (below) loaderRef.current?.animate([{ clipPath: 'inset(0)' }, { clipPath: `inset(0 0 ${below}px)` }], { duration: FLIGHT_MS, fill: 'forwards', easing: 'cubic-bezier(.45,0,.15,1)' })
    }

    const run = async () => {
      const page = import('./AcademyPage').catch(() => undefined)
      const font = document.fonts?.load('600 16px "Tomato Grotesk"').catch(() => undefined)
      await Promise.all([pause(again ? 350 : 1100), Promise.race([Promise.all([page, font, load(AWAKE)]), pause(MAX_WAIT_MS)])])
      if (!active) return
      setStage('awake')
      root.classList.remove('app-starting')
      try { sessionStorage.setItem(SEEN, '1') } catch { /* Private windows may refuse; they just get the full welcome again. */ }
      // The bubble types its words (timed in the stylesheet), then holds about two seconds to be read.
      await pause(again ? 2300 : 4600)
      if (!active) return
      fly()
      setStage('leaving')
      callbacks.current.onReveal()
      await pause(reduced ? 250 : FLIGHT_MS)
      if (active) callbacks.current.onDismiss()
    }
    void run()
    return () => { active = false }
  }, [again, reduced])

  return <div ref={loaderRef} className={styles.loader} data-stage={stage} aria-hidden="true">
    <div className={styles.content}>
      <div ref={mascotRef} className={styles.mascot}>
        <div className={styles.body}>
          <img {...ASLEEP} alt="" width="1200" height="1200" />
          <img {...AWAKE} alt="" width="1200" height="1200" />
        </div>
        <Bubble lines={again ? WELCOME_BACK : WELCOME} dots={!again} />
      </div>
      <p className={styles.loading}>Loading<i>.</i><i>.</i><i>.</i></p>
    </div>
  </div>
}
