import { resend, settings, signed } from './_resend.js'

/** The "stop reminders" button in the studio's enquiry email. Opening the link only shows a button, because mail apps
 *  open links by themselves to scan them; pressing it tells Resend the enquiry is answered. */
const page = (status: number, title: string, body: string) => new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${title}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#B8F7C4;color:#151515;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif}main{max-width:440px;padding:32px}h1{margin:0 0 14px;font-size:44px;line-height:1;letter-spacing:-.04em}p{margin:0 0 26px;font-size:18px;line-height:1.45}button{padding:17px 26px;border:0;border-radius:10px;background:#151515;color:#fff;font:600 16px inherit;font-family:inherit;cursor:pointer}</style></head>
<body><main><h1>${title}</h1>${body}</main></body></html>`, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } })

async function check(request: Request) {
  const query = new URL(request.url).searchParams, id = query.get('id') ?? '', { key } = settings()
  return key && /^[\w-]{8,64}$/.test(id) && await signed(key, id, query.get('key') ?? '') ? { key, id } : undefined
}
const wrong = () => page(400, 'That link didn’t work.', '<p>Open it again from the enquiry email.</p>')

export async function GET(request: Request) {
  return await check(request) ? page(200, 'Stop the reminders?', '<p>They won’t get any more automatic follow-ups about this enquiry.</p><form method="post"><button>Stop reminders</button></form>') : wrong()
}

export async function POST(request: Request) {
  const link = await check(request)
  if (!link) return wrong()
  const sent = await resend(link.key, '/events/send', { body: { event: 'enquiry.answered', contact_id: link.id } }).catch(() => undefined)
  return sent?.ok ? page(200, 'Reminders stopped.', '<p>You can close this page.</p>') : page(502, 'That didn’t go through.', '<p>Go back and try again in a moment.</p>')
}
