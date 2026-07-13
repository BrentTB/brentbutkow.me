// Share-link codec for the playground. Program text is multi-KB, so it lives in the URL *hash*
// (never sent to the server, no canonical pollution):
//   #v1.d.<base64url(deflate-raw(source))>&a=1+2      compressed (CompressionStream)
//   #v1.p.<base64url(source)>&a=1+2                   plain fallback (Safari < 16.4)
// The hash is untrusted input: versioned, validated, and size-capped on decode.

export interface SharePayload {
  source: string
  argsText: string
}

/** Decoded program size cap — a hash can't smuggle in a megabyte via deflate. */
export const SHARE_SOURCE_CAP = 16_384
const ARGS_TEXT_CAP = 200
const VERSION = 'v1'
const FORMAT_DEFLATE = 'd'
const FORMAT_PLAIN = 'p'

const base64urlEncode = (bytes: Uint8Array): string => {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const base64urlDecode = (text: string): Uint8Array<ArrayBuffer> | null => {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) return null
  try {
    const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
}

const hasCompressionStreams = (): boolean =>
  typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined'

const bytesToStream = (bytes: Uint8Array<ArrayBuffer>): ReadableStream<BufferSource> =>
  new ReadableStream({
    start(controller) {
      controller.enqueue(bytes)
      controller.close()
    },
  })

async function readAll(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const reader = stream.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    total += value.length
  }
  const out = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.length
  }
  return out
}

async function deflate(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  return readAll(bytesToStream(bytes).pipeThrough(new CompressionStream('deflate-raw')))
}

/** Inflates with a running size cap so a hostile hash can't decompress into a memory bomb. */
async function inflateCapped(
  bytes: Uint8Array<ArrayBuffer>,
  cap: number
): Promise<Uint8Array | null> {
  const stream = bytesToStream(bytes).pipeThrough(new DecompressionStream('deflate-raw'))
  const reader = stream.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.length
      if (total > cap) {
        await reader.cancel()
        return null
      }
      chunks.push(value)
    }
  } catch {
    return null
  }
  const out = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.length
  }
  return out
}

/** Only what a valid args box can hold: integers separated by spaces or commas. */
const isValidArgsText = (text: string): boolean =>
  text.length <= ARGS_TEXT_CAP && /^[-\d\s,]*$/.test(text)

export async function encodeShareHash(payload: SharePayload): Promise<string> {
  const sourceBytes = new TextEncoder().encode(payload.source)
  let format = FORMAT_PLAIN
  let bytes: Uint8Array = sourceBytes
  if (hasCompressionStreams()) {
    format = FORMAT_DEFLATE
    bytes = await deflate(sourceBytes)
  }
  const args = payload.argsText.trim()
  const argsPart = args === '' ? '' : `&a=${encodeURIComponent(args).replace(/%20/g, '+')}`
  return `#${VERSION}.${format}.${base64urlEncode(bytes)}${argsPart}`
}

export async function decodeShareHash(hash: string): Promise<SharePayload | null> {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash
  if (raw === '') return null
  const [head, ...rest] = raw.split('&')
  const parts = head.split('.')
  if (parts.length !== 3 || parts[0] !== VERSION) return null
  const [, format, encoded] = parts

  const bytes = base64urlDecode(encoded)
  if (bytes === null) return null

  let sourceBytes: Uint8Array | null
  if (format === FORMAT_PLAIN) {
    sourceBytes = bytes.length <= SHARE_SOURCE_CAP ? bytes : null
  } else if (format === FORMAT_DEFLATE) {
    if (!hasCompressionStreams()) return null
    sourceBytes = await inflateCapped(bytes, SHARE_SOURCE_CAP)
  } else {
    return null
  }
  if (sourceBytes === null) return null

  let source: string
  try {
    source = new TextDecoder('utf-8', { fatal: true }).decode(sourceBytes)
  } catch {
    return null
  }

  let argsText = ''
  for (const part of rest) {
    if (!part.startsWith('a=')) continue
    let decoded: string
    try {
      decoded = decodeURIComponent(part.slice(2).replace(/\+/g, ' '))
    } catch {
      return null
    }
    if (!isValidArgsText(decoded)) return null
    argsText = decoded
  }
  return { source, argsText }
}
