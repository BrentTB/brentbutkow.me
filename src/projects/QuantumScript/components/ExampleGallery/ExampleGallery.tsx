import { QtsExample } from '../../quantum-script.types'
import styles from './ExampleGallery.module.scss'

interface ExampleGalleryProps {
  examples: QtsExample[]
  activeId: string | null
  onLoad: (example: QtsExample) => void
}

export function ExampleGallery({ examples, activeId, onLoad }: ExampleGalleryProps) {
  return (
    <section aria-label="Example programs">
      <h2 className={styles.heading}>examples</h2>
      <ul className={styles.list}>
        {examples.map((example) => (
          <li key={example.id}>
            <button
              type="button"
              className={styles.row}
              onClick={() => onLoad(example)}
              aria-pressed={example.id === activeId}
            >
              <span className={styles.title}>{example.title}</span>
              <span className={styles.blurb}>{example.blurb}</span>
              {example.note && <span className={styles.note}>{example.note}</span>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
