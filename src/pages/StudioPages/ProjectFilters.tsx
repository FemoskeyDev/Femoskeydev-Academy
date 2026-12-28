import { useEffect, useRef, useState, type RefObject } from 'react'
import { serviceFilters, type Service } from '../../data/projects'
import styles from './ProjectFilters.module.css'

type Props = { active?: Service; onChange: (service?: Service) => void }

function Choices({ active, onChange }: Props) {
  return serviceFilters.map(filter => <button key={filter.label} type="button" className={styles.filter} aria-pressed={active === filter.service} onClick={() => onChange(filter.service)}>{filter.label}</button>)
}

/** The Portfolio filters, beside the title. Once they scroll away a small "Filter" button takes their place at the top
 *  right; it opens into the same choices, and folds up again after a choice, a tap elsewhere, or Escape. `listRef`
 *  is the project list: the button leaves with it, and a choice brings its top back into view. */
export function ProjectFilters({ active, onChange, listRef }: Props & { listRef: RefObject<HTMLElement | null> }) {
  const inlineRef = useRef<HTMLDivElement>(null)
  const floatRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const [inlineGone, setInlineGone] = useState(false)
  const [listInView, setListInView] = useState(true)
  const [open, setOpen] = useState(false)
  const visible = inlineGone && listInView
  if (open && !visible) setOpen(false)

  useEffect(() => {
    const inline = inlineRef.current, list = listRef.current
    if (!inline || !list || !('IntersectionObserver' in window)) return
    // Gone means under or above the header, not still waiting below the fold.
    const top = new IntersectionObserver(([entry]) => setInlineGone(!entry.isIntersecting && entry.boundingClientRect.top < 100), { rootMargin: '-80px 0px 0px 0px' })
    const body = new IntersectionObserver(([entry]) => setListInView(entry.isIntersecting), { rootMargin: '-160px 0px -20% 0px' })
    top.observe(inline)
    body.observe(list)
    return () => { top.disconnect(); body.disconnect() }
  }, [listRef])

  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => { if (!floatRef.current?.contains(event.target as Node)) setOpen(false) }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); requestAnimationFrame(() => toggleRef.current?.focus()) } }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [open])

  const choose = (service?: Service) => {
    onChange(service)
    setOpen(false)
    // The button is inert until the menu has folded, so hand it focus on the next frame.
    requestAnimationFrame(() => toggleRef.current?.focus({ preventScroll: true }))
    const list = listRef.current
    if (list) window.scrollTo({ top: list.getBoundingClientRect().top + window.scrollY - 24, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }

  return <>
    <div ref={inlineRef} className={styles.filters} role="group" aria-label="Filter projects"><Choices active={active} onChange={onChange} /></div>
    <div ref={floatRef} className={styles.float} data-visible={visible || undefined} data-open={open || undefined} inert={!visible}>
      <div className={styles.fold} inert={!open}><div id="floating-filters" className={styles.row} role="group" aria-label="Filter projects, quick menu"><Choices active={active} onChange={choose} /></div></div>
      <div className={styles.toggleFold} inert={open}><button ref={toggleRef} type="button" className={styles.toggle} aria-expanded={open} aria-controls="floating-filters" onClick={() => setOpen(true)}>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M1.5 3.5h11M3.5 7h7M5.5 10.5h3" /></svg>
        Filter{active && <span>{serviceFilters.find(filter => filter.service === active)?.label}</span>}
      </button></div>
    </div>
  </>
}
