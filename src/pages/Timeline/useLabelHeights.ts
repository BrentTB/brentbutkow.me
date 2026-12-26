import { RefObject, useState } from 'react'
import { useIsomorphicLayoutEffect } from '../../components/utils/useIsomorphicLayoutEffect'

/** Marks an element as a label to measure; its value is the entry id. */
export const LABEL_ATTRIBUTE = 'data-timeline-label'

const NOTHING_MEASURED: ReadonlyMap<string, number> = new Map()

const sameHeights = (a: ReadonlyMap<string, number>, b: ReadonlyMap<string, number>): boolean =>
  a.size === b.size && [...a].every(([id, height]) => b.get(id) === height)

/**
 * The live height of every label inside `container`, by entry id. Wrapping decides how tall a label is,
 * so it can only be measured. `labelsKey` changes when the set of labels does.
 */
export function useLabelHeights(
  container: RefObject<HTMLElement | null>,
  labelsKey: string
): ReadonlyMap<string, number> {
  const [heights, setHeights] = useState(NOTHING_MEASURED)

  useIsomorphicLayoutEffect(() => {
    const labels = container.current?.querySelectorAll<HTMLElement>(`[${LABEL_ATTRIBUTE}]`)
    if (!labels) return

    const measure = () => {
      const next = new Map<string, number>()
      for (const label of labels) {
        const id = label.getAttribute(LABEL_ATTRIBUTE)
        // Zero means there is no layout to read (jsdom, a hidden page), not an empty label.
        if (id && label.offsetHeight > 0) next.set(id, label.offsetHeight)
      }
      setHeights((current) => (sameHeights(current, next) ? current : next))
    }
    measure()

    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    labels.forEach((label) => observer.observe(label))
    return () => observer.disconnect()
  }, [container, labelsKey])

  return heights
}
