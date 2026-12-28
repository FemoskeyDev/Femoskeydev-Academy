import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { POST } from '../../../api/contact'
import { StudioContactPage } from './ContactPage'

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })
const open = () => render(<MemoryRouter><StudioContactPage /></MemoryRouter>)
const fill = () => {
  fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Ada Bello' } })
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ada@example.com' } })
  fireEvent.change(screen.getByLabelText('Tell us about it'), { target: { value: 'A savings app.' } })
}
const submit = () => fireEvent.click(screen.getByRole('button', { name: /Send message/ }))

describe('Contact form', () => {
  it('asks for what is missing and sends nothing', () => {
    const fetcher = vi.fn()
    vi.stubGlobal('fetch', fetcher)
    open()
    submit()
    expect(screen.getByLabelText('Your name')).toHaveAccessibleDescription('Add your name.')
    expect(screen.getByLabelText('Your name')).toHaveFocus()
    expect(fetcher).not.toHaveBeenCalled()
  })
  it('thanks the sender in a pop-up once the server confirms, then clears the form', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ ok: true })))
    open()
    fill()
    submit()
    expect(await screen.findByText('Sending…')).toBeInTheDocument()
    expect(await screen.findByText('Thank you, Ada.', undefined, { timeout: 6000 })).toBeInTheDocument()
    fireEvent.click(screen.getByText('Done'))
    await waitFor(() => expect(screen.queryByText('Thank you, Ada.')).not.toBeInTheDocument())
    expect(screen.getByLabelText('Your name')).toHaveValue('')
  }, 9000)
  it('keeps the message and says so when it could not be sent', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ ok: false }, { status: 503 })))
    open()
    fill()
    submit()
    expect(await screen.findByText(/didn’t go through/)).toBeInTheDocument()
    expect(screen.getByLabelText('Tell us about it')).toHaveValue('A savings app.')
  })
})

describe('Contact endpoint', () => {
  const post = (body: object) => POST(new Request('https://example.com/api/contact', { method: 'POST', body: JSON.stringify(body) }))
  const good = { name: 'Ada\r\nBcc: x@example.com', email: 'ada@example.com', message: 'Hello', services: ['Development'] }
  it('never claims success before it is set up', async () => {
    vi.stubEnv('RESEND_API_KEY', '')
    expect((await post(good)).status).toBe(503)
  })
  it('emails the studio, replying to the sender, with line breaks stripped from the subject', async () => {
    vi.stubEnv('RESEND_API_KEY', 'test'); vi.stubEnv('CONTACT_TO', 'studio@example.com')
    const fetcher = vi.fn().mockResolvedValue(Response.json({ id: '1' }))
    vi.stubGlobal('fetch', fetcher)
    expect((await post(good)).status).toBe(200)
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toMatchObject({ to: ['studio@example.com'], reply_to: 'ada@example.com', subject: 'New project enquiry from Ada Bcc: x@example.com' })
  })
  it('refuses bad input, and quietly drops bots', async () => {
    const fetcher = vi.fn()
    vi.stubGlobal('fetch', fetcher)
    expect((await post({ ...good, email: 'nope' })).status).toBe(400)
    expect((await post({ ...good, website: 'spam' })).status).toBe(200)
    expect(fetcher).not.toHaveBeenCalled()
  })
})
