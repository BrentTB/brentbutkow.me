import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { getProgress, VisitorAchievement } from '../../../achievements/visitor-achievements'
import { About } from './About'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('About — CV download', () => {
  it('unlocks the CV trophy when the CV link is clicked', () => {
    render(<About paragraphs={['Hi.']} cvHref="/cv.pdf" />)
    const link = screen.getByRole('link', { name: 'Download CV' })
    link.addEventListener('click', (event) => event.preventDefault())
    fireEvent.click(link)
    expect(getProgress().unlocked).toContain(VisitorAchievement.downloadedCv)
  })

  it('has no CV link, and so no trophy, while the CV is unpublished', () => {
    render(<About paragraphs={['Hi.']} cvHref={null} />)
    expect(screen.queryByRole('link', { name: 'Download CV' })).toBeNull()
  })
})
