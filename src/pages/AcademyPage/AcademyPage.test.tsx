import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { academyRoutes } from '../../app/routeConfig'
import { joinUrl } from './academyContent'

async function renderAcademy(path = '/') {
  render(<RouterProvider router={createMemoryRouter(academyRoutes, { initialEntries: [path] })}/>)
  await screen.findByRole('heading', { level: 1, name: /Become an.*awesome creative/ })
}

describe('Academy page', () => {
  it('opens a path as a pop-up on the same page, and closes it again', async () => {
    await renderAcademy()
    const card = screen.getByRole('button', { name: 'Read about Codes' })
    fireEvent.click(card)
    const sheet = document.querySelector('dialog')!
    expect(within(sheet).getByText('It all starts with one line.')).toBeInTheDocument()
    fireEvent.click(sheet.querySelector('[aria-label="Close"]')!)
    await waitFor(() => expect(document.querySelector('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(card).toHaveFocus())
  })
  it('opens the same pop-up from the footer', async () => {
    await renderAcademy()
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Footer navigation' })).getByRole('button', { name: 'Pixels' }))
    expect(within(document.querySelector('dialog')!).getByText('Good design makes people stop scrolling.')).toBeInTheDocument()
  })
  it('has its own title, and leads back to the studio site', async () => {
    await renderAcademy()
    expect(document.title).toBe('Femoskeydev Academy: Become an Awesome Creative')
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute('href', 'https://academy.femoskeydev.com/')
    const nav = screen.getByRole('navigation', { name: 'Footer navigation' })
    const links = [...nav.querySelectorAll('a')].map(a => a.getAttribute('href'))
    expect(links).toEqual(expect.arrayContaining(['work', 'about', 'contact'].map(path => `https://femoskeydev.com/${path}`)))
  })
  it('keeps the header to the logo and the join button', async () => {
    await renderAcademy()
    const header = screen.getAllByRole('banner')[0]
    expect([...header.querySelectorAll('a')].map(a => a.getAttribute('href'))).toEqual(['/', joinUrl])
  })
  it('shows the Academy for any other path at its address', async () => {
    await renderAcademy('/somewhere-else')
  })
  it('sends every main button to the community', async () => {
    await renderAcademy()
    const buttons = screen.getAllByRole('link', { name: /^Join the community/ })
    expect(buttons).toHaveLength(7)
    buttons.forEach(button => expect(button).toHaveAttribute('href', joinUrl))
  })
  it('lets you tap the crew and hear back, and shows one answer at a time', async () => {
    await renderAcademy()
    fireEvent.click(within(screen.getByRole('group', { name: 'The crew' })).getByRole('button', { name: 'Say hi to the green one' }))
    expect(screen.getAllByText('That tickles!').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'How does mentorship work?' }))
    expect(screen.getByRole('button', { name: 'How does mentorship work?' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'Do I need any experience?' })).toHaveAttribute('aria-expanded', 'false')
  })
})
