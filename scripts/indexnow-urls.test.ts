import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SITE_URL } from '../src/routes/routes.meta'
import { buildSubmission, changedUrls, findKey, parseSitemap } from './indexnow-urls'

const publicFiles = () =>
  readdirSync('public')
    .filter((name) => name.endsWith('.txt'))
    .map((name) => ({ name, content: readFileSync(join('public', name), 'utf8') }))

describe('parseSitemap', () => {
  it('reads each page and its lastmod, leaving a page without one undated', () => {
    const xml =
      `<urlset><url>\n<loc>${SITE_URL}/</loc>\n<lastmod>2026-12-19</lastmod>\n</url>` +
      `<url><loc>${SITE_URL}/contact</loc></url></urlset>`
    expect([...parseSitemap(xml)]).toEqual([
      [`${SITE_URL}/`, '2026-12-19'],
      [`${SITE_URL}/contact`, undefined],
    ])
  })

  it('reads the real sitemap, every page on the site’s own origin', () => {
    const urls = [...parseSitemap(readFileSync('public/sitemap.xml', 'utf8')).keys()]
    expect(urls).toContain(`${SITE_URL}/projects`)
    expect(urls.filter((url) => new URL(url).origin !== SITE_URL)).toEqual([])
  })
})

describe('changedUrls', () => {
  const before = new Map<string, string | undefined>([
    ['/same', '2026-12-19'],
    ['/edited', '2026-12-19'],
    ['/undated', undefined],
    ['/removed', '2026-12-19'],
  ])

  it('names new, changed, newly dated and removed pages, and nothing else', () => {
    const after = new Map<string, string | undefined>([
      ['/same', '2026-12-19'],
      ['/edited', '2026-12-22'],
      ['/undated', '2026-12-22'],
      ['/new', '2026-12-22'],
    ])
    expect(changedUrls(before, after)).toEqual(['/edited', '/undated', '/new', '/removed'])
  })

  it('names nothing when the sitemap is unchanged', () => {
    expect(changedUrls(before, new Map(before))).toEqual([])
  })
})

describe('findKey', () => {
  const key = (name: string, content = name) => ({ name: `${name}.txt`, content: `${content}\n` })

  it('finds the file whose content is its own name', () => {
    expect(findKey([{ name: 'robots.txt', content: 'User-agent: *' }, key('abcdef-123')])).toBe(
      'abcdef-123'
    )
  })

  it('refuses a missing, mismatched or second key', () => {
    expect(() => findKey([])).toThrow()
    expect(() => findKey([key('abcdef-123', 'something-else')])).toThrow()
    expect(() => findKey([key('abcdef-123'), key('ghijkl-456')])).toThrow()
  })

  it('finds exactly one key in public/', () => {
    expect(() => findKey(publicFiles())).not.toThrow()
  })
})

describe('buildSubmission', () => {
  it('shapes the request and leaves out other origins', () => {
    const urls = [`${SITE_URL}/projects`, 'https://example.com/', 'http://brentbutkow.me/']
    expect(buildSubmission(SITE_URL, 'abcdef-123', urls)).toEqual({
      host: new URL(SITE_URL).host,
      key: 'abcdef-123',
      keyLocation: `${SITE_URL}/abcdef-123.txt`,
      urlList: [`${SITE_URL}/projects`],
    })
  })
})
