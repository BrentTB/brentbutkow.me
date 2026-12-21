// Path is relative to /public, so the file lives at public/brent-butkow-cv.pdf.
const cvPath = '/brent-butkow-cv.pdf'

// Feature flag: false hides every CV link while the PDF isn't published.
const cvDownloadEnabled = true

/** Where the CV downloads from, or null while the PDF isn't published. */
export const cvHref: string | null = cvDownloadEnabled ? cvPath : null

/** The file name a downloaded CV saves as. */
export const CV_DOWNLOAD_NAME = 'Brent Butkow - CV.pdf'
