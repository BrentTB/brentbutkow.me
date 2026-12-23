import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { animate, restoreLayout, showPage, stubLayout } from '../render-cheat-hook'
import { createLayer, playOver } from './overlay'

const TOTAL = 1000

describe('playOver', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    stubLayout()
  })
  afterEach(() => {
    vi.useRealTimers()
    restoreLayout()
  })

  const start = () => {
    const page = showPage('<p>hi</p>')
    const layer = createLayer()
    document.body.append(layer)
    return { layer, stop: playOver(layer, [...page.children], [], TOTAL) }
  }

  it('takes the layer away when its time is up', () => {
    const { layer } = start()
    vi.advanceTimersByTime(TOTAL - 1)
    expect(layer.isConnected).toBe(true)
    vi.advanceTimersByTime(1)
    expect(layer.isConnected).toBe(false)
  })

  it('keeps the layer while animations are late to start', () => {
    animate.mockImplementation(() => ({ cancel: vi.fn(), onfinish: null }))
    const { layer } = start()
    vi.advanceTimersByTime(TOTAL * 2)
    expect(layer.isConnected).toBe(true)
    const life = animate.mock.results[animate.mock.contexts.indexOf(layer)].value
    life.onfinish?.()
    expect(layer.isConnected).toBe(false)
  })

  it('brings the page straight back when stopped', () => {
    const { layer, stop } = start()
    stop()
    expect(layer.isConnected).toBe(false)
    expect(animate.mock.results.every(({ value }) => value.cancel.mock.calls.length > 0)).toBe(true)
  })
})
