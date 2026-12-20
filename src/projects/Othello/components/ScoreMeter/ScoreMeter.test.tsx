import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ScoreMeter } from './ScoreMeter'

afterEach(cleanup)

const darkShare = (container: HTMLElement) =>
  (container.querySelector('[style*="--dark-share"]') as HTMLElement).style.getPropertyValue(
    '--dark-share'
  )

describe('ScoreMeter', () => {
  it('fills in proportion to the lead', () => {
    const { container } = render(<ScoreMeter dark={30} light={10} />)
    expect(darkShare(container)).toBe('75%')
  })

  it('splits evenly on an empty board rather than dividing by zero', () => {
    const { container } = render(<ScoreMeter dark={0} light={0} />)
    expect(darkShare(container)).toBe('50%')
  })

  it('is hidden from screen readers, since the seats carry the counts', () => {
    const { container } = render(<ScoreMeter dark={2} light={2} />)
    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
  })
})
