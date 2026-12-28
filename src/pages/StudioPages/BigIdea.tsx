import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { CursorCard } from './CursorCard'
import styles from './BigIdea.module.css'

const work = (file: string) => `/images/work/${file}.webp`

/** Our own work, dealt around the headline. `x`/`y` are where each piece passes, from the centre. */
const pieces = [
  { src: work('ninelines/poster-wall-1x'), x: -34, y: -20, turn: -9, ratio: '4 / 3' },
  { src: work('savecircle/v2-posters-wide-1x'), x: 30, y: 24, turn: 7, ratio: '16 / 9' },
  { src: work('liziwaride/showcase-1x'), x: 34, y: -26, turn: 10, ratio: '16 / 9' },
  { src: work('ninelines/bags-1x'), x: -26, y: 28, turn: 6, ratio: '16 / 10' },
  { src: work('paymita/hero-1x'), x: 10, y: -30, turn: -5, ratio: '16 / 9' },
  { src: work('savecircle/v2-busstop-wide-1x'), x: -40, y: 8, turn: -7, ratio: '16 / 9' },
  { src: work('ninelines/facade-1x'), x: 40, y: 6, turn: 8, ratio: '4 / 3' },
  { src: work('liziwaride/hero-1x'), x: -8, y: 32, turn: 5, ratio: '16 / 9' },
]

/** "Let's make something big.": our work flies out of the distance and past the viewer behind the headline, which
 *  inverts against whatever is passing. It links to the contact page, plays only on screen, and holds a still
 *  arrangement for reduced motion. */
export function BigIdea() {
  const rootRef = useRef<HTMLElement>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const root = rootRef.current
    if (!root || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: '10% 0px' })
    observer.observe(root)
    return () => observer.disconnect()
  }, [])

  return <section ref={rootRef} className={styles.band} aria-labelledby="big-idea">
    <CursorCard to="/contact" label="Let's make something big. Contact us" tooltip="Contact us" fallback={false} className={styles.stage}>
      <span className={styles.flight} data-paused={!inView || undefined} aria-hidden="true">
        {pieces.map((piece, index) => <span key={piece.src} className={styles.piece} style={{ '--x': `${piece.x}cqw`, '--y': `${piece.y}cqh`, '--turn': `${piece.turn}deg`, '--i': index, '--n': pieces.length, aspectRatio: piece.ratio } as CSSProperties}>
          <img src={piece.src} alt="" loading="lazy" draggable="false" />
        </span>)}
      </span>
      <h2 id="big-idea" className={styles.title}>Let’s make<br />something big.</h2>
    </CursorCard>
  </section>
}
