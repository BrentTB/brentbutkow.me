import { describe, expect, it } from 'vitest'
import { browsableRoutePaths } from '../routes/routes.meta'
import { doors, FLOOR, map, Player, START, WALL } from './data'
import { castRay, createView, doorAhead, look, Tone, walk } from './raycast'

const cell = (x: number, y: number) => map[Math.floor(y)][Math.floor(x)]

/** The first square of floor beside a door, looking at it. */
function inFrontOf(letter: string): Player {
  const y = map.findIndex((row) => row.includes(letter))
  const x = map[y].indexOf(letter)
  const [dx, dy] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].find(([dx, dy]) => map[y + dy]?.[x + dx] === FLOOR)!
  return { x: x + dx + 0.5, y: y + dy + 0.5, angle: Math.atan2(-dy, -dx) }
}

describe('the map', () => {
  it('is a closed box of walls and doors', () => {
    const width = map[0].length
    expect(map.every((row) => row.length === width)).toBe(true)
    const edge = [
      ...map[0],
      ...map[map.length - 1],
      ...map.flatMap((row) => [row[0], row[width - 1]]),
    ]
    expect(edge).not.toContain(FLOOR)
  })

  it('has a way from the start to every door, and every door is a page', () => {
    const seen = new Set<string>()
    const found = new Set<string>()
    const queue = [[Math.floor(START.x), Math.floor(START.y)]]
    while (queue.length > 0) {
      const [x, y] = queue.pop()!
      const key = `${x},${y}`
      if (seen.has(key)) continue
      seen.add(key)
      const square = map[y][x]
      if (square === FLOOR) queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
      else if (square !== WALL) found.add(square)
    }
    expect([...found].sort()).toEqual(Object.keys(doors).sort())
    for (const { path } of Object.values(doors)) expect(browsableRoutePaths).toContain(path)
  })
})

describe('walk', () => {
  it('goes the way the player faces, and sideways', () => {
    const ahead = walk(START, 0.5, 0, 0)
    expect(ahead).toEqual({ ...START, x: START.x + 0.5 })
    expect(walk({ ...START, angle: Math.PI }, 0.5, 0, 0).x).toBeCloseTo(START.x - 0.5)
    const door = inFrontOf('E')
    expect(walk({ ...door, angle: 0 }, 0, 0.5, 0).y).toBeCloseTo(door.y + 0.5)
  })

  it('never ends up in a wall or a door', () => {
    let player = START
    for (let i = 0; i < 4000; i++) {
      player = walk(player, 0.1, i % 7 ? 0 : 0.08, i % 40 ? 0 : 1.1)
      expect(cell(player.x, player.y)).toBe(FLOOR)
    }
  })
})

describe('castRay', () => {
  it('measures the distance to the wall it hits', () => {
    const { distance, cell } = castRay({ x: 1.5, y: 1.5, angle: 0 }, Math.PI)
    expect(distance).toBeCloseTo(0.5)
    expect(cell).toBe(WALL)
  })
})

describe('doorAhead', () => {
  it.each(Object.keys(doors))('finds door %s from the square in front of it', (letter) => {
    const player = inFrontOf(letter)
    expect(doorAhead(player)).toBe(doors[letter])
    expect(doorAhead({ ...player, angle: player.angle + Math.PI })).toBeNull()
  })

  it('finds none at the start', () => {
    expect(doorAhead(START)).toBeNull()
  })
})

describe('look', () => {
  const see = (player: Player) => {
    const view = createView(120, 40)
    look(player, view, 0.55)
    return view
  }
  // Up close a door is wider than the view, so only the middle of its name shows.
  it.each(Object.keys(doors))('writes the name on door %s the right way round', (letter) => {
    const { characters, tones, columns } = see(inFrontOf(letter))
    const rows: string[] = []
    characters.forEach((character, at) => {
      const row = Math.floor(at / columns)
      if (tones[at] === Tone.door && !' #'.includes(character)) {
        rows[row] = (rows[row] ?? '') + character
      }
    })
    const written = Object.values(rows).find((text) => /[^o]/.test(text)) ?? ''
    expect(written.length).toBeGreaterThan(3)
    expect(doors[letter].label).toContain(written)
  })

  it('has walls above the floor, and no doors at the start', () => {
    const { tones } = see(START)
    expect(tones).toContain(Tone.floor)
    expect(tones).toContain(Tone.near)
    expect(tones).not.toContain(Tone.door)
  })

  it('leaves nothing of the last view behind', () => {
    const view = createView(120, 40)
    look(inFrontOf('E'), view, 0.55)
    look(START, view, 0.55)
    expect(view).toEqual(see(START))
  })
})
