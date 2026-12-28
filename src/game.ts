import { CUSTOMERS, PRODUCTS, RULES, WON, product, type CustomerType, type ProductId } from './data'
import { BURNERS, COOK_WAIT, QUEUE, SEATS, SEAT_WAIT, SHELVES, STREET, findPath, type Point, type Spot } from './layout'

export type Phase =
  | 'shop' | 'pick' | 'queue' | 'till' | 'fetch' | 'return'
  | 'cook' | 'cooking' | 'seat' | 'eating' | 'leave' | 'gone'

export interface Item { pid: ProductId; scanned: boolean }

export interface Customer {
  id: number
  type: CustomerType
  look: number
  x: number
  z: number
  heading: number
  moving: boolean
  path: Point[]
  dest: Spot | null
  phase: Phase
  timer: number
  mood: number
  plan: ProductId[]
  basket: Item[]
  pay: 'card' | 'cash'
  tender: number
  reminded: boolean
  chatted: boolean
  burner: number
  seat: number
  stays: boolean
  served: boolean
  speech: string
  speechTime: number
}

export type Action =
  | { t: 'item'; i: number }
  | { t: 'cust'; id: number }
  | { t: 'card' }
  | { t: 'shelf'; pid: ProductId }
  | { t: 'crate'; pid: ProductId }
  | { t: 'water' }
  | { t: 'burner'; i: number }
  | { t: 'seat'; i: number }

/** `hold` is seconds the key must be held. `repeat` keeps firing while held. */
export interface Prompt { text: string; hold?: number; repeat?: boolean; disabled?: boolean }

export type GameEvent =
  | { t: 'sound'; name: 'door' | 'scan' | 'pay' | 'error' | 'stock' | 'lift' | 'wipe' | 'water' | 'sizzle' | 'chat' }
  | { t: 'toast'; text: string; tone: 'good' | 'bad' | 'info' }

export interface Alert { text: string; urgent: boolean }

export class Shift {
  time = 0
  over = false
  customers: Customer[] = []
  queue: number[] = []
  stock = Object.fromEntries(PRODUCTS.map((p) => [p.id, RULES.startStock])) as Record<ProductId, number>
  held: { pid: ProductId; count: number } | null = null
  water = RULES.waterMax
  burners = BURNERS.map(() => ({ user: 0, dirty: false }))
  seats = SEATS.map(() => ({ user: 0, dirty: false }))
  promos: ProductId[]
  change = 0
  stats = { revenue: 0, costs: 0, served: 0, lost: 0, deals: 0, chats: 0, cleaned: 0, bowls: 0, ratings: [] as number[] }
  events: GameEvent[] = []

  private nextId = 1
  private spawnIn = 3
  private rng: () => number

  constructor(rng: () => number = Math.random) {
    this.rng = rng
    const pool: ProductId[] = ['coffee', 'milk', 'choco', 'chips', 'water', 'kimbap']
    this.promos = [0, 1].map(() => pool.splice(Math.floor(rng() * pool.length), 1)[0])
  }

