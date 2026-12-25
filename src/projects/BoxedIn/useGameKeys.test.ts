import { fireEvent, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useGameKeys } from './useGameKeys'

const setUp = () => {
  const keys = { onTurn: vi.fn(), onFlip: vi.fn(), onEscape: vi.fn() }
  return { keys, ...renderHook(() => useGameKeys(keys)) }
}

afterEach(() => document.body.replaceChildren())

describe('useGameKeys', () => {
  it('hears R, F and Esc anywhere, until it is gone', () => {
    const { keys, unmount } = setUp()
    fireEvent.keyDown(document.body, { key: 'R' })
    fireEvent.keyDown(document.body, { key: 'f' })
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(keys.onTurn).toHaveBeenCalledOnce()
    expect(keys.onFlip).toHaveBeenCalledOnce()
    expect(keys.onEscape).toHaveBeenCalledOnce()
    unmount()
    fireEvent.keyDown(document.body, { key: 'r' })
    expect(keys.onTurn).toHaveBeenCalledOnce()
  })

  it('leaves browser shortcuts, typing and the settings sheet alone', () => {
    const { keys } = setUp()
    fireEvent.keyDown(document.body, { key: 'r', metaKey: true })
    for (const tag of ['input', 'dialog']) {
      const element = document.body.appendChild(document.createElement(tag))
      fireEvent.keyDown(element, { key: 'r' })
      fireEvent.keyDown(element, { key: 'Escape' })
    }
    expect(keys.onTurn).not.toHaveBeenCalled()
    expect(keys.onEscape).not.toHaveBeenCalled()
  })
})
