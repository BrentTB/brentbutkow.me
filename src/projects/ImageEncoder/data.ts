import { Base } from './image-encoder.types'

export const DEFAULT_BASE: Base = Base.binary
export const ENCODED_FILENAME = 'encoded.png'
// Used when a revealed file carries no name, so its Download button still works.
export const DECODED_FILE_FALLBACK = 'decoded.bin'

// AES-GCM appends a 16-byte authentication tag, so an encrypted payload is a
// little larger than the text — the capacity readout accounts for it.
export const AES_GCM_TAG_BYTES = 16

export interface BaseOption {
  value: Base
  label: string
  blurb: string
}

// Higher base = more room per channel, but bigger nudges to each pixel.
export const baseOptions: BaseOption[] = [
  {
    value: Base.binary,
    label: 'Binary',
    blurb: '1 bit per channel. The gentlest nudge, near impossible to spot.',
  },
  {
    value: Base.ternary,
    label: 'Ternary',
    blurb: 'About 1.5 bits per channel. More room, a little more change.',
  },
  {
    value: Base.quaternary,
    label: 'Quaternary',
    blurb: '2 bits per channel. The most room, and the most visible change.',
  },
]

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KB`
}

export const copy = {
  tagline:
    'Hide a secret message or file inside an image by nudging its colours. Drop in a photo, add your text or a file, and download a picture that looks the same but carries the original content. Everything stays in your browser.',
  taglineFun:
    "Stash a message or a whole file inside an image - it shifts the colours just enough that nothing looks off, but it's all still sitting there in the pixels. Everything runs in your browser.",
  privacy: 'Your images, messages, and files never leave your device.',
}
