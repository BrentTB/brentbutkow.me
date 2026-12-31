import { VISITOR_ACHIEVEMENT_ORDER } from '../achievements/data'
import { VisitorProgress } from '../achievements/visitor-achievements'
import { contactPlatforms } from '../pages/ContactMe/data'
import { SITE_URL } from '../routes/routes.meta'
import { routePaths } from '../routes/routes.paths'
import { MAX_PRINTED_PAGES, slipCopy } from './data'

/** Characters across the paper. */
export const SLIP_WIDTH = 34

const line = (left: string, right: string): string =>
  left.slice(0, SLIP_WIDTH - right.length - 1).padEnd(SLIP_WIDTH - right.length) + right
const centre = (text: string): string =>
  ' '.repeat(Math.max(0, Math.floor((SLIP_WIDTH - text.length) / 2))) + text
const RULE = '-'.repeat(SLIP_WIDTH)

const rand = (amount: number): string => `R${amount.toFixed(2)}`

const BAG_PRICE = 1.5
const VAT = 0.15

type Visit = {
  now: Date
  progress: VisitorProgress
  /** How long the site has been open. */
  openMs: number
}

/** The lines of a till slip for this visit. */
export function receipt({ now, progress: { unlocked, visited }, openMs }: Visit): string[] {
  const pages = visited.length > 0 ? visited : [routePaths.home]
  const shown = pages.slice(0, MAX_PRINTED_PAGES)
  return [
    centre(slipCopy.shop),
    centre(new URL(SITE_URL).host),
    centre(slipCopy.place),
    '',
    line(now.toLocaleDateString('en-ZA'), now.toLocaleTimeString('en-ZA')),
    line(slipCopy.till, slipCopy.cashier),
    RULE,
    ...shown.map((path) => line(path === routePaths.home ? '~' : `~${path}`, rand(0))),
    line(`Trophies (${unlocked.length} of ${VISITOR_ACHIEVEMENT_ORDER.length})`, rand(0)),
    line('Dad jokes', 'No refunds'),
    line('Plastic bag', rand(BAG_PRICE)),
    RULE,
    line('TOTAL', rand(BAG_PRICE)),
    line(`Incl. VAT @ ${VAT * 100}%`, rand((BAG_PRICE * VAT) / (1 + VAT))),
    line('Time in store', `${Math.max(1, Math.round(openMs / 60_000))} min`),
    RULE,
    ...slipCopy.goodbye.map(centre),
    centre(contactPlatforms[0].shownName),
  ]
}
