import { useEffect, useRef, type ReactNode } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import styles from './AcademyPage.module.css'

gsap.registerPlugin(ScrollTrigger)

const letters = (text: string) => Array.from(text, (letter, index) => <i key={index} data-lit>{letter}</i>)
const icon = (name: string, width: number) => <img src={`/images/academy/${name}.webp`} alt="" width={width} height="252" data-lit />

const lines: ReactNode[] = [
  letters('Creativity isn’t just a talent.'),
  <>{letters('It’s a skill ')}{icon('soft-cursor', 215)}{letters(' you learn,')}</>,
  <>{letters('a habit ')}{icon('soft-code', 391)}{letters(' you build,')}</>,
  <>{letters('and a ')}<span className={styles.colour}>{letters('future')}</span> {icon('soft-toggle', 384)}{letters(' you create.')}</>,
]

/** Why the Academy exists. The screen holds still while scrolling turns it from the hero's white to black, then
 *  lights the words letter by letter. With reduced motion it's one still black screen with every word lit. */
export function WhyStatement() {
  const ref = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const section = ref.current
    if (!section || reduced) return
    const context = gsap.context(() => {
      // Scroll distances are in screens, measured from the moment the section fills the screen.
      const at = (screens: number) => () => `top+=${Math.round(window.innerHeight * screens)} top`
      gsap.fromTo('[data-night]', { yPercent: 50 }, {
        yPercent: -50, ease: 'none',
        scrollTrigger: { trigger: section, start: at(-.9), end: at(.35), scrub: true, invalidateOnRefresh: true },
      })

      const [first, ...rest] = gsap.utils.toArray<HTMLElement>('[data-line]')
      const lit = (line: HTMLElement) => gsap.utils.toArray<HTMLElement>('[data-lit]', line)
      // Dark enough to read on the white, dim enough to wait on the black.
      gsap.set('i[data-lit]', { color: '#4a4a4a' })
      gsap.set('img[data-lit]', { opacity: .25, scale: .8 })
      const timeline = gsap.timeline({
        defaults: { ease: 'none', duration: 3 },
        scrollTrigger: { trigger: section, start: at(.35), end: at(1.75), scrub: .3, invalidateOnRefresh: true },
      })
      timeline.to(lit(first), { color: '#fff', stagger: 1 })
      // The first line steps back once the answer to it starts.
      timeline.to(lit(first), { color: '#7d7d7d', duration: 14 })
      rest.flatMap(lit).forEach((item, index) => timeline.to(item,
        item instanceof HTMLImageElement ? { opacity: 1, scale: 1, duration: 8 } : { color: item.closest(`.${styles.colour}`) ? 'rgba(74,74,74,0)' : '#fff' },
        33 + index))
    }, section)
    return () => context.revert()
  }, [reduced])

  return <section ref={ref} className={styles.why} data-still={reduced || undefined} aria-label="Why we exist" data-surface-fixed>
    <div className={styles.whyScreen}>
      <div className={styles.night} data-night aria-hidden="true" />
      <p className={styles.srOnly}>Creativity isn’t just a talent. It’s a skill you learn, a habit you build, and a future you create.</p>
      <p className={styles.whyWords} aria-hidden="true">{lines.map((line, index) => <span key={index} data-line>{line}</span>)}</p>
    </div>
  </section>
}