  get clock(): string {
    const hours = RULES.startHour + Math.min(1, this.time / RULES.shiftSeconds) * RULES.shiftHours
    const minutes = Math.floor(hours * 60 + 1e-6)
    return `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
  }

  get profit() { return this.stats.revenue - this.stats.costs }

  get rating() {
    const r = this.stats.ratings
    return r.length ? r.reduce((a, b) => a + b, 0) / r.length : 0
  }

  get atTill(): Customer | null {
    const c = this.customers.find((c) => c.id === this.queue[0])
    return c && c.phase === 'till' ? c : null
  }

  get allScanned() { return !!this.atTill && this.atTill.basket.every((i) => i.scanned) }

  isPromo(pid: ProductId) { return this.promos.includes(pid) }

  total(items: Item[]): number {
    return PRODUCTS.reduce((sum, p) => {
      const n = items.filter((i) => i.pid === p.id).length
      return sum + p.price * (this.isPromo(p.id) ? Math.ceil(n / 2) : n)
    }, 0)
  }

  /** The 1+1 product this customer has only half claimed, if any. */
  missedDeal(c: Customer): ProductId | null {
    return this.promos.find((pid) => c.basket.filter((i) => i.pid === pid).length % 2 === 1) ?? null
  }

  get changeDue() { return this.atTill ? this.atTill.tender - this.total(this.atTill.basket) : 0 }

  get awaitingChange() { return this.allScanned && this.atTill!.pay === 'cash' }

  addChange(n: number) {
    if (!this.awaitingChange) return
    this.change += n
    this.sound('stock')
  }

  clearChange() { this.change = 0 }

  giveChange() {
    const c = this.atTill
    if (!c || !this.awaitingChange) return
    if (this.change === this.changeDue) return this.completeSale(c)
    this.say(c, this.change > this.changeDue ? "That's too much. Count again?" : "I think I'm short some change.")
    c.mood -= 8
    this.change = 0
    this.sound('error')
  }

  describe(a: Action): Prompt | null {
    switch (a.t) {
      case 'item': {
        const item = this.atTill?.basket[a.i]
        return item && !item.scanned ? { text: `Scan ${product(item.pid).name}` } : null
      }
      case 'cust': {
        const c = this.customers.find((c) => c.id === a.id)
        if (!c) return null
        if (c.phase === 'till' && !c.reminded) {
          const pid = this.missedDeal(c)
          if (pid && this.stock[pid] > 0) return { text: `Tell them ${product(pid).name} is 1+1` }
        }
        return c.phase === 'eating' && !c.moving && !c.chatted ? { text: `Chat with the ${c.type.label.toLowerCase()}` } : null
      }
      case 'card':
        if (!this.atTill) return null
        if (!this.allScanned) return { text: 'Scan every item first', disabled: true }
        return this.atTill.pay === 'card' ? { text: 'Take card payment' } : { text: 'Paying cash: count change with 1–4', disabled: true }
      case 'shelf': {
        const p = product(a.pid)
        const n = this.stock[a.pid]
        if (this.held?.pid === a.pid) {
          return n >= RULES.shelfCapacity ? { text: `${p.name} shelf is full`, disabled: true } : { text: `Stock ${p.name} (${n}/${RULES.shelfCapacity})`, repeat: true }
        }
        return { text: `${p.name}: ${n} left${this.held ? '' : '. Boxes are in the storeroom'}`, disabled: true }
      }
      case 'crate': {
        const p = product(a.pid)
        if (this.held?.pid === a.pid) return { text: `Put ${p.name} box back` }
        return { text: `${this.held ? 'Swap for' : 'Take'} ${p.name} box (${WON(this.boxCost(a.pid, RULES.boxSize))})` }
      }
      case 'water':
        return this.water < RULES.waterMax ? { text: `Refill cooker water (${this.water}/${RULES.waterMax})`, hold: 1.2 } : { text: 'Cooker water is full', disabled: true }
      case 'burner':
        return this.burners[a.i].dirty ? { text: 'Wipe up the spill', hold: 1 } : null
      case 'seat':
        return this.seats[a.i].dirty ? { text: 'Clear the table', hold: 1 } : null
    }
  }

  perform(a: Action) {
    const p = this.describe(a)
    if (!p || p.disabled) return
    switch (a.t) {
      case 'item':
        this.atTill!.basket[a.i].scanned = true
        this.sound('scan')
        if (this.allScanned) this.beginPayment(this.atTill!)
        break
      case 'cust': {
        const c = this.customers.find((c) => c.id === a.id)!
        if (c.phase === 'till') {
          c.reminded = true
          c.mood = Math.min(100, c.mood + 15)
          c.phase = 'fetch'
          this.change = 0
          this.stats.deals++
          this.say(c, 'Oh, one is free? Be right back!')
          this.go(c, SHELVES[this.missedDeal(c)!].stand)
        } else {
          c.chatted = true
          c.mood = Math.min(100, c.mood + 15)
          c.timer += 3
          this.stats.chats++
          this.say(c, this.pick(c.type.chat), 6)
          this.sound('chat')
        }
        break
      }
      case 'card':
        this.completeSale(this.atTill!)
        break
      case 'shelf':
        this.stock[a.pid]++
        if (--this.held!.count === 0) this.held = null
        this.sound('stock')
        break
      case 'crate': {
        const same = this.held?.pid === a.pid
        if (this.held) this.stats.costs -= this.boxCost(this.held.pid, this.held.count)
        this.held = same ? null : { pid: a.pid, count: RULES.boxSize }
        if (this.held) this.stats.costs += this.boxCost(a.pid, RULES.boxSize)
        this.sound('lift')
        break
      }
      case 'water':
        this.water = RULES.waterMax
        this.sound('water')
        break
      case 'burner':
        this.burners[a.i].dirty = false
        this.stats.cleaned++
        this.sound('wipe')
        break
      case 'seat':
        this.seats[a.i].dirty = false
        this.stats.cleaned++
        this.sound('wipe')
        break
    }
  }

  get alerts(): Alert[] {
    const out: Alert[] = []
    const waiting = this.queue.length
    if (this.atTill) out.push({ text: waiting > 1 ? `${waiting} people at the till` : 'Customer at the till', urgent: waiting > 1 })
    if (this.water === 0) out.push({ text: 'Ramyeon cooker is out of water', urgent: true })
    for (const p of PRODUCTS) if (this.stock[p.id] === 0) out.push({ text: `${p.name} sold out`, urgent: true })
    const spills = this.burners.filter((b) => b.dirty).length
    if (spills) out.push({ text: spills > 1 ? 'Both ramyeon burners need wiping' : 'Ramyeon spill to wipe', urgent: spills > 1 })
    const dirty = this.seats.filter((s) => s.dirty).length
    if (dirty) out.push({ text: `${dirty} table ${dirty > 1 ? 'spots' : 'spot'} to clear`, urgent: dirty > 3 })
    for (const p of PRODUCTS) if (this.stock[p.id] > 0 && this.stock[p.id] <= 2) out.push({ text: `${p.name} running low`, urgent: false })
    if (this.water === 1) out.push({ text: 'Cooker water is low', urgent: false })
    return out
  }

  update(dt: number) {
    if (this.over) return
    this.time += dt
    this.spawnIn -= dt
    const f = this.time / RULES.shiftSeconds
    if (this.spawnIn <= 0 && f < RULES.lastEntryFraction && this.customers.length < 9) {
      this.spawn()
      const gap = f < 0.3 ? 12 : f < 0.7 ? 18 : 14
      this.spawnIn = gap * (0.7 + this.rng() * 0.6)
    }
    for (const c of this.customers) this.step(c, dt)
    this.customers = this.customers.filter((c) => c.phase !== 'gone')
    const past = this.time - RULES.shiftSeconds
    if (past >= 0 && (this.customers.length === 0 || past > RULES.overtimeSeconds)) this.over = true
  }

  spawn(type: CustomerType = this.pick(CUSTOMERS), plan?: ProductId[]): Customer {
    const from = this.pick(STREET)
    const c: Customer = {
      id: this.nextId++, type, look: Math.floor(this.rng() * 1000),
      x: from.x, z: from.z, heading: Math.PI, moving: false, path: [], dest: null,
      phase: 'shop', timer: 0, mood: RULES.startMood,
      plan: plan ? [...plan] : this.makePlan(type), basket: [],
      pay: this.rng() < type.cashChance ? 'cash' : 'card', tender: 0,
      reminded: false, chatted: false, burner: -1, seat: -1,
      stays: this.rng() < type.staysChance, served: false, speech: '', speechTime: 0,
    }
    this.customers.push(c)
    this.sound('door')
    return c
  }

  private makePlan(type: CustomerType): ProductId[] {
    const wanted = new Set<ProductId>()
    const size = 1 + Math.floor(this.rng() * 3)
    for (let i = 0; i < size; i++) wanted.add(this.pick(type.likes))
    return [...wanted].flatMap((pid) => (this.isPromo(pid) && this.rng() < 0.45 ? [pid, pid] : [pid]))
  }

  private step(c: Customer, dt: number) {
    if (c.speechTime > 0 && (c.speechTime -= dt) <= 0) c.speech = ''
    const arrived = this.walk(c, dt)
    if (['queue', 'till', 'cook', 'seat'].includes(c.phase)) {
      const rate = c.phase === 'till' ? 0.35 : 0.9
      c.mood -= (rate * dt) / c.type.patience
      if (c.mood <= 0) return this.walkOut(c)
    }
    if (c.phase === 'queue') {
      const slot = this.queue.indexOf(c.id)
      const spot = QUEUE[Math.min(slot, QUEUE.length - 1)]
      if (c.dest !== spot) this.go(c, spot)
      else if (arrived && slot === 0) {
        c.phase = 'till'
        this.change = 0
        this.say(c, this.pick(c.type.hello))
      }
      return
    }
    if (!arrived) return
    switch (c.phase) {
      case 'shop': {
        const next = c.plan[0]
        if (next) {
          c.phase = 'pick'
          c.timer = 1.1
          this.go(c, SHELVES[next].stand)
        } else if (c.basket.length) {
          c.phase = 'queue'
          this.queue.push(c.id)
        } else {
          this.stats.lost++
          this.leave(c)
        }
        break
      }
      case 'pick': {
        if ((c.timer -= dt) > 0) break
        const pid = c.plan.shift()!
        if (this.stock[pid] > 0) {
          this.stock[pid]--
          c.basket.push({ pid, scanned: false })
        } else {
          c.mood -= 15
          this.say(c, `No ${product(pid).name.toLowerCase()} left?`)
        }
        c.phase = 'shop'
        break
      }
      case 'fetch': {
        const pid = this.missedDeal(c)
        if (pid && this.stock[pid] > 0) {
          this.stock[pid]--
          c.basket.push({ pid, scanned: false })
        }
        c.phase = 'return'
        this.go(c, QUEUE[0])
        break
      }
      case 'return':
        c.phase = 'till'
        if (this.allScanned) this.beginPayment(c)
        break
      case 'cook': {
        const i = this.burners.findIndex((b) => !b.user && !b.dirty)
        if (i >= 0 && this.water > 0) {
          this.burners[i].user = c.id
          this.water--
          c.burner = i
          c.phase = 'cooking'
          c.timer = RULES.cookSeconds
          this.go(c, BURNERS[i])
        } else {
          if (c.dest !== COOK_WAIT) this.go(c, COOK_WAIT)
          if (!c.speech) this.say(c, this.water === 0 ? 'The cooker has no water…' : 'Waiting for a clean burner.', 5)
        }
        break
      }
      case 'cooking':
        if (c.timer === RULES.cookSeconds) this.sound('sizzle')
        if ((c.timer -= dt) > 0) break
        this.burners[c.burner] = { user: 0, dirty: this.rng() < 0.35 }
        c.burner = -1
        this.stats.bowls++
        c.phase = 'seat'
        break
      case 'seat': {
        const free = this.seats.flatMap((s, i) => (!s.user && !s.dirty ? [i] : []))
        if (free.length) {
          c.seat = this.pick(free)
          this.seats[c.seat].user = c.id
          c.phase = 'eating'
          c.timer = RULES.eatSeconds
          this.go(c, SEATS[c.seat])
        } else {
          if (c.dest !== SEAT_WAIT) this.go(c, SEAT_WAIT)
          if (!c.speech) this.say(c, 'Nowhere clean to sit…', 5)
        }
        break
      }
      case 'eating':
        if ((c.timer -= dt) > 0) break
        this.seats[c.seat] = { user: 0, dirty: this.rng() < 0.7 }
        c.seat = -1
        this.leave(c)
        break
      case 'leave':
        c.phase = 'gone'
        break
    }
  }

  private beginPayment(c: Customer) {
    const total = this.total(c.basket)
    c.tender = Math.ceil(total / 5000) * 5000
    if (c.tender % 10000 && this.rng() < 0.4) c.tender += 5000
    this.say(c, c.pay === 'card' ? 'Card, please.' : `Here's ${WON(c.tender)}.`)
  }

