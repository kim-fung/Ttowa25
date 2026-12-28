import { describe, expect, it } from 'vitest'
import { CASH_KEYS, CUSTOMERS, PRODUCTS, RULES, type ProductId } from './data'
import { Shift, type Customer } from './game'
import { BURNERS, COOK_WAIT, PLAYER_START, QUEUE, SEATS, SEAT_WAIT, SHELVES, STREET, blocked, findPath } from './layout'

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const run = (s: Shift, seconds: number, until: () => boolean = () => false) => {
  for (let t = 0; t < seconds && !until(); t += 0.05) s.update(0.05)
}

function customerAtTill(s: Shift, plan: ProductId[], pay: 'card' | 'cash' = 'card'): Customer {
  const c = s.spawn(CUSTOMERS[0], plan)
  c.pay = pay
  run(s, 60, () => s.atTill === c)
  expect(s.atTill).toBe(c)
  return c
}

const scanAll = (s: Shift) => s.atTill!.basket.forEach((_, i) => s.perform({ t: 'item', i }))

describe('store layout', () => {
  it('lets customers walk from both street ends to every spot and back', () => {
    const spots = [...Object.values(SHELVES).map((s) => s.stand), ...QUEUE, ...BURNERS, COOK_WAIT, ...SEATS, SEAT_WAIT]
    for (const street of STREET) for (const spot of spots) {
      expect(blocked(spot.x, spot.z, 0.15), JSON.stringify(spot)).toBe(false)
      expect(findPath(street, spot), JSON.stringify(spot)).not.toBeNull()
      expect(findPath(spot, street)).not.toBeNull()
    }
  })

  it('lets the clerk reach the storeroom, shelves and outdoor table', () => {
    for (const p of [{ x: -3, z: -6.5 }, SHELVES.milk.stand, SEATS[3]]) expect(findPath(PLAYER_START, p)).not.toBeNull()
  })
})

describe('checkout', () => {
  it('charges once for a 1+1 pair and full price otherwise', () => {
    const s = new Shift(seeded(1))
    s.promos = ['milk']
    const items = (...pids: ProductId[]) => pids.map((pid) => ({ pid, scanned: true }))
    expect(s.total(items('milk', 'milk'))).toBe(1800)
    expect(s.total(items('milk', 'milk', 'milk'))).toBe(3600)
    expect(s.total(items('chips', 'chips'))).toBe(3400)
  })

  it('will not take a card until everything is scanned', () => {
    const s = new Shift(seeded(2))
    s.promos = []
    customerAtTill(s, ['chips', 'choco'])
    s.perform({ t: 'card' })
    expect(s.stats.served).toBe(0)
    scanAll(s)
    s.perform({ t: 'card' })
    expect(s.stats).toMatchObject({ served: 1, revenue: 2900 })
  })

  it('accepts only the exact change', () => {
    const s = new Shift(seeded(3))
    s.promos = []
    const c = customerAtTill(s, ['dosirak'], 'cash')
    scanAll(s)
    const mood = c.mood
    s.addChange(100000)
    s.giveChange()
    expect(s.stats.served).toBe(0)
    expect(c.mood).toBeLessThan(mood)
    expect(s.change).toBe(0)
    s.addChange(s.changeDue)
    s.giveChange()
    expect(s.stats.served).toBe(1)
  })

  it('sends a reminded customer back for the free item', () => {
    const s = new Shift(seeded(4))
    s.promos = ['milk']
    const c = customerAtTill(s, ['milk'])
    s.perform({ t: 'cust', id: c.id })
    expect(c.phase).toBe('fetch')
    run(s, 40, () => s.atTill === c)
    expect(c.basket).toHaveLength(2)
    expect(s.allScanned).toBe(false)
    scanAll(s)
    s.perform({ t: 'card' })
    expect(s.stats).toMatchObject({ served: 1, revenue: 1800, deals: 1 })
  })
})

