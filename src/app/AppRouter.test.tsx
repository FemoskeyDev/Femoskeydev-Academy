import { fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { routeConfig } from './routeConfig'

function renderAt(path: string) { const router = createMemoryRouter(routeConfig, { initialEntries: [path] }); return render(<RouterProvider router={router}/>) }
const booking = 'https://cal.com/femoskeydev'

describe('Studio routes', () => {
  it('shows Academy and Mentorship as coming soon in the dropdown, and dismisses it with Escape', () => {
    renderAt('/')
    const toggle = screen.getByRole('button', { name: /More/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    const dropdown = within(toggle.closest('header')!.querySelector('#more-navigation')!)
    expect(dropdown.queryByRole('link')).not.toBeInTheDocument()
    expect(dropdown.getByText('Academy').closest('[aria-disabled]')).toHaveTextContent('Coming soon')
    expect(dropdown.getByText('Mentorship').closest('[aria-disabled]')).toHaveTextContent('Coming soon')
    fireEvent.keyDown(toggle, { key: 'Escape' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveFocus()
  })
  it('only links to live pages from the main navigation', () => {
    renderAt('/')
    const nav = screen.getByRole('navigation', { name: 'Main navigation' })
    expect([...nav.querySelectorAll('a')].map(a => a.getAttribute('href'))).toEqual(['/work', '/about', '/contact'])
    expect(within(nav).queryByText('Services')).not.toBeInTheDocument()
  })
  it('lists the case studies on the work page, with EdgeCore marked as coming soon', async () => {
    renderAt('/')
    expect(screen.getByRole('heading', { level: 1, name: /We build and scale digital.*products.*then some/i })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('navigation', { name: 'Main navigation' }).querySelector('a[href="/work"]')!)
    await screen.findByRole('heading', { level: 1, name: 'Portfolio' })
    expect(screen.getByRole('link', { name: /Liziwaride/ })).toHaveAttribute('href', '/work/liziwaride')
    expect(screen.getByRole('link', { name: /Paymita/ })).toHaveAttribute('href', '/work/paymita')
    expect(screen.getByLabelText('EdgeCore, case study coming soon')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /SaveCircle/ })).toHaveAttribute('href', '/work/savecircle')
    expect(screen.getByRole('link', { name: 'Book a call on Cal.com (opens in a new tab)' })).toHaveAttribute('href', booking)
  })
  it('filters the work page by service', async () => {
    renderAt('/work')
    await screen.findByRole('heading', { level: 1, name: 'Portfolio' })
    const filters = screen.getByRole('group', { name: 'Filter projects' })
    expect(within(filters).getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(within(filters).getByRole('button', { name: 'Dashboards' }))
    expect(within(filters).getByRole('button', { name: 'Dashboards' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('link', { name: /Nine Lines/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /SaveCircle/ })).toBeInTheDocument()
    expect(screen.getByLabelText('EdgeCore, case study coming soon')).toBeInTheDocument()
    fireEvent.click(within(filters).getByRole('button', { name: 'All' }))
    expect(screen.getByRole('link', { name: /Nine Lines/ })).toBeInTheDocument()
  })
  it('opens the Paymita case study from its homepage cover', async () => {
    renderAt('/')
    fireEvent.click(screen.getByRole('link', { name: 'Paymita case study' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Paymita' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /Airtime to cash/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Book a call on Cal.com (opens in a new tab)' })).toHaveAttribute('href', booking)
  })
  it('opens the SaveCircle case study from its homepage cover', async () => {
    renderAt('/')
    fireEvent.click(screen.getByRole('link', { name: 'SaveCircle case study' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'SaveCircle' })).toBeInTheDocument()
    expect(document.querySelector('video[src="/images/work/savecircle/admin-film.mp4"]')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Liziwaride/ })).toHaveAttribute('href', '/work/liziwaride')
  })
  it('shows each homepage project with its own cover', () => {
    renderAt('/')
    for (const slug of ['ninelines', 'liziwaride', 'paymita', 'savecircle']) {
      const card = document.querySelector(`a[href="/work/${slug}"]`)!
      expect(card.querySelector('img')!.getAttribute('src')).toContain(`/images/work/${slug}/`)
    }
  })
  it('opens the Nine Lines case study from its homepage cover', async () => {
    renderAt('/')
    fireEvent.click(screen.getByRole('link', { name: 'Nine Lines case study' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Nine Lines' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /A nine, a line and a floor/ })).toBeInTheDocument()
  })
  it('opens the Liziwaride case study from its homepage cover', async () => {
    renderAt('/')
    fireEvent.click(screen.getByRole('link', { name: 'Liziwaride case study' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Liziwaride' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /Smart Bus/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Paymita/ })).toHaveAttribute('href', '/work/paymita')
  })
  it('links the footer only to live pages, and shows the white logo', () => {
    renderAt('/')
    const footer = screen.getByRole('navigation', { name: 'Footer navigation' })
    expect([...footer.querySelectorAll('a')].map(a => a.getAttribute('href'))).toEqual(['/', '/work', '/about', '/contact'])
    expect(footer.querySelectorAll('[aria-disabled]')).toHaveLength(1)
    expect(within(footer.closest('footer')!).getByRole('link', { name: 'Femoskeydev home' }).querySelector('img')).toHaveAttribute('src', '/images/portfolio/logo-white.svg')
  })
  it.each([
    ['/academy', 'The Academy'],
    ['/mentorship', 'Mentorship'], ['/learning-paths/interfaces', 'Learning paths'],
  ])('shows %s as coming soon', (path, title) => {
    renderAt(path)
    expect(screen.getByRole('heading', { level: 1, name: `${title} is on its way.` })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Book a call/ })).toHaveAttribute('href', booking)
  })
  it('sends each homepage service to the contact form, with that service chosen', async () => {
    renderAt('/')
    fireEvent.click(within(screen.getByRole('list', { name: 'Our services' })).getByRole('link', { name: /^Branding & Identity/ }))
    expect(await screen.findByRole('heading', { level: 1, name: /Tell us what/ })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Branding & Identity' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Development' })).not.toBeChecked()
  })
  it.each(['/about', '/studio'])('shows the About page at %s, with the team and featured work', async path => {
    renderAt(path)
    expect(await screen.findByRole('heading', { level: 1, name: /We design it/ })).toBeInTheDocument()
    const avatars = within(screen.getByRole('group', { name: 'Choose a team member' })).getAllByRole('button')
    expect(avatars).toHaveLength(3)
    expect(avatars[0]).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(avatars[1])
    expect(avatars[1]).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('img', { name: 'Portrait of Lawal Ayomide' })).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: 'Portrait of Lawal Oluwafemi' })).not.toBeInTheDocument()
    expect(within(screen.getByRole('group', { name: 'featured work' })).getByRole('link', { name: 'Nine Lines case study' })).toHaveAttribute('href', '/work/ninelines')
  })
  it('shows a helpful not found page for unknown routes', () => {
    renderAt('/unavailable')
    expect(screen.getByRole('heading', { name: /This page isn't on the map/i })).toBeInTheDocument()
    expect(document.title).toBe('Page not found | Femoskeydev')
  })
})
