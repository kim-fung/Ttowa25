import { describe, expect, it } from 'vitest'
import { BOOK_REWARDS, BORN_BY, CASH_KEYS, CUSTOMERS, DECOR, FLAVOURS, FRESH, LOCKED, PRODUCTS, RULES, UPGRADES, WISHES, product, type ProductId } from './data'
import { Shift, type Customer, type ShiftOptions } from './game'
import { ASK_SPOT, BREAKER, BURNERS, CAT, COOKER_TOP, COOK_WAIT, CRATES, CUBBIES, DROPOFF, PLAYER_START, PUDDLES, QUEUE, SEATS, SEAT_WAIT, SHELVES, STATION, STREET, blocked, findPath } from './layout'
import { afterShift, arrange, buy, ending, newSave, parseSave, perks } from './save'
import { CHAPTER_ONE, NIGHTS, REGULARS, SEASONS, TUTORIAL, type Night, type RegularId } from './story'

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
  const spots = [...Object.values(SHELVES).map((s) => s.stand), ...QUEUE, ...BURNERS, COOK_WAIT, ...SEATS, SEAT_WAIT, ASK_SPOT]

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
    const mood = c.mood
    s.addChange(100000)
    s.giveChange()
    expect(s.stats.served).toBe(0)
    expect(c.mood).toBeLessThan(mood)
    s.addChange(s.changeDue)
    s.giveChange()
    expect(s.stats.served).toBe(1)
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
  it('holds the clock until each job has been tried', () => {
    const s = make(19, { tutorial: true })
    run(s, 30, () => !!s.atTill)
    expect(s.time).toBe(0)
    expect(s.tutorial?.id).toBe('scan')
    scanAll(s)
    expect(s.tutorial?.id).toBe('pay')
    s.perform({ t: 'card' })
    s.perform({ t: 'crate', pid: 'choco' })
    s.perform({ t: 'shelf', pid: 'choco' })
    s.perform({ t: 'water' })
    expect(s.tutorial?.id).toBe('wipe')
    s.perform({ t: 'seat', i: 0 })
    expect(s.tutorial).toBeNull()
    run(s, 1)
    expect(s.time).toBeGreaterThan(0)
  })

  it('copes with jobs done early, and can be skipped', () => {
    const s = make(20, { tutorial: true })
    s.perform({ t: 'water' })
    s.perform({ t: 'seat', i: 0 })
    s.perform({ t: 'crate', pid: 'choco' })
    s.perform({ t: 'shelf', pid: 'choco' })
    run(s, 30, () => !!s.atTill)
    scanAll(s)
    s.perform({ t: 'card' })
    expect(s.tutorial).toBeNull()
    const t = make(21, { tutorial: true })
    t.skipTutorial()
    expect(t.step).toBe(TUTORIAL.length)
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
    return s.giveChange()
  }
  const lost = s.customers.find((x) => x.phase === 'lost' && !x.moving && x.care < 2)
  if (lost && s.stock.milk > 0) return s.perform({ t: 'cust', id: lost.id })
  if (s.choice) return s.direct(s.choice.options.indexOf(product(s.choice.pid).fixture))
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

const work = (s: Shift) => {
  let next = 0
  run(s, RULES.shiftSeconds + 60, () => {
    if (s.time > next) { clerk(s); next = s.time + 1.6 }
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

describe('the ramyeon library', () => {
  it('has somewhere to pick every flavour, and a wish that fits each one', () => {
    for (const f of FLAVOURS) {
      expect(CUBBIES.some((c) => c.pid === f.pid && c.v === f.v), f.id).toBe(true)
      expect(WISHES.some((w) => w.test(f)), f.id).toBe(true)
    }
    expect(FLAVOURS).toHaveLength(18)
  })

  it('stays clear of the cookers and water tank below it', () => {
    const above = CUBBIES.filter((c) => c.z > STATION.z0)
    expect(above.length).toBeGreaterThan(0)
    for (const c of above) expect(c.y - 0.022 - COOKER_TOP).toBeGreaterThan(0.05)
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

  it('lets them settle after two misses or a long wait', () => {
    const { s, c } = asking(32)
    s.perform({ t: 'flavour', pid: 'ramyeon', v: 1 })
    expect(s.asker).toBe(c)
    s.perform({ t: 'flavour', pid: 'ramyeon', v: 1 })
    expect(s.asker).toBeNull()
    expect(c.basket).toHaveLength(1)
    const late = asking(33)
    run(late.s, RULES.askSeconds + 1, () => !late.s.asker)
    expect(late.c.basket).toHaveLength(1)
    expect(late.s.found).toEqual([])
  })

  it('pays out when the book reaches a milestone', () => {
    const { s } = asking(34, { tasted: FLAVOURS.map((f) => f.id).filter((id) => id !== 'ramyeon10').slice(0, 5) })
    s.perform({ t: 'flavour', pid: 'ramyeon', v: 10 })
    expect(s.stats.bonus).toBe(RULES.tip + BOOK_REWARDS[6])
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
    expect(make(51, { decor: perks(save).decor }).spawn({ plan: [] }).mood).toBeGreaterThan(RULES.startMood)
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
    const save = { ...newSave(), night: 3, money: 41000, upgrades: ['tank' as const], cat: true }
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
