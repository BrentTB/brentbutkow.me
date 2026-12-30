import { unlock, VisitorAchievement } from '../achievements/visitor-achievements'
import { CV_DOWNLOAD_NAME, cvHref } from '../data/cv'

/** Downloads the CV without a link to click, and earns its trophy. Returns false while it's unpublished. */
export function downloadCv(): boolean {
  if (!cvHref) return false
  const anchor = document.createElement('a')
  anchor.href = cvHref
  anchor.download = CV_DOWNLOAD_NAME
  anchor.click()
  unlock(VisitorAchievement.downloadedCv)
  return true
}
