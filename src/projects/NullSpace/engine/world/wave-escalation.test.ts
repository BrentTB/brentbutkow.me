import { describe, it, expect } from 'vitest'
import { secondsUntilSpeedUp, SPEEDUP_WARNING_LEAD, waveSpeedEscalation } from './wave-escalation'
import { DODGE, ENEMY_STATS, WAVE_ESCALATION } from '../../data'

describe('waveSpeedEscalation', () => {
  it('is flat (1.0) through the grace period', () => {
    expect(waveSpeedEscalation(0)).toBe(1)
    expect(waveSpeedEscalation(WAVE_ESCALATION.gracePeriod)).toBe(1)
  })

  it('jumps by initialStep the instant the grace period ends', () => {
    expect(waveSpeedEscalation(WAVE_ESCALATION.gracePeriod)).toBe(1)
    expect(waveSpeedEscalation(WAVE_ESCALATION.gracePeriod + 0.001)).toBeCloseTo(
      1 + WAVE_ESCALATION.initialStep,
      2
    )
  })

  it('ramps up linearly on top of the initial step after the grace period', () => {
    const after = waveSpeedEscalation(WAVE_ESCALATION.gracePeriod + 10)
    expect(after).toBeGreaterThan(1)
    expect(after).toBeCloseTo(1 + WAVE_ESCALATION.initialStep + 10 * WAVE_ESCALATION.rampPerSec, 5)
  })

  it('caps at maxMult and never exceeds it', () => {
    expect(waveSpeedEscalation(100000)).toBe(WAVE_ESCALATION.maxMult)
  })

  it('gives boss waves a longer grace before ramping', () => {
    // Boss waves are long fights — past the normal grace, a boss wave is still
    // flat while a regular wave has already started speeding up.
    const elapsed = WAVE_ESCALATION.gracePeriod + 10
    expect(waveSpeedEscalation(elapsed, false)).toBeGreaterThan(1)
    expect(waveSpeedEscalation(elapsed, true)).toBe(1)
    expect(waveSpeedEscalation(WAVE_ESCALATION.bossGracePeriod, true)).toBe(1)
    expect(waveSpeedEscalation(WAVE_ESCALATION.bossGracePeriod + 10, true)).toBeGreaterThan(1)
  })

  it('keeps escalated enemies below an evasive kick, so the player can always break away', () => {
    // A course is flown at the variant's cruise, which a drone escalated to the
    // cap can outrun — that is the point of escalation, it punishes stalling.
    // What must stay true is that the escape tool still beats it.
    expect(ENEMY_STATS.drone.speed * WAVE_ESCALATION.maxMult).toBeLessThan(DODGE.burstSpeed)
  })
})

describe('secondsUntilSpeedUp', () => {
  const grace = WAVE_ESCALATION.gracePeriod

  it('is null until the final warning window opens', () => {
    expect(secondsUntilSpeedUp(0)).toBeNull()
    expect(secondsUntilSpeedUp(grace - SPEEDUP_WARNING_LEAD - 1)).toBeNull()
  })

  it('counts down through the lead seconds before the speed-up', () => {
    expect(secondsUntilSpeedUp(grace - SPEEDUP_WARNING_LEAD)).toBeCloseTo(SPEEDUP_WARNING_LEAD, 5)
    expect(secondsUntilSpeedUp(grace - 3)).toBeCloseTo(3, 5)
  })

  it('returns null once the speed-up begins — 0 lines up with the ramp start', () => {
    expect(secondsUntilSpeedUp(grace)).toBeNull()
    expect(secondsUntilSpeedUp(grace + 5)).toBeNull()
    expect(waveSpeedEscalation(grace + 0.001)).toBeGreaterThan(1)
  })

  it('uses the longer boss grace for the boss countdown', () => {
    expect(secondsUntilSpeedUp(WAVE_ESCALATION.bossGracePeriod - 3, true)).toBeCloseTo(3, 5)
    expect(secondsUntilSpeedUp(grace - 3, true)).toBeNull()
  })
})
