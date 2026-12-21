import { ContactPlatform } from '../../data/data.types'

export const contactPlatforms: ContactPlatform[] = [
  {
    platform: 'Email',
    shownName: 'brent@butkow.com',
    url: 'mailto:brent@butkow.com',
    logoPath: '/logos/email-no-bg.png',
  },
  {
    platform: 'LinkedIn',
    shownName: 'brent butkow',
    url: 'https://za.linkedin.com/in/brent-butkow',
    logoPath: '/logos/linkedin-no-bg.png',
  },
  {
    platform: 'GitHub',
    shownName: '@BrentTB',
    url: 'https://github.com/BrentTB',
    logoPath: '/logos/github-no-bg.svg',
  },
]

type ContactFormCopy = {
  heading: string
  messagePlaceholder?: string
  send: string
  sending: string
  sent: string
  failed: string
}

export const contactFormCopy: ContactFormCopy = {
  heading: 'Send a message',
  send: 'Send message',
  sending: 'Sending…',
  sent: 'Thanks, your message was sent.',
  failed: 'Something went wrong. Please try again.',
}

export const contactFormCopyFun: ContactFormCopy = {
  heading: 'Say hi',
  messagePlaceholder: 'Job offers, bug reports and biltong recommendations are all welcome',
  send: 'Send it',
  sending: 'Sending…',
  sent: "Got it. I'll reply once I've finished pretending to be busy.",
  failed: "That didn't send. Give it another go.",
}
