import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AcademyLoader } from './AcademyLoader'

vi.mock('./AcademyPage', () => ({}))

beforeEach(() => { vi.useFakeTimers(); sessionStorage.clear(); document.documentElement.classList.add('app-starting') })
afterEach(() => { vi.useRealTimers(); document.documentElement.classList.remove('app-starting') })

const open = () => {
  const onReveal = vi.fn(), onDismiss = vi.fn()
  return { onReveal, onDismiss, ...render(<AcademyLoader onReveal={onReveal} onDismiss={onDismiss} />) }
}

it('welcomes a first visit in the chat bubble, then uncovers the page and leaves', async () => {
  const { onReveal, onDismiss, unmount } = open()
  expect(screen.getByText(/Welcome to/)).toHaveTextContent('Hi! Welcome toFemoskeydev Academy')
  expect(document.documentElement).toHaveAttribute('data-lead-arriving')
  await act(() => vi.advanceTimersByTimeAsync(1500))
  expect(document.documentElement).not.toHaveClass('app-starting')
  expect(onReveal).not.toHaveBeenCalled()
  await act(() => vi.advanceTimersByTimeAsync(4000))
  expect(onReveal).toHaveBeenCalledOnce()
  expect(onDismiss).toHaveBeenCalledOnce()
  unmount()
  expect(document.documentElement).not.toHaveAttribute('data-lead-arriving')
})

it('keeps it short when the visitor has already been welcomed', () => {
  sessionStorage.setItem('academy-welcomed', '1')
  open()
  expect(screen.getByText('Hi again!')).toBeInTheDocument()
  expect(screen.queryByText(/Welcome to/)).not.toBeInTheDocument()
})
