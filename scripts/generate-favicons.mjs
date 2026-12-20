// Regenerates the static favicon files from src/favicon/favicon-renderer.ts using headless Chrome, so
// they match the animated favicon's first frame exactly. Run manually when the icon design changes:
// `npm run generate:favicons`. Outputs are committed to public/ — generation is not part of the build.

import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const CHROME_PATHS = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean)

const chrome = CHROME_PATHS.find((path) => existsSync(path))
if (!chrome) {
  console.error('generate-favicons: no Chrome found. Set CHROME=/path/to/chrome and retry.')
  process.exit(1)
}

/** The frame every static icon shows: the home page's path. Matches HOME_TAB_ICON. */
const FRAME = { text: '~bb' }

// Home-screen icons (iOS masks its own corners) fill the square; tab icons keep the rounded tile.
const icons = [
  { size: 16, out: 'public/favicon-16x16.png' },
  { size: 32, out: 'public/favicon-32x32.png' },
  { size: 48, out: 'public/favicon-48x48.png' },
  { size: 180, out: 'public/apple-touch-icon.png', fullBleed: true },
  { size: 192, out: 'public/android-chrome-192x192.png' },
  { size: 512, out: 'public/android-chrome-512x512.png' },
]
const ICO_SIZES = [16, 32, 48]

/** A drawn icon is well over this; anything smaller came out blank. */
const MIN_BYTES = 150

const renderer = stripTypeScriptTypes(
  readFileSync(join(root, 'src/favicon/favicon-renderer.ts'), 'utf8'),
  { mode: 'strip' }
)

const page = `<!doctype html><html><body><pre id="out"></pre>
<script type="module">
${renderer}
const icons = ${JSON.stringify(icons)}
const out = {}
for (const { size, out: path, fullBleed } of icons) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  drawFavicon(canvas.getContext('2d'), ${JSON.stringify(FRAME)}, Boolean(fullBleed))
  out[path] = canvas.toDataURL('image/png')
}
document.getElementById('out').textContent = JSON.stringify(out)
</script></body></html>`

const dir = mkdtempSync(join(tmpdir(), 'favicons-'))
try {
  const html = join(dir, 'favicons.html')
  writeFileSync(html, page)
  const dom = execFileSync(
    chrome,
    [
      '--headless=new',
      '--disable-gpu',
      '--virtual-time-budget=5000',
      '--dump-dom',
      `file://${html}`,
    ],
    { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }
  )
  const json = dom.match(/<pre id="out">([^<]*)<\/pre>/)?.[1]
  if (!json) throw new Error('the page produced no icons (did the renderer throw?)')
  const urls = JSON.parse(json.replaceAll('&quot;', '"').replaceAll('&amp;', '&'))

  const pngs = new Map()
  for (const { size, out } of icons) {
    const png = Buffer.from(urls[out].split(',')[1], 'base64')
    if (png.length < MIN_BYTES) throw new Error(`${out} is ${png.length} bytes — it rendered blank`)
    writeFileSync(join(root, out), png)
    pngs.set(size, png)
    console.log(`wrote ${out}`)
  }

  writeFileSync(
    join(root, 'public/favicon.ico'),
    ico(ICO_SIZES.map((size) => [size, pngs.get(size)]))
  )
  console.log('wrote public/favicon.ico')
} catch (error) {
  console.error(`generate-favicons: ${error.message}`)
  process.exitCode = 1
} finally {
  rmSync(dir, { recursive: true, force: true })
}

/** An .ico holding PNG images, which every current browser reads. */
function ico(entries) {
  const header = Buffer.alloc(6 + entries.length * 16)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(entries.length, 4)
  let offset = header.length
  entries.forEach(([size, png], i) => {
    const at = 6 + i * 16
    header.writeUInt8(size >= 256 ? 0 : size, at)
    header.writeUInt8(size >= 256 ? 0 : size, at + 1)
    header.writeUInt16LE(1, at + 4)
    header.writeUInt16LE(32, at + 6)
    header.writeUInt32LE(png.length, at + 8)
    header.writeUInt32LE(offset, at + 12)
    offset += png.length
  })
  return Buffer.concat([header, ...entries.map(([, png]) => png)])
}
