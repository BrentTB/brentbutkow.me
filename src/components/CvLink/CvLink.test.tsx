import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { getProgress, VisitorAchievement } from '../../achievements/visitor-achievements'
import { CV_DOWNLOAD_NAME } from '../../data/cv'
import { CvLink } from './CvLink'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('CvLink', () => {
  it('downloads the CV and unlocks the CV trophy on click', () => {
    render(<CvLink href="/cv.pdf" />)
    const link = screen.getByRole('link', { name: 'Download CV' })
    expect(link.getAttribute('download')).toBe(CV_DOWNLOAD_NAME)
    link.addEventListener('click', (event) => event.preventDefault())
    fireEvent.click(link)
    expect(getProgress().unlocked).toContain(VisitorAchievement.downloadedCv)
  })

  it('renders nothing, and so no trophy, while the CV is unpublished', () => {
    render(<CvLink href={null} />)
    expect(screen.queryByRole('link', { name: 'Download CV' })).toBeNull()
  })
})
