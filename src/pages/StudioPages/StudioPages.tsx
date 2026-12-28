import { useRef, useState } from 'react'
import { RevealOnScroll } from '../../components/ui/RevealOnScroll'
import { usePageMeta } from '../../hooks/usePageMeta'
import { projects, type Service } from '../../data/projects'
import { ProjectCover } from './ProjectCover'
import { ProjectFilters } from './ProjectFilters'
import { CardMeta } from './CardMeta'
import { ContactCta } from './ContactCta'
import { CursorCard } from './CursorCard'
import styles from './StudioPages.module.css'

function ProjectGrid({ filter }: { filter?: Service }) {
  const shown = filter ? projects.filter(p => p.services.includes(filter)) : projects
  return <div className={styles.projects} key={filter ?? 'all'}>
    {shown.map(project => {
      const content = <>
        <div className={styles.projectImage}><ProjectCover project={project} /></div>
        <CardMeta project={project} heading="h2" />
      </>
      return <RevealOnScroll className={styles.project} key={project.slug}>
        {project.to ? <CursorCard className={styles.projectLink} to={project.to} label={`${project.name} case study`} tooltip={project.name} fallback={false} arrow={false}>{content}</CursorCard> : <div className={styles.projectLink} aria-label={`${project.name}, case study coming soon`}>{content}</div>}
      </RevealOnScroll>
    })}
  </div>
}

/** The Portfolio page (/work): the title with its filters beside it, then every project. */
export function WorkPage() {
  usePageMeta()
  const [filter, setFilter] = useState<Service>()
  const listRef = useRef<HTMLElement>(null)
  return <div className={styles.site}>
    <header className={`${styles.wrap} ${styles.intro}`}>
      <h1>Portfolio</h1>
      <ProjectFilters active={filter} onChange={setFilter} listRef={listRef} />
    </header>
    <section ref={listRef} className={`${styles.wrap} ${styles.workList}`} aria-label="Projects">
      <ProjectGrid filter={filter} />
    </section>
    <ContactCta />
  </div>
}
