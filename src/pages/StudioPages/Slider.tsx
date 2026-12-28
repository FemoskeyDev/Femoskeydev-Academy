import { Children, useEffect, useRef, useState, type ReactNode } from 'react'
import { Arrow } from '../../components/ui/Arrow'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import styles from './Slider.module.css'

/** A row of cards that runs off the right edge of the page: swipe or scroll it, or step with the arrows below.
 *  The first card lines up with the page's left margin, and each arrow rests at its end of the row. */
export function Slider({ label, children }: { label: string; children: ReactNode }) {
  const trackRef = useRef<HTMLUListElement>(null)
  const [ends, setEnds] = useState({ start: true, end: false })
  const reduced = useReducedMotion()

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const update = () => {
      const start = track.scrollLeft <= 2
      const end = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2
      setEnds(previous => previous.start === start && previous.end === end ? previous : { start, end })
    }
    update()
    track.addEventListener('scroll', update, { passive: true })
    const observer = new ResizeObserver(update)
    observer.observe(track)
    return () => { track.removeEventListener('scroll', update); observer.disconnect() }
  }, [])

  const step = (direction: 1 | -1) => {
    const track = trackRef.current
    const card = track?.firstElementChild
    if (!track || !card) return
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0
    track.scrollBy({ left: direction * (card.getBoundingClientRect().width + gap), behavior: reduced ? 'instant' : 'smooth' })
  }

  return <div role="group" aria-label={label}>
    <ul ref={trackRef} className={styles.track}>{Children.map(children, child => <li>{child}</li>)}</ul>
    <div className={styles.controls}>
      <button type="button" onClick={() => step(-1)} aria-disabled={ends.start} aria-label={`Previous, ${label}`}><Arrow className={styles.previous} size={22} /></button>
      <button type="button" onClick={() => step(1)} aria-disabled={ends.end} aria-label={`Next, ${label}`}><Arrow className={styles.next} size={22} /></button>
    </div>
  </div>
}
