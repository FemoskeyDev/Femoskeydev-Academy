import { Button } from '../../components/ui/Button'
import { joinUrl } from './academyContent'
import styles from './AcademyPage.module.css'

/** The page's one call to action. `light` is for dark backgrounds. */
export function JoinButton({ light = false }: { light?: boolean }) {
  return <Button href={joinUrl} target="_blank" rel="noopener noreferrer" className={light ? styles.lightButton : undefined}>Join the community</Button>
}
