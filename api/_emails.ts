/** The studio's emails, shared by the contact endpoint and scripts/setup-resend.ts. Files that start with an
 *  underscore are not served by Vercel. Tables and inline styles, because that is what email apps understand. */
const SITE = 'https://femoskeydev.com'
const BOOKING = 'https://cal.com/femoskeydev'
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif"

export interface Email { subject: string; html: string; text: string }

export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`)
const paragraph = (html: string) => `<p style="margin:0 0 16px;font-size:17px;line-height:1.5;color:#151515">${html}</p>`
const button = (href: string, label: string) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 12px"><tr><td style="border-radius:10px;background:#151515"><a href="${href}" style="display:inline-block;padding:16px 26px;font-size:16px;font-weight:600;color:#ffffff;text-decoration:none">${label}</a></td></tr></table>`

function layout({ preview, title, body, footer = '', picture = true }: { preview: string; title: string; body: string; footer?: string; picture?: boolean }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#f4f4f4">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${preview}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;font-family:${FONT}">
${picture ? `<tr><td style="background:#B8F7C4"><img src="${SITE}/images/email/header.png" alt="Femoskeydev" width="600" style="display:block;width:100%;height:auto;border:0"></td></tr>` : ''}
<tr><td style="padding:40px 36px 36px"><h1 style="margin:0 0 20px;font-size:34px;line-height:1.08;letter-spacing:-.03em;font-weight:600;color:#151515">${title}</h1>${body}</td></tr>
</table>
<p style="margin:20px 0 0;font-family:${FONT};font-size:13px;line-height:1.6;color:#6b6b6b"><a href="${SITE}" style="color:#6b6b6b">Femoskeydev</a>, product design and development studio${footer}</p>
</td></tr></table></body></html>`
}

/** Sent to the person straight after they write in. It never repeats what they typed, so the form can't be used to send
 *  someone else a message through us. */
export function thanks(name: string): Email {
  const title = name ? `Thanks, ${escapeHtml(name)}.` : 'Thanks for writing.'
  return {
    subject: 'We’ve got your message',
    html: layout({ preview: 'We’ll read it and reply by email.', title, body:
      paragraph('Your message is with us. We’ll read it properly and reply by email.')
      + paragraph('Want to add something? Just reply to this email. If it’s easier to talk, pick a time that suits you.')
      + button(BOOKING, 'Book a call') }),
    text: `${name ? `Thanks, ${name}.` : 'Thanks for writing.'}\n\nYour message is with us. We'll read it properly and reply by email.\n\nWant to add something? Just reply to this email. If it's easier to talk, pick a time that suits you: ${BOOKING}\n\nFemoskeydev\n${SITE}`,
  }
}

export interface Enquiry { name: string; email: string; services: string[]; start: string; message: string; updates: boolean; stopUrl?: string }

/** Sent to the studio. Replying goes to the person who wrote in. */
export function enquiry({ name, email, services, start, message, updates, stopUrl }: Enquiry): Email {
  const rows = [['Email', email], ['Needs', services.join(', ') || 'Not chosen'], ['Start', start || 'Not chosen'], ['Studio updates', updates ? 'Yes, they asked for them' : 'No']]
  return {
    subject: `New project enquiry from ${name}`,
    html: layout({ picture: false, preview: escapeHtml(message.slice(0, 120)), title: escapeHtml(name), body:
      `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;font-size:16px;line-height:1.5;color:#151515">${rows.map(([key, value]) => `<tr><td style="padding:4px 20px 4px 0;color:#6b6b6b;vertical-align:top">${key}</td><td style="padding:4px 0">${escapeHtml(value)}</td></tr>`).join('')}</table>`
      + `<div style="padding:20px 22px;border-radius:12px;background:#f4f4f4;font-size:17px;line-height:1.5;color:#151515;white-space:pre-wrap">${escapeHtml(message)}</div>`
      + `<p style="margin:24px 0 0;font-size:15px;line-height:1.5;color:#6b6b6b">Reply to this email to answer them.${stopUrl ? ' They’ll get a reminder after 3 days and another a week later, unless you stop them.' : ''}</p>`
      + (stopUrl ? button(stopUrl, 'We’re talking, stop reminders') : '') }),
    text: [`Name: ${name}`, ...rows.map(([key, value]) => `${key}: ${value}`), '', message, ...(stopUrl ? ['', `Already talking? Stop the reminders: ${stopUrl}`] : [])].join('\n'),
  }
}

const unsubscribe = '<br>You’re getting this because you wrote to us. <a href="{{{RESEND_UNSUBSCRIBE_URL}}}" style="color:#6b6b6b">Unsubscribe</a>'
const reminder = (subject: string, title: string, lines: string[]): Email => ({
  subject,
  html: layout({ preview: lines[0], title, footer: unsubscribe, body: paragraph('Hi {{{NAME}}},') + lines.map(paragraph).join('') + button(BOOKING, 'Book a call') }),
  text: `Hi {{{NAME}}},\n\n${lines.join('\n\n')}\n\nBook a call: ${BOOKING}\n\nFemoskeydev\n${SITE}\n\nYou're getting this because you wrote to us. Unsubscribe: {{{RESEND_UNSUBSCRIBE_URL}}}`,
})

/** The two reminders, as Resend templates. Resend fills in the name and the unsubscribe link. */
export const reminders = [
  { alias: 'enquiry-reminder-1', name: 'Enquiry reminder 1', ...reminder('Shall we talk about your project?', 'Shall we talk it through?', [
    'You wrote to us a few days ago about a project. A short call is often the quickest way to get it moving.',
    'Pick a time below, or reply here with any questions.']) },
  { alias: 'enquiry-reminder-2', name: 'Enquiry reminder 2', ...reminder('Is your project still on?', 'Still planning it?', [
    'If your project is still on, we’d love to hear where it’s got to.',
    'If now isn’t the time, that’s fine too. Reply whenever you’re ready and we’ll pick it up from there. This is our last reminder.']) },
]
