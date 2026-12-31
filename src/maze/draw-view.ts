import { Tone, View } from './raycast'

const FONT_PX = 13
export const LINE_PX = 14
export const FONT = `${FONT_PX}px "IBM Plex Mono", monospace`

const COLOURS: Record<Tone, string> = {
  [Tone.none]: 'transparent',
  [Tone.floor]: '#5d5a53',
  [Tone.far]: '#6f6c65',
  [Tone.middle]: '#a3a097', // --muted
  [Tone.near]: '#dedad1', // --text-secondary
  [Tone.door]: '#e9b872', // --accent
}

/** Draws the characters a run of one colour at a time. */
export function drawView(ctx: CanvasRenderingContext2D, view: View, charWidth: number) {
  const { columns, rows, characters, tones } = view
  for (let row = 0; row < rows; row++) {
    const start = row * columns
    for (let from = 0; from < columns; ) {
      const tone = tones[start + from] as Tone
      let to = from
      let run = ''
      while (to < columns && tones[start + to] === tone) run += characters[start + to++]
      if (tone !== Tone.none) {
        ctx.fillStyle = COLOURS[tone]
        ctx.fillText(run, from * charWidth, row * LINE_PX)
      }
      from = to
    }
  }
}
