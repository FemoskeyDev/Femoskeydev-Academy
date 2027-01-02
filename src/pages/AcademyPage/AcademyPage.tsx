import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { RevealOnScroll } from '../../components/ui/RevealOnScroll'
import { usePageMeta } from '../../hooks/usePageMeta'
import { responsive } from '../../lib/images'
import { AcademyFooter } from './AcademyFooter'
import { chat, crew, paths, questions, steps } from './academyContent'
import { JoinButton } from './JoinButton'
import { MascotCrew } from './MascotCrew'
import { PathSheet } from './PathSheet'
import styles from './AcademyPage.module.css'

const Colour = ({ children }: { children: ReactNode }) => <span className={styles.colour}>{children}</span>
const colour = (value: string) => ({ '--colour': value }) as CSSProperties

function Picture({ src, sizes, className }: { src: string; sizes: string; className?: string }) {
  return <img className={className} {...responsive(src, 1200, sizes)} alt="" width="1200" height="1200" loading="lazy" />
}

function Questions() {
  const [open, setOpen] = useState(0)
  return <div className={styles.faq}>{questions.map(({ question, answer }, index) => <div key={question} className={styles.question} data-open={open === index || undefined}>
    <h3><button type="button" aria-expanded={open === index} aria-controls={`answer-${index}`} onClick={() => setOpen(open === index ? -1 : index)}>{question}<i aria-hidden="true" /></button></h3>
    <div id={`answer-${index}`} className={styles.answer} inert={open !== index}><p>{answer}</p></div>
  </div>)}</div>
}

