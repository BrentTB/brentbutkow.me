import { afterEach, expect, it } from 'vitest'
import { browsableRoutePaths } from '../routes/routes.meta'
import { routePaths } from '../routes/routes.paths'
import { MAX_PRINTED_PAGES } from './data'
import { clearVisit, pagesThisVisit, recordPageThisVisit } from './visit'

afterEach(clearVisit)

it('keeps the pages in the order they were first seen, each of them once', () => {
  const visits = [routePaths.projects, routePaths.home, routePaths.projects, '/projects/']
  visits.forEach(recordPageThisVisit)
  expect(pagesThisVisit()).toEqual([routePaths.projects, routePaths.home])
})

it('leaves out an address that leads nowhere, but not a page made for each record', () => {
  recordPageThisVisit('/definitely-not-a-page')
  recordPageThisVisit(`${routePaths.recallRadar}/fda/F-1234`)
  expect(pagesThisVisit()).toEqual([`${routePaths.recallRadar}/fda/F-1234`])
})

it('has room for every page on the site', () => {
  browsableRoutePaths.forEach(recordPageThisVisit)
  expect(pagesThisVisit()).toEqual(browsableRoutePaths)
})

it('keeps the latest pages when there are too many for a slip', () => {
  const recalls = Array.from(
    { length: MAX_PRINTED_PAGES + 5 },
    (_, index) => `${routePaths.recallRadar}/fda/${index}`
  )
  recalls.forEach(recordPageThisVisit)
  expect(pagesThisVisit()).toEqual(recalls.slice(-MAX_PRINTED_PAGES))
})
