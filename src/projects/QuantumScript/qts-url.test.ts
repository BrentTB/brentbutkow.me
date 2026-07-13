import { afterEach, describe, expect, it, vi } from 'vitest'
import * as fc from 'fast-check'
import { PRIME_CHECKER } from './engine/fixtures'
import { SHARE_SOURCE_CAP, decodeShareHash, encodeShareHash } from './qts-url'

afterEach(() => {
  vi.unstubAllGlobals()
})

const forcePlainFormat = () => {
  // Simulates Safari < 16.4: no CompressionStream — the codec falls back to base64 plain.
  vi.stubGlobal('CompressionStream', undefined)
  vi.stubGlobal('DecompressionStream', undefined)
}

describe('qts-url round-trip', () => {
  it('round-trips a real program with args (compressed format)', async () => {
    const hash = await encodeShareHash({ source: PRIME_CHECKER, argsText: '100003' })
    expect(hash.startsWith('#v1.d.')).toBe(true)
    expect(hash).toContain('&a=100003')
    expect(await decodeShareHash(hash)).toEqual({ source: PRIME_CHECKER, argsText: '100003' })
  })

  it('round-trips via the plain fallback when CompressionStream is unavailable', async () => {
    forcePlainFormat()
    const hash = await encodeShareHash({ source: PRIME_CHECKER, argsText: '97' })
    expect(hash.startsWith('#v1.p.')).toBe(true)
    expect(await decodeShareHash(hash)).toEqual({ source: PRIME_CHECKER, argsText: '97' })
  })

  it('property: any unicode source + args survive encode→decode byte-identical', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ maxLength: 400, unit: 'binary' }),
        fc.array(fc.integer(), { maxLength: 5 }),
        async (source, args) => {
          const argsText = args.join(' ')
          const decoded = await decodeShareHash(await encodeShareHash({ source, argsText }))
          expect(decoded).toEqual({ source, argsText })
        }
      ),
      { numRuns: 40 }
    )
  })
})

describe('qts-url hostile input', () => {
  const rejected = [
    '',
    '#',
    '#v2.d.abc',
    '#v1.x.abc',
    '#v1.d',
    '#v1.p.!!!not-base64!!!',
    '#v1.p.abc&a=<script>',
    '#v1.p.abc&a=1;drop',
  ]
  for (const hash of rejected) {
    it(`rejects ${JSON.stringify(hash)}`, async () => {
      expect(await decodeShareHash(hash)).toBeNull()
    })
  }

  it('rejects a plain payload over the size cap', async () => {
    forcePlainFormat()
    const hash = await encodeShareHash({ source: 'a'.repeat(SHARE_SOURCE_CAP + 1), argsText: '' })
    expect(await decodeShareHash(hash)).toBeNull()
  })

  it('rejects a compressed payload that inflates past the cap (zip bomb)', async () => {
    const hash = await encodeShareHash({ source: 'a'.repeat(SHARE_SOURCE_CAP * 4), argsText: '' })
    // Tiny on the wire (highly compressible), over the cap when inflated.
    expect(hash.length).toBeLessThan(1_000)
    expect(await decodeShareHash(hash)).toBeNull()
  })

  it('rejects invalid utf-8 payload bytes', async () => {
    // 0xff is never valid utf-8; ': base64url of [0xff].
    expect(await decodeShareHash('#v1.p._w')).toBeNull()
  })
})
