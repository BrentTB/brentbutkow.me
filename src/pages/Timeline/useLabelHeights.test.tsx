import { cleanup, render } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LABEL_ATTRIBUTE, useLabelHeights } from './useLabelHeights'

let seen: ReadonlyMap<string, number>

function Probe({ ids }: { ids: string[] }) {
  const container = useRef<HTMLDivElement>(null)
  seen = useLabelHeights(container, ids.join())
  return (
    <div ref={container}>
      {ids.map((id) => (
        <p key={id} {...{ [LABEL_ATTRIBUTE]: id }} />
      ))}
    </div>
  )
}

const HEIGHTS: Record<string, number> = { a: 40, b: 90, hidden: 0 }

describe('useLabelHeights', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
      this: HTMLElement
    ) {
      return HEIGHTS[this.getAttribute(LABEL_ATTRIBUTE) ?? ''] ?? 0
    })
  })
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('measures each label by its entry id', () => {
    render(<Probe ids={['a', 'b']} />)
    expect([...seen]).toEqual([
      ['a', 40],
      ['b', 90],
    ])
  })

  it('leaves out labels with no layout, so callers fall back to their estimate', () => {
    render(<Probe ids={['a', 'hidden']} />)
    expect(seen.has('hidden')).toBe(false)
  })

  it('measures again when the set of labels changes', () => {
    const { rerender } = render(<Probe ids={['a']} />)
    rerender(<Probe ids={['b']} />)
    expect([...seen]).toEqual([['b', 90]])
  })
})
