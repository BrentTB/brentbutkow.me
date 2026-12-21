import { describe, expect, it } from 'vitest'
import { education } from '../pages/Education/data'
import { experience } from '../pages/Experience/data'
import { funStuff } from '../pages/FunStuff/data'
import { games } from '../pages/FunStuff/subpages/Games/data'
import { projects } from '../pages/Projects/data'

const notes = [
  ...experience.flatMap((job) => [
    job.funNote,
    ...(job.experienceProjects ?? []).map((project) => project.funNote),
  ]),
  ...education.map((school) => school.funNote),
  ...projects.map((project) => project.funNote),
  ...funStuff.map((item) => item.funNote),
  ...games.map((game) => game.funNote),
].filter((note): note is string => note !== undefined)

describe('Fun notes', () => {
  it('all end the same way, with a full stop, question mark or exclamation mark', () => {
    expect(notes.length).toBeGreaterThan(0)
    expect(notes.filter((note) => !/[.?!]$/.test(note.trim()))).toEqual([])
  })
})
