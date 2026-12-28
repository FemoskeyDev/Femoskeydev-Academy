import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Arrow } from '../../components/ui/Arrow'
import { AnimatedAcademyLogo } from '../../components/ui/AnimatedAcademyLogo'
import { siteConfig } from '../../data/siteConfig'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import styles from './SendDialog.module.css'

// Apple's sheet curve, as on the How we work film.
const EASE = 'cubic-bezier(.32,.72,0,1)'

/** The contact form's pop-up, over a softly blurred page like the menu's. While the message is on its way it is a small
 *  tile with the studio mark turning; once it is sent the mark completes itself and the tile opens out into the
 *  thank-you. It can't be dismissed mid-send. */
export function SendDialog({ sent, name, onClose }: { sent: boolean; name: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const scrimRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const doneRef = useRef<HTMLButtonElement>(null)
  const tile = useRef<DOMRect | null>(null)
  const closing = useRef(false)
  const reduced = useReducedMotion()
  const [introDone, setIntroDone] = useState(reduced)
  const [thanks, setThanks] = useState(false)

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal?.()
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    if (!reduced) {
      scrimRef.current?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease' })
      cardRef.current?.animate?.([{ opacity: 0, transform: 'scale(.86)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: EASE })
    }
    return () => { root.style.overflow = overflow }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, when the pop-up opens
  }, [])

  // If the mark's animation events never arrive (a hidden tab), still move on.
  useEffect(() => {
    if (!sent) return
    const timer = window.setTimeout(() => { tile.current ??= cardRef.current?.getBoundingClientRect() ?? null; setThanks(true) }, 4500)
    return () => window.clearTimeout(timer)
  }, [sent])

  // The tile opens out into the card: same centre, growing from the tile's size to the card's.
  useLayoutEffect(() => {
    const card = cardRef.current
    if (!thanks || !card) return
    doneRef.current?.focus({ preventScroll: true })
    const from = tile.current
    if (reduced || !from || !card.animate) return
    const to = card.getBoundingClientRect()
    const x = (to.width - from.width) / 2, y = (to.height - from.height) / 2
    const lift = from.top + from.height / 2 - (to.top + to.height / 2)
    card.animate([
      { clipPath: `inset(${y}px ${x}px round 32px)`, transform: `translateY(${lift}px)` },
      { clipPath: 'inset(0px 0px round 28px)', transform: 'none' },
    ], { duration: 620, easing: EASE })
  }, [thanks, reduced])

  const close = () => {
    if (!thanks || closing.current) return
    closing.current = true
    let finished = false
    const finish = () => { if (finished) return; finished = true; dialogRef.current?.close?.(); onClose() }
    if (reduced || !cardRef.current?.animate) { finish(); return }
    scrimRef.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease', fill: 'forwards' })
    // The timer closes it even if the browser has paused animations (a tab in the background).
    window.setTimeout(finish, 360)
    const leave = cardRef.current.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }], { duration: 260, easing: EASE, fill: 'forwards' })
    void leave.finished.catch(() => undefined).finally(finish)
  }

  return <dialog ref={dialogRef} className={styles.dialog} aria-label={thanks ? 'Message sent' : 'Sending your message'} onCancel={event => { event.preventDefault(); close() }}>
    <div ref={scrimRef} className={styles.scrim} onClick={close} />
    <div ref={cardRef} className={styles.card} data-thanks={thanks || undefined}>
      {thanks ? <>
        <img src="/images/about/mark-mint.webp" alt="" width="855" height="880" />
        <h2>Thank you{name && `, ${name}`}.</h2>
        <p>Your message is with us. We’ll read it and reply by email.</p>
        <div className={styles.actions}>
          <button ref={doneRef} type="button" className="button button-dark" onClick={close}>Done</button>
          <a className={styles.call} href={siteConfig.bookingUrl} target="_blank" rel="noreferrer">Book a call too<Arrow /></a>
        </div>
      </> : <>
        <AnimatedAcademyLogo size={104} className={styles.logo} reducedMotion={reduced} onIntroComplete={() => setIntroDone(true)} finish={sent && introDone}
          onFinished={() => { tile.current = cardRef.current?.getBoundingClientRect() ?? null; window.setTimeout(() => setThanks(true), reduced ? 0 : 260) }} />
        <p className={styles.sending} role="status">Sending…</p>
      </>}
    </div>
  </dialog>
}