/** The Academy's page. Figma: page 02 · Academy, sections "Academy · full page" and "Academy · path pop-ups". */
export function AcademyPage() {
  usePageMeta(true)
  const [openPath, setOpenPath] = useState<string | null>(null)
  const [card, setCard] = useState<HTMLElement | null>(null)
  const cards = useRef(new Map<string, HTMLElement>())
  const opener = useRef<HTMLElement | null>(null)
  const path = paths.find(item => item.id === openPath)

  const open = (id: string, from: HTMLElement) => {
    opener.current = from
    setCard(cards.current.get(id) ?? null)
    setOpenPath(id)
  }
  const close = () => {
    setOpenPath(null)
    // After the sheet has gone and its card is visible again.
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }))
  }

  return <div className={styles.page}>
    <section className={styles.hero} aria-labelledby="academy-title">
      <h1 id="academy-title">Become an <span className={styles.face} aria-hidden="true"><img src="/images/academy/face-open.webp" alt="" width="336" height="305" /><img src="/images/academy/face-shut.webp" alt="" width="336" height="305" /></span> <span className={styles.second}><Colour>awesome</Colour> creative</span></h1>
      <p>Learn design, code and no-code by making real things. You get mentors to guide you, online sessions to join, and 200+ creatives to grow with.</p>
      <JoinButton />
      <MascotCrew friends={crew} label="The crew" hint={{ id: 'green', text: 'Tap us' }} lead="green" className={styles.crew} />
    </section>

    <section className={styles.why} aria-label="Why we exist" data-surface-fixed>
      <RevealOnScroll className={styles.lines}><p>
        <span>Creativity isn’t just a talent.</span>{' '}
        <span>It’s a skill <img src="/images/academy/soft-cursor.webp" alt="" width="215" height="252" /> you learn,</span>{' '}
        <span>a habit <img src="/images/academy/soft-code.webp" alt="" width="391" height="252" /> you build,</span>{' '}
        <span>and a <Colour>future</Colour> <img src="/images/academy/soft-toggle.webp" alt="" width="384" height="252" /> you create.</span>
      </p></RevealOnScroll>
    </section>

    <section id="paths" className={styles.section} aria-labelledby="paths-title" data-surface-fixed>
      <div className={styles.head}><h2 id="paths-title">Pick your <Colour>path</Colour></h2><p>Four ways in, and a friend to guide you through each one. Start with the one that excites you. You can always try another.</p></div>
      <div className={styles.paths}>{paths.map(item => <article key={item.id} className={styles.path} style={colour(item.colour)} data-open={openPath === item.id || undefined} ref={node => { if (node) cards.current.set(item.id, node); else cards.current.delete(item.id) }}>
        <p data-part="field">{item.field}</p>
        <h3 data-part="name">{item.name}</h3>
        <p className={styles.summary}>{item.summary}</p>
        <img data-part="mascot" {...responsive(item.mascot, 1200, '(max-width: 900px) 262px, 400px')} alt="" width="1200" height="1200" loading="lazy" />
        <span className={styles.plus} aria-hidden="true"><svg viewBox="0 0 20 20" width="20" height="20"><path d="M10 3v14M3 10h14" /></svg></span>
        <button type="button" aria-haspopup="dialog" aria-label={`Read about ${item.name}`} onClick={event => open(item.id, event.currentTarget)} />
      </article>)}</div>
    </section>

    <section className={`${styles.section} ${styles.white} ${styles.centred}`} aria-labelledby="steps-title">
      <h2 id="steps-title"><span>Learn.</span> <span><Colour>Build.</Colour></span> <span>Grow.</span></h2>
      <p>We learn by making things, not by watching.</p>
      <ol className={styles.steps}>{steps.map(step => <li key={step.title}><Picture src={step.mascot} sizes="(max-width: 900px) 300px, 370px" /><h3>{step.title}</h3><p>{step.text}</p></li>)}</ol>
    </section>

    <section id="mentorship" className={styles.section} aria-labelledby="help-title">
      <div className={styles.head}><h2 id="help-title"><Colour>Help</Colour> when<br />you need it</h2><p>Nobody gets good alone. So there is always someone to ask, something live to join and something small to make.</p></div>
      <div className={styles.help}>
        <article className={styles.mentorship}><h3>Mentorship</h3><p>Talk to someone who has done it before. Get honest feedback on your work and know what to do next.</p><JoinButton light /><Picture src="/images/academy/green-24-listening.webp" sizes="(max-width: 900px) 370px, 470px" /></article>
        <article><h3>Online sessions</h3><p>Join live, learn together and ask anything.</p><Picture src="/images/academy/green-44-coffee-time.webp" sizes="(max-width: 900px) 270px, 350px" /></article>
        <article><h3>Creative of<br />the week</h3><p>3 posts. 1 week. We pick one creative and celebrate them.</p><Picture src="/images/academy/peach-20-celebrating.webp" sizes="(max-width: 900px) 270px, 350px" /></article>
      </div>
    </section>

    <section id="community" className={`${styles.section} ${styles.community}`} aria-labelledby="community-title" data-surface-fixed>
      <div>
        <h2 id="community-title">You don’t have to figure it out <Colour>alone</Colour></h2>
        <p>Share what you’re making, ask the question you’re shy about, and meet people on the same road.</p>
        <JoinButton light />
        <p className={styles.count}><strong>200+</strong><span>creatives in our WhatsApp group</span></p>
      </div>
      <RevealOnScroll className={styles.chat}><ul aria-label="The crew chatting">{chat.map(message => <li key={message.text} style={colour(message.colour)}><span><Picture src={message.mascot} sizes="118px" /></span><p>{message.text}</p></li>)}</ul></RevealOnScroll>
    </section>

    <section className={`${styles.section} ${styles.founder}`} aria-labelledby="founder-title" data-surface-fixed>
      <RevealOnScroll className={styles.photo}>
        <Picture className={styles.peek} src="/images/academy/green-11-excited.webp" sizes="340px" />
        <i aria-hidden="true" />
        <img {...responsive('/images/academy/founder.webp', 1040, '(max-width: 900px) 322px, 520px')} alt="Lawal Oluwafemi, founder of Femoskeydev" width="1040" height="1000" loading="lazy" />
      </RevealOnScroll>
      <div>
        <h2 id="founder-title">Made to help more <Colour>creatives</Colour> find their path</h2>
        <p>Femoskeydev Academy started with design only. As the industry changed, it grew to cover code and no-code too.</p>
        <p>Today it teaches, inspires and grows creatives, including people who start with no design knowledge at all.</p>
        <JoinButton />
      </div>
    </section>

    <section id="questions" className={`${styles.section} ${styles.white} ${styles.questions}`} aria-labelledby="questions-title">
      <h2 id="questions-title"><Colour>Curious?</Colour><br />Ask away</h2>
      <Questions />
      <Picture src="/images/academy/green-06-confused.webp" sizes="(max-width: 900px) 300px, 440px" />
    </section>

    <section className={styles.ready} aria-labelledby="ready-title">
      <h2 id="ready-title">Go on.<br />Be awesome.</h2>
      <p>Your next creative chapter starts here.</p>
      <JoinButton />
      <div><Picture src="/images/academy/green-39-superhero.webp" sizes="(max-width: 700px) 490px, 760px" /></div>
    </section>

    <AcademyFooter onOpenPath={open} />
    {path && <PathSheet key={path.id} path={path} card={card} onClose={close} />}
  </div>
}
