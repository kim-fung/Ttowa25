import { describe, expect, it } from 'vitest'
import { BOOK_REWARDS, BORN_BY, CASH_KEYS, CUSTOMERS, DECOR, FLAVOURS, FRESH, LOCKED, NIGHT_OWLS, PRODUCTS, RULES, UPGRADES, WISHES, areaOf, named, type ProductId } from './data'
import { KEEPSAKES, REMARKS, forecast, keepsakes } from './extras'
import { Shift, pieces, type Customer, type ShiftOptions } from './game'
import { ASK_SPOT, BASKETS, COUNTER, CRATE, DOOR, FREEZER, HOT_CASE, STEAMER, TASTE_SPOT, BREAKER, BURNERS, CAT, COOK_WAIT, CRATES, CUBBIES, CUBBY, DROPOFF, NEAR, PLAYER_START, PUDDLES, QUEUE, RACK, SEATS, SEAT_WAIT, SHELVES, SOLID, STATION, STREET, blocked, crateSpot, findPath } from './layout'
import { afterShift, arrange, buy, ending, lookCost, newSave, owns, parseSave, perks, rename, wear } from './save'
import { OPTIONS, PARTS, SETS, cleanName, lookNews } from './looks'
import { CHAPTER_ONE, NIGHTS, REGULARS, SEASONS, TUTORIAL, type Night, type RegularId } from './story'
import { TIPS, type TipId } from './tips'

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const quiet: Night = { ...NIGHTS[0], events: [], visits: [], parcels: false, alcohol: true, rain: false }
const make = (seed: number, o: ShiftOptions = {}) => new Shift({ rng: seeded(seed), plan: quiet, ...o })

const run = (s: Shift, seconds: number, until: () => boolean = () => false) => {
  for (let t = 0; t < seconds && !until(); t += 0.05) s.update(0.05)
}

function customerAtTill(s: Shift, plan: ProductId[], extra: Parameters<Shift['spawn']>[0] = {}): Customer {
  s['spawnIn'] = Infinity
  const c = s.spawn({ type: CUSTOMERS[1], plan, pay: 'card', ...extra })
  run(s, 60, () => s.atTill === c)
  expect(s.atTill).toBe(c)
  return c
}

const scanAll = (s: Shift) => s.atTill!.basket.forEach((_, i) => s.perform({ t: 'item', i }))

describe('store layout', () => {
  const spots = [...Object.values(SHELVES).map((s) => s.stand), ...QUEUE, ...BURNERS, COOK_WAIT, ...SEATS, SEAT_WAIT, ASK_SPOT, TASTE_SPOT]

  it('lets customers walk from both street ends to every spot and back', () => {
    for (const street of STREET) for (const spot of spots) {
      expect(blocked(spot.x, spot.z, 0.15), JSON.stringify(spot)).toBe(false)
      expect(findPath(street, spot), JSON.stringify(spot)).not.toBeNull()
      expect(findPath(spot, street)).not.toBeNull()
    }
  })

  it('lets the clerk get within reach of every job', () => {
    for (const p of [DROPOFF, BREAKER, CAT, ...CRATES, ...PUDDLES, { x: -3, z: -6.6 }]) {
      const near = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ x: p.x + Math.cos((i * Math.PI) / 4), z: p.z + Math.sin((i * Math.PI) / 4) })).filter((q) => !blocked(q.x, q.z, 0.26))
      expect(near.length, JSON.stringify(p)).toBeGreaterThan(0)
      expect(findPath(PLAYER_START, near[0])).not.toBeNull()
    }
  })
})

describe('the shopping baskets', () => {
  it('stand by the door, clear of the way to and from the till', () => {
    // The end of the counter, the gap behind it and the whole of the queue, for someone as wide as the player
    for (let x = 2.2; x <= 5; x += 0.1) for (const z of [-0.7, -0.9, -1.2]) expect(blocked(x, z, 0.26)).toBe(false)
    for (const q of QUEUE) expect(Math.hypot(q.x - (BASKETS.x0 + BASKETS.x1) / 2, q.z - (BASKETS.z0 + BASKETS.z1) / 2)).toBeGreaterThan(1)
    // On their own, not squeezed against the ice cream or standing in the doorway
    expect(BASKETS.x0 - FREEZER.x1).toBeGreaterThan(0.3)
    expect(DOOR.x0 - BASKETS.x1).toBeGreaterThan(0.3)
    // There is still room to come in and go out
    for (let x = 1.45; x <= 2.4; x += 0.1) for (let z = 3.4; z <= 5; z += 0.1) expect(blocked(x, z, 0.26)).toBe(false)
  })
})

