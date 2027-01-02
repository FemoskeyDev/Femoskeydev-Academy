import { act, render } from '@testing-library/react'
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
  const { onReveal, onDismiss, container, unmount } = open()
  expect(container).toHaveTextContent('Hi! Welcome toFemoskeydev Academy')
  expect(document.documentElement).toHaveAttribute('data-lead-arriving')
  await act(() => vi.advanceTimersByTimeAsync(1500))
  expect(document.documentElement).not.toHaveClass('app-starting')
  expect(onReveal).not.toHaveBeenCalled()
  await act(() => vi.advanceTimersByTimeAsync(6000))
  expect(onReveal).toHaveBeenCalledOnce()
  expect(onDismiss).toHaveBeenCalledOnce()
  unmount()
  expect(document.documentElement).not.toHaveAttribute('data-lead-arriving')
})

it('keeps it short when the visitor has already been welcomed', () => {
  sessionStorage.setItem('academy-welcomed', '1')
  const { container } = open()
  expect(container).toHaveTextContent('Hi again!')
  expect(container).not.toHaveTextContent('Welcome to')
})
