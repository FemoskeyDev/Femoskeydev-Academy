/** Small helpers for talking to Resend, shared by the endpoints. */
declare const process: { env: Record<string, string | undefined> }

export const settings = () => ({ key: process.env.RESEND_API_KEY, to: process.env.CONTACT_TO, from: process.env.CONTACT_FROM })

export function resend(key: string, path: string, init: { method?: string; body?: object; once?: string; wait?: number } = {}) {
  return fetch(`https://api.resend.com${path}`, {
    method: init.method ?? 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(init.once && { 'Idempotency-Key': init.once }) },
    body: init.body && JSON.stringify(init.body),
    signal: AbortSignal.timeout(init.wait ?? 8000),
  })
}

const hex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('')
export const digest = async (text: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))

/** Signs a contact's id, so only links we emailed to ourselves can stop reminders. */
export async function sign(key: string, id: string) {
  const secret = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.subtle.sign('HMAC', secret, new TextEncoder().encode(`stop-reminders:${id}`)))
}
export async function signed(key: string, id: string, signature: string) {
  const expected = await sign(key, id)
  let different = expected.length ^ signature.length
  for (let index = 0; index < expected.length; index++) different |= expected.charCodeAt(index) ^ signature.charCodeAt(index)
  return different === 0
}
