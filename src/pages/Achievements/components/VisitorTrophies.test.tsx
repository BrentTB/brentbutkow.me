import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { unlock, VisitorAchievement } from '../../../achievements/visitor-achievements'
import { visitorAchievementCopy, VISITOR_ACHIEVEMENT_ORDER } from '../../../achievements/data'
import { VisitorTrophies } from './VisitorTrophies'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('VisitorTrophies', () => {
  it('lists every trophy, with descriptions only for unlocked ones', () => {
    unlock(VisitorAchievement.foundTheVoid)
    render(<VisitorTrophies />)

    expect(screen.getAllByRole('listitem')).toHaveLength(VISITOR_ACHIEVEMENT_ORDER.length)
    expect(screen.getByText(`1 of ${VISITOR_ACHIEVEMENT_ORDER.length}`)).toBeTruthy()
    expect(
      screen.getByText(visitorAchievementCopy[VisitorAchievement.foundTheVoid].description)
    ).toBeTruthy()
    expect(
      screen.queryByText(visitorAchievementCopy[VisitorAchievement.usedTerminal].description)
    ).toBeNull()
  })

  it('orders every achievement exactly once', () => {
    expect([...VISITOR_ACHIEVEMENT_ORDER].sort()).toEqual(Object.values(VisitorAchievement).sort())
  })
})
