import { describe, it, expect } from 'vitest'
import { TUTORIAL_STEPS, TutorialTriggerKind } from './tutorial-script'

// Structural guards on the script data itself. The machine's own behaviour lives
// in tutorial-machine.test.ts; these check the script can't drift into a shape
// that strands the player on a beat they have no way to satisfy.

const byId = (id: string) => TUTORIAL_STEPS.find((s) => s.id === id)

describe('TUTORIAL_STEPS — act-triggered beats can be acted on', () => {
  // useNullSpace gates the ship grab on allowMoveOrder, so a steer-triggered beat
  // without it would freeze the tutorial with no way forward.
  it('the steering beat lets the player actually draw a course', () => {
    const steerBeats = TUTORIAL_STEPS.filter((s) => s.trigger === TutorialTriggerKind.steer)
    expect(steerBeats.length).toBeGreaterThan(0)
    for (const beat of steerBeats) {
      expect(beat.allowMoveOrder).toBe(true)
    }
  })

  // A frozen beat runs at dt 0, so a course drawn on it would never be flown —
  // the player would draw and see nothing happen.
  it('no beat both invites a course and freezes the world', () => {
    for (const beat of TUTORIAL_STEPS.filter((s) => s.allowMoveOrder)) {
      expect(beat.freeze).toBe(false)
    }
  })

  it('every click-triggered beat lets clicks reach the engine', () => {
    for (const beat of TUTORIAL_STEPS.filter((s) => s.trigger === TutorialTriggerKind.click)) {
      expect(beat.allowCast).toBe(true)
    }
  })

  // Steering is off by default so a stray drag can't skip a narration beat or
  // rack up engine heat before the player has been told what heat is.
  it('leaves steering off outside the beats that teach it', () => {
    const allowed = TUTORIAL_STEPS.filter((s) => s.allowMoveOrder)
    expect(allowed.length).toBeLessThan(TUTORIAL_STEPS.length)
    expect(byId('intro')?.allowMoveOrder).toBeUndefined()
  })
})

describe('TUTORIAL_STEPS — the mine beat', () => {
  // The beat waits on shipDamaged, and a held ship will never wander into a
  // hazard, so the mine has to be placed on the hull. That placement lives in
  // demo-wave.ts; this guards the flag pairing the two rely on.
  it('spawns its mine and waits for the hit, unfrozen so the blast resolves', () => {
    const mine = TUTORIAL_STEPS.find((s) => s.spawnsMine)
    expect(mine).toBeDefined()
    expect(mine?.trigger).toBe(TutorialTriggerKind.shipDamaged)
    expect(mine?.freeze).toBe(false)
  })

  it('parks shield regen on a later beat so the hit sticks until repaired', () => {
    const mineIndex = TUTORIAL_STEPS.findIndex((s) => s.spawnsMine)
    const parkIndex = TUTORIAL_STEPS.findIndex((s) => s.parksShieldRegen)
    expect(parkIndex).toBeGreaterThan(mineIndex)
  })
})

describe('TUTORIAL_STEPS — copy', () => {
  it('gives every beat both desktop and touch copy', () => {
    for (const step of TUTORIAL_STEPS) {
      expect(step.copyDesktop.length).toBeGreaterThan(0)
      expect(step.copyTouch.length).toBeGreaterThan(0)
    }
  })

  // The premise inverted in 2.0.0: the ship goes only where it is sent. Copy
  // claiming it flies itself would now be a lie.
  it('never tells the player the ship flies or steers itself', () => {
    for (const step of TUTORIAL_STEPS) {
      for (const copy of [step.copyDesktop, step.copyTouch]) {
        expect(copy).not.toMatch(/flies itself|can't steer|cannot steer|auto-?pilot/i)
      }
    }
  })
})