  private completeSale(c: Customer) {
    const total = this.total(c.basket)
    const missed = this.missedDeal(c)
    this.stats.revenue += total
    this.stats.served++
    c.served = true
    this.change = 0
    this.queue.shift()
    this.sound('pay')
    this.toast(`+${WON(total)}`, 'good')
    if (missed && !c.reminded && this.stock[missed] > 0 && this.rng() < 0.5) {
      c.mood -= 12
      this.say(c, `Wait, wasn't the ${product(missed).name.toLowerCase()} 1+1?`)
    } else this.say(c, 'Thanks. See you again!')
    const has = (pid: ProductId) => c.basket.some((i) => i.pid === pid)
    if (has('ramyeon')) c.phase = 'cook'
    else if (c.stays && (has('dosirak') || has('kimbap'))) c.phase = 'seat'
    else this.leave(c)
  }

  private walkOut(c: Customer) {
    if (!c.served) {
      for (const i of c.basket) this.stock[i.pid] = Math.min(RULES.shelfCapacity, this.stock[i.pid] + 1)
      c.basket = []
      this.stats.lost++
    }
    this.queue = this.queue.filter((id) => id !== c.id)
    this.change = 0
    c.mood = 0
    this.say(c, c.served ? "I'll eat it at home…" : "I can't wait any longer.")
    this.toast(c.served ? 'A customer gave up on eating here' : 'A customer walked out', 'bad')
    this.sound('error')
    this.leave(c)
  }

