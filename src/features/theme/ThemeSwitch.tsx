import { useId, type ReactNode } from 'react'
import { chooseTheme, useThemeChoice, type ThemeChoice } from './theme'
import styles from './ThemeSwitch.module.css'

const options: { value: ThemeChoice; label: string; icon: ReactNode }[] = [
  { value: 'system', label: 'Same as my device', icon: <><rect x="3" y="4" width="18" height="12.5" rx="2.2" /><path d="M9 20.5h6M12 16.5v4" /></> },
  { value: 'light', label: 'Light', icon: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></> },
  { value: 'dark', label: 'Dark', icon: <path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.6 8.6 0 1 0 10.7 10.7Z" /> },
]

/** System, light or dark. `onDark` is for backgrounds that are dark in both looks, like the footer. */
export function ThemeSwitch({ onDark = false, className = '' }: { onDark?: boolean; className?: string }) {
  const choice = useThemeChoice()
  const name = useId()
  return <div className={`${styles.switch} ${className}`} role="radiogroup" aria-label="Page colours" data-on-dark={onDark || undefined} data-choice={choice}>
    {options.map(({ value, label, icon }) => <label key={value} title={label}>
      <input type="radio" name={name} value={value} aria-label={label} checked={choice === value} onChange={() => chooseTheme(value)} />
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">{icon}</svg>
    </label>)}
  </div>
}
