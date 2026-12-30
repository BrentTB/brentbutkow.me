import { expect, it } from 'vitest'
import { SITE_URL } from '../routes/routes.meta'
import { routePaths } from '../routes/routes.paths'
import { logoPath, MAX_LOGO_PATH } from './logo-path'

it('shows the page, or the address on the home page', () => {
  expect(logoPath(routePaths.projects)).toBe(`~${routePaths.projects}`)
  expect(logoPath(routePaths.recallRadar)).toBe(`~${routePaths.recallRadar}`)
  expect(SITE_URL).toContain(logoPath(routePaths.home))
})

it('keeps the end of a path too long for the oval', () => {
  const long = logoPath(`${routePaths.recallRadar}/fda/H-1078-2026`)
  expect(long).toBe('~/…/H-1078-2026')
  expect(logoPath(`/${'a'.repeat(200)}`)).toHaveLength(MAX_LOGO_PATH)
})