  private leave(c: Customer) {
    this.stats.ratings.push(Math.max(1, Math.min(5, Math.round(c.mood / 20))))
    c.phase = 'leave'
    this.go(c, this.pick(STREET))
  }

  private go(c: Customer, dest: Spot) {
    c.dest = dest
    c.path = findPath(c, dest) ?? [dest]
    c.moving = true
  }

  private walk(c: Customer, dt: number): boolean {
    let left = c.type.speed * dt
    c.moving = c.path.length > 0
    while (c.path.length && left > 0) {
      const p = c.path[0]
      const dx = p.x - c.x
      const dz = p.z - c.z
      const d = Math.hypot(dx, dz)
      if (d > 0.001) c.heading = Math.atan2(dx, dz)
      if (d <= left) { c.x = p.x; c.z = p.z; left -= d; c.path.shift() } else {
        c.x += (dx / d) * left
        c.z += (dz / d) * left
        left = 0
      }
    }
    if (c.path.length) return false
    if (c.dest) c.heading = c.dest.face
    return true
  }

  private boxCost(pid: ProductId, count: number) { return Math.round((product(pid).price * RULES.wholesale * count) / 10) * 10 }
  private say(c: Customer, text: string, seconds = 3.5) { c.speech = text; c.speechTime = seconds }
  private pick<T>(list: readonly T[]): T { return list[Math.floor(this.rng() * list.length)] }
  private sound(name: Extract<GameEvent, { t: 'sound' }>['name']) { this.events.push({ t: 'sound', name }) }
  private toast(text: string, tone: 'good' | 'bad' | 'info') { this.events.push({ t: 'toast', text, tone }) }
}
