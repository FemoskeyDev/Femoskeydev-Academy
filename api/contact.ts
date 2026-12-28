/**
 * Receives the contact form and emails it to the studio through Resend (https://resend.com). Runs as a Vercel function.
 * Set in Vercel → Settings → Environment Variables:
 *   RESEND_API_KEY   the Resend key
 *   CONTACT_TO       the inbox messages go to
 *   CONTACT_FROM     optional sender on a domain verified in Resend, e.g. "Femoskeydev <hello@femoskeydev.com>"
 * Until the first two exist it answers 503 and the form says so, rather than pretending a message was sent.
 */
declare const process: { env: Record<string, string | undefined> }

const reply = (status: number, body: { ok: boolean; error?: string }) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const line = (value: unknown, max: number) => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''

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
  if (!name || !message || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) return reply(400, { ok: false, error: 'invalid' })

  const { RESEND_API_KEY: key, CONTACT_TO: to, CONTACT_FROM: from } = process.env
  if (!key || !to) return reply(503, { ok: false, error: 'not-configured' })

  try {
    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: from || 'Femoskeydev website <onboarding@resend.dev>',
        to: [to],
        reply_to: email,
        subject: `New project enquiry from ${name}`,
        text: [`Name: ${name}`, `Email: ${email}`, `Needs: ${services.join(', ') || 'Not chosen'}`, `Start: ${start || 'Not chosen'}`, '', message].join('\n'),
      }),
    })
    if (!sent.ok) { console.error('Resend refused the message', sent.status); return reply(502, { ok: false, error: 'not-sent' }) }
    return reply(200, { ok: true })
  } catch {
    return reply(502, { ok: false, error: 'not-sent' })
  }
}
