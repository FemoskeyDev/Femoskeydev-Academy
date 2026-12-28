import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { POST } from '../../../api/contact'
import * as stopReminders from '../../../api/stop-reminders'
import { StudioContactPage } from './ContactPage'

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.unstubAllEnvs() })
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
  /** Stands in for Resend: records each call and answers with a contact id. */
  const resend = (fail: (path: string) => boolean = () => false) => {
    const calls: { path: string; body: Record<string, unknown>; once?: string }[] = []
    vi.stubEnv('RESEND_API_KEY', 'test'); vi.stubEnv('CONTACT_TO', 'studio@example.com'); vi.stubEnv('CONTACT_FROM', 'Femoskeydev <hello@example.com>')
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: { body?: string; headers: Record<string, string> }) => {
      const path = url.replace('https://api.resend.com', '')
      calls.push({ path, body: init.body ? JSON.parse(init.body) : {}, once: init.headers['Idempotency-Key'] })
      return fail(path) ? Response.json({}, { status: 500 }) : Response.json({ id: 'contact-1234' })
    }))
    return calls
  }
  it('thanks the sender, saves them and schedules the reminders, without repeating their message', async () => {
    const calls = resend()
    expect((await post({ ...good, name: 'Ada Bello' })).status).toBe(200)
    expect(calls.map(call => call.path)).toEqual(['/contacts', '/emails', '/emails', '/events/send'])
    expect(calls[2].body).toMatchObject({ to: ['ada@example.com'], from: 'Femoskeydev <hello@example.com>' })
    expect(calls[2].body.html).toContain('Thanks, Ada.')
    expect(calls[2].body.text).not.toContain('Hello')
    expect(calls[2].once).toMatch(/^thanks\/[0-9a-f]{32}\/\d{4}-\d\d-\d\d$/)
    expect(calls[3].body).toMatchObject({ event: 'enquiry.received', contact_id: 'contact-1234', payload: { name: 'Ada' } })
  })
  it('adds people to the updates list only when they tick the box', async () => {
    const calls = resend()
    await post({ ...good, updates: true })
    expect(calls.map(call => call.body.event)).toContain('updates.joined')
    calls.length = 0
    await post({ ...good, updates: 'yes' })
    expect(calls.map(call => call.body.event)).not.toContain('updates.joined')
  })
  it('never puts a link or markup from the name field into an email', async () => {
    const calls = resend()
    await post({ ...good, name: 'www.spam.example <b>x</b>' })
    expect(calls[2].body.html).toContain('Thanks for writing.')
    expect(JSON.stringify(calls[2].body)).not.toContain('spam')
    expect(calls[1].body.html).not.toContain('<b>x</b>')
  })
  it('still succeeds when only the follow-up steps fail, but not when the enquiry itself does', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    resend(path => path !== '/emails')
    expect((await post(good)).status).toBe(200)
    resend(path => path === '/emails')
    expect((await post(good)).status).toBe(502)
  })
  it('stops reminders only from the signed link, and only once the button is pressed', async () => {
    const calls = resend()
    await post(good)
    const link = /https:\/\/example\.com\/api\/stop-reminders\S+/.exec(String(calls[1].body.text))![0]
    calls.length = 0
    expect(await (await stopReminders.GET(new Request(link))).text()).toContain('<button>Stop reminders</button>')
    expect(calls).toHaveLength(0)
    expect((await stopReminders.POST(new Request(link.replace('contact-1234', 'contact-9999'), { method: 'POST' }))).status).toBe(400)
    expect(calls).toHaveLength(0)
    expect((await stopReminders.POST(new Request(link, { method: 'POST' }))).status).toBe(200)
    expect(calls[0].body).toEqual({ event: 'enquiry.answered', contact_id: 'contact-1234' })
  })
  it('refuses bad input, and quietly drops bots', async () => {
    const fetcher = vi.fn()
    vi.stubGlobal('fetch', fetcher)
    expect((await post({ ...good, email: 'nope' })).status).toBe(400)
    expect((await post({ ...good, website: 'spam' })).status).toBe(200)
    expect(fetcher).not.toHaveBeenCalled()
  })
})
