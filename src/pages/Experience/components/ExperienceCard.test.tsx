import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { FunModeProvider } from '../../../contexts/FunModeProvider'
import { projectId } from '../../../data/entry-ids'
import { routePaths } from '../../../routes/routes.paths'
import { experience } from '../data'
import { ExperienceCard } from './ExperienceCard'

const job = experience.filter(({ experienceProjects }) => experienceProjects?.length)[0]
const project = (job.experienceProjects ?? [])[0]

const renderAt = (hash: string) =>
  render(
    <FunModeProvider>
      <MemoryRouter initialEntries={[`${routePaths.experience}${hash}`]}>
        <ExperienceCard {...job} />
      </MemoryRouter>
    </FunModeProvider>
  )
const expanded = () => screen.getByRole('button', { name: /Project/ }).getAttribute('aria-expanded')

describe('ExperienceCard', () => {
  afterEach(cleanup)

  it('keeps its projects folded away by default', () => {
    renderAt('')
    expect(expanded()).toBe('false')
  })

  it('opens when the link names one of its projects, and can still be closed', () => {
    renderAt(`#${projectId(project)}`)
    expect(expanded()).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: /Project/ }))
    expect(expanded()).toBe('false')
  })
})
