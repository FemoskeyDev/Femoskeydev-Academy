import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { responsive } from '../../lib/images'
import type { Path } from './academyContent'
import { JoinButton } from './JoinButton'
import styles from './PathSheet.module.css'

// Apple's sheet curve, as on the contact form's pop-up.
const EASE = 'cubic-bezier(.32,.72,0,1)'
const OPEN_MS = 640, CLOSE_MS = 480
const PARTS = ['field', 'name', 'mascot']

/** True when the card is on screen, so the sheet can grow out of it (it also opens from the footer, far below). */
const onScreen = (card: HTMLElement | null) => {
  const box = card?.getBoundingClientRect()
  return !!box && box.width > 0 && box.bottom > 80 && box.top < window.innerHeight - 40
}

/** A path's story, opened the way the App Store opens its Today cards: the card itself grows into the sheet, its
 *  words and mascot moving to their new places, and shrinks back into the page when closed. */
export function PathSheet({ path, card, onClose, onClosing }: { path: Path; card: HTMLElement | null; onClose: () => void; onClosing?: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const scrimRef = useRef<HTMLDivElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const storyRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const closing = useRef(false)
  const reduced = useReducedMotion()

  /** Plays the card-to-sheet move, forwards or backwards. */
  const play = (direction: 'open' | 'close') => {
    const sheet = sheetRef.current
    if (!sheet?.animate) return
    // Anything still playing would throw off the measurements below.
    dialogRef.current?.getAnimations?.({ subtree: true }).forEach(animation => { if (!(animation instanceof CSSAnimation)) animation.cancel() })
    const options: KeyframeAnimationOptions = { duration: direction === 'open' ? OPEN_MS : CLOSE_MS, easing: EASE, fill: 'both' }
    const run = (node: Element | null | undefined, from: Keyframe, to: Keyframe, extra: KeyframeAnimationOptions = {}) => {
      if (!node) return
      const animation = node.animate(direction === 'open' ? [from, to] : [to, from], { ...options, ...extra })
      // Once open, drop the effect so the sheet scrolls and lays out as plain content.
      if (direction === 'open') animation.onfinish = () => animation.cancel()
    }
    const quick = { duration: 260, easing: 'ease' }
    run(scrimRef.current, { opacity: 0 }, { opacity: 1 }, direction === 'open' ? { duration: 360, easing: 'ease' } : {})
    run(closeRef.current, { opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }, direction === 'open' ? { ...quick, delay: 260 } : { ...quick, duration: 160 })
    if (reduced || !card || !onScreen(card)) {
      run(sheet, { opacity: 0, transform: reduced ? 'none' : 'translateY(40px) scale(.96)' }, { opacity: 1, transform: 'none' }, reduced ? quick : {})
      return
    }
    const a = card.getBoundingClientRect(), b = sheet.getBoundingClientRect()
    // Measure every part before anything moves.
    const moves = PARTS.flatMap(part => {
      const start = card.querySelector(`[data-part=${part}]`), end = sheet.querySelector(`[data-part=${part}]`)
      if (!start || !end) return []
      const from = start.getBoundingClientRect(), to = end.getBoundingClientRect()
      const x = from.left - a.left - (to.left - b.left), y = from.top - a.top - (to.top - b.top)
      return [{ end, transform: `translate(${x}px,${y}px) scale(${from.height / to.height})` }]
    })
    run(sheet,
      { transform: `translate(${a.left - b.left}px,${a.top - b.top}px)`, clipPath: `inset(0px ${b.width - a.width}px ${b.height - a.height}px 0px round ${getComputedStyle(card).borderRadius})` },
      { transform: 'none', clipPath: `inset(0px 0px 0px 0px round ${getComputedStyle(sheet).borderRadius})` })
    moves.forEach(({ end, transform }) => run(end, { transform }, { transform: 'none' }))
    run(storyRef.current, { opacity: 0 }, { opacity: 1 }, direction === 'open' ? { duration: 420, delay: 160, easing: 'ease' } : { ...quick, duration: 200 })
  }

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal?.()
    dialog.scrollTop = 0
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    play('open')
    return () => { root.style.overflow = overflow }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, when the sheet opens
  }, [])

  const close = () => {
    if (closing.current) return
    closing.current = true
    onClosing?.()
    play('close')
    // A timer rather than the animation's own end: browsers pause animations in background tabs.
    window.setTimeout(() => { dialogRef.current?.close?.(); onClose() }, !sheetRef.current?.animate ? 0 : reduced ? 260 : CLOSE_MS)
  }

  return <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="path-sheet-title" style={{ '--colour': path.colour } as CSSProperties}
    onCancel={event => { event.preventDefault(); close() }} onClick={event => { if (event.target === event.currentTarget) close() }}>
    <div ref={scrimRef} className={styles.scrim} onClick={close} />
    <div ref={sheetRef} className={styles.sheet}>
      <div className={styles.closeRow}><button ref={closeRef} type="button" className={styles.close} aria-label="Close" onClick={close}>
        <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg>
      </button></div>
      <header className={styles.top}>
        <p data-part="field">{path.field}</p>
        <h2 id="path-sheet-title" data-part="name">{path.name}</h2>
        <img data-part="mascot" data-mascot data-move="sheet" {...responsive(path.mascot, 1200, '(max-width: 700px) 370px, 450px')} alt="" width="1200" height="1200" />
      </header>
      <div ref={storyRef} className={styles.story}>
        <p className={styles.opening}><strong>{path.opening}</strong> {path.story}</p>
        <div>
          <h3>What you’ll learn</h3>
          <ul>{path.learn.map(item => <li key={item}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10.5l3.5 3.5L15 7" /></svg>{item}</li>)}</ul>
        </div>
        <p className={styles.forYou}><span>This is for you if</span>{path.forYou}</p>
        <div><JoinButton /></div>
      </div>
    </div>
  </dialog>
}
