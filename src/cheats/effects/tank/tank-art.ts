import styles from './tank.module.scss'

const BODY = [
  String.raw`          _______`,
  String.raw`     ____/  ( )  \__`,
  String.raw`    |      * * *   _|==========[]`,
  String.raw`  ___\____________/____`,
  String.raw` /  []     --     []   \_`,
  '/________________________\\',
]
const WHEELS = 7
const TREAD_LINKS = 22

/** The wheels turning clockwise, since the tank drives right, with the track running under them. */
const GEAR = ['|', '/', '-', '\\'].map((spoke, index) => [
  `\\ ${`(${spoke})`.repeat(WHEELS)}  /`,
  ` \\${(index % 2 ? '-=' : '=-').repeat(TREAD_LINKS / 2)}/`,
])

const longest = (rows: string[]): number => Math.max(...rows.map((row) => row.length))
/** How much of the tank's width is on the ground. The rest is barrel. */
export const HULL_SHARE = longest(GEAR.flat()) / longest(BODY)

const TURN_MS = 340
const RUMBLE_MS = 170

/** Each row is only as wide as its drawing, so its backing hides text behind the tank and nothing else. */
function createRow(row: string): HTMLElement {
  const line = document.createElement('div')
  const drawing = row.trimStart()
  line.className = styles.row
  line.style.marginLeft = `${row.length - drawing.length}ch`
  line.textContent = drawing
  return line
}

function createGear(): HTMLElement {
  const gear = document.createElement('div')
  gear.className = styles.gear
  const frames = document.createElement('div')
  frames.append(...GEAR.flat().map(createRow))
  gear.append(frames)
  return gear
}

export function createTank(): HTMLElement {
  const tank = document.createElement('div')
  tank.className = styles.tank
  const body = document.createElement('div')
  body.className = styles.body
  body.append(...BODY.map(createRow))
  tank.append(body, createGear())
  return tank
}

/** Turns the wheels and shakes the body, for as long as the tank is around. */
export function startEngine(tank: HTMLElement): Animation[] {
  const [body, gear] = tank.children
  return [
    body.animate(
      [{ transform: 'translateY(0)' }, { transform: 'translateY(1.5px)' }, { transform: 'none' }],
      { duration: RUMBLE_MS, iterations: Infinity }
    ),
    gear.children[0].animate([{ transform: 'none' }, { transform: 'translateY(-100%)' }], {
      duration: TURN_MS,
      iterations: Infinity,
      easing: `steps(${GEAR.length})`,
    }),
  ]
}
