import { describe, expect, it } from 'vitest'
import { Pace, ladder } from './pace'

const PHONE = ladder(1.5)
const start = PHONE.findIndex((s) => s.sharp <= 1.2)
/** Plays on a pretend phone. `cost` is seconds of drawing at sharpness 1; the screen shows frames at most `cap` a second, on its own beat. */
function play(cost: (t: number) => number, { level = start, cap = 60, seconds = 60, fixed = 0.003 } = {}) {
  const pace = new Pace(PHONE, level)
  const changes: { t: number; level: number }[] = []
  let [t, debt] = [0, 0]
  while (t < seconds) {
    const { sharp, shadows } = pace.step
    debt += (fixed + cost(t) * sharp * sharp * (shadows ? 1 : 0.85)) * cap
    const beats = Math.max(1, Math.floor(debt + 1e-6))
    debt = Math.max(0, debt - beats)
    t += beats / cap
    if (pace.frame(beats / cap)) changes.push({ t, level: pace.level })
  }
  return { pace, changes }
}

describe('automatic graphics', () => {
  it('offers rungs from best to lightest, and gives up shadows only near the end', () => {
    expect(PHONE.map((s) => s.sharp)).toEqual([1.5, 1.2, 1, 0.85, 0.7, 0.7, 0.55])
    expect(PHONE.findIndex((s) => !s.shadows)).toBe(5)
    expect(ladder(1).map((s) => s.sharp)).toEqual([1, 0.85, 0.7, 0.7, 0.55])
  })

  it('gets sharper on a fast phone, then stays put', () => {
    const { pace, changes } = play(() => 0.004)
    expect(pace.level).toBe(0)
    expect(changes).toHaveLength(1)
  })

  it('fixes a slow phone within a few seconds', () => {
    const { pace, changes } = play(() => 0.02)
    expect(pace.target).toBe(60)
    expect(0.003 + 0.02 * pace.step.sharp ** 2).toBeLessThan(1 / 55)
    expect(changes.at(-1)!.t).toBeLessThan(8)
  })

  it('does not put up with 28 to 45 frames a second, as the old version did', () => {
    const { pace } = play(() => 0.05)
    expect(pace.step.shadows).toBe(false)
  })

  it('never swings back and forth', () => {
    for (let cost = 0.002; cost < 0.12; cost += 0.002) expect(play(() => cost, { seconds: 180 }).changes.length, String(cost)).toBeLessThanOrEqual(6)
  })

  it('stays lower after one busy moment proves a rung too heavy', () => {
    const { changes } = play((t) => (t > 30 && t < 36 ? 0.02 : 0.006), { seconds: 200 })
    const drop = changes.findIndex((c, i) => i > 0 && c.level > changes[i - 1].level)
    expect(changes.slice(drop + 1).every((c, i, all) => !i || c.level >= all[i - 1].level)).toBe(true)
  })

  it('keeps the picture good when the phone itself is limited to 30', () => {
    const { pace, changes } = play(() => 0.004, { cap: 30 })
    expect(pace.level).toBe(start)
    expect(pace.target).toBeCloseTo(30, 0)
    expect(changes.at(-1)!.t).toBeLessThan(8)
  })

  it('ignores single hitches and time spent in another app', () => {
    const pace = new Pace(PHONE, start)
    for (let i = 0; i < 1100; i++) expect(pace.frame(i % 300 === 299 ? 4 : i % 70 === 0 ? 0.2 : 1 / 60)).toBe(false)
  })

  it('copes with a broken saved level', () => {
    for (const bad of [NaN, -3, 99]) expect(new Pace(PHONE, bad).step).toBeDefined()
  })
})
