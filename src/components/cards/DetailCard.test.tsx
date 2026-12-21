import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FunModeProvider } from '../../contexts/FunModeProvider'
import { FUN_MODE_CLASS } from '../../modes/fun-mode'
import { DetailCard } from './DetailCard'
import { Medal, type Award } from '../../data/data.types'

const PILLS = ['TypeScript', 'React', 'AWS', 'Terraform', 'Python', 'SQL']
const LIMIT = 3
const AWARDS: Award[] = [
  { label: 'Top of the class', medal: Medal.gold },
  { label: 'Runner-up prize', medal: Medal.silver },
]

const renderCard = (pills: (string | Award)[] = PILLS) =>
  render(
    <FunModeProvider>
      <DetailCard
        title="Role"
        subtitle="Company"
        period="2025"
        descriptions={[]}
        pills={pills}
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

  it('unlocks each award as the medal its data declares, with a trophy and no loot tier', () => {
    renderCard(AWARDS)
    for (const { label, medal } of AWARDS) {
      const pill = screen.getByText(label)
      expect(pill.className).toContain(medal)
      expect(pill.title).toBe('')
      expect(pill.querySelector('svg')).not.toBeNull()
    }
  })

  it('keeps awards plain in Professional mode', () => {
    localStorage.clear()
    renderCard(AWARDS)
    const pill = screen.getByText(AWARDS[0].label)
    expect(pill.querySelector('svg')).toBeNull()
    expect(pill.className).not.toContain(AWARDS[0].medal)
  })
})
