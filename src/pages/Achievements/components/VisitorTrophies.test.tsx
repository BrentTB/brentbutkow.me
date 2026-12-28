import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import {
  trophyLinkState,
  unlock,
  VisitorAchievement,
} from '../../../achievements/visitor-achievements'
import { visitorAchievementCopy, VISITOR_ACHIEVEMENT_ORDER } from '../../../achievements/data'
import { LOCKED_HINT, VisitorTrophies } from './VisitorTrophies'
import { SHIELD_ATTRIBUTE } from '../../../components/effects/GlyphField/read-shield-boxes'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const tile = (id: VisitorAchievement) =>
  screen.getByRole('button', { name: visitorAchievementCopy[id].title })
const renderShelf = (state?: unknown) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: '/achievements', state }]}>
      <VisitorTrophies />
    </MemoryRouter>
  )
const detail = () => document.getElementById('visitor-trophy-detail')?.textContent

describe('VisitorTrophies', () => {
  it('shows a tile per trophy and the unlocked count', () => {
    unlock(VisitorAchievement.foundTheVoid)
    renderShelf()
    expect(screen.getAllByRole('button')).toHaveLength(VISITOR_ACHIEVEMENT_ORDER.length)
    expect(screen.getByText(`1 of ${VISITOR_ACHIEVEMENT_ORDER.length}`)).toBeTruthy()
  })

  it('tapping a tile shows its description if unlocked, and the locked hint if not', () => {
    unlock(VisitorAchievement.foundTheVoid)
    renderShelf()
    expect(detail()).toContain(LOCKED_HINT)

    fireEvent.click(tile(VisitorAchievement.foundTheVoid))
    expect(detail()).toContain(visitorAchievementCopy[VisitorAchievement.foundTheVoid].description)
    expect(tile(VisitorAchievement.foundTheVoid).getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(tile(VisitorAchievement.usedTerminal))
    expect(detail()).toContain(LOCKED_HINT)
  })

  it('starts with the trophy a toast linked to already picked', () => {
    unlock(VisitorAchievement.openedRecall)
    renderShelf(trophyLinkState(VisitorAchievement.openedRecall))
    expect(tile(VisitorAchievement.openedRecall).getAttribute('aria-pressed')).toBe('true')
    expect(detail()).toContain(visitorAchievementCopy[VisitorAchievement.openedRecall].description)

    fireEvent.mouseEnter(tile(VisitorAchievement.usedTerminal))
    expect(detail()).toContain(LOCKED_HINT)
  })

  it('picks the linked trophy when a toast is clicked while already on the page', () => {
    unlock(VisitorAchievement.nightOwl)
    function ToastStandIn() {
      const navigate = useNavigate()
      return (
        <button
          onClick={() =>
            navigate('/achievements', { state: trophyLinkState(VisitorAchievement.nightOwl) })
          }
        >
          toast
        </button>
      )
    }
    render(
      <MemoryRouter initialEntries={['/achievements']}>
        <VisitorTrophies />
        <ToastStandIn />
      </MemoryRouter>
    )
    expect(detail()).toContain(visitorAchievementCopy[VISITOR_ACHIEVEMENT_ORDER[0]].title)
    fireEvent.click(screen.getByRole('button', { name: 'toast' }))
    expect(detail()).toContain(visitorAchievementCopy[VisitorAchievement.nightOwl].description)
  })

  it('starts on the first trophy when opened normally', () => {
    renderShelf()
    expect(tile(VISITOR_ACHIEVEMENT_ORDER[0]).getAttribute('aria-pressed')).toBe('true')
    expect(detail()).toContain(visitorAchievementCopy[VISITOR_ACHIEVEMENT_ORDER[0]].title)
  })

  it('ignores link state that names no real trophy', () => {
    renderShelf({ trophy: 'hacked' })
    expect(detail()).toContain(visitorAchievementCopy[VISITOR_ACHIEVEMENT_ORDER[0]].title)
  })

  it('marks every trophy badge, and the panel badge, for the glyph field to dim behind', () => {
    const { container } = renderShelf()
    expect(container.querySelectorAll(`[${SHIELD_ATTRIBUTE}]`)).toHaveLength(
      VISITOR_ACHIEVEMENT_ORDER.length + 1
    )
  })

  // jsdom does no layout, so this checks the rule that floats it.
  it('floats the description at the bottom of the screen while the shelf runs past it', () => {
    const scss = readFileSync(
      'src/pages/Achievements/components/VisitorTrophies.module.scss',
      'utf8'
    )
    expect(scss).toMatch(/\.detailSlot\s*{[^}]*position: sticky;[^}]*bottom: /)
  })

  it('orders every achievement exactly once', () => {
    expect([...VISITOR_ACHIEVEMENT_ORDER].sort()).toEqual(Object.values(VisitorAchievement).sort())
  })
})
