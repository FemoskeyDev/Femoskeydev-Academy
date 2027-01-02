import { site } from '../../data/seo'
import { ThemeSwitch } from '../../features/theme/ThemeSwitch'
import { socialLinks } from '../../data/socialLinks'
import { paths, sleepers } from './academyContent'
import { JoinButton } from './JoinButton'
import { MascotCrew } from './MascotCrew'
import styles from './AcademyFooter.module.css'

// [left %, top %, size px]
const stars = [[42, 8, 4], [37, 37, 3], [49, 33, 5], [57, 44, 3], [68, 41, 4], [81, 46, 3], [91, 37, 5], [26, 6, 3], [4, 47, 4], [17, 52, 3], [97, 13, 4], [39, 52, 4]]

/** The Academy's own footer: the crew from the hero, asleep after a long page. */
export function AcademyFooter({ onOpenPath }: { onOpenPath: (id: string, from: HTMLElement) => void }) {
  return <footer className={styles.footer} data-surface-fixed>
    <div className={styles.sky} aria-hidden="true">{stars.map(([left, top, size], index) => <i key={index} style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `${index * -.7}s` }} />)}</div>
    <div className={styles.top}>
      <div>
        <h2>The crew<br />is <span>asleep</span></h2>
        <p>The community isn’t. Come and say hi.</p>
        <div className={styles.actions}><JoinButton light /><ThemeSwitch onDark /></div>
      </div>
      <nav aria-label="Footer navigation">
        <div><h3>Learn</h3>{paths.map(path => <button key={path.id} type="button" aria-haspopup="dialog" onClick={event => onOpenPath(path.id, event.currentTarget)}>{path.name}</button>)}</div>
        <div><h3>Academy</h3><a href="#mentorship">Mentorship</a><a href="#community">Community</a><a href="#questions">Questions</a></div>
        <div><h3>Studio</h3><a href={`${site.url}/work`}>Portfolio</a><a href={`${site.url}/about`}>About</a><a href={`${site.url}/contact`}>Contact</a></div>
        <div><h3>Follow</h3>{socialLinks.filter(link => link.href).map(link => <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`${link.label} (opens in a new tab)`}>{link.label}</a>)}</div>
      </nav>
    </div>
    <MascotCrew friends={sleepers} label="The crew, asleep" hint={{ id: 'yellow', text: 'Still up?' }} className={styles.crew} lazy />
    <p className={styles.legal}><span>© {new Date().getFullYear()} Femoskeydev Academy</span><span>The pathway to becoming awesome</span></p>
  </footer>
}
