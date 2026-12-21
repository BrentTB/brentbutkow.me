import { useState } from 'react'
import { Eyebrow } from '../Eyebrow'
import { JokeTypes, jokeTypeLabels } from '../../../../data/jokes.types'
import { ALL_CATEGORY, useJokes, type JokeCategory } from './useJokes'
import { useDecodeGlyphs, type GlyphOverlay } from './useDecodeGlyphs'
import styles from './Jokes.module.scss'

const categories: { value: JokeCategory; label: string }[] = [
  { value: ALL_CATEGORY, label: 'All' },
  ...Object.values(JokeTypes).map((type) => ({ value: type, label: jokeTypeLabels[type] })),
]

// Past this length a joke reads as a story, so it drops from pull-quote size to body size.
const LONG_JOKE_CHARS = 180

// Covered characters stay in the text, invisible, so the glyph drawn over each can't change the
// line breaks.
function withGlyphs(text: string, overlay: GlyphOverlay) {
  if (overlay.length === 0) return text
  return [...text].map((char, i) => {
    const glyph = overlay[i]
    return glyph ? (
      <span key={i} className={styles.covered} data-glyph={glyph}>
        {char}
      </span>
    ) : (
      char
    )
  })
}

export function Jokes() {
  const { currentJoke, category, selectCategory, nextJoke } = useJokes()
  const jokeText = currentJoke?.joke ?? 'Nothing in this category yet.'
  const overlay = useDecodeGlyphs(jokeText)
  const isLong = jokeText.length > LONG_JOKE_CHARS
  // Alternates between two identical keyframes, so a press mid-slam restarts the animation.
  const [slams, setSlams] = useState(0)
  const slam = slams === 0 ? undefined : slams % 2 === 1 ? 'odd' : 'even'

  return (
    <section id="jokes" className={styles.jokes} aria-label="Jokes">
      <p className={styles.eyebrow}>
        <Eyebrow label="A joke before you go" muted />
      </p>
      <div className={styles.controls}>
        <div className={styles.categories} role="group" aria-label="Joke category">
          {categories.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              className={styles.category}
              aria-pressed={category === value}
              onClick={() => selectCategory(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={styles.another}
          data-slam={slam}
          onClick={() => {
            setSlams((count) => count + 1)
            nextJoke()
          }}
        >
          Another one
        </button>
      </div>
      <p className={`${styles.text} ${isLong ? styles.long : ''}`} aria-hidden="true">
        {withGlyphs(jokeText, overlay)}
      </p>
      <p className={styles.srOnly} aria-live="polite">
        {jokeText}
      </p>
    </section>
  )
}
