import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { responsive } from '../../lib/images'
import type { Friend } from './academyContent'
import { hop } from './hop'
import { playTouch } from './sounds'
import styles from './MascotCrew.module.css'

/** How long a mascot keeps its new face before settling back. */
const REACTION_MS = 2400

const spot = ({ desktop, mobile }: Friend) => ({
  '--size': desktop[0], '--left': desktop[1], '--bottom': desktop[2],
  '--m-size': mobile[0], '--m-left': mobile[1], '--m-bottom': mobile[2],
}) as CSSProperties

/** A group of mascots that react when tapped, or when a mouse passes over them. `hint` is the speech bubble one of them shows until the first tap. */
export function MascotCrew({ friends, label, hint, className = '', lazy = false, lead }: {
  friends: Friend[]; label: string; hint: { id: string; text: string }; className?: string; lazy?: boolean
  /** The one the opening loader hands over to, so it's already standing there when the others arrive. */
  lead?: string
}) {
  const [awake, setAwake] = useState<string | null>(null)
  const [tapped, setTapped] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const reduced = useReducedMotion()
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const react = (friend: Friend, target: HTMLElement) => {
    window.clearTimeout(timer.current)
    setTapped(true)
    setAwake(friend.id)
    timer.current = window.setTimeout(() => setAwake(null), REACTION_MS)
    if (reduced) return
    hop(target.querySelector('[data-body]'))
  }

  return <div className={`${styles.stage} ${className}`} role="group" aria-label={label}>
    {friends.map((friend, index) => {
      const active = awake === friend.id
      const says = active ? friend.says : !tapped && hint.id === friend.id ? hint.text : null
      const image = (src: string, hidden: boolean) => <img {...responsive(src, 1200, `(max-width: 700px) ${Math.round(friend.mobile[0] / 3.9)}vw, ${Math.round(friend.desktop[0] / 14.4)}vw`)}
        alt="" width="1200" height="1200" draggable={false} loading={lazy ? 'lazy' : undefined} data-hidden={hidden || undefined} />
      return <button key={friend.id} type="button" className={styles.friend} data-lead={friend.id === lead || undefined} style={{ ...spot(friend), '--order': index } as CSSProperties}
        aria-label={`Say hi to ${friend.name}`} onClick={event => { playTouch(friend.id); react(friend, event.currentTarget) }}
        onPointerEnter={event => { if (event.pointerType === 'mouse') react(friend, event.currentTarget) }}>
        <span className={styles.breath}><span className={styles.body} data-body>{image(friend.face, active)}{image(friend.reaction, !active)}</span></span>
        {says && <span key={says} className={styles.bubble} data-side={friend.side}>{says}</span>}
      </button>
    })}
    <p className={styles.status} role="status">{friends.find(friend => friend.id === awake)?.says}</p>
  </div>
}
