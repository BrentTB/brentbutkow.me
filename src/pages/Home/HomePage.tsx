import { Hero } from './components/Hero'
import { CurrentWork } from './components/CurrentWork'
import { Terminal } from './components/Terminal/Terminal'
import { About } from './components/About'
import styles from './HomePage.module.scss'
import { heroContent, aboutSectionEnabled, aboutParagraphs } from './data'
import { cvHref } from '../../data/cv'
import { useFunMode } from '../../contexts/useFunMode'
import { experience } from '../Experience/data'
import { Killable } from '../../processes/Killable'
import { ProcessName } from '../../processes/processes'
import { Jokes } from './components/Jokes/Jokes'

const currentRole = experience.find((role) => role.period.toLowerCase().includes('present'))

export function HomePage() {
  const { isFunMode } = useFunMode()

  return (
    <main className={styles.main}>
      <section id="hero" className={styles.section}>
        <Hero content={heroContent} isFunMode={isFunMode} />
        <Killable process={ProcessName.terminal}>
          <Terminal />
        </Killable>
        {currentRole && <CurrentWork role={currentRole.role} company={currentRole.company} />}
      </section>
      {aboutSectionEnabled && <About paragraphs={aboutParagraphs} cvHref={cvHref} />}
      {isFunMode && (
        <Killable process={ProcessName.dadJokes}>
          <Jokes />
        </Killable>
      )}
    </main>
  )
}
