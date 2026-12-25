// The pure half of indexnow.mjs: reading sitemaps, choosing which URLs to announce, and shaping the
// request. The network and the disk live in the runner so this half can be tested.

export interface PublicFile {
  name: string
  content: string
}

export interface Submission {
  host: string
  key: string
  keyLocation: string
  urlList: string[]
}

/** 8 to 128 letters, digits or dashes: https://www.indexnow.org/documentation */
const KEY_PATTERN = /^[a-zA-Z0-9-]{8,128}$/

/** Every page in a sitemap, as lastmod keyed by URL. */
export function parseSitemap(xml: string): Map<string, string | undefined> {
  const pages = new Map<string, string | undefined>()
  for (const [, entry] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = /<loc>([^<]+)<\/loc>/.exec(entry)?.[1].trim()
    if (loc) pages.set(loc, /<lastmod>([^<]+)<\/lastmod>/.exec(entry)?.[1].trim())
  }
  return pages
}

/**
 * The URLs to announce: pages that are new, pages whose lastmod differs, and pages that are gone.
 * IndexNow wants removed URLs too, so an engine revisits them and drops them.
 */
export function changedUrls(
  before: Map<string, string | undefined>,
  after: Map<string, string | undefined>
): string[] {
  const addedOrChanged = [...after.keys()].filter(
    (url) => !before.has(url) || before.get(url) !== after.get(url)
  )
  const removed = [...before.keys()].filter((url) => !after.has(url))
  return [...addedOrChanged, ...removed]
}

/** The key among the files in public/: the one whose name, less `.txt`, is also its content. */
export function findKey(files: PublicFile[]): string {
  const keys = files
    .filter(({ name }) => name.endsWith('.txt'))
    .map(({ name, content }) => ({ key: name.slice(0, -'.txt'.length), content }))
    .filter(({ key, content }) => KEY_PATTERN.test(key) && content.trim() === key)
  if (keys.length !== 1) {
    throw new Error(
      `Expected one IndexNow key file in public/ (<key>.txt holding the key), found ${keys.length}.`
    )
  }
  return keys[0].key
}

/** URLs on another origin are left out, because IndexNow refuses the whole request over one. */
export function buildSubmission(origin: string, key: string, urls: string[]): Submission {
  return {
    host: new URL(origin).host,
    key,
    keyLocation: `${origin}/${key}.txt`,
    urlList: urls.filter((url) => new URL(url).origin === origin),
  }
}
