// The text card the home page answers with when it is fetched from a command line. The build writes it
// to a static file, and a user-agent rule in vercel.json serves that file in place of index.html.

import { contactPlatforms } from '../src/pages/ContactMe/data'
import { heroContent } from '../src/pages/Home/data'
import { TERMINAL_PROMPT } from '../src/data/terminal-prompt'
import { routesMeta, SITE_URL } from '../src/routes/routes.meta'
import { routePaths } from '../src/routes/routes.paths'

export const CURL_CARD_FILE = 'curl-card.txt'

/** Narrow enough, borders included, for a standard 80-column terminal. */
export const CARD_WIDTH = 64
const PADDING = 2
const INNER_WIDTH = CARD_WIDTH - 2 - PADDING * 2

const RESET = '\u001b[0m'
const GOLD = '\u001b[38;5;179m'
const BOLD = '\u001b[1m'
const DIM = '\u001b[2m'

type Part = { text: string; style?: string }

/** Splits text into lines of at most `width` characters, breaking between words. */
export function wrap(text: string, width: number): string[] {
  const lines: string[] = []
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1]
    if (last !== undefined && last.length + 1 + word.length <= width) {
      lines[lines.length - 1] = `${last} ${word}`
    } else {
      lines.push(word)
    }
  }
  return lines
}

const paint = ({ text, style }: Part) => (style ? `${style}${text}${RESET}` : text)

// Colour codes take up no columns, so the padding is worked out from the plain text.
function row(...parts: Part[]): string {
  const length = parts.reduce((total, { text }) => total + text.length, 0)
  const edge = paint({ text: '│', style: DIM })
  const side = ' '.repeat(PADDING)
  const fill = ' '.repeat(Math.max(0, INNER_WIDTH - length))
  return `${edge}${side}${parts.map(paint).join('')}${fill}${side}${edge}`
}

const command = (text: string) => row({ text: TERMINAL_PROMPT, style: GOLD }, { text: ` ${text}` })

const border = (left: string, right: string) =>
  paint({ text: `${left}${'─'.repeat(CARD_WIDTH - 2)}${right}`, style: DIM })

export function renderCurlCard(): string {
  const labelWidth = Math.max(...contactPlatforms.map(({ platform }) => platform.length)) + 2
  const lines = [
    '',
    border('╭', '╮'),
    row(),
    command('whoami'),
    row({ text: heroContent.title, style: BOLD }),
    ...wrap(routesMeta[routePaths.home].description, INNER_WIDTH).map((text) => row({ text })),
    row(),
    command('cat contact'),
    ...contactPlatforms.map(({ platform, url }) =>
      row(
        { text: platform.padEnd(labelWidth), style: DIM },
        { text: url.replace(/^(mailto:|https:\/\/)/, '') }
      )
    ),
    row(),
    command(`open ${SITE_URL}`),
    row({ text: "It looks better in a browser. There's a terminal, too." }),
    row(),
    border('╰', '╯'),
    '',
  ]
  return `${lines.join('\n')}\n`
}
