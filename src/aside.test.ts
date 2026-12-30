import { describe, expect, it } from 'vitest'
import { stepAside, type Aside } from './aside'
import { BURNERS, COOK_WAIT, PLAYER_START, QUEUE, SEATS, SHELVES, blocked, slide, type Point } from './layout'

const RADIUS = 0.26
/** Walks in straight lines, the way someone steers with a thumb, and stops trying after a while. */
const walk = (from: Point, stops: Point[], dt = 1 / 30) => {
  const p = { ...from }
  for (const to of stops) for (let i = 0; i < 600 && Math.hypot(to.x - p.x, to.z - p.z) > 0.12; i++) {
    const d = Math.hypot(to.x - p.x, to.z - p.z)
    slide(p, ((to.x - p.x) / d) * 2.9 * dt, ((to.z - p.z) / d) * 2.9 * dt, RADIUS)
  }
  return p
}

describe('stepping aside', () => {
  it('never pushes anyone into the person next to them', () => {
    const [home, next] = [{ x: 0, z: 2.6 }, { x: 0.75, z: 2.6 }]
    const at: Aside = { x: 0, z: 0, side: 0 }
    const alone: Aside = { x: 0, z: 0, side: 0 }
    for (let i = 0; i < 90; i++) {
      const player = { x: -0.08, z: 3.8 - i * 0.03 }
      stepAside(at, home, player, { x: 0, z: -1 }, 0.42, 1 / 30, [next])
      stepAside(alone, home, player, { x: 0, z: -1 }, 0.42, 1 / 30)
      expect(Math.hypot(home.x + at.x - next.x, home.z + at.z - next.z)).toBeGreaterThan(0.61)
      if (i === 40) expect(Math.abs(alone.x)).toBeGreaterThan(0.2)
    }
  })
})

describe('getting around a busy store', () => {
  it('leads back to the counter straight through a full queue', () => {
    for (const dt of [1 / 60, 1 / 30, 0.1 / 3]) {
      const end = walk({ x: -4.6, z: 2.9 }, [{ x: 2.5, z: 2.9 }, ...QUEUE, { x: 2.5, z: -1.6 }, { x: 4.8, z: -1.6 }, PLAYER_START], dt)
      expect(Math.hypot(end.x - PLAYER_START.x, end.z - PLAYER_START.z)).toBeLessThan(0.2)
    }
  })

  it('never leaves part of the floor cut off from the counter', () => {
    const step = 0.1
    const key = (i: number, j: number) => `${i},${j}`
    const seen = new Set([key(0, 0)])
    const at = (i: number, j: number) => ({ x: PLAYER_START.x + i * step, z: PLAYER_START.z + j * step })
    for (const todo = [[0, 0]]; todo.length;) {
      const [i, j] = todo.pop()!
      for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
        const p = at(a, b)
        if (seen.has(key(a, b)) || blocked(p.x, p.z, RADIUS)) continue
        seen.add(key(a, b))
        todo.push([a, b])
      }
    }
    const spots = [...seen].map((k) => at(...(k.split(',').map(Number) as [number, number])))
    for (const s of [...QUEUE, ...SEATS, ...Object.values(SHELVES).map((x) => x.stand), ...BURNERS, COOK_WAIT]) expect(Math.min(...spots.map((p) => Math.hypot(p.x - s.x, p.z - s.z))), JSON.stringify(s)).toBeLessThan(0.4)
  })

  it('still stops at shelves and walls', () => {
    const end = walk(PLAYER_START, [{ x: 0, z: 1.6 }])
    expect(end.x).toBeGreaterThan(4)
  })
})

describe('stepping aside', () => {
  const pass = (home: Point, from: Point, way: Point, most = 0.42) => {
    const at: Aside = { x: 0, z: 0, side: 0 }
    const player = { ...from }
    let far = 0
    let closest = Infinity
    const sides = new Set<number>()
    for (let i = 0; i < 90; i++) {
      player.x += way.x * (2.4 / 30)
      player.z += way.z * (2.4 / 30)
      stepAside(at, home, player, way, most, 1 / 30)
      if (at.side) sides.add(at.side)
      far = Math.max(far, Math.hypot(at.x, at.z))
      closest = Math.min(closest, Math.hypot(home.x + at.x - player.x, home.z + at.z - player.z))
      expect(blocked(home.x + at.x, home.z + at.z, 0.19)).toBe(false)
    }
    for (let i = 0; i < 90; i++) stepAside(at, home, { x: 99, z: 99 }, way, most, 1 / 30)
    return { at, far, closest, sides }
  }

  it('makes room for the player in the queue, then goes back', () => {
    for (const home of QUEUE) for (const x of [2.2, 2.5, 2.9]) {
      const r = pass(home, { x, z: home.z + 2.5 }, { x: 0, z: -1 })
      // Someone already out of the way can stay where they are
      if (Math.abs(home.x - x) < 0.2) expect(r.far).toBeGreaterThan(0.25)
      expect(r.far).toBeLessThanOrEqual(0.42)
      expect(r.closest).toBeGreaterThan(0.24)
      expect(r.sides.size).toBeLessThan(2)
      expect(Math.hypot(r.at.x, r.at.z)).toBeLessThan(0.01)
    }
  })

  it('stays put with nowhere to go, and copes with standing on the same spot', () => {
    const at: Aside = { x: 0, z: 0, side: 0 }
    for (let i = 0; i < 30; i++) stepAside(at, QUEUE[0], QUEUE[0], { x: 0, z: 1 }, 0.42, 0.1)
    expect(Number.isFinite(at.x + at.z)).toBe(true)
    // Between two shelves, so there is no room across the aisle
    const tight = { x: 0, z: -0.02 }
    for (let i = 0; i < 30; i++) stepAside(at, tight, { x: -0.5, z: -0.02 }, { x: 1, z: 0 }, 0.42, 0.1)
    expect(blocked(tight.x + at.x, tight.z + at.z, 0.19) && Math.hypot(at.x, at.z) > 0.01).toBe(false)
  })
})
