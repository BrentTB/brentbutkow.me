import { matchPath } from 'react-router-dom'
import { routesMeta } from '../routes/routes.meta'
import { routePaths } from '../routes/routes.paths'
import { MAX_PRINTED_PAGES } from './data'

const realPages = Object.keys(routesMeta).filter((path) => path !== routePaths.notFound)

let pages: readonly string[] = []

/** The pages seen since the site was opened, in the order they were first seen. */
export const pagesThisVisit = (): readonly string[] => pages

/** Adds a page to this visit. Addresses that lead nowhere are left out. */
export function recordPageThisVisit(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || routePaths.home
  if (pages.includes(path)) return
  if (!realPages.some((page) => matchPath(page, path))) return
  pages = [...pages, path].slice(-MAX_PRINTED_PAGES)
}

export function clearVisit() {
  pages = []
}
