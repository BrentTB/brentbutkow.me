import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { Killable } from './Killable'
import { isAlive, killProcess, listProcesses, ProcessName, restartProcesses } from './processes'

afterEach(() => {
  cleanup()
  act(restartProcesses)
})

it('takes its children off the page when their process is killed', () => {
  render(
    <>
      <Killable process={ProcessName.navbar}>navbar</Killable>
      <Killable process={ProcessName.footer}>footer</Killable>
    </>
  )
  act(() => killProcess(ProcessName.navbar))
  expect(screen.queryByText(/navbar/)).toBeNull()
  expect(screen.getByText(/footer/)).toBeTruthy()
  expect(listProcesses(true).map(({ name }) => name)).not.toContain(ProcessName.navbar)
})

it('tells the stylesheet what was killed', () => {
  killProcess(ProcessName.filmGrain)
  killProcess(ProcessName.glow)
  const { documentElement } = document
  expect(documentElement.matches(`[data-killed~='${ProcessName.filmGrain}']`)).toBe(true)
  expect(documentElement.matches(`[data-killed~='${ProcessName.glow}']`)).toBe(true)
  restartProcesses()
  expect(isAlive(ProcessName.glow)).toBe(true)
  expect(documentElement.hasAttribute('data-killed')).toBe(false)
})
