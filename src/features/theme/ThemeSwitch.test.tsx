import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { chooseTheme, startTheme } from './theme'
import { ThemeSwitch } from './ThemeSwitch'

const root = document.documentElement
describe('Theme switch', () => {
  beforeEach(() => { localStorage.clear(); startTheme() })
  afterEach(() => { chooseTheme('system'); delete root.dataset.theme })

  it('starts on the device setting', () => {
    render(<ThemeSwitch />)
    expect(screen.getByRole('radio', { name: 'Same as my device' })).toBeChecked()
    expect(root.dataset.theme).toBe('light')
  })
  it('remembers light or dark, and forgets it when set back to the device', () => {
    render(<><ThemeSwitch /><ThemeSwitch onDark /></>)
    fireEvent.click(screen.getAllByRole('radio', { name: 'Dark' })[0])
    expect(root.dataset.theme).toBe('dark')
    // The header's and the footer's switches always agree.
    screen.getAllByRole('radio', { name: 'Dark' }).forEach(option => expect(option).toBeChecked())
    expect(localStorage.getItem('academy-theme')).toBe('dark')
    fireEvent.click(screen.getAllByRole('radio', { name: 'Same as my device' })[1])
    expect(root.dataset.theme).toBe('light')
    expect(localStorage.getItem('academy-theme')).toBeNull()
  })
})