describe('stock', () => {
  it('moves a box onto the shelf and refunds an untouched one', () => {
    const s = new Shift(seeded(5))
    s.perform({ t: 'crate', pid: 'chips' })
    expect(s.stats.costs).toBeGreaterThan(0)
    s.perform({ t: 'crate', pid: 'chips' })
    expect(s.stats.costs).toBe(0)
    s.perform({ t: 'crate', pid: 'chips' })
    for (let i = 0; i < 10; i++) s.perform({ t: 'shelf', pid: 'chips' })
    expect(s.stock.chips).toBe(RULES.startStock + RULES.boxSize)
    expect(s.held).toBeNull()
  })

  it('ignores stocking the wrong shelf', () => {
    const s = new Shift(seeded(6))
    s.perform({ t: 'crate', pid: 'chips' })
    s.perform({ t: 'shelf', pid: 'milk' })
    expect(s.stock.milk).toBe(RULES.startStock)
  })

  it('returns goods when a customer walks out', () => {
    const s = new Shift(seeded(7))
    const c = customerAtTill(s, ['choco'])
    c.mood = 0.001
    run(s, 0.2)
    expect(s.stock.choco).toBe(RULES.startStock)
    expect(s.stats.lost).toBe(1)
    expect(s.queue).toHaveLength(0)
  })
})

describe('ramyeon corner', () => {
  it('waits for water, then cooks, sits and leaves', () => {
    const s = new Shift(seeded(8))
    s.promos = []
    const c = customerAtTill(s, ['ramyeon'])
    s.water = 0
    scanAll(s)
    s.perform({ t: 'card' })
    run(s, 15)
    expect(c.phase).toBe('cook')
    s.perform({ t: 'water' })
    run(s, 40, () => c.phase === 'eating' && !c.moving)
    expect(c.phase).toBe('eating')
    s.perform({ t: 'cust', id: c.id })
    expect(s.stats.chats).toBe(1)
    run(s, 80, () => c.phase === 'gone')
    expect(c.phase).toBe('gone')
    expect(s.seats.every((x) => !x.user) && s.burners.every((x) => !x.user)).toBe(true)
  })
})

/** Works like a steady player: one job every couple of seconds. */
function clerk(s: Shift) {
  const c = s.atTill
  if (c) {
    const deal = !c.reminded && s.missedDeal(c)
    if (deal && s.stock[deal] > 0) return s.perform({ t: 'cust', id: c.id })
    const i = c.basket.findIndex((x) => !x.scanned)
    if (i >= 0) return s.perform({ t: 'item', i })
    if (c.pay === 'card') return s.perform({ t: 'card' })
    for (const k of CASH_KEYS) while (s.change + k <= s.changeDue) s.addChange(k)
    return s.giveChange()
  }
  if (s.water < 2) return s.perform({ t: 'water' })
  const b = s.burners.findIndex((x) => x.dirty)
  if (b >= 0) return s.perform({ t: 'burner', i: b })
  const t = s.seats.findIndex((x) => x.dirty)
  if (t >= 0) return s.perform({ t: 'seat', i: t })
  if (s.held) return s.perform({ t: 'shelf', pid: s.held.pid })
  const low = PRODUCTS.find((p) => s.stock[p.id] <= 3)
  if (low) s.perform({ t: 'crate', pid: low.id })
}

describe('a whole shift', () => {
  it.each([11, 22, 33, 44, 55])('can be worked to 06:00 without jams (seed %i)', (seed) => {
    const s = new Shift(seeded(seed))
    let next = 0
    run(s, RULES.shiftSeconds + 60, () => {
      if (s.time > next) { clerk(s); next = s.time + 2 }
      return s.over
    })
    expect(s.over).toBe(true)
    expect(s.clock).toBe('06:00')
    expect(s.stats.served).toBeGreaterThan(12)
    expect(s.stats.served).toBeGreaterThan(s.stats.lost * 4)
    expect(s.rating).toBeGreaterThan(3)
    expect(s.profit).toBeGreaterThan(0)
    expect(Object.values(s.stock).every((n) => n >= 0 && n <= RULES.shelfCapacity)).toBe(true)
  })

  it('goes badly when nobody works', () => {
    const s = new Shift(seeded(9))
    run(s, RULES.shiftSeconds + 60, () => s.over)
    expect(s.over).toBe(true)
    expect(s.stats.served).toBe(0)
    expect(s.stats.lost).toBeGreaterThan(5)
  })
})
