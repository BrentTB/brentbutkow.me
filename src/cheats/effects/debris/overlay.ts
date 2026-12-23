import { Debris, TRANSPARENT } from './find-debris'
import styles from './debris.module.scss'

/** Enough of the original's look to pass for it outside its place on the page. */
const COPIED_STYLES = [
  'color',
  'font-family',
  'font-size',
  'font-style',
  'font-weight',
  'font-feature-settings',
  'letter-spacing',
  'text-transform',
] as const
const COPIED_BOX_STYLES = [
  ...COPIED_STYLES,
  'align-items',
  'background-color',
  'border',
  'border-radius',
  'box-sizing',
  'gap',
  'justify-content',
  'line-height',
  'padding',
] as const

type Shard = HTMLElement | SVGElement

const isShard = (node: Node): node is Shard =>
  node instanceof HTMLElement || node instanceof SVGElement

/** A copy of one piece, sitting exactly over the original. */
export function createShard({ source, text, left, top, width, height }: Debris): Shard {
  const style = getComputedStyle(source)
  const copy = text === null ? source.cloneNode(true) : null
  const shard = copy && isShard(copy) ? copy : document.createElement('span')
  for (const property of text === null ? COPIED_BOX_STYLES : COPIED_STYLES) {
    shard.style.setProperty(property, style.getPropertyValue(property))
  }
  if (text === null) {
    shard.removeAttribute('id')
    shard.style.width = `${width}px`
    if (style.display === 'inline') shard.style.display = 'inline-block'
  } else {
    shard.textContent = text
    shard.style.lineHeight = `${height}px`
    // Gradient lettering is a clipped background behind see-through text.
    if (style.color === TRANSPARENT) shard.style.color = 'var(--accent)'
  }
  shard.style.height = `${height}px`
  shard.style.left = `${left + window.scrollX}px`
  shard.style.top = `${top + window.scrollY}px`
  shard.classList.add(styles.shard)
  return shard
}

/** An empty sheet the size of the whole page, for copies to move about on. */
export function createLayer(): HTMLElement {
  const { clientWidth, scrollHeight } = document.documentElement
  const layer = document.createElement('div')
  layer.className = styles.layer
  layer.setAttribute('aria-hidden', 'true')
  layer.inert = true
  layer.style.width = `${clientWidth}px`
  layer.style.height = `${scrollHeight}px`
  return layer
}

/** The page elements the debris was copied from, once each. */
export const sourcesOf = (debris: Debris[]): Element[] => [
  ...new Set(debris.map(({ source }) => source)),
]

/**
 * Hides `sources` for `total` ms while their copies on `layer` move, then takes the layer away. The real
 * page only turns see-through, so links still work and React never notices. Returns a function that
 * ends it early, along with `animations`.
 */
export function playOver(
  layer: HTMLElement,
  sources: Element[],
  animations: Animation[],
  total: number
): () => void {
  // Timed by an animation, so a slow start holds the layer as long as it holds what is on it.
  const life = layer.animate([], { duration: total })
  life.onfinish = () => layer.remove()
  const running = [
    life,
    ...animations,
    ...sources.map((source) =>
      source.animate([{ opacity: 0 }, { opacity: 0 }], { duration: total })
    ),
  ]
  return () => {
    running.forEach((animation) => animation.cancel())
    layer.remove()
  }
}
