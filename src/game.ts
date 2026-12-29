import { CUSTOMERS, PRODUCTS, RULES, WON, product, tx, type CustomerType, type ProductId, type Text } from './data'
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
  speech: Text | null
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
export interface Prompt { text: Text; hold?: number; repeat?: boolean; disabled?: boolean }

export type GameEvent =
  | { t: 'sound'; name: 'door' | 'scan' | 'pay' | 'error' | 'stock' | 'lift' | 'wipe' | 'water' | 'sizzle' | 'chat' }
  | { t: 'toast'; text: Text; tone: 'good' | 'bad' | 'info' }

export interface Alert { text: Text; urgent: boolean }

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
    this.say(c, this.change > this.changeDue ? tx("That's too much. Count again?", '거스름돈이 더 많은데요? 다시 세어 보세요.') : tx("I think I'm short some change.", '거스름돈이 모자란 것 같아요.'))
    c.mood -= 8
    this.change = 0
    this.sound('error')
  }

  describe(a: Action): Prompt | null {
    switch (a.t) {
      case 'item': {
        const item = this.atTill?.basket[a.i]
        if (!item || item.scanned) return null
        const p = product(item.pid)
        return { text: tx(`Scan ${p.name}`, `${p.ko} 스캔하기`) }
      }
      case 'cust': {
        const c = this.customers.find((c) => c.id === a.id)
        if (!c) return null
        if (c.phase === 'till' && !c.reminded) {
          const pid = this.missedDeal(c)
          if (pid && this.stock[pid] > 0) return { text: tx(`Tell them ${product(pid).name} is 1+1`, `${product(pid).ko} 1+1 행사라고 알려 주기`) }
        }
        return c.phase === 'eating' && !c.moving && !c.chatted ? { text: tx(`Chat with the ${c.type.label.en.toLowerCase()}`, `${c.type.label.ko}과 이야기하기`) } : null
      }
      case 'card':
        if (!this.atTill) return null
        if (!this.allScanned) return { text: tx('Scan every item first', '먼저 상품을 모두 스캔하세요'), disabled: true }
        return this.atTill.pay === 'card' ? { text: tx('Take card payment', '카드 결제하기') } : { text: tx('Paying cash: count change with 1–4', '현금 결제: 1–4 키로 거스름돈 세기'), disabled: true }
      case 'shelf': {
        const p = product(a.pid)
        const n = this.stock[a.pid]
        if (this.held?.pid === a.pid) {
          return n >= RULES.shelfCapacity ? { text: tx(`${p.name} shelf is full`, `${p.ko} 진열대가 가득 찼어요`), disabled: true } : { text: tx(`Stock ${p.name} (${n}/${RULES.shelfCapacity})`, `${p.ko} 채우기 (${n}/${RULES.shelfCapacity})`), repeat: true }
        }
        return { text: tx(`${p.name}: ${n} left${this.held ? '' : '. Boxes are in the storeroom'}`, `${p.ko}: ${n}개 남음${this.held ? '' : '. 상자는 창고에 있어요'}`), disabled: true }
      }
      case 'crate': {
        const p = product(a.pid)
        if (this.held?.pid === a.pid) return { text: tx(`Put ${p.name} box back`, `${p.ko} 상자 돌려놓기`) }
        const cost = WON(this.boxCost(a.pid, RULES.boxSize))
        return { text: tx(`${this.held ? 'Swap for' : 'Take'} ${p.name} box (${cost})`, `${p.ko} 상자${this.held ? '로 바꾸기' : ' 들기'} (${cost})`) }
      }
      case 'water':
        return this.water < RULES.waterMax ? { text: tx(`Refill cooker water (${this.water}/${RULES.waterMax})`, `조리기 물 채우기 (${this.water}/${RULES.waterMax})`), hold: 1.2 } : { text: tx('Cooker water is full', '조리기 물이 가득 찼어요'), disabled: true }
      case 'burner':
        return this.burners[a.i].dirty ? { text: tx('Wipe up the spill', '흘린 국물 닦기'), hold: 1 } : null
      case 'seat':
        return this.seats[a.i].dirty ? { text: tx('Clear the table', '자리 치우기'), hold: 1 } : null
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
          this.say(c, tx('Oh, one is free? Be right back!', '아, 하나 더 주는 거예요? 금방 가져올게요!'))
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
    if (this.atTill) out.push({ text: waiting > 1 ? tx(`${waiting} people at the till`, `계산대에 ${waiting}명 대기 중`) : tx('Customer at the till', '계산대에 손님이 있어요'), urgent: waiting > 1 })
    if (this.water === 0) out.push({ text: tx('Ramyeon cooker is out of water', '라면 조리기에 물이 없어요'), urgent: true })
    for (const p of PRODUCTS) if (this.stock[p.id] === 0) out.push({ text: tx(`${p.name} sold out`, `${p.ko} 품절`), urgent: true })
    const spills = this.burners.filter((b) => b.dirty).length
    if (spills) out.push({ text: spills > 1 ? tx('Both ramyeon burners need wiping', '라면 화구 두 곳 모두 닦아야 해요') : tx('Ramyeon spill to wipe', '흘린 라면 국물 닦기'), urgent: spills > 1 })
    const dirty = this.seats.filter((s) => s.dirty).length
    if (dirty) out.push({ text: tx(`${dirty} table ${dirty > 1 ? 'spots' : 'spot'} to clear`, `치울 자리 ${dirty}곳`), urgent: dirty > 3 })
    for (const p of PRODUCTS) if (this.stock[p.id] > 0 && this.stock[p.id] <= 2) out.push({ text: tx(`${p.name} running low`, `${p.ko} 얼마 안 남음`), urgent: false })
    if (this.water === 1) out.push({ text: tx('Cooker water is low', '조리기 물 부족'), urgent: false })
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
      stays: this.rng() < type.staysChance, served: false, speech: null, speechTime: 0,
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
    if (c.speechTime > 0 && (c.speechTime -= dt) <= 0) c.speech = null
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
          this.say(c, tx(`No ${product(pid).name.toLowerCase()} left?`, `${product(pid).ko} 없어요?`))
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
          if (!c.speech) this.say(c, this.water === 0 ? tx('The cooker has no water…', '조리기에 물이 없네…') : tx('Waiting for a clean burner.', '지금 쓸 수 있는 화구가 없네요.'), 5)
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
          if (!c.speech) this.say(c, tx('Nowhere clean to sit…', '앉을 만한 자리가 없네…'), 5)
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
    this.say(c, c.pay === 'card' ? tx('Card, please.', '카드로 할게요.') : tx(`Here's ${WON(c.tender)}.`, `여기 ${WON(c.tender)}이요.`))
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
    this.toast(tx(`+${WON(total)}`, `+${WON(total)}`), 'good')
    if (missed && !c.reminded && this.stock[missed] > 0 && this.rng() < 0.5) {
      c.mood -= 12
      this.say(c, tx(`Wait, wasn't the ${product(missed).name.toLowerCase()} 1+1?`, `잠깐, ${product(missed).ko} 1+1 아니었어요?`))
    } else this.say(c, tx('Thanks. See you again!', '감사합니다. 또 올게요!'))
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
    this.say(c, c.served ? tx("I'll eat it at home…", '그냥 집에서 먹을게요…') : tx("I can't wait any longer.", '더는 못 기다리겠어요.'))
    this.toast(c.served ? tx('A customer gave up on eating here', '손님이 먹고 가기를 포기했어요') : tx('A customer walked out', '기다리던 손님이 나가 버렸어요'), 'bad')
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
  private say(c: Customer, text: Text, seconds = 3.5) { c.speech = text; c.speechTime = seconds }
  private pick<T>(list: readonly T[]): T { return list[Math.floor(this.rng() * list.length)] }
  private sound(name: Extract<GameEvent, { t: 'sound' }>['name']) { this.events.push({ t: 'sound', name }) }
  private toast(text: Text, tone: 'good' | 'bad' | 'info') { this.events.push({ t: 'toast', text, tone }) }
}
