import { Fragment } from 'react'
import { LinkedInLogoIcon } from '@radix-ui/react-icons'
import { Button } from '../../components/ui/Button'
import { RevealOnScroll } from '../../components/ui/RevealOnScroll'
import { projects } from '../../data/projects'
import { people } from '../../data/team'
import { usePageMeta } from '../../hooks/usePageMeta'
import { BigIdea } from './BigIdea'
import { CardMeta } from './CardMeta'
import { ContactCta } from './ContactCta'
import { CountUp } from './CountUp'
import { CursorCard } from './CursorCard'
import { MarkStage } from './MarkStage'
import { ProjectCover } from './ProjectCover'
import { Slider } from './Slider'
import styles from './AboutStudio.module.css'

const figures = [
  { label: 'Years designing', value: 6, suffix: '+' },
  { label: 'Projects shipped', value: 35, suffix: '+' },
  { label: 'Team of', value: 3, suffix: '' },
]

export function AboutStudio() {
  usePageMeta()
  return <div className={styles.page}>
    <header className={`${styles.wrap} ${styles.intro}`}>
      <h1>We design it.<br />Then we build it.</h1>
    </header>
    <div className={styles.wrap}><MarkStage /></div>

    <section className={`${styles.wrap} ${styles.story}`} aria-label="About the studio">
      <p>We’re a product design and development studio. We design brands, apps and websites, then write the code that ships them, so nothing gets lost between the idea and the thing people use.</p>
      <p>We’re small on purpose. You talk to the people doing the work, from the first call to launch day, and what you approve is what goes live.</p>
    </section>

    <section className={`${styles.wrap} ${styles.brands}`} aria-label="Brands we’ve worked with">
      <RevealOnScroll>
        <p>We’ve helped shape {projects.map((project, index) => <Fragment key={project.slug}>
          {index === projects.length - 1 && 'and '}
          <span className={styles.brand}><img src={`/images/about/${project.slug}-icon.webp`} alt="" width="128" height="128" loading="lazy" />{project.name}{index === projects.length - 1 ? '.' : ','}</span>{' '}
        </Fragment>)}<span className={styles.next}>You could be next.</span></p>
      </RevealOnScroll>
    </section>

    <section className={styles.team} aria-label="The team">
      <dl className={`${styles.wrap} ${styles.figures}`}>
        {figures.map(figure => <div key={figure.label}><dt>{figure.label}</dt><dd><CountUp value={figure.value} suffix={figure.suffix} /></dd></div>)}
      </dl>
      <Slider label="team">
        {people.map(person => <figure key={person.id} className={styles.person}>
          <img src={`/images/portfolio/team-${person.id}.webp`} alt={`Portrait of ${person.name}`} width="783" height="1045" loading="lazy" draggable="false" />
          <figcaption>
            <span><strong>{person.name}</strong>{person.role}</span>
            {person.linkedin && <a href={person.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${person.name} on LinkedIn (opens in a new tab)`}><LinkedInLogoIcon width={20} height={20} aria-hidden="true" /></a>}
          </figcaption>
        </figure>)}
      </Slider>
    </section>

    <BigIdea />

    <section className={styles.featured} aria-labelledby="featured-title">
      <div className={`${styles.wrap} ${styles.featuredHead}`}><h2 id="featured-title">Featured work.</h2><Button to="/work">View all</Button></div>
      <Slider label="featured work">
        {projects.filter(project => project.to).map(project => <CursorCard key={project.slug} to={project.to!} label={`${project.name} case study`} tooltip={project.name} fallback={false} arrow={false} className={styles.project}>
          <span className={styles.cover}><ProjectCover project={project} /></span>
          <CardMeta project={project} heading="h3" />
        </CursorCard>)}
      </Slider>
    </section>

    <ContactCta />
  </div>
}
