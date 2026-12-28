import { useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Arrow } from '../../components/ui/Arrow'
import { services } from '../../data/services'
import { siteConfig } from '../../data/siteConfig'
import { usePageMeta } from '../../hooks/usePageMeta'
import { SendDialog } from './SendDialog'
import styles from './ContactPage.module.css'

const starts = ['As soon as possible', 'In 1–3 months', 'Just exploring']
const steps = [
  { name: 'Brief', copy: 'We get to know you and your idea.' },
  { name: 'Proposal', copy: 'Scope, budget and timeline in one document.' },
  { name: 'Contract', copy: 'We agree the terms and get started.' },
]
const required = {
  name: { test: (value: string) => value.trim().length > 0, message: 'Add your name.' },
  email: { test: (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()), message: 'Add your full email so we can reply.' },
  message: { test: (value: string) => value.trim().length > 0, message: 'Tell us a little about it.' },
}
type Field = keyof typeof required
const fields = Object.keys(required) as Field[]

/** Resolves only when the server confirms it passed the message on. */
async function send(payload: object) {
  const response = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(20_000) })
  const result = await response.json() as { ok?: boolean }
  if (!response.ok || !result.ok) throw new Error('not sent')
}

export function StudioContactPage() {
  usePageMeta()
  const [params] = useSearchParams()
  const formRef = useRef<HTMLFormElement>(null)
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [failed, setFailed] = useState(false)
  const [firstName, setFirstName] = useState('')
  const chosen = params.get('service')

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status !== 'idle') return
    const form = event.currentTarget
    const data = new FormData(form)
    const text = (key: string) => String(data.get(key) ?? '')
    const found: typeof errors = {}
    for (const field of fields) if (!required[field].test(text(field))) found[field] = required[field].message
    setErrors(found)
    const first = fields.find(field => found[field])
    if (first) { form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus(); return }

    setFailed(false)
    setFirstName(text('name').trim().split(/\s+/)[0])
    setStatus('sending')
    try {
      await send({ name: text('name'), email: text('email'), message: text('message'), services: data.getAll('services'), start: text('start'), updates: data.has('updates'), website: text('website') })
      setStatus('sent')
    } catch {
      setStatus('idle')
      setFailed(true)
    }
  }

  const clear = (field: Field) => { if (errors[field]) setErrors(previous => ({ ...previous, [field]: undefined })) }
  const field = (name: Field) => ({
    id: `contact-${name}`, name, required: true, onChange: () => clear(name),
    'aria-invalid': errors[name] ? true : undefined, 'aria-describedby': errors[name] ? `contact-${name}-error` : undefined,
  })
  const error = (name: Field) => errors[name] && <p className={styles.error} id={`contact-${name}-error`}>{errors[name]}</p>

  return <div className={styles.page}>
    <header className={`${styles.wrap} ${styles.intro}`}>
      <h1>Tell us what<br />you’re building.</h1>
      <p>Send a message or book a call, whichever is easier.</p>
    </header>

    <div className={`${styles.wrap} ${styles.layout}`}>
      <form ref={formRef} className={styles.form} onSubmit={submit} noValidate aria-labelledby="contact-form-title">
        <h2 id="contact-form-title">Send a message</h2>
        <fieldset>
          <legend>What do you need?</legend>
          <div className={styles.chips}>{services.map(({ name }) => <label key={name}><input type="checkbox" name="services" value={name} defaultChecked={name === chosen} /><span>{name}</span></label>)}</div>
        </fieldset>
        <div className={styles.pair}>
          <div className={styles.field}><label htmlFor="contact-name">Your name</label><input {...field('name')} type="text" autoComplete="name" maxLength={100} placeholder="First and last name" />{error('name')}</div>
          <div className={styles.field}><label htmlFor="contact-email">Email</label><input {...field('email')} type="email" autoComplete="email" maxLength={200} placeholder="you@company.com" />{error('email')}</div>
        </div>
        <div className={styles.field}><label htmlFor="contact-message">Tell us about it</label><textarea {...field('message')} rows={7} maxLength={5000} placeholder="What are you making, and who is it for?" />{error('message')}</div>
        <fieldset>
          <legend>When would you like to start?</legend>
          <div className={styles.chips}>{starts.map(start => <label key={start}><input type="radio" name="start" value={start} /><span>{start}</span></label>)}</div>
        </fieldset>
        <div className={styles.trap} aria-hidden="true"><label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label></div>
        <label className={styles.updates}><input type="checkbox" name="updates" /><span>Send me occasional updates from the studio</span></label>
        <button type="submit" className="button button-dark">Send message<Arrow /></button>
        <p className={styles.note}>We use your details to reply and to follow up on your project.</p>
        <div role="alert">{failed && <p className={styles.failed}>That didn’t go through. Your message is still here, so try again in a moment, or <a href={siteConfig.bookingUrl} target="_blank" rel="noreferrer">book a call</a> instead.</p>}</div>
      </form>

      <div className={styles.side}>
        <a className={styles.book} href={siteConfig.bookingUrl} target="_blank" rel="noreferrer" aria-label="Book a call on Cal.com (opens in a new tab)">
          <span className={styles.label}>Prefer to talk?</span>
          <span className={styles.arrow} aria-hidden="true"><Arrow className={styles.glyph} /></span>
          <span className={styles.action}>Book<br />a call</span>
          <span className={styles.where}>cal.com/femoskeydev</span>
        </a>
        <div className={styles.steps}>
          <h2>What happens next</h2>
          <ol>{steps.map((step, index) => <li key={step.name}><span aria-hidden="true">{`0${index + 1}`}</span><div><h3>{step.name}</h3><p>{step.copy}</p></div></li>)}</ol>
        </div>
      </div>
    </div>

    {status !== 'idle' && <SendDialog sent={status === 'sent'} name={firstName} onClose={() => { formRef.current?.reset(); setStatus('idle') }} />}
  </div>
}
