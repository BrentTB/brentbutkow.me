import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FunModeProvider } from '../../contexts/FunModeProvider'
import { FUN_MODE_CLASS } from '../../modes/fun-mode'
import { DetailCard } from './DetailCard'
import { PillKind } from './pill-kind'

const PILLS = ['TypeScript', 'React', 'AWS', 'Terraform', 'Python', 'SQL']
const LIMIT = 3

const renderCard = (pillKind?: PillKind) =>
  render(
    <FunModeProvider>
      <DetailCard
        pillKind={pillKind}
        title="Role"
        subtitle="Company"
        period="2025"
        descriptions={[]}
        pills={PILLS}
        pillsLimit={LIMIT}
      />
    </FunModeProvider>
  )

const dropOf = (pill: string) => screen.getByText(pill).style.getPropertyValue('--drop')

describe('DetailCard loot pills', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem(FUN_MODE_CLASS, 'true')
  })
  afterEach(cleanup)

  it('staggers the first pills from zero', () => {
    renderCard()
    expect(PILLS.slice(0, LIMIT).map(dropOf)).toEqual(['0', '1', '2'])
  })

  it('starts pills revealed by "+N" dropping straight away, not behind the visible ones', () => {
    renderCard()
    fireEvent.click(screen.getByRole('button', { name: `+${PILLS.length - LIMIT}` }))
    expect(PILLS.slice(LIMIT).map(dropOf)).toEqual(['0', '1', '2'])
  })

  it('gives skills a loot tier and no trophy', () => {
    renderCard()
    const pill = screen.getByText('TypeScript')
    expect(pill.title).not.toBe('')
    expect(pill.querySelector('svg')).toBeNull()
  })

  it('shows achievements as trophy unlocks with no loot tier', () => {
    renderCard(PillKind.achievement)
    const pill = screen.getByText('TypeScript')
    expect(pill.title).toBe('')
    expect(pill.querySelector('svg')).not.toBeNull()
  })

  it('keeps achievements plain in Professional mode', () => {
    localStorage.clear()
    renderCard(PillKind.achievement)
    expect(screen.getByText('TypeScript').querySelector('svg')).toBeNull()
  })
})
