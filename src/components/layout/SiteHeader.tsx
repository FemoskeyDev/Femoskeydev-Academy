import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { site } from '../../data/seo'
import { Button } from '../ui/Button'
import { ComingSoon } from '../ui/ComingSoon'
import styles from './SiteHeader.module.css'

/** On the Academy's own address (`academy`) the links lead back to the studio's site, and More, which only points here, goes. */
export function SiteHeader({ academy = false }: { academy?: boolean }) {
  const location = useLocation()
  return <Header key={location.key} academy={academy} />
}

function Header({ academy }: { academy: boolean }) {
  const [open, setOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [scrolled, setScrolled] = useState(() => window.scrollY > 8)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const moreRef = useRef<HTMLButtonElement>(null)
  const focusFirstLink = useRef(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const cancelClose = () => clearTimeout(closeTimer.current)
  const closeMenus = () => { cancelClose(); setOpen(false); setMoreOpen(false) }
  const scheduleClose = () => {
    cancelClose()
    closeTimer.current = setTimeout(() => setMoreOpen(false), 160)
  }
  useEffect(() => () => clearTimeout(closeTimer.current), [])
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    if (!moreOpen || !focusFirstLink.current) return
    const frame = requestAnimationFrame(() => {
      const firstLink = document.querySelector<HTMLElement>('#more-navigation [tabindex]')
      firstLink?.focus({ preventScroll: true })
      if (document.activeElement === firstLink) focusFirstLink.current = false
    })
    return () => cancelAnimationFrame(frame)
  }, [moreOpen])

  return <>
    <div className={styles.spacer} aria-hidden="true" />
    {/* Behind the More dropdown and the mobile menu; a click or tap on it closes them. */}
    <div data-navigation-backdrop className={`${styles.backdrop} ${moreOpen || open ? styles.backdropOpen : ''}`} aria-hidden="true" onClick={closeMenus} />
    <header className={`${styles.header} ${scrolled ? styles.scrolled : ''}`} onPointerEnter={cancelClose} onPointerLeave={event => {
      if (event.pointerType === 'mouse') scheduleClose()
    }} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setMoreOpen(false)
    }} onKeyDown={event => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      if (moreOpen) { setMoreOpen(false); moreRef.current?.focus() }
      else { setOpen(false); toggleRef.current?.focus() }
    }}>
      <div className={`${styles.bar} ${moreOpen ? styles.expanded : ''}`}>
        <Link to="/" className={styles.brand} aria-label={academy ? 'Femoskeydev Academy home' : 'Femoskeydev home'} onClick={closeMenus}>
          <img src="/images/portfolio/2193b.svg" alt="Femoskeydev" />
        </Link>
        <button ref={toggleRef} type="button" className={styles.toggle} aria-expanded={open} aria-controls="site-navigation" onClick={() => {
          setOpen(value => !value)
          setMoreOpen(false)
        }} aria-label={open ? 'Close menu' : 'Open menu'}><span className={styles.burger} aria-hidden="true"><span /><span /></span></button>
        <nav id="site-navigation" aria-label="Main navigation" className={`${styles.navigation} ${open ? styles.open : ''}`}>
          {academy ? <>
            <a href={`${site.url}/work`}>Portfolio</a>
            <a href={`${site.url}/about`}>About</a>
            <Button href={`${site.url}/contact`}>Contact us</Button>
          </> : <>
            <NavLink to="/work" onPointerEnter={() => setMoreOpen(false)} onClick={closeMenus}>Portfolio</NavLink>
            <NavLink to="/about" onPointerEnter={() => setMoreOpen(false)} onClick={closeMenus}>About</NavLink>
            <div className={styles.more} onPointerEnter={event => {
              if (event.pointerType === 'mouse' && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
                cancelClose()
                setMoreOpen(true)
              }
            }}>
              <button ref={moreRef} className={styles.moreToggle} type="button" aria-expanded={moreOpen} aria-controls="more-navigation" onClick={() => setMoreOpen(value => !value)} onKeyDown={event => {
                if (event.key === 'ArrowDown') {
                  event.preventDefault()
                  focusFirstLink.current = true
                  setMoreOpen(true)
                  if (moreOpen) document.querySelector<HTMLElement>('#more-navigation [tabindex]')?.focus({ preventScroll: true })
                }
              }}>More<span>.</span></button>
              <div id="more-navigation" className={`${styles.dropdown} ${moreOpen ? styles.dropdownOpen : ''}`} inert={!moreOpen} aria-hidden={!moreOpen} onTransitionEnd={event => {
                if (event.target === event.currentTarget && moreOpen && focusFirstLink.current) {
                  document.querySelector<HTMLElement>('#more-navigation [tabindex]')?.focus({ preventScroll: true })
                  focusFirstLink.current = false
                }
              }}>
                <div className={styles.dropdownInner}>
                  <div className={styles.dropdownContent}>
                  <p>Explore Femoskeydev</p>
                  <ComingSoon placement="above">Academy</ComingSoon>
                  <ComingSoon placement="above">Mentorship</ComingSoon>
                  </div>
                </div>
              </div>
            </div>
            <Button to="/contact" onClick={closeMenus} onPointerEnter={() => setMoreOpen(false)}>Contact us</Button>
          </>}
        </nav>
      </div>
    </header>
  </>
}