describe('making it yours', () => {
  const rich = { ...newSave(), night: 6, money: 200_000 }

  it('gives every part something free to change to on the first night', () => {
    for (const part of PARTS) {
      expect(owns(newSave(), part, newSave().look[part])).toBe(true)
      expect(OPTIONS[part].filter((o) => owns(newSave(), part, o.id)).length).toBeGreaterThan(1)
      expect(new Set(OPTIONS[part].map((o) => o.id)).size).toBe(OPTIONS[part].length)
    }
  })

  it('charges once for a set, and only for the parts not owned yet', () => {
    const { look } = SETS.find((s) => s.id === 'hanok')!
    const first = lookCost(rich, look)
    expect(first).toEqual({ price: 65_000, after: 0 })
    const done = wear(rich, look)
    expect(done.money).toBe(135_000)
    expect(done.look).toMatchObject(look)
    expect(lookCost(done, look).price).toBe(0)
    expect(wear(wear(done, SETS[0].look), look).money).toBe(135_000)
  })

  it('changes nothing when there is not enough money or it is too early', () => {
    const poor = { ...rich, money: 24_999 }
    expect(wear(poor, { floor: 'oak', wall: 'butter' })).toBe(poor)
    expect(wear(rich, { colours: 'gold' })).toBe(rich)
    expect(wear({ ...rich, night: 11 }, { colours: 'gold' }).look.colours).toBe('gold')
  })

  it('lets free things change even after a night at a loss', () => {
    expect(wear({ ...rich, money: -500 }, { wall: 'sky' })).toMatchObject({ money: -500, look: { wall: 'sky' } })
  })

  it('survives saving, and ignores anything made up or not paid for', () => {
    const save = rename(rename(wear(rich, { floor: 'oak', fur: 'calico' }), 'you', '지우'), 'cat', 'Mandu')
    expect(parseSave(JSON.stringify(save))).toMatchObject({ money: save.money, look: save.look, wardrobe: ['floor:oak'] })
    const cheat = parseSave(JSON.stringify({ ...save, wardrobe: ['floor:gold', 7], look: { ...save.look, floor: 'oak', wall: 'lava', outfit: 4 } }))
    expect(cheat.wardrobe).toEqual([])
    expect(cheat.look).toMatchObject({ floor: 'tiles', wall: 'cream', outfit: 'none', fur: 'calico', you: '지우' })
    const { look: _, wardrobe: __, ...old } = save
    expect(parseSave(JSON.stringify(old)).look).toEqual(newSave().look)
  })

  it('keeps names short and harmless', () => {
    expect(cleanName('  <img src=x onerror="alert(1)">  ')).not.toMatch(/[<>"=&]/)
    expect(cleanName('Mary-Jane O\'Neil the third')).toBe("Mary-Jane O'")
    expect(cleanName('지우   씨')).toBe('지우 씨')
    expect(cleanName('🐈')).toBe('')
    expect(cleanName(undefined)).toBe('')
  })

  it('puts names to use in the store', () => {
    const goodbyes = (extra: Parameters<Shift['spawn']>[0]) => Array.from({ length: 40 }, (_, seed) => {
      const s = make(seed, { you: 'Jiwoo' })
      const c = customerAtTill(s, ['milk'], extra)
      scanAll(s)
      s.perform({ t: 'card' })
      return c.speech!.en.includes('Jiwoo')
    }).filter(Boolean).length
    // Now and then from most people, and more often from regulars
    const [some, more] = [goodbyes({}), goodbyes({ regular: 'sora' })]
    expect(some).toBeGreaterThan(0)
    expect(some).toBeLessThan(20)
    expect(more).toBeGreaterThan(some)
    const pet = (o: ShiftOptions) => make(1, { cat: true, ...o }).describe({ t: 'cat' })?.text
    expect(pet({ catName: 'Mandu' })).toMatchObject({ en: 'Pet Mandu', ko: 'Mandu 쓰다듬기' })
    expect(pet({})?.en).toBe('Pet the cat')
    const s = make(1, { cat: true })
    s.rename('', 'Mandu')
    expect(s.describe({ t: 'cat' })?.text.en).toBe('Pet Mandu')
  })

  it('mentions it after the first night, then only when there is something new', () => {
    const { look } = newSave()
    expect(lookNews({ night: 2, cat: false, look })?.en).toContain('badge')
    expect(lookNews({ night: 3, cat: false, look })).toBeNull()
    expect(lookNews({ night: 4, cat: true, look })?.en).toContain('name')
    expect(lookNews({ night: 5, cat: true, look: { ...look, cat: 'Mandu' } })).toBeNull()
    expect(lookNews({ night: 11, cat: true, look: { ...look, cat: 'Mandu' } })?.en).toContain('gold')
  })
})

describe('shelves', () => {
  it('have room for every product, with nothing sold from two places at once', () => {
    const at = PRODUCTS.map((p) => SHELVES[p.id])
    for (const s of at) expect(s.width).toBeGreaterThan(0)
    for (const [i, a] of at.entries()) for (const b of at.slice(i + 1)) if (a.fixture === b.fixture) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan((a.width + b.width) / 2 - 0.01)
  })

  it('leave every product its own box in the storeroom', () => {
    const at = PRODUCTS.map((_, i) => crateSpot(i))
    for (const [i, a] of at.entries()) {
      expect(a.x - CRATE / 2).toBeGreaterThan(RACK.x0 - 0.01)
      expect(a.x + CRATE / 2).toBeLessThan(RACK.x1 + 0.01)
      expect(a.y).toBeGreaterThan(0)
      for (const b of at.slice(i + 1)) expect(Math.abs(a.x - b.x) > CRATE - 0.01 || Math.abs(a.y - b.y) > 0.5).toBe(true)
    }
  })

  it('are solid behind the goods, so nothing can be used through them', () => {
    for (const p of PRODUCTS) {
      const s = SHELVES[p.id]
      if (!s.fixture.startsWith('gondola') && s.fixture !== 'aisle') continue
      // From the shelf's edge to the far side of its unit
      const far = s.z - Math.cos(s.turn) * 0.7
      expect(SOLID.some((r) => s.x > r.x0 && s.x < r.x1 && r.z0 > Math.min(s.z, far) && r.z1 < Math.max(s.z, far)), p.id).toBe(true)
    }
  })
})

describe('personal space', () => {
  /** Runs a night and returns how close anyone came, and the longest anyone went without getting anywhere. */
  const crowd = (night: number, serve: number) => {
    const s = make(night * 7 + 1, { night, plan: undefined, cat: true })
    let [closest, longest, next] = [9, 0, 0]
    const since = new Map<number, { x: number; z: number; t: number }>()
    for (let t = 0; t < 440 && !s.over; t += 0.05) {
      s.update(0.05)
      if (s.time > next && s.atTill) {
        next = s.time + serve
        s.perform({ t: 'parcel' })
        scanAll(s)
        if (s.idCheck) s.answerId(false)
        s.perform({ t: 'card' })
        if (s.atTill?.pay === 'cash') for (const n of CASH_KEYS) while (s.atTill && s.changeDue - s.tray.reduce((a, b) => a + b, 0) >= n) s.addChange(n)
      }
      s.customers.forEach((a, i) => {
        for (const b of s.customers.slice(i + 1)) closest = Math.min(closest, Math.hypot(a.x - b.x, a.z - b.z))
        const last = since.get(a.id)
        if (!a.moving || !last || Math.hypot(a.x - last.x, a.z - last.z) > 0.7) since.set(a.id, { x: a.x, z: a.z, t })
        else longest = Math.max(longest, t - last.t)
      })
    }
    return { closest, longest, most: since.size }
  }

  it('is kept all night, however busy it gets', () => {
    for (const night of [2, 3, 5, 9, 14]) for (const serve of [4, 22, Infinity]) {
      const { closest, longest, most } = crowd(night, serve)
      expect(most).toBeGreaterThan(12)
      expect(closest, `night ${night}, a sale every ${serve} s`).toBeGreaterThan(NEAR - 0.001)
      expect(longest, `night ${night}, a sale every ${serve} s`).toBeLessThan(30)
    }
  })

  it('leaves room between everyone in line, and a way past them', () => {
    for (const [i, a] of QUEUE.entries()) for (const b of QUEUE.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.72)
    // From the door to the back of the store, and across to the fridge, with every place taken
    for (const [from, to] of [[STREET[0], SHELVES.milk.stand], [SHELVES.milk.stand, SHELVES.beer.stand], [SHELVES.beer.stand, STREET[1]]]) expect(findPath(from, to, QUEUE)).not.toBeNull()
  })

  it('puts a friend in line behind whoever they came with', () => {
    const s = make(92)
    s['spawnIn'] = Infinity
    const [a, b] = s.spawnPair()
    Object.assign(a, { plan: ['milk'], where: null, wish: null })
    run(s, 60, () => s.atTill === a && !b.moving)
    expect([a.dest, b.dest]).toEqual([QUEUE[0], QUEUE[1]])
  })
})

describe('the hot case', () => {
  const hot = PRODUCTS.filter((p) => p.fixture === 'hot' || p.fixture === 'hotLow').map((p) => p.id)

  it('sells four kinds of hot food from the first night, clear of the queue and the goods being scanned', () => {
    expect(hot).toEqual(['chicken', 'skewer', 'gangjeong', 'corndog'])
    expect(HOT_CASE.x0).toBeGreaterThan(COUNTER.x0)
    expect(HOT_CASE.x1).toBeLessThan(COUNTER.x1)
    // Lengthways, next to the steamer and past the till
    expect(HOT_CASE.z1 - HOT_CASE.z0).toBeGreaterThan(HOT_CASE.x1 - HOT_CASE.x0)
    expect(HOT_CASE.z1).toBeLessThan(STEAMER.z0)
    expect(HOT_CASE.z0).toBeGreaterThan(3)
    const s = make(90)
    for (const pid of hot) {
      expect(s.stock[pid]).toBe(RULES.startStock)
      expect([...CUSTOMERS, ...NIGHT_OWLS].filter((c) => c.likes.includes(pid)).length).toBeGreaterThan(1)
      for (const q of QUEUE) expect(Math.hypot(q.x - SHELVES[pid].stand.x, q.z - SHELVES[pid].stand.z)).toBeGreaterThan(0.8)
      expect(areaOf(pid)).toBe('hot')
    }
  })

  it('can be bought, sold and filled up again', () => {
    const s = make(91)
    const c = customerAtTill(s, hot)
    expect(c.basket.map((i) => i.pid).sort()).toEqual([...hot].sort())
    expect(s.stock.chicken).toBeLessThan(RULES.startStock)
    scanAll(s)
    s.perform({ t: 'card' })
    expect(c.served).toBe(true)
    expect(s.stats.revenue).toBeGreaterThanOrEqual(2500 + 2300 + 2900 + 2000)
    const left = s.stock.chicken
    s.perform({ t: 'crate', pid: 'chicken' })
    s.perform({ t: 'shelf', pid: 'chicken' })
    expect(s.stock.chicken).toBe(left + 1)
  })
})

describe('checkout', () => {
  it('charges once for a 1+1 pair and full price otherwise', () => {
    const s = make(1)
    s.promos = ['milk']
    const items = (...pids: ProductId[]) => pids.map((pid) => ({ pid, scanned: true }))
    expect(s.total(items('milk', 'milk'))).toBe(1800)
    expect(s.total(items('milk', 'milk', 'milk'))).toBe(3600)
    expect(s.total(items('chips', 'chips'))).toBe(3400)
  })

  it('will not take a card until everything is scanned', () => {
    const s = make(2)
    s.promos = []
    customerAtTill(s, ['chips', 'choco'])
    s.perform({ t: 'card' })
    expect(s.stats.served).toBe(0)
    scanAll(s)
    s.perform({ t: 'card' })
    expect(s.stats).toMatchObject({ served: 1, revenue: 2900 })
  })

  it('accepts only the exact change', () => {
    const s = make(3)
    s.promos = []
    const c = customerAtTill(s, ['dosirak'], { pay: 'cash' })
    scanAll(s)
    c.tender = 10000
    s.addChange(5000)
    run(s, 2)
    expect(s.stats.served).toBe(0)
    s.addChange(1000)
    run(s, 2)
    expect(s.change).toBeGreaterThan(s.changeDue)
    expect(s.stats.served).toBe(0)
    s.undoChange()
    s.addChange(100)
    s.addChange(100)
    // Right, so another tap changes nothing and the sale finishes by itself
    s.addChange(100)
    s.undoChange()
    expect(s.change).toBe(s.changeDue)
    expect(s.stats.served).toBe(0)
    run(s, 0.6)
    expect(s.stats).toMatchObject({ served: 1, revenue: 4800 })
    run(s, 2)
    expect(s.stats.served).toBe(1)
  })

  it('needs nothing from the player when the cash is exact, but waits out a power cut', () => {
    const s = make(3)
    s.promos = []
    const c = customerAtTill(s, ['dosirak'], { pay: 'cash' })
    scanAll(s)
    c.tender = 4800
    s.power = false
    run(s, 3)
    expect(s.stats.served).toBe(0)
    s.power = true
    run(s, 1.5)
    expect(s.stats.served).toBe(1)
  })

  it('keeps change quick to count, and leaves time to mention a free item', () => {
    const s = make(12)
    s.promos = ['milk']
    const c = customerAtTill(s, ['milk'], { pay: 'cash' })
    let exact = 0
    for (let total = 500; total <= 40000; total += 100) for (let i = 0; i < 5; i++) {
      c.reminded = true
      const tender = s['tenderFor'](c, total)
      expect(tender).toBeGreaterThanOrEqual(total)
      expect(pieces(tender - total)).toBeLessThanOrEqual(4)
      if (tender === total) exact++
      c.reminded = false
      expect(s['tenderFor'](c, total)).toBeGreaterThan(total)
    }
    expect(exact / (396 * 5)).toBeGreaterThan(0.1)
  })

  it('sends a reminded customer back for the free item', () => {
    const s = make(4)
    s.promos = ['milk']
    const c = customerAtTill(s, ['milk'])
    s.perform({ t: 'cust', id: c.id })
    run(s, 40, () => s.atTill === c)
    expect(c.basket).toHaveLength(2)
    scanAll(s)
    s.perform({ t: 'card' })
    expect(s.stats).toMatchObject({ served: 1, revenue: 1800, deals: 1 })
  })

  it('handles a parcel with nothing to scan', () => {
    const s = make(5)
    customerAtTill(s, [], { parcel: true })
    expect(s.allScanned).toBe(false)
    s.perform({ t: 'parcel' })
    s.perform({ t: 'card' })
    expect(s.stats).toMatchObject({ served: 1, parcels: 1, revenue: RULES.parcelFee })
  })
})

describe('things that used to go wrong', () => {
  it('keeps counted change when someone else walks out, and takes back one coin at a time', () => {
    const s = make(1)
    s.promos = []
    customerAtTill(s, ['dosirak'], { pay: 'cash' })
    scanAll(s)
    s.atTill!.tender = 10000
    s.addChange(1000)
    s.addChange(100)
    const other = s.spawn({ plan: ['milk'], pay: 'card' })
    run(s, 40, () => other.phase === 'queue')
    other.mood = 0.001
    run(s, 1)
    expect(other.phase).toBe('leave')
    expect(s.change).toBe(1100)
    s.undoChange()
    expect(s.change).toBe(1000)
    s.undoChange()
    s.undoChange()
    expect(s.change).toBe(0)
  })

  it('brings all five people from the team dinner', () => {
    const s = make(2, { plan: { ...quiet, events: [{ at: 0.01, id: 'rush' }] } })
    s['spawnIn'] = Infinity
    run(s, 20)
    expect(s.customers).toHaveLength(5)
  })

  it('never makes expired food fresh again', () => {
    const s = make(3)
    s.promos = []
    s['spawnIn'] = Infinity
    const old = (s.expired.milk = s.stock.milk)
    const c = s.spawn({ plan: ['milk'], pay: 'card' })
    run(s, 60, () => s.atTill === c)
    expect(s.expired.milk).toBe(old - 1)
    c.mood = 0.001
    run(s, 1)
    expect(s.expired.milk).toBe(old)
  })

  it('moves approved alcohol across the counter', () => {
    const s = make(4)
    s.promos = []
    const c = customerAtTill(s, ['soju'], { type: CUSTOMERS[2] })
    c.born = BORN_BY
    s.perform({ t: 'item', i: 0 })
    s.events.length = 0
    s.answerId(true)
    expect(s.events).toContainEqual({ t: 'effect', effect: { name: 'scan', i: 0 } })
  })

  it('gives the cat another night until it is fed', () => {
    for (const night of [3, 8, 15]) {
      const s = new Shift({ night, rng: seeded(night) })
      run(s, 130)
      expect(s.cat).toBe('waiting')
      const friend = new Shift({ night, cat: true, rng: seeded(night) })
      run(friend, 130)
      expect(friend.cat).toBe('friend')
    }
  })

  it('refunds a box still in hand at closing time', () => {
    const s = make(5)
    s['spawnIn'] = Infinity
    s.perform({ t: 'crate', pid: 'milk' })
    expect(s.stats.costs).toBeGreaterThan(0)
    run(s, RULES.shiftSeconds + 60, () => s.over)
    expect(s.stats.costs).toBe(0)
  })
})

describe('ID checks', () => {
  const buyer = (seed: number, born: number, plan: ProductId[] = ['soju', 'chips']) => {
    const s = make(seed)
    s.promos = []
    const c = customerAtTill(s, plan, { type: CUSTOMERS[2] })
    c.born = born
    s.perform({ t: 'item', i: c.basket.findIndex((x) => x.pid === 'soju') })
    expect(s.idCheck).toBe(c.id)
    return { s, c }
  }

  it('fines a sale to someone born one year too late', () => {
    const { s } = buyer(6, BORN_BY + 1)
    s.answerId(true)
    expect(s.stats).toMatchObject({ underage: 1, fines: RULES.underageFine })
  })

  it('allows someone who turns 19 this year', () => {
    const { s } = buyer(7, BORN_BY)
    s.answerId(true)
    expect(s.stats.fines).toBe(0)
    expect(s.atTill!.basket.find((i) => i.pid === 'soju')!.scanned).toBe(true)
  })

  it('takes the alcohol out of the basket on refusal and sells the rest', () => {
    const { s } = buyer(8, BORN_BY + 2)
    const stock = s.stock.soju
    s.answerId(false)
    expect(s.stock.soju).toBe(stock + 1)
    scanAll(s)
    s.perform({ t: 'card' })
    expect(s.stats).toMatchObject({ served: 1, refused: 1, revenue: 1700 })
  })

  it('frees the till when alcohol was the only item', () => {
    const { s } = buyer(9, BORN_BY + 1, ['soju'])
    s.answerId(false)
    expect(s.queue).toHaveLength(0)
    expect(s.idCheck).toBeNull()
  })
})

describe('stock', () => {
  it('moves a box onto the shelf and refunds an untouched one', () => {
    const s = make(10)
    s.perform({ t: 'crate', pid: 'chips' })
    expect(s.stats.costs).toBeGreaterThan(0)
    s.perform({ t: 'crate', pid: 'chips' })
    expect(s.stats.costs).toBe(0)
    s.perform({ t: 'crate', pid: 'chips' })
    for (let i = 0; i < 12; i++) s.perform({ t: 'shelf', pid: 'chips' })
    expect(s.stock.chips).toBe(RULES.shelfCapacity)
    s.perform({ t: 'shelf', pid: 'milk' })
    expect(s.stock.milk).toBe(RULES.startStock)
  })

  it('returns goods when a customer walks out', () => {
    const s = make(11)
    const c = customerAtTill(s, ['choco'])
    c.mood = 0.001
    run(s, 0.2)
    expect(s.stock.choco).toBe(RULES.startStock)
    expect(s.stats.lost).toBe(1)
    expect(s.queue).toHaveLength(0)
  })

  it('upsets a customer sold expired food, unless it was pulled first', () => {
    const s = make(12)
    s.promos = []
    s.expired.kimbap = s.stock.kimbap
    const c = customerAtTill(s, ['kimbap'])
    const mood = c.mood
    scanAll(s)
    s.perform({ t: 'card' })
    expect(s.stats.expiredSold).toBe(1)
    expect(c.mood).toBeLessThan(mood - 15)
    const left = s.stock.kimbap
    s.perform({ t: 'shelf', pid: 'kimbap' })
    expect(s.expired.kimbap).toBe(0)
    expect(s.stock.kimbap).toBeLessThan(left)
  })
})

describe('night events', () => {
  const eventNight = (id: Night['events'][number]['id'], seed: number, extra: Partial<Night> = {}) => {
    const s = make(seed, { plan: { ...quiet, ...extra, events: [{ at: 0.001, id }] } })
    run(s, 1)
    return s
  }

  it('stops the till in a power cut until the breaker is reset', () => {
    const s = eventNight('blackout', 13)
    s.promos = []
    expect(s.power).toBe(false)
    const c = customerAtTill(s, ['chips'])
    scanAll(s)
    expect(c.basket[0].scanned).toBe(false)
    s.perform({ t: 'breaker' })
    scanAll(s)
    s.perform({ t: 'card' })
    expect(s.stats.served).toBe(1)
  })

  it('pays a bonus once all three delivery crates are stored', () => {
    const s = eventNight('delivery', 14)
    s.stock.kimbap = 2
    CRATES.forEach((_, i) => {
      s.perform({ t: 'delivery', i })
      expect(s.held).toEqual({ kind: 'delivery' })
      s.perform({ t: 'crate', pid: 'chips' })
      expect(s.held).toEqual({ kind: 'delivery' })
      s.perform({ t: 'dropoff' })
    })
    expect(s.stats.bonus).toBe(RULES.deliveryBonus)
    expect(s.stock.kimbap).toBeGreaterThanOrEqual(2)
  })

  it('expires only fresh food and never more than is on the shelf', () => {
    const s = eventNight('expiry', 15)
    for (const p of PRODUCTS) {
      if ((FRESH as ProductId[]).includes(p.id)) expect(s.expired[p.id]).toBeGreaterThan(0)
      else expect(s.expired[p.id]).toBe(0)
      expect(s.expired[p.id]).toBeLessThanOrEqual(s.stock[p.id])
    }
  })

  it('brings a cat that stays once fed', () => {
    const s = eventNight('cat', 16)
    expect(s.cat).toBe('waiting')
    s.perform({ t: 'cat' })
    expect(s.cat).toBe('friend')
    expect(afterShift(newSave(), s).cat).toBe(true)
  })

  it('leaves puddles only when it rains', () => {
    const wet = make(17, { plan: { ...quiet, rain: true } })
    run(wet, 200, () => wet.puddles.some(Boolean))
    expect(wet.puddles.some(Boolean)).toBe(true)
    const dry = make(17)
    run(dry, 100)
    expect(dry.puddles.some(Boolean)).toBe(false)
  })
})

describe('regulars', () => {
  it('plays a scene at the table and remembers the reply', () => {
    const s = make(18)
    s.promos = []
    const c = customerAtTill(s, REGULARS.minjae.order, { type: REGULARS.minjae.type, regular: 'minjae', model: 'minjae' })
    scanAll(s)
    s.perform({ t: 'card' })
    run(s, 80, () => c.phase === 'eating' && !c.moving)
    s.perform({ t: 'cust', id: c.id })
    expect(s.talk?.who).toBe('minjae')
    run(s, 120)
    expect(c.phase).toBe('eating')
    s.advanceTalk()
    s.advanceTalk()
    expect(s.talk?.stage).toBe('replies')
    s.advanceTalk()
    expect(s.talk?.stage).toBe('replies')
    s.advanceTalk(0)
    s.advanceTalk()
    expect(s.talk).toBeNull()
    expect(s.scenes.minjae).toBe(1)
    expect(s.warmth.minjae).toBe(2)
    run(s, 60, () => c.phase === 'gone')
    expect(c.phase).toBe('gone')
  })

  it('schedules exactly as many visits as there are scenes', () => {
    for (const id of Object.keys(REGULARS) as RegularId[]) {
      expect(NIGHTS.flatMap((n) => n.visits).filter((v) => v.who === id)).toHaveLength(REGULARS[id].scenes.length)
    }
  })
})

describe('tutorial', () => {
  it('holds the clock until the first sale, then opens the store', () => {
    const s = make(19, { tutorial: true, learned: [] })
    run(s, 30, () => !!s.atTill)
    expect(s.time).toBe(0)
    expect(s.tutorial?.id).toBe('scan')
    expect(s.target).toEqual({ t: 'item', i: 0 })
    scanAll(s)
    expect(s.tutorial?.id).toBe('pay')
    expect(s.target).toEqual({ t: 'card' })
    s.perform({ t: 'card' })
    expect(s.tutorial).toBeNull()
    run(s, 5)
    expect(s.time).toBeGreaterThan(0)
    expect(s.tip?.tip.id).toBe('walk')
  })

  it('can be skipped', () => {
    const s = make(21, { tutorial: true })
    s.skipTutorial()
    expect(s.step).toBe(TUTORIAL.length)
  })
})

describe('tips', () => {
  const fresh = (seed: number, o: ShiftOptions = {}) => {
    const s = make(seed, { learned: ['walk'], ...o })
    s['spawnIn'] = Infinity
    s.promos = []
    return s
  }
  const seat = (s: Shift, seconds = 30) => {
    const c = s.spawn({ type: REGULARS.minjae.type, regular: 'minjae', model: 'minjae', plan: [] })
    Object.assign(c, { phase: 'eating', timer: seconds, seat: 0, x: -4.6, z: 3.65, entered: true })
    s.seats[0].user = c.id
    return c
  }

  it('say nothing to someone who knows it all, and nothing on a quiet night', () => {
    const old = make(60)
    old.power = false
    run(old, 1)
    expect(old.tip).toBeNull()
    const s = fresh(61)
    run(s, 5)
    expect(s.tip).toBeNull()
  })

  it('lead from an empty shelf to a full one', () => {
    const s = fresh(62)
    s.stock.choco = 2
    run(s, 1)
    expect(s.target).toEqual({ t: 'crate', pid: 'choco' })
    s.perform({ t: 'crate', pid: 'choco' })
    run(s, 4)
    expect(s.target).toEqual({ t: 'shelf', pid: 'choco' })
    while (s.held) s.perform({ t: 'shelf', pid: 'choco' })
    run(s, 4)
    expect(s.tip).toBeNull()
    expect([...s.learned]).toEqual(expect.arrayContaining(['box', 'stock']))
  })

  it('wait while someone is being served, except for a power cut', () => {
    const s = fresh(63)
    s.water = 1
    s.atCounter = true
    customerAtTill(s, ['milk'])
    run(s, 0.1)
    expect(s.tip).toBeNull()
    s.power = false
    run(s, 0.1)
    expect(s.tip?.tip.id).toBe('power')
    s.perform({ t: 'breaker' })
    s.atCounter = false
    run(s, 4)
    expect(s.tip?.tip.id).toBe('water')
  })

  it('put a person who will leave ahead of a chore, and rest between tips', () => {
    const s = fresh(64)
    s.water = 1
    run(s, 1)
    expect(s.tip?.tip.id).toBe('water')
    const c = seat(s)
    run(s, 0.1)
    expect(s.target).toEqual({ t: 'cust', id: c.id })
    s.learn('talk')
    run(s, 1)
    expect(s.tip).toBeNull()
    run(s, 3)
    expect(s.tip?.tip.id).toBe('water')
  })

  it('give a gentle first go at cash', () => {
    const s = fresh(65)
    s.atCounter = true
    const c = customerAtTill(s, ['dosirak'], { pay: 'cash' })
    scanAll(s)
    c.tender = 5000
    run(s, 0.1)
    expect(s.tip?.tip.id).toBe('cash')
    s.addChange(100)
    s.addChange(100)
    run(s, 0.6)
    expect(s.learned.has('cash')).toBe(true)
  })

  it('never hurry a regular who still has a story, but close up on time', () => {
    const s = fresh(66, { learned: ['walk', 'talk'] })
    const c = seat(s)
    expect(s.hasStory(c)).toBe(true)
    run(s, 200)
    expect(c.phase).toBe('eating')
    run(s, 200, () => c.phase === 'leave')
    expect(s.missed).toEqual(['minjae'])
  })

  it('stop the clock while there is something to read', () => {
    const s = fresh(67)
    const c = seat(s)
    const waiting = s.spawn({ type: CUSTOMERS[1], plan: ['milk'], pay: 'card' })
    run(s, 60, () => s.atTill === waiting)
    s.perform({ t: 'cust', id: c.id })
    expect(s.reading).toBe(true)
    const { time } = s
    const { mood } = waiting
    run(s, 60)
    expect([s.time, waiting.mood]).toEqual([time, mood])
    while (s.talk) s.advanceTalk(0)
    run(s, 1)
    expect(s.time).toBeGreaterThan(time)
    expect(s.learned.has('talk')).toBe(true)
  })

  it('bring an easy first ramyeon suggestion on night two, with no harm in getting it wrong', () => {
    const s = new Shift({ night: 2, learned: ['walk'], rng: seeded(68) })
    s['spawnIn'] = Infinity
    run(s, 90, () => !!s.asker)
    const c = s.asker!
    run(s, 4)
    expect(s.target).toMatchObject({ t: 'flavour' })
    const { mood } = c
    for (let i = 0; i < 4; i++) s.perform({ t: 'flavour', pid: 'ramyeon', v: 10 })
    expect(s.asker).toBe(c)
    expect(c.mood).toBe(mood)
    s.perform(s.target!)
    expect(s.found).toHaveLength(1)
    expect(s.learned.has('suggest')).toBe(true)
  })

  it('are remembered, and older saves are not taught the basics again', () => {
    const s = fresh(69)
    s.learn('water')
    const save = afterShift(newSave(), s)
    expect(parseSave(JSON.stringify(save)).learned).toEqual(['walk', 'water'])
    const { learned: _, ...old } = { ...newSave(), night: 4, tasted: ['cup1'], scenes: { minjae: 1, park: 0, sora: 0, okja: 0 } }
    expect(parseSave(JSON.stringify(old)).learned).toEqual(expect.arrayContaining(['box', 'talk', 'suggest']))
    expect(parseSave(JSON.stringify(old)).learned).not.toContain('delivery')
    expect(parseSave(JSON.stringify({ ...old, learned: ['water', 'nonsense', 4] })).learned).toEqual(['water'])
  })

  it('come up over the story without nagging, and do their job', () => {
    let save = newSave()
    let longest = 0
    for (let night = 1; night <= NIGHTS.length; night++) {
      const s = new Shift({ ...perks(save), rng: seeded(900 + night), tutorial: night === 1 })
      const up = Object.fromEntries(TIPS.map((t) => [t.id, 0])) as Record<TipId, number>
      work(s, () => {
        // Stands wherever the next job is, and reads the book when told to
        s.atCounter = !!s.atTill
        const id = s.tip?.tip.id
        if (id && !s.reading) longest = Math.max(longest, ++up[id])
        if (id === 'walk' || id === 'book') s.learn(id)
      })
      expect(s.over).toBe(true)
      save = afterShift(save, s)
    }
    // Nothing nags someone who ignores it
    expect(longest * 0.05).toBeLessThan(RULES.tipSeconds + 1)
    expect(save.learned).toEqual(expect.arrayContaining(['power', 'cash', 'talk', 'suggest', 'box', 'stock', 'water', 'clean']))
  })
})

/** Works like a steady player: one job every couple of seconds. */
function clerk(s: Shift) {
  if (!s.power) return s.perform({ t: 'breaker' })
  const id = s.find(s.idCheck)
  if (id) return s.answerId(id.born <= BORN_BY)
  if (s.talk) return s.advanceTalk(0)
  const c = s.atTill
  if (c) {
    const deal = !c.reminded && s.missedDeal(c)
    if (deal && s.stock[deal] > 0) return s.perform({ t: 'cust', id: c.id })
    if (c.parcel === 'waiting') return s.perform({ t: 'parcel' })
    const i = c.basket.findIndex((x) => !x.scanned)
    if (i >= 0) return s.perform({ t: 'item', i })
    if (c.pay === 'card') return s.perform({ t: 'card' })
    for (const k of CASH_KEYS) while (s.change + k <= s.changeDue) s.addChange(k)
    return
  }
  const lost = s.customers.find((x) => x.phase === 'lost' && !x.moving && x.care < 2)
  if (lost && s.stock.milk > 0) return s.perform({ t: 'cust', id: lost.id })
  if (s.choice) return s.direct(s.choice.options.indexOf(areaOf(s.choice.pid)))
  const puzzled = s.customers.find((x) => ['where', 'asleep'].includes(x.phase) && !x.moving)
  if (puzzled) return s.perform({ t: 'cust', id: puzzled.id })
  const fits = s.asker ? FLAVOURS.filter((x) => s.asker!.wish!.test(x) && s.stock[x.pid] > 0) : []
  if (fits.length) {
    const f = fits.find((x) => !s.tasted.has(x.id)) ?? fits[0]
    return s.perform({ t: 'flavour', pid: f.pid, v: f.v })
  }
  const friend = s.customers.find((x) => x.regular && x.phase === 'eating' && !x.moving && !x.chatted)
  if (friend) return s.perform({ t: 'cust', id: friend.id })
  if (s.held?.kind === 'delivery') return s.perform({ t: 'dropoff' })
  if (s.water < 2) return s.perform({ t: 'water' })
  const b = s.burners.findIndex((x) => x.dirty)
  if (b >= 0) return s.perform({ t: 'burner', i: b })
  const t = s.seats.findIndex((x) => x.dirty)
  if (t >= 0) return s.perform({ t: 'seat', i: t })
  const p = s.puddles.findIndex(Boolean)
  if (p >= 0) return s.perform({ t: 'puddle', i: p })
  if (s.held) {
    if (s.stock[s.held.pid] < RULES.shelfCapacity) return s.perform({ t: 'shelf', pid: s.held.pid })
    return s.perform({ t: 'crate', pid: s.held.pid })
  }
  const old = FRESH.find((pid) => s.expired[pid])
  if (old) return s.perform({ t: 'shelf', pid: old })
  const d = s.delivery.findIndex((x) => x === 'here')
  if (d >= 0) return s.perform({ t: 'delivery', i: d })
  if (s.cat === 'waiting') return s.perform({ t: 'cat' })
  const low = s.products.find((x) => s.stock[x.id] <= 3)
  if (low) s.perform({ t: 'crate', pid: low.id })
}

const work = (s: Shift, look = () => {}) => {
  let ticks = 0
  // Counted in real time, because the night waits while there is something to read
  run(s, RULES.shiftSeconds * 2, () => {
    look()
    if (++ticks % 33 === 0) clerk(s)
    return s.over
  })
}

describe('the whole story', () => {
  it.each([101, 202, 303, 404])('all ten nights can be worked through without jams (seed %i)', (seed) => {
    let save = newSave()
    let helped = 0
    for (let night = 1; night <= NIGHTS.length; night++) {
      const s = new Shift({ ...perks(save), rng: seeded(seed + night) })
      work(s)
      expect(s.over).toBe(true)
      expect(s.clock).toBe('06:00')
      expect(s.stats.served, `night ${night}`).toBeGreaterThan(10)
      expect(s.stats.served).toBeGreaterThan(s.stats.lost * 3)
      expect(s.rating).toBeGreaterThan(3)
      expect(s.profit).toBeGreaterThan(0)
      for (const p of PRODUCTS) {
        expect(s.stock[p.id]).toBeGreaterThanOrEqual(0)
        expect(s.stock[p.id]).toBeLessThanOrEqual(RULES.shelfCapacity)
        expect(s.expired[p.id]).toBeLessThanOrEqual(s.stock[p.id])
      }
      helped += s.stats.helped
      save = afterShift(save, s)
      if (night === CHAPTER_ONE) for (const id of Object.keys(REGULARS) as RegularId[]) {
        expect(save.scenes[id], id).toBe(REGULARS[id].first)
        expect(ending(save, id)).toBe(REGULARS[id].ending?.warm ?? null)
      }
      for (const u of [...UPGRADES.map((x) => x.id), ...LOCKED, ...DECOR.map((x) => x.id)]) save = buy(save, u)
    }
    expect(save.night).toBe(NIGHTS.length + 1)
    expect(helped).toBeGreaterThan(15)
    expect(save.tasted.length).toBeGreaterThan(5)
    expect(save.cat).toBe(true)
    expect(save.upgrades.length).toBeGreaterThanOrEqual(2)
    for (const id of Object.keys(REGULARS) as RegularId[]) {
      expect(save.scenes[id], id).toBe(REGULARS[id].scenes.length)
      expect(ending(save, id, true)).toBe(REGULARS[id].later.warm)
    }
  })

  it('keeps going after the story, with every season coming round', () => {
    const seen = new Set<string>()
    for (let night = 11; night < 23; night++) {
      const s = new Shift({ night, goods: LOCKED as ProductId[], rng: seeded(70 + night) })
      if (s.plan.season) seen.add(s.plan.season)
      work(s)
      expect(s.over).toBe(true)
      expect(s.stats.served, `night ${night}`).toBeGreaterThan(10)
    }
    expect([...seen].sort()).toEqual(Object.keys(SEASONS).sort())
  })

  it('goes badly when nobody works', () => {
    const s = make(22)
    run(s, RULES.shiftSeconds + 60, () => s.over)
    expect(s.stats.served).toBe(0)
    expect(s.stats.lost).toBeGreaterThan(5)
  })
})

const social = { ...quiet, alcohol: false }
const idle = (seed: number, o: ShiftOptions = {}) => {
  const s = make(seed, { night: 2, plan: social, ...o })
  s['spawnIn'] = Infinity
  s.promos = []
  return s
}

describe('a store with a history', () => {
  it('puts keepsakes up for what the player did, and never takes them down', () => {
    expect(keepsakes(newSave())).toEqual([])
    const s = make(80)
    s.cat = 'friend'
    s.tasted.add('cup1')
    const save = afterShift(newSave(), s)
    expect(save.keepsakes).toEqual(['first', 'bowl', 'paw'])
    s.reunited = true
    const later = afterShift(save, s)
    expect(later.keepsakes).toContain('drawing')
    s.reunited = false
    expect(afterShift(later, s).keepsakes).toContain('drawing')
    expect(parseSave(JSON.stringify(later)).keepsakes).toEqual(later.keepsakes)
  })

  it('fills in the board for older saves, by how each story really ended', () => {
    const { keepsakes: _, ...old } = { ...newSave(), night: 7, cat: true, scenes: { minjae: 4, park: 3, sora: 2, okja: 1 }, warmth: { minjae: 8, park: 3, sora: 4, okja: 2 } }
    expect(parseSave(JSON.stringify(old)).keepsakes).toEqual(['first', 'paw', 'minjae'])
  })

  it('can be filled completely over the story', () => {
    let save = newSave()
    for (let night = 1; night <= 24; night++) {
      const s = new Shift({ ...perks(save), rng: seeded(700 + night) })
      work(s)
      save = afterShift(save, s)
    }
    expect(save.keepsakes).toHaveLength(KEEPSAKES.length)
  })

  it('tells the player what each keepsake is, but only once it is up', () => {
    const s = make(81, { keepsakes: ['paw'] })
    expect(s.describe({ t: 'keepsake', id: 'paw' })?.disabled).toBe(true)
    expect(s.describe({ t: 'keepsake', id: 'bowl' })).toBeNull()
    expect(s.describe({ t: 'keepsake', id: 'board' })?.text.en).toContain('1 of 10')
  })
})

describe('reasons to play tomorrow', () => {
  it('asks a favour every night but the first, and it can always be done', () => {
    let save = newSave()
    const asked = new Set<string>()
    let yesterday = ''
    for (let night = 1; night <= 16; night++) {
      const s = new Shift({ ...perks(save), rng: seeded(300 + night) })
      expect(!!s.request).toBe(night > 1)
      work(s)
      if (s.request) { asked.add(s.request.id); expect(s.request.id).not.toBe(yesterday); yesterday = s.request.id; expect(s.request.done, `night ${night} ${s.request.id}`).toBe(s.request.goal) }
      save = afterShift(save, s)
    }
    expect(asked.size).toBe(5)
  })

  it('pays for a favour once, and nothing is lost by ignoring it', () => {
    const s = new Shift({ night: 6, rng: seeded(83) })
    expect(s.request?.id).toBe('tidy')
    s.seats.forEach((x) => { x.dirty = true })
    s.seats.forEach((_, i) => s.perform({ t: 'seat', i }))
    expect(s.stats.bonus).toBe(RULES.requestBonus)
    expect(s.stats.fines).toBe(0)
  })

  it('always leaves enough to tidy when tidying is the favour, even on dry nights', () => {
    for (let seed = 0; seed < 25; seed++) {
      // Unlucky rolls, so nobody would leave a mess by chance
      const roll = seeded(900 + seed)
      const s = new Shift({ night: 21, rng: () => 0.66 + roll() * 0.34 })
      expect(s.request?.id).toBe('tidy')
      expect(!!s.plan.rain).toBe(false)
      work(s)
      expect(s.request?.done, `seed ${seed}`).toBe(3)
    }
  })

  it('counts a free item only once the customer has it', () => {
    const s = new Shift({ night: 7, rng: seeded(84) })
    expect(s.request?.id).toBe('deal')
    s['spawnIn'] = Infinity
    s['pending'] = []
    s.promos = ['milk']
    for (const [left, done] of [[0, 0], [3, 1]]) {
      s.stock.milk = 4
      const c = s.spawn({ plan: ['milk'], pay: 'card' })
      run(s, 60, () => s.atTill === c)
      s.stock.milk = 3
      s.perform({ t: 'cust', id: c.id })
      expect(s.request?.done).toBe(done === 1 ? 0 : done)
      s.stock.milk = left
      run(s, 60, () => s.atTill === c && c.phase === 'till')
      expect(s.request?.done).toBe(done)
      scanAll(s)
      s.perform({ t: 'card' })
    }
  })

  it('knows something about every night to come', () => {
    for (let night = 1; night < 40; night++) {
      const { title, note } = forecast(night)
      expect(title.en && title.ko && note.en && note.ko).toBeTruthy()
      if (night > NIGHTS.length && night % 2) expect(new Shift({ night, rng: seeded(night) }).plan.title).toEqual(title)
    }
  })

  it('shows a story and a ramyeon to pick on the very first night', () => {
    const s = new Shift({ learned: [], rng: seeded(84) })
    const seen = new Set<string>()
    work(s, () => { if (s.asker) seen.add('ramyeon'); if (s.talk) seen.add('story') })
    expect([...seen].sort()).toEqual(['ramyeon', 'story'])
  })

  it('has customers notice things, without repeating themselves', () => {
    const s = make(85, { decor: ['bear', 'fish'], cat: true })
    s['spawnIn'] = Infinity
    s.promos = []
    const said: string[] = []
    for (let i = 0; i < 7; i++) {
      const c = s.spawn({ type: CUSTOMERS[i % 3], plan: ['milk'], pay: 'card' })
      run(s, 60, () => s.atTill === c)
      said.push(c.speech!.en)
      scanAll(s)
      s.perform({ t: 'card' })
    }
    const remarks = said.filter((x) => REMARKS.some((r) => r.line.en === x))
    expect(remarks.length).toBeGreaterThan(2)
    expect(new Set(remarks).size).toBe(remarks.length)
    for (const [en, id] of [['lanterns', 'lanterns'], ['umbrella', 'rain'], ['snow', 'snow']]) expect(said.some((x) => x.includes(en)), id).toBe(false)
  })
})

describe('the ramyeon library', () => {
  it('has somewhere to pick every flavour, and a wish that fits each one', () => {
    for (const f of FLAVOURS) {
      expect(CUBBIES.some((c) => c.pid === f.pid && c.v === f.v), f.id).toBe(true)
      expect(WISHES.some((w) => w.test(f)), f.id).toBe(true)
    }
    expect(FLAVOURS).toHaveLength(18)
  })

  it('keeps whoever is asking out of the way of the shelves', () => {
    for (const c of CUBBIES) expect(Math.hypot(TASTE_SPOT.x - c.x, TASTE_SPOT.z - c.z)).toBeGreaterThan(1)
  })

  it('stands beside the ramyeon machines, never above them', () => {
    for (const c of CUBBIES) expect(c.z + CUBBY.w / 2).toBeLessThan(STATION.z0)
  })

  /** Someone who wants the hottest noodles there are. */
  const asking = (seed: number, o: ShiftOptions = {}) => {
    const s = idle(seed, o)
    const c = s.spawn({ type: CUSTOMERS[2], plan: ['ramyeon'], pay: 'card' })
    c.wish = WISHES[3]
    run(s, 40, () => s.asker === c)
    expect(s.asker).toBe(c)
    return { s, c }
  }

  it('adds a good match to the basket and the book', () => {
    const { s, c } = asking(30)
    const mood = c.mood
    s.perform({ t: 'flavour', pid: 'ramyeon', v: 10 })
    expect(c.basket).toMatchObject([{ pid: 'ramyeon', v: 10 }])
    expect(c.mood).toBeGreaterThan(mood)
    expect(s.found).toEqual(['ramyeon10'])
    expect(afterShift(newSave(), s).tasted).toEqual(['ramyeon10'])
  })

  it('accepts a cup when that is the better answer', () => {
    const { s, c } = asking(31)
    s.perform({ t: 'flavour', pid: 'cup', v: 2 })
    expect(c.basket.map((i) => i.pid)).toEqual(['cup'])
    expect(s.stock.ramyeon).toBe(RULES.startStock)
  })

  it('says what was wrong and points at a good answer, then lets them settle after three misses or a long wait', () => {
    const { s, c } = asking(32)
    expect(s.target).toBeNull()
    // Looking at them explains the job and does nothing
    expect(s.describe({ t: 'cust', id: c.id })).toMatchObject({ disabled: true, text: { en: expect.stringContaining('4 peppers') } })
    s.perform({ t: 'cust', id: c.id })
    expect(c.tries).toBe(0)
    s.perform({ t: 'flavour', pid: 'ramyeon', v: 1 })
    expect(s.asker).toBe(c)
    expect(c.speech?.en).toContain('More peppers')
    const hint = s.target
    expect(hint?.t === 'flavour' && WISHES[3].test(FLAVOURS.find((f) => f.pid === hint.pid && f.v === hint.v)!)).toBe(true)
    s.perform({ t: 'flavour', pid: 'ramyeon', v: 1 })
    expect(s.asker).toBe(c)
    s.perform({ t: 'flavour', pid: 'ramyeon', v: 1 })
    expect(s.asker).toBeNull()
    run(s, 15, () => c.basket.length > 0)
    expect(c.basket).toHaveLength(1)
    const late = asking(33)
    run(late.s, RULES.askSeconds + 1, () => !late.s.asker)
    run(late.s, 15, () => late.c.basket.length > 0)
    expect(late.c.basket).toHaveLength(1)
    expect(late.s.found).toEqual([])
  })

  it('takes a good answer after a miss', () => {
    const { s, c } = asking(35)
    s.perform({ t: 'flavour', pid: 'ramyeon', v: 1 })
    s.perform(s.target!)
    expect(s.asker).toBeNull()
    expect(s.stats.helped).toBe(1)
    expect(WISHES[3].test(FLAVOURS.find((f) => f.pid === c.basket[0].pid && f.v === c.basket[0].v)!)).toBe(true)
  })

  it('has one person ask at a time, so an answer always reaches whoever it is for', () => {
    const s = idle(36)
    const pair = [0, 1].map((i) => {
      const c = s.spawn({ type: CUSTOMERS[2], plan: ['ramyeon'], pay: 'card' })
      c.wish = WISHES[i ? 3 : 0]
      return c
    })
    let most = 0
    const asked: Customer[] = []
    run(s, 80, () => {
      most = Math.max(most, s.customers.filter((c) => c.phase === 'ask' && !c.moving).length)
      const c = s.asker
      if (c && c.speech) {
        asked.push(c)
        const f = s.fitting(c)[0]
        s.perform({ t: 'flavour', pid: f.pid, v: f.v })
        expect(c.basket).toMatchObject([{ pid: f.pid, v: f.v }])
      }
      return asked.length === 2
    })
    expect(most).toBe(1)
    expect(new Set(asked)).toEqual(new Set(pair))
  })

  it('never leaves someone asking for flavours that have sold out', () => {
    const { s, c } = asking(37)
    s.stock.ramyeon = s.stock.cup = 0
    run(s, 1)
    expect(s.asker).toBeNull()
    expect(s.customers).toContain(c)
  })

  it('explains every miss, for wishes and for flavours asked for by name', () => {
    for (const w of [...WISHES, ...FLAVOURS.map(named)]) for (const f of FLAVOURS) if (!w.test(f)) for (const l of ['en', 'ko'] as const) expect(w.miss(f)[l].length).toBeGreaterThan(3)
  })

  it('pays out when the book reaches a milestone', () => {
    const { s } = asking(34, { tasted: FLAVOURS.map((f) => f.id).filter((id) => id !== 'ramyeon10').slice(0, 5) })
    s.perform({ t: 'flavour', pid: 'ramyeon', v: 10 })
    expect(s.stats.bonus).toBe(RULES.tip + BOOK_REWARDS[6])
  })
})

describe('night owls', () => {
  /** Everyone who walks in over a few nights, without letting them stay. */
  const visitors = (night: number, time: number, plan?: Partial<Shift['plan']>) => {
    const seen = new Set<string>()
    for (let seed = 1; seed < 30; seed++) {
      const s = make(seed, { night, plan: { ...quiet, ...plan } })
      s.time = time
      for (let i = 0; i < 12; i++) { seen.add(s.spawn().type.id); s.customers.length = 0 }
    }
    return seen
  }
  const [late, early] = [RULES.shiftSeconds * 0.8, RULES.shiftSeconds * 0.1]

  it('introduces new kinds of people over the first few nights', () => {
    const owls = (night: number, time: number) => NIGHT_OWLS.filter((o) => visitors(night, time).has(o.id)).map((o) => o.id)
    expect(owls(1, late)).toEqual(['pyjama', 'nurse'])
    expect(owls(2, late)).toEqual(['pyjama', 'nurse', 'rider', 'padded'])
    expect(owls(4, late)).toEqual(NIGHT_OWLS.map((o) => o.id))
    expect(visitors(4, late).has('office')).toBe(true)
  })

  it('keeps hikers for the early morning and padded coats out of a heatwave', () => {
    expect(visitors(4, early).has('hiker')).toBe(false)
    expect(visitors(4, late, { season: 'heat' }).has('padded')).toBe(false)
  })

  it('brings in new faces before repeating anyone, one group at a time', () => {
    const s = make(8, { night: 6 })
    s.time = late
    const types = Array.from({ length: 60 }, () => s.spawn().type.id).filter((id) => NIGHT_OWLS.some((o) => o.id === id))
    expect(types).toHaveLength(NIGHT_OWLS.length)
    expect(new Set(types).size).toBe(NIGHT_OWLS.length)
  })

  it('gives everyone something to say in both languages, and something to buy', () => {
    for (const o of NIGHT_OWLS) {
      expect(o.hello.length).toBeGreaterThan(2)
      expect(o.chat.length).toBeGreaterThan(2)
      for (const line of [o.label, ...o.hello, ...o.chat, ...o.banter!.flat()]) { expect(line.en).toMatch(/[a-z]/i); expect(line.ko).toMatch(/[가-힣]/) }
      expect(o.likes.filter((id) => !(LOCKED as ProductId[]).includes(id)).length).toBeGreaterThan(6)
    }
  })

  it('never dresses two friends the same', () => {
    for (let seed = 1; seed < 60; seed++) {
      const s = make(seed, { night: 5 })
      s.time = late
      const [a, b] = s.spawnPair()
      if (a.model === b.model) expect(Math.floor(b.look / 7) - Math.floor(a.look / 7)).toBe(1)
      if (a.type.banter) expect(b.type).toBe(a.type)
    }
  })
})

describe('customers with a life of their own', () => {
  it('sends someone the right way, or the wrong way and back', () => {
    for (const right of [true, false]) {
      const s = idle(40)
      const c = s.spawn({ type: CUSTOMERS[1], plan: ['seaweed'], pay: 'card' })
      c.where = 'seaweed'
      run(s, 40, () => c.phase === 'where' && !c.moving)
      s.perform({ t: 'cust', id: c.id })
      const { options } = s.choice!
      expect(new Set(options).size).toBe(3)
      const at = options.indexOf('gondolaB')
      s.direct(right ? at : (at + 1) % 3)
      expect(s.stats.helped).toBe(right ? 1 : 0)
      run(s, 60, () => s.atTill === c)
      expect(c.basket.map((i) => i.pid)).toEqual(['seaweed'])
    }
  })

  it('keeps friends together from the door to the table and home', () => {
    const s = idle(41)
    const [a, b] = s.spawnPair()
    a.plan = ['kimbap', 'kimbap']
    a.wish = a.where = null
    a.pay = 'card'
    run(s, 80, () => s.atTill === a)
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1.6)
    scanAll(s)
    s.perform({ t: 'card' })
    run(s, 40, () => a.seat >= 0 && b.seat >= 0 && !a.moving && !b.moving)
    expect(b.seat).toBeGreaterThanOrEqual(0)
    expect(b.basket).toHaveLength(1)
    run(s, 80, () => !s.customers.length)
    expect(s.customers).toHaveLength(0)
    expect(s.seats.every((x) => !x.user)).toBe(true)
    expect(s.stats.ratings).toHaveLength(1)
  })

  it('reunites the lost child, whether or not anyone helped', () => {
    for (const kind of [true, false]) {
      const s = idle(42, { plan: { ...social, events: [{ at: 0.001, id: 'child' }] } })
      run(s, 30, () => s.customers.some((c) => c.phase === 'lost' && !c.moving))
      const dana = s.customers[0]
      if (kind) {
        s.perform({ t: 'cust', id: dana.id })
        s.perform({ t: 'cust', id: dana.id })
        expect(s.stock.milk).toBe(RULES.startStock - 1)
      }
      run(s, 150, () => !s.customers.length)
      expect(s.customers).toHaveLength(0)
      expect(s.stats.helped).toBe(kind ? 1 : 0)
    }
  })

  it('frees the seat of someone who fell asleep, woken or not', () => {
    for (const woken of [true, false]) {
      const s = idle(43)
      const c = s.spawn({ type: CUSTOMERS[0], plan: [] })
      Object.assign(c, { phase: 'asleep', timer: RULES.napSeconds, seat: 0, x: -4.6, z: 3.65, entered: true })
      s.seats[0].user = c.id
      run(s, 1)
      expect(s.describe({ t: 'cust', id: c.id })?.hold).toBeGreaterThan(0)
      if (woken) s.perform({ t: 'cust', id: c.id })
      else run(s, RULES.napSeconds + 1, () => c.phase === 'leave')
      expect(c.phase).toBe('leave')
      expect(s.seats[0].user).toBe(0)
      expect(s.stats.helped).toBe(woken ? 1 : 0)
    }
  })

  it('lets two regulars talk to each other over a meal', () => {
    const s = idle(44)
    const pair = (['park', 'minjae'] as const).map((id, i) => {
      const c = s.spawn({ type: REGULARS[id].type, regular: id, model: REGULARS[id].model, plan: [] })
      Object.assign(c, { phase: 'eating', timer: 20, seat: i, x: [-4.6, -3][i], z: 3.65, entered: true, chatted: true })
      s.seats[i].user = c.id
      return c
    })
    const said = new Set<string>()
    run(s, 14, () => { for (const c of pair) if (c.speech) said.add(c.speech.en); return false })
    expect(said.size).toBeGreaterThanOrEqual(3)
    run(s, 60, () => !s.customers.length)
    expect(s.customers).toHaveLength(0)
  })
})

describe('reasons to come back', () => {
  it('only sells new products once they are bought', () => {
    const s = make(50)
    for (const pid of LOCKED) {
      expect(s.stock[pid]).toBe(0)
      expect(s.describe({ t: 'crate', pid })).toBeNull()
      expect(s.describe({ t: 'shelf', pid })).toBeNull()
    }
    expect(s.alerts).toEqual([])
    const save = buy({ ...newSave(), money: 100000 }, 'figure')
    expect(save.goods).toEqual(['figure'])
    expect(new Shift({ ...perks(save), night: 2, plan: quiet }).stock.figure).toBe(RULES.startStock)
  })

  it('shows, hides and remembers decorations, and they cheer people up', () => {
    let save = buy({ ...newSave(), money: 100000 }, 'bear')
    expect(save.shown).toEqual(['bear'])
    expect(make(51, { decor: save.shown }).spawn({ plan: [] }).mood).toBeGreaterThan(RULES.startMood)
    save = arrange(save, 'bear')
    expect(save.shown).toEqual([])
    expect(save.decor).toEqual(['bear'])
    expect(arrange(save, 'fish')).toBe(save)
  })

  it('keeps saves made before these features existed', () => {
    const old = { version: 2, night: 4, money: 9000, upgrades: ['tank'], scenes: { minjae: 2, park: 1, sora: 1 }, warmth: { minjae: 4, park: 2, sora: 1 }, cat: true, best: 50000 }
    expect(parseSave(JSON.stringify(old))).toMatchObject({ night: 4, money: 9000, goods: [], tasted: [], scenes: { minjae: 2, okja: 0 } })
  })
})

describe('saving', () => {
  it('survives a round trip', () => {
    const save = { ...newSave(), night: 3, money: 41000, upgrades: ['tank' as const], cat: true, keepsakes: ['first' as const, 'paw' as const] }
    expect(parseSave(JSON.stringify(save))).toEqual(save)
  })

  it('ignores damaged or tampered data', () => {
    expect(parseSave('{nope')).toEqual(newSave())
    expect(parseSave(null)).toEqual(newSave())
    const odd = parseSave(JSON.stringify({ version: 2, night: 'x', money: null, upgrades: ['tank', 'evil'], scenes: { minjae: 99 } }))
    expect(odd.night).toBe(1)
    expect(odd.upgrades).toEqual(['tank'])
    expect(odd.scenes.minjae).toBe(REGULARS.minjae.scenes.length)
  })

  it('will not sell an upgrade you cannot afford or already own', () => {
    const poor = { ...newSave(), money: 100 }
    expect(buy(poor, 'tank')).toBe(poor)
    const rich = buy({ ...newSave(), money: 90000 }, 'tank')
    expect(rich.upgrades).toEqual(['tank'])
    expect(buy(rich, 'tank')).toBe(rich)
  })
})
