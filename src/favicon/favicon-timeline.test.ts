import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { routePaths } from '../routes/routes.paths'
import { routesMeta } from '../routes/routes.meta'
import { funStuffSubRoutes } from '../pages/FunStuff/data'
import {
  CHROME_MIN_FRAME_MS,
  compile,
  FIREFOX_ICON_DELAY_MS,
  FPS,
  HOME_TAB_ICON,
  IDLE_ANIMATIONS,
  idleSteps,
  navigateSteps,
  returnSteps,
  TAB_ICON_SLOTS,
  tabIconFor,
  ZZZ_FRAME_MS,
  zzzFrame,
  zzzWave,
  type Frame,
} from './favicon-timeline'

const texts = (frames: { frame: Frame }[]) => frames.map(({ frame }) => frame.text)

/** Every row of a frame fits the icon: at most three slots, and at most three rows for a grid. */
const fits = (text: string) => {
  const rows = text.split('\n')
  return rows.length <= TAB_ICON_SLOTS && rows.every((row) => row.length <= TAB_ICON_SLOTS)
}

describe('tabIconFor', () => {
  it('gives every route a path that fits the icon', () => {
    for (const [path, meta] of Object.entries(routesMeta)) {
      expect(meta.tabIcon.length, path).toBeGreaterThan(0)
      expect(meta.tabIcon.length, path).toBeLessThanOrEqual(TAB_ICON_SLOTS)
    }
  })

  it('maps pages, dynamic pages and unknown URLs to their route', () => {
    const gulagSort = `${routePaths.funStuff}${funStuffSubRoutes.gulagSort}`
    expect(tabIconFor(routePaths.home)).toBe(HOME_TAB_ICON)
    expect(tabIconFor(gulagSort)).toBe(routesMeta[gulagSort].tabIcon)
    expect(tabIconFor(`${routePaths.recallRadar}/fda/F-123`)).toBe(
      routesMeta[`${routePaths.recallRadar}/:source/:recallNumber`].tabIcon
    )
    expect(tabIconFor('/no/such/page')).toBe(routesMeta[routePaths.notFound].tabIcon)
  })
})

describe('compile', () => {
  it('deletes the whole path down to an empty frame before typing the next one', () => {
    const { keyframes, end } = compile(navigateSteps('~gs'), '~bb')
    expect(texts(keyframes)).toEqual(['~b', '~', '', '~', '~g', '~gs'])
    expect(end).toBe('~gs')
  })

  it('shows the cursor on every typed frame except a full row, where it would be clipped', () => {
    const { keyframes } = compile(navigateSteps('~gs'), '~bb')
    expect(keyframes.map(({ frame }) => frame.cursor)).toEqual([
      true,
      true,
      true,
      true,
      true,
      false,
    ])
    const short = compile(navigateSteps(':('), '')
    expect(short.keyframes.at(-1)?.frame.cursor).toBe(true)
  })

  it('holds each typed frame long enough for Firefox to show it', () => {
    const { keyframes } = compile(navigateSteps('~gs'), '~bb')
    for (const { ms } of keyframes) expect(ms).toBeGreaterThan(FIREFOX_ICON_DELAY_MS)
  })

  it('runs the glitch for two seconds and lets it settle on the clean text', () => {
    const { keyframes, end } = compile(idleSteps('glitch', '~bb'), '~bb')
    const glitchFrames = keyframes.filter(({ frame }) => frame.glitch)
    const total = keyframes.reduce((sum, { ms }) => sum + ms, 0)
    expect(total).toBe(2000)
    expect(keyframes.every(({ ms }) => Number.isInteger(ms))).toBe(true)
    expect(glitchFrames.length).toBeGreaterThan(FPS)
    expect(keyframes.at(-1)?.frame.glitch).toBeUndefined()
    expect(end).toBe('~bb')
  })

  it.each(IDLE_ANIMATIONS)('%s fits the icon and ends back on the page path', (animation) => {
    const { keyframes, end } = compile(idleSteps(animation, '~gs'), '~gs')
    expect(keyframes.every(({ frame }) => fits(frame.text))).toBe(true)
    expect(keyframes.at(-1)?.frame.text).toBe('~gs')
    expect(end).toBe('~gs')
  })

  it.each(IDLE_ANIMATIONS)('%s holds every frame for the Chrome minimum', (animation) => {
    const { keyframes } = compile(idleSteps(animation, '~gs'), '~gs', CHROME_MIN_FRAME_MS)
    for (const { ms } of keyframes) expect(ms).toBeGreaterThanOrEqual(CHROME_MIN_FRAME_MS)
  })

  it('holds typed frames for the Chrome minimum', () => {
    const { keyframes } = compile(navigateSteps('~gs'), '~bb', CHROME_MIN_FRAME_MS)
    expect(texts(keyframes)).toEqual(['~b', '~', '', '~', '~g', '~gs'])
    for (const { ms } of keyframes) expect(ms).toBe(CHROME_MIN_FRAME_MS)
  })

  it('keeps the glitch at two seconds under the Chrome minimum, with fewer frames', () => {
    const { keyframes } = compile(idleSteps('glitch', '~bb'), '~bb', CHROME_MIN_FRAME_MS)
    expect(keyframes.reduce((sum, { ms }) => sum + ms, 0)).toBe(2000)
    expect(keyframes.filter(({ frame }) => frame.glitch).length).toBeGreaterThan(1)
    expect(keyframes.at(-1)?.frame.glitch).toBeUndefined()
  })

  it('types the path back in after the tab returns', () => {
    const { keyframes } = compile(returnSteps('~ex'), 'zz ')
    expect(texts(keyframes).slice(-3)).toEqual(['~', '~e', '~ex'])
  })
})

describe('zzz', () => {
  it('with three heights, wraps the 9-frame wave it was designed from into a 7-frame loop', () => {
    expect(zzzWave(3)).toEqual(['021', '102', '210', '121', '012', '101', '210'])
  })

  it('with four heights, is the approved 10-frame loop, a new z entering as the last one leaves', () => {
    expect(zzzWave(4)).toEqual([
      '032',
      '103',
      '210',
      '321',
      '232',
      '123',
      '012',
      '101',
      '210',
      '321',
    ])
  })

  it('shows one frame per second, looping, with three z’s in every frame', () => {
    const loop = zzzWave(4).length
    expect(zzzFrame(0)).toEqual(zzzFrame(loop * ZZZ_FRAME_MS))
    for (let f = 0; f < loop; f++) {
      expect(zzzFrame(f * ZZZ_FRAME_MS).text).toBe('z'.repeat(TAB_ICON_SLOTS))
    }
    // Frame 4 is '321': the left z at the bottom, the right z near the top.
    const [left, , right] = zzzFrame(3 * ZZZ_FRAME_MS).yoffs ?? []
    expect(left).toBeGreaterThan(right)
  })
})

describe('static icon files', () => {
  it('are generated from the home page path', () => {
    const script = readFileSync('scripts/generate-favicons.mjs', 'utf8')
    expect(script).toContain(`const FRAME = { text: '${HOME_TAB_ICON}' }`)
  })
})
