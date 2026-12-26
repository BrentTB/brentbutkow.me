/**
 * Where the page has to be scrolled to for `element` to sit `clearance` pixels below the top of the view.
 *
 * An absolute position rather than `scrollIntoView`, which declines to move an element that is already
 * visible — and "visible but in the wrong place" is the case worth handling. Never negative, so a target
 * near the top of a short page does not ask the page to scroll above itself.
 */
export function anchorScrollTop(element: Element, clearance = 0): number {
  const top = element.getBoundingClientRect().top + window.scrollY
  return Math.max(0, top - clearance)
}

/** Space between the sticky navbar and a row that was linked to. */
const HASH_CLEARANCE = 16

/** Where a new page opens: at the row its URL names, clear of the navbar, or at the top. */
export function scrollToHashOrTop(): void {
  const target = document.getElementById(window.location.hash.slice(1))
  if (!target) {
    window.scrollTo(0, 0)
    return
  }
  const navHeight = getComputedStyle(document.documentElement).getPropertyValue('--site-nav-height')
  window.scrollTo(0, anchorScrollTop(target, (parseFloat(navHeight) || 0) + HASH_CLEARANCE))
}
