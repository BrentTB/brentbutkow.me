import { act, renderHook } from '@testing-library/react'
import { expect, it } from 'vitest'
import { createToggleStore } from './toggle-store'

it('tells every component when it is started and stopped', () => {
  const store = createToggleStore()
  const { result } = renderHook(() => store.useIsOn())
  expect(result.current).toBe(false)
  act(store.start)
  expect([result.current, store.isOn()]).toEqual([true, true])
  act(store.stop)
  expect([result.current, store.isOn()]).toEqual([false, false])
})

it('keeps stores apart', () => {
  const [one, other] = [createToggleStore(), createToggleStore()]
  one.start()
  expect(other.isOn()).toBe(false)
})
