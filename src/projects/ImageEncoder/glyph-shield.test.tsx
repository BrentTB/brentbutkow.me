import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SHIELD_ATTRIBUTE } from '../../components/effects/GlyphField/read-shield-boxes'
import { PasswordInput } from './components/PasswordInput/PasswordInput'
import { EncodingDemo } from './components/EncodingDemo/EncodingDemo'
import { EncodePanel } from './components/EncodePanel/EncodePanel'

// The message box only shows once a cover image is loaded, so pretend one is.
vi.mock('./useEncoder', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./useEncoder')>()
  return {
    ...actual,
    useEncoder: () => ({
      ...actual.useEncoder(),
      source: { previewUrl: 'blob:cover', width: 64, height: 64 },
    }),
  }
})

afterEach(cleanup)

// Typed text and placeholders aren't text nodes, so the glyph field only dims behind marked fields.
const isShielded = (field: Element | null) => field?.hasAttribute(SHIELD_ATTRIBUTE)

describe('ImageEncoder text fields — glyph shield', () => {
  it('marks the secret key input', () => {
    const { container } = render(<PasswordInput value="" onChange={() => {}} />)
    expect(isShielded(container.querySelector('input'))).toBe(true)
  })

  it('marks the message box', () => {
    const { container } = render(<EncodePanel />)
    expect(isShielded(container.querySelector('textarea'))).toBe(true)
  })

  it('marks the demo code input', () => {
    const { container } = render(<EncodingDemo />)
    expect(isShielded(container.querySelector('#demo-message'))).toBe(true)
  })
})
