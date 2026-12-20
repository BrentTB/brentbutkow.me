import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Pills } from './Pills'

afterEach(cleanup)

const Size = { small: 'small', large: 'large' } as const
type Size = (typeof Size)[keyof typeof Size]
const OPTIONS: readonly Size[] = [Size.small, Size.large]
const LABELS: Record<Size, string> = { [Size.small]: '6×6', [Size.large]: '10×10' }

describe('Pills', () => {
  it('selects on click and reports only a real change', () => {
    const onChange = vi.fn()
    render(
      <Pills
        label="Board"
        options={OPTIONS}
        value={Size.small}
        labels={LABELS}
        onChange={onChange}
      />
    )
    fireEvent.click(screen.getByRole('radio', { name: '6×6' }))
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('radio', { name: '10×10' }))
    expect(onChange).toHaveBeenCalledWith(Size.large)
  })

  it('moves with the arrow keys', () => {
    const onChange = vi.fn()
    render(
      <Pills
        label="Board"
        options={OPTIONS}
        value={Size.small}
        labels={LABELS}
        onChange={onChange}
      />
    )
    fireEvent.keyDown(screen.getByRole('radio', { name: '6×6' }), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenCalledWith(Size.large)
  })

  it('locks a disabled option and says why', () => {
    const onChange = vi.fn()
    render(
      <Pills
        label="Board"
        options={OPTIONS}
        value={Size.small}
        labels={LABELS}
        onChange={onChange}
        isDisabled={(option) => option === Size.large}
        disabledTitle="Leave the room first"
      />
    )
    const locked = screen.getByRole('radio', { name: '10×10' })
    expect(locked).toHaveProperty('disabled', true)
    expect(locked.getAttribute('title')).toBe('Leave the room first')
    fireEvent.keyDown(screen.getByRole('radio', { name: '6×6' }), { key: 'ArrowRight' })
    expect(onChange).not.toHaveBeenCalled()
  })
})
