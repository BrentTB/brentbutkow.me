import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contactPlatforms } from '../src/pages/ContactMe/data'
import { routePaths } from '../src/routes/routes.paths'
import { CARD_WIDTH, CURL_CARD_FILE, renderCurlCard, wrap } from './curl-card'

type VercelRoute = {
  src: string
  dest: string
  status?: number
  has?: { type: string; key: string; value: string }[]
}

const { routes }: { routes: VercelRoute[] } = JSON.parse(readFileSync('vercel.json', 'utf8'))

// eslint-disable-next-line no-control-regex
const plain = (text: string) => text.replace(/\u001b\[[\d;]*m/g, '')

describe('renderCurlCard', () => {
  it('lines up every row of the box once the colour codes are gone', () => {
    const rows = plain(renderCurlCard()).split('\n').filter(Boolean)
    expect(new Set(rows.map((row) => row.length))).toEqual(new Set([CARD_WIDTH]))
  })

  it('lists every way to get in touch', () => {
    const card = plain(renderCurlCard())
    for (const { url } of contactPlatforms) {
      expect(card).toContain(url.replace(/^(mailto:|https:\/\/)/, ''))
    }
  })
})

describe('wrap', () => {
  it('breaks between words without losing any', () => {
    const lines = wrap('one two three four', 9)
    expect(lines).toEqual(['one two', 'three', 'four'])
  })
})

describe('vercel.json routes', () => {
  const card = routes.find(({ dest }) => dest === `/${CURL_CARD_FILE}`)
  const teapot = routes.find(({ status }) => status === 418)

  it('sends command-line clients the card, on the home page only', () => {
    const agent = new RegExp(`^${card?.has?.[0].value}$`)
    for (const userAgent of ['curl/8.7.1', 'Wget/1.24.5', 'HTTPie/3.2.2']) {
      expect(userAgent).toMatch(agent)
    }
    const browser = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/140.0.0.0 Safari/537.36'
    expect(browser).not.toMatch(agent)
    expect('Mozilla/5.0 (compatible; Googlebot/2.1)').not.toMatch(agent)
    expect(routePaths.home).toMatch(new RegExp(`^${card?.src}$`))
    expect(routePaths.contact).not.toMatch(new RegExp(`^${card?.src}$`))
  })

  it('answers the coffee page, and nothing else, with a 418', () => {
    const src = new RegExp(`^${teapot?.src}$`)
    expect(routePaths.coffee).toMatch(src)
    expect(`${routePaths.coffee}/`).toMatch(src)
    expect(routePaths.contact).not.toMatch(src)
    expect(teapot?.dest).toBe(`${routePaths.coffee}/index.html`)
  })
})
