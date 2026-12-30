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

it('brings everything back on a restart', () => {
  killProcess(ProcessName.footer)
  expect(isAlive(ProcessName.footer)).toBe(false)
  restartProcesses()
  expect(isAlive(ProcessName.footer)).toBe(true)
})

it('lists only what the mode has on the page', () => {
  const names = (isFunMode: boolean) => listProcesses(isFunMode).map(({ name }) => name)
  expect(names(false)).not.toContain(ProcessName.dadJokes)
  expect(names(true)).toContain(ProcessName.dadJokes)
})
