import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ContactForm } from './ContactForm'
import { FunModeProvider } from '../../../contexts/FunModeProvider'
import { FUN_MODE_CLASS } from '../../../modes/fun-mode'
import { contactFormCopy, contactFormCopyFun } from '../data'

const okRes = { ok: true, status: 200, json: async () => ({ status: 'ok' }) } as Response

describe('ContactForm', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('submits a typed message and shows a success note', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => okRes)
    )
    render(<ContactForm />, { wrapper: FunModeProvider })

    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Hi Brent' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))

    await waitFor(() => expect(screen.getByText('Thanks, your message was sent.')).toBeTruthy())
  })

  it('disables submit until a message is entered', () => {
    render(<ContactForm />, { wrapper: FunModeProvider })
    const button = screen.getByRole('button', { name: 'Send message' })
    expect(button.hasAttribute('disabled')).toBe(true)
  })

  it('swaps to the Fun copy in Fun mode and back to the plain copy otherwise', () => {
    localStorage.setItem(FUN_MODE_CLASS, 'true')
    render(<ContactForm />, { wrapper: FunModeProvider })
    expect(screen.getByRole('heading', { name: contactFormCopyFun.heading })).toBeTruthy()
    expect(screen.getByPlaceholderText(contactFormCopyFun.messagePlaceholder ?? '')).toBeTruthy()
    cleanup()

    localStorage.clear()
    render(<ContactForm />, { wrapper: FunModeProvider })
    expect(screen.getByRole('heading', { name: contactFormCopy.heading })).toBeTruthy()
  })
})
