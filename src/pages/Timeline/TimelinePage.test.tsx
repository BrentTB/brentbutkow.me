import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FunModeProvider } from '../../contexts/FunModeProvider'
import { achievementId, projectId } from '../../data/entry-ids'
import { routePaths } from '../../routes/routes.paths'
import { achievements } from '../Achievements/data'
import { education } from '../Education/data'
import { experience } from '../Experience/data'
import { TimelinePage } from './TimelinePage'
import { kindLabels, timelineCopy } from './data'
import { EntryKind } from './timeline.types'

const renderPage = () =>
  render(
    <FunModeProvider>
      <MemoryRouter initialEntries={[routePaths.timeline]}>
        <TimelinePage />
      </MemoryRouter>
    </FunModeProvider>
  )
const toggle = (kind: EntryKind) =>
  fireEvent.click(screen.getByRole('button', { name: kindLabels[kind] }))

const project = experience.flatMap((job) => job.experienceProjects ?? [])[0]
const prize = achievements.filter((achievement) => !achievement.onlyShowInFunMode)[0]

describe('TimelinePage', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => {
    cleanup()
    window.history.replaceState(null, '', '/')
  })

  it('links each entry to its row on the page it comes from', () => {
    renderPage()
    const hrefOf = (title: string) =>
      screen.getAllByText(title)[0].closest('a')?.getAttribute('href')
    expect(hrefOf(project.company)).toBe(`${routePaths.experience}#${projectId(project)}`)
    expect(hrefOf(prize.title)).toBe(`${routePaths.achievements}#${achievementId(prize)}`)
  })

  it('hides and brings back a kind of entry', () => {
    renderPage()
    toggle(EntryKind.education)
    expect(screen.queryByText(education[0].degree)).toBeNull()
    expect(screen.getByText(project.company)).toBeTruthy()
    toggle(EntryKind.education)
    expect(screen.getByText(education[0].degree)).toBeTruthy()
  })

  it('says so when everything is hidden, and one click brings it all back', () => {
    renderPage()
    Object.values(EntryKind).forEach(toggle)
    expect(screen.getByText(timelineCopy.empty)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: timelineCopy.showAll }))
    expect(screen.getByText(project.company)).toBeTruthy()
    expect(screen.queryByRole('button', { name: timelineCopy.showAll })).toBeNull()
  })

  it('crops to the chosen years', () => {
    renderPage()
    fireEvent.click(screen.getByRole('combobox', { name: 'To year' }))
    fireEvent.click(screen.getByRole('option', { name: '2020' }))
    expect(screen.queryByText(project.company)).toBeNull()
    expect(screen.getByText(education[education.length - 1].degree)).toBeTruthy()
  })

  it('leaves the opened entry in the URL, so coming back lands on it', () => {
    renderPage()
    fireEvent.click(screen.getByText(project.company))
    expect(window.location.hash).toBe(`#${projectId(project)}`)
  })
})
