import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

/** The Academy's light and dark looks. `system` follows the device, and is what everyone starts with. */
export type ThemeChoice = 'system' | 'light' | 'dark'

const STORED = 'academy-theme'
const FADE = 'data-theme-fade'
const listeners = new Set<() => void>()
const device = () => window.matchMedia?.('(prefers-color-scheme: dark)')

const read = (): ThemeChoice => {
  try { const saved = localStorage.getItem(STORED); return saved === 'light' || saved === 'dark' ? saved : 'system' } catch { return 'system' }
}
let choice: ThemeChoice = 'system'
const isDark = () => choice === 'dark' || (choice === 'system' && !!device()?.matches)

/** Puts the look on <html>, where src/styles/theme.css and the Academy's stylesheets pick it up. */
function paint() {
  const dark = isDark()
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0E0E0E' : '#FAFAFA')
  listeners.forEach(listener => listener())
}

/** Called once, before the Academy first renders. The studio's site never calls it, so it stays light. */
export function startTheme() {
  choice = read()
  paint()
  device()?.addEventListener?.('change', () => { if (choice === 'system') paint() })
  // Another tab changed it.
  window.addEventListener('storage', event => { if (event.key === STORED) { choice = read(); paint() } })
}

export function chooseTheme(next: ThemeChoice) {
  const before = isDark()
  choice = next
  try { if (next === 'system') localStorage.removeItem(STORED); else localStorage.setItem(STORED, next) } catch { /* Private windows may refuse; the choice then lasts until the page closes. */ }
  const root = document.documentElement
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (before === isDark() || still || !document.startViewTransition) { paint(); return }
  // One soft fade of the whole page, instead of every colour changing at its own pace.
  root.setAttribute(FADE, '')
  const fade = document.startViewTransition(() => flushSync(paint))
  // A fade that gets skipped (a second tap, a hidden tab) still paints, so it isn't an error.
  fade.ready.catch(() => undefined)
  fade.finished.catch(() => undefined).finally(() => root.removeAttribute(FADE))
}

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
export const useThemeChoice = () => useSyncExternalStore(subscribe, () => choice)
export const useIsDark = () => useSyncExternalStore(subscribe, isDark)
