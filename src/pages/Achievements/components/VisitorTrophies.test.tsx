import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { unlock, VisitorAchievement } from '../../../achievements/visitor-achievements'
import { visitorAchievementCopy, VISITOR_ACHIEVEMENT_ORDER } from '../../../achievements/data'
import { LOCKED_HINT, VisitorTrophies } from './VisitorTrophies'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const tile = (id: VisitorAchievement) =>
  screen.getByRole('button', { name: visitorAchievementCopy[id].title })
const detail = () => document.getElementById('visitor-trophy-detail')?.textContent

describe('VisitorTrophies', () => {
  it('shows a tile per trophy and the unlocked count', () => {
    unlock(VisitorAchievement.foundTheVoid)
    render(<VisitorTrophies />)
    expect(screen.getAllByRole('button')).toHaveLength(VISITOR_ACHIEVEMENT_ORDER.length)
    expect(screen.getByText(`1 of ${VISITOR_ACHIEVEMENT_ORDER.length}`)).toBeTruthy()
  })

  it('tapping a tile shows its description if unlocked, and the locked hint if not', () => {
    unlock(VisitorAchievement.foundTheVoid)
    render(<VisitorTrophies />)
    expect(detail()).toBe('')

    fireEvent.click(tile(VisitorAchievement.foundTheVoid))
    expect(detail()).toBe(visitorAchievementCopy[VisitorAchievement.foundTheVoid].description)
    expect(tile(VisitorAchievement.foundTheVoid).getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(tile(VisitorAchievement.usedTerminal))
    expect(detail()).toBe(LOCKED_HINT)
  })

  it('orders every achievement exactly once', () => {
    expect([...VISITOR_ACHIEVEMENT_ORDER].sort()).toEqual(Object.values(VisitorAchievement).sort())
  })
})
