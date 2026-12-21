import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { FunModeProvider } from '../../contexts/FunModeProvider'
import { getProgress, VisitorAchievement } from '../../achievements/visitor-achievements'
import { pageCopy } from './data'
import { MaliciousUx } from './MaliciousUx'

/** Hands each observed element's callback to the test, so it decides what scrolls into view. */
const observed = new Map<Element, IntersectionObserverCallback>()

class FakeIntersectionObserver {
  constructor(private callback: IntersectionObserverCallback) {}
  observe(element: Element) {
    observed.set(element, this.callback)
  }
  disconnect() {}
  unobserve() {}
  takeRecords() {
    return []
  }
}

function scrollIntoView(element: Element) {
  const callback = observed.get(element)
  act(() =>
    callback?.(
      [{ target: element, isIntersecting: true } as unknown as IntersectionObserverEntry],
      {} as IntersectionObserver
    )
  )
}

describe('MaliciousUx — escape artist trophy', () => {
  beforeEach(() => vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver))
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    observed.clear()
    localStorage.clear()
  })

  it('unlocks once the closing note scrolls into view, not before', () => {
    const { getByRole } = render(
      <MemoryRouter>
        <FunModeProvider>
          <MaliciousUx />
        </FunModeProvider>
      </MemoryRouter>
    )
    expect(getProgress().unlocked).not.toContain(VisitorAchievement.escapedMaliciousUx)

    const closing = getByRole('heading', { name: pageCopy.closingTitle }).closest('section')
    expect(closing).not.toBeNull()
    scrollIntoView(closing!)
    expect(getProgress().unlocked).toContain(VisitorAchievement.escapedMaliciousUx)
  })
})
