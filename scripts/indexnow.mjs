// Tells Bing and the other IndexNow engines which pages a production deploy added, changed or removed.
// Google does not take part in IndexNow. .github/workflows/indexnow.yml runs this after each deploy.
//
//   npm run indexnow -- --before <file>   send what differs from an older copy of sitemap.xml
//   npm run indexnow -- --all             send every page
//   add --dry-run to print the URLs without sending them
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { parseArgs } from 'node:util'
import { buildSubmission, changedUrls, findKey, parseSitemap } from './indexnow-urls.ts'

const ENDPOINT = 'https://api.indexnow.org/indexnow'
const publicDir = 'public'
const LIVE_ATTEMPTS = 20
const LIVE_RETRY_MS = 15_000
const REQUEST_TIMEOUT_MS = 15_000

async function fetchText(url) {
  try {
    const response = await fetch(url, {
      cache: 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
    return response.ok ? await response.text() : undefined
  } catch {
    return undefined
  }
}

/**
 * Engines fetch the key and the pages straight after a submission, so the new deploy has to be the one
 * being served. Compares contents, not status: the SPA rewrite answers 200 for a file that isn't there.
 */
async function waitUntilLive(expected) {
  for (let attempt = 1; attempt <= LIVE_ATTEMPTS; attempt++) {
    const live = await Promise.all(expected.map(({ url }) => fetchText(url)))
    if (expected.every(({ content }, i) => live[i]?.trim() === content.trim())) return
    if (attempt < LIVE_ATTEMPTS) await sleep(LIVE_RETRY_MS)
  }
  throw new Error(`Not live yet: ${expected.map(({ url }) => url).join(', ')}. Nothing was sent.`)
}

const { values: options } = parseArgs({
  options: {
    all: { type: 'boolean', default: false },
    before: { type: 'string' },
    'dry-run': { type: 'boolean', default: false },
  },
})
if (options.all === (options.before !== undefined)) {
  throw new Error('Pass either --all or --before <file>.')
}

const sitemap = await readFile(join(publicDir, 'sitemap.xml'), 'utf8')
const pages = parseSitemap(sitemap)
const [firstUrl] = pages.keys()
const { origin } = new URL(firstUrl)

const names = (await readdir(publicDir)).filter((name) => name.endsWith('.txt'))
const key = findKey(
  await Promise.all(
    names.map(async (name) => ({ name, content: await readFile(join(publicDir, name), 'utf8') }))
  )
)

const urls = options.all
  ? [...pages.keys()]
  : changedUrls(parseSitemap(await readFile(options.before, 'utf8')), pages)
const submission = buildSubmission(origin, key, urls)
const summary = `${submission.urlList.length} URLs\n${submission.urlList.join('\n')}`

if (submission.urlList.length === 0) {
  console.log('IndexNow: no page was added, changed or removed.')
} else if (options['dry-run']) {
  console.log(`IndexNow (dry run): would send ${summary}`)
} else {
  await waitUntilLive([
    { url: submission.keyLocation, content: key },
    { url: `${origin}/sitemap.xml`, content: sitemap },
  ])
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(submission),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  // 202 means accepted, with the key still to be checked.
  if (response.status !== 200 && response.status !== 202) {
    throw new Error(`IndexNow refused with ${response.status}: ${await response.text()}`)
  }
  console.log(`IndexNow (${response.status}): sent ${summary}`)
}
