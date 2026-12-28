/**
 * Sets up everything the contact form needs in Resend: the two reminder templates, the Enquiries and Studio updates
 * lists, and the automations that use them. Safe to run again; it updates the templates and leaves the rest alone.
 *   node scripts/setup-resend.ts
 * It asks for the key, which stays in this window: it is never saved or shown.
 */
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { reminders } from '../api/_emails.ts'

let hidden = false
const output = new Writable({ write(chunk, _encoding, done) { if (!hidden) process.stdout.write(chunk); done() } })
const ask = createInterface({ input: process.stdin, output, terminal: true })
process.stdout.write('Paste your Resend key, then press Return (it stays hidden): ')
hidden = true
const key = (await ask.question('')).trim()
hidden = false
const from = (await ask.question('\nWho should emails come from? e.g. Femoskeydev <hello@femoskeydev.com>\n> ')).trim()
ask.close()
if (!key.startsWith('re_') || !/<[^<>\s]+@[^<>\s]+>$/.test(from)) { console.error('\nThe key should start with re_, and the sender should look like the example. Nothing was changed.'); process.exit(1) }

async function call<T>(method: string, path: string, body?: object): Promise<T> {
  await new Promise(resolve => setTimeout(resolve, 200)) // Well under Resend's limit of 10 requests a second.
  const response = await fetch(`https://api.resend.com${path}`, { method, headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
  const result = await response.json().catch(() => ({})) as T & { message?: string }
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${result.message ?? ''}`)
  return result
}
type List = { data: { id: string; name: string; alias?: string | null }[] }
const existing = async (path: string) => (await call<List>('GET', `${path}?limit=100`)).data

try {
  const templates = await existing('/templates')
  for (const { alias, name, subject, html, text } of reminders) {
    const body = { name, alias, from, subject, html, text, variables: [{ key: 'NAME', type: 'string', fallback_value: 'there' }] }
    const old = templates.find(template => template.alias === alias || template.name === name)
    const { id } = old ? await call<{ id: string }>('PATCH', `/templates/${old.id}`, body) : await call<{ id: string }>('POST', '/templates', body)
    await call('POST', `/templates/${old?.id ?? id}/publish`)
    console.log(`${old ? 'Updated' : 'Created'} email: ${name}`)
  }

  const segments = await existing('/segments')
  const list = async (name: string) => segments.find(segment => segment.name === name)?.id ?? (await call<{ id: string }>('POST', '/segments', { name })).id
  const enquiries = await list('Enquiries'), updates = await list('Studio updates')
  console.log('Lists ready: Enquiries, Studio updates')

  const events = await existing('/events')
  for (const name of ['enquiry.received', 'enquiry.answered', 'updates.joined']) if (!events.some(event => event.name === name)) await call('POST', '/events', { name })

  const automations = await existing('/automations')
  const automate = async (name: string, steps: object[], connections: object[]) => {
    if (automations.some(automation => automation.name === name)) { console.log(`Already there: ${name}`); return }
    await call('POST', '/automations', { name, status: 'enabled', steps, connections })
    console.log(`Switched on: ${name}`)
  }
  const send = (step: string, alias: string) => ({ key: step, type: 'send_email', config: { template: { id: alias, variables: { NAME: { var: 'event.name' } } }, from } })
  const wait = (step: string, timeout: string) => ({ key: step, type: 'wait_for_event', config: { event_name: 'enquiry.answered', timeout } })
  // Each wait ends early, and the run with it, when the studio presses "stop reminders".
  await automate('Enquiry reminders', [
    { key: 'start', type: 'trigger', config: { event_name: 'enquiry.received' } },
    { key: 'list', type: 'add_to_segment', config: { segment_id: enquiries } },
    { key: 'once', type: 'skip_repeats', config: { skip: 'for', duration: '14 days' } },
    wait('wait_1', '3 days'), send('reminder_1', reminders[0].alias),
    wait('wait_2', '7 days'), send('reminder_2', reminders[1].alias),
  ], [
    { from: 'start', to: 'list' }, { from: 'list', to: 'once' }, { from: 'once', to: 'wait_1' },
    { from: 'wait_1', to: 'reminder_1', type: 'timeout' }, { from: 'reminder_1', to: 'wait_2' }, { from: 'wait_2', to: 'reminder_2', type: 'timeout' },
  ])
  await automate('Studio updates list', [
    { key: 'start', type: 'trigger', config: { event_name: 'updates.joined' } },
    { key: 'list', type: 'add_to_segment', config: { segment_id: updates } },
  ], [{ from: 'start', to: 'list' }])
  console.log(`\nDone. In Vercel, set CONTACT_FROM to: ${from}`)
} catch (error) {
  console.error(`\nStopped: ${error instanceof Error ? error.message : error}\nIt is safe to run this again.`)
  process.exit(1)
}
