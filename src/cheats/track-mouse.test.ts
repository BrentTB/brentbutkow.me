import { afterEach, describe, expect, it } from 'vitest'
import { Point, trackMouse } from './track-mouse'

const mouse: { current: Point | null } = { current: null }
let stop = () => {}

function send(type: string, x: number, y: number, pointerType = 'mouse') {
  const event = new MouseEvent(type, { clientX: x, clientY: y })
  Object.defineProperty(event, 'pointerType', { value: pointerType })
  window.dispatchEvent(event)
}

describe('trackMouse', () => {
  afterEach(() => {
    stop()
    mouse.current = null
  })

  it.each(['pointermove', 'pointerover'])('finds the mouse from a %s', (type) => {
    stop = trackMouse(mouse)
    send(type, 30, 40)
    expect(mouse.current).toEqual({ x: 30, y: 40 })
  })

  it('ignores touch', () => {
    stop = trackMouse(mouse)
    send('pointermove', 30, 40, 'touch')
    expect(mouse.current).toBeNull()
  })

  it('forgets the mouse once it leaves the page', () => {
    stop = trackMouse(mouse)
    send('pointermove', 30, 40)
    document.documentElement.dispatchEvent(new Event('pointerleave'))
    expect(mouse.current).toBeNull()
  })

  it('stops when told to', () => {
    trackMouse(mouse)()
    send('pointermove', 30, 40)
    expect(mouse.current).toBeNull()
  })
})
