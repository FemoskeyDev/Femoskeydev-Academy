import { useState } from 'react'
import { LinkedInLogoIcon } from '@radix-ui/react-icons'
import { people } from '../../data/team'
import styles from './TeamSwitcher.module.css'

const asset = (file: string) => `/images/portfolio/${file}`

/** The About page's team: one large portrait with the person's name beside it. The avatars switch between people, as
 *  on the homepage but without a countdown, so it only changes when someone is chosen. */
export function TeamSwitcher() {
  const [active, setActive] = useState(0)
  return <div className={styles.team}>
    <div className={styles.portrait}>
      {people.map((person, index) => <img key={person.id} src={asset(`team-${person.id}.webp`)} alt={`Portrait of ${person.name}`} width="783" height="1045" loading="lazy" draggable="false"
        data-active={index === active || undefined} aria-hidden={index !== active} />)}
    </div>
    <div className={styles.names} aria-live="polite">
      {people.map((person, index) => <div key={person.id} className={styles.name} data-active={index === active || undefined}>
        <h2>{person.name}</h2>
        <p>{person.role}</p>
        {person.linkedin && <a href={person.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${person.name} on LinkedIn (opens in a new tab)`}><LinkedInLogoIcon width={22} height={22} aria-hidden="true" /></a>}
      </div>)}
    </div>
    <div className={styles.avatars} role="group" aria-label="Choose a team member">
      {people.map((person, index) => <button key={person.id} type="button" aria-pressed={index === active} aria-label={`Show ${person.name}, ${person.role}`} onClick={() => setActive(index)}>
        <img src={asset(`team-${person.id}-avatar.webp`)} alt="" width="120" height="120" draggable="false" />
      </button>)}
    </div>
  </div>
}
