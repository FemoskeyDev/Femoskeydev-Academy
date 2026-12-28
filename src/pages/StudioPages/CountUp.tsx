import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import styles from './CountUp.module.css'

/** Counts up once when it scrolls into view. Screen readers always get the final figure. */
export function CountUp({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const element = ref.current
    if (!element || reduced || !('IntersectionObserver' in window)) return
    let frame = 0
    element.textContent = `0${suffix}`
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      const start = performance.now()
      const tick = (now: number) => {
        const progress = Math.min((now - start) / 1400, 1)
        element.textContent = `${Math.round(value * (1 - (1 - progress) ** 3))}${suffix}`
        if (progress < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }, { threshold: 0.6 })
    observer.observe(element)
    return () => { observer.disconnect(); cancelAnimationFrame(frame); element.textContent = `${value}${suffix}` }
  }, [reduced, suffix, value])

  return <><span className={styles.srOnly}>{value}{suffix}</span><span ref={ref} aria-hidden="true">{value}{suffix}</span></>
}
