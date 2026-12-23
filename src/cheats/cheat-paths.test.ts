import { describe, expect, it } from 'vitest'
import { browsableRoutePaths } from '../routes/routes.meta'
import { cheatsWorkAt } from './cheat-paths'

describe('cheatsWorkAt', () => {
  it('is every page but Null Space', () => {
    const off = browsableRoutePaths.filter((path) => !cheatsWorkAt(path))
    expect(off.length).toBeGreaterThan(0)
    expect(off.every((path) => path.includes('/null-space'))).toBe(true)
  })
})
