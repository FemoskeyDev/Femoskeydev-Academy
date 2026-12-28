import { enquiry, thanks } from './_emails.js'
import { digest, resend, settings, sign } from './_resend.js'

/**
 * Receives the contact form. Runs as a Vercel function and uses Resend (https://resend.com):
 *   1. emails the enquiry to the studio; this is the one step that must work
 *   2. emails the person to say it arrived
 *   3. saves them as a contact and tells Resend's automations, which send the reminders and keep the updates list
 * Set in Vercel → Settings → Environment Variables:
 *   RESEND_API_KEY   a Resend key with full access
 *   CONTACT_TO       the inbox enquiries go to
 *   CONTACT_FROM     the sender, on the domain verified in Resend, e.g. "Femoskeydev <hello@femoskeydev.com>"
 * Without the first two it answers 503 and the form says so, rather than pretending a message was sent. Without the
 * third only step 1 runs, because Resend can't email other people until the domain is verified.
 * scripts/setup-resend.ts creates the templates, lists and automations.
 */
const reply = (status: number, body: { ok: boolean; error?: string }) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const line = (value: unknown, max: number) => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''
/** The first name, only if it looks like one: it goes into emails to an address we haven't checked. */
const firstName = (name: string) => /^[\p{L}\p{M}][\p{L}\p{M}'’-]{0,29}$/u.exec(name.split(' ')[0])?.[0] ?? ''

/** Saves the person, or finds them if they have written before. Leaves an earlier unsubscribe alone. */
async function saveContact(key: string, email: string, name: string) {
  try {
    const [first, ...rest] = name.split(' ')
    const saved = await resend(key, '/contacts', { body: { email, first_name: first, last_name: rest.join(' ') }, wait: 4000 })
    const { id } = await saved.json() as { id?: string }
    if (id) return id
    const found = await resend(key, `/contacts/${encodeURIComponent(email)}`, { method: 'GET', wait: 4000 })
    return found.ok ? (await found.json() as { id?: string }).id : undefined
  } catch { return undefined }
}

export async function POST(request: Request) {
  if (Number(request.headers.get('content-length')) > 20_000) return reply(413, { ok: false, error: 'too-long' })
  let data: Record<string, unknown>
  try { data = await request.json() as Record<string, unknown> } catch { return reply(400, { ok: false, error: 'invalid' }) }
  if (!data || typeof data !== 'object') return reply(400, { ok: false, error: 'invalid' })

  // People never see this field; bots fill it in. Answer as if it worked, and send nothing.
  if (line(data.website, 200)) return reply(200, { ok: true })

  const name = line(data.name, 100)
  const email = line(data.email, 200)
  const start = line(data.start, 60)
  const services = Array.isArray(data.services) ? data.services.slice(0, 5).map(item => line(item, 40)).filter(Boolean) : []
  const message = typeof data.message === 'string' ? data.message.trim().slice(0, 5000) : ''
  const updates = data.updates === true
  if (!name || !message || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) return reply(400, { ok: false, error: 'invalid' })

  const { key, to, from } = settings()
  if (!key || !to) return reply(503, { ok: false, error: 'not-configured' })

  const contact = from ? await saveContact(key, email, name) : undefined
  const stopUrl = contact && `${new URL(request.url).origin}/api/stop-reminders?id=${contact}&key=${await sign(key, contact)}`
  try {
    const sent = await resend(key, '/emails', { body: { from: from || 'Femoskeydev website <onboarding@resend.dev>', to: [to], reply_to: email, ...enquiry({ name, email, services, start, message, updates, stopUrl }) } })
    if (!sent.ok) { console.error('Resend refused the enquiry', sent.status); return reply(502, { ok: false, error: 'not-sent' }) }
  } catch {
    return reply(502, { ok: false, error: 'not-sent' })
  }

  // The studio has the message, so nothing below may turn that into a failure.
  if (from) {
    const first = firstName(name)
    const today = `${(await digest(email.toLowerCase())).slice(0, 32)}/${new Date().toISOString().slice(0, 10)}`
    const event = (name: string) => contact && resend(key, '/events/send', { body: { event: name, contact_id: contact, payload: { name: first || 'there' } }, once: `${name}/${today}` })
    const results = await Promise.allSettled([
      // One a day to any address, so the form can't be used to flood someone's inbox.
      resend(key, '/emails', { body: { from, to: [email], ...thanks(first) }, once: `thanks/${today}` }),
      event('enquiry.received'),
      updates && event('updates.joined'),
    ])
    results.forEach((result, index) => {
      const failed = result.status === 'rejected' || (result.value && !result.value.ok && result.value.status !== 409)
      if (failed) console.error('Resend follow-up failed', ['thanks', 'enquiry.received', 'updates.joined'][index], result.status === 'fulfilled' && result.value ? result.value.status : 'no answer')
    })
    if (!contact) console.error('Resend did not save the contact, so no reminders were scheduled')
  }
  return reply(200, { ok: true })
}
