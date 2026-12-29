import {
  BORN_BY, CUSTOMERS, FRESH, PRODUCTS, RULES, WON, product, tx,
  type CustomerType, type Model, type ProductId, type Text, type UpgradeId,
} from './data'
import { BASE_SEATS, BURNERS, COOK_WAIT, CRATES, PUDDLES, QUEUE, SEATS, SEAT_WAIT, SHELVES, STREET, findPath, type Point, type Spot } from './layout'
import { REGULARS, TUTORIAL, nightPlan, type EventId, type Night, type RegularId, type Scene, type StepId } from './story'

export type Phase =
  | 'shop' | 'pick' | 'queue' | 'till' | 'fetch' | 'return'
  | 'cook' | 'cooking' | 'seat' | 'eating' | 'leave' | 'gone'

export interface Item { pid: ProductId; scanned: boolean; expired?: boolean }

export interface Customer {
  id: number
  type: CustomerType
  model: Model
  regular: RegularId | null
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
  parcel: 'none' | 'waiting' | 'done'
  pay: 'card' | 'cash'
  tender: number
  reminded: boolean
  chatted: boolean
  idOk: boolean
  born: number
  entered: boolean
  burner: number
  seat: number
  stays: boolean
  served: boolean
  speech: Text | null
  speechTime: number
}

export type Held = { kind: 'box'; pid: ProductId; count: number } | { kind: 'delivery' }

export type Action =
  | { t: 'item'; i: number }
  | { t: 'cust'; id: number }
  | { t: 'card' }
  | { t: 'parcel' }
  | { t: 'shelf'; pid: ProductId }
  | { t: 'crate'; pid: ProductId }
  | { t: 'water' }
  | { t: 'burner'; i: number }
  | { t: 'seat'; i: number }
  | { t: 'puddle'; i: number }
  | { t: 'delivery'; i: number }
  | { t: 'dropoff' }
  | { t: 'breaker' }
  | { t: 'cat' }

/** `hold` is seconds the key must be held. `repeat` keeps firing while held. */
export interface Prompt { text: Text; hold?: number; repeat?: boolean; disabled?: boolean }

export type SoundName =
  | 'door' | 'scan' | 'pay' | 'error' | 'stock' | 'lift' | 'wipe' | 'water' | 'sizzle' | 'chat' | 'meow' | 'powerdown' | 'powerup' | 'truck' | 'step'

export type GameEvent =
  | { t: 'sound'; name: SoundName }
  | { t: 'toast'; text: Text; tone: 'good' | 'bad' | 'info' }

export interface Alert { text: Text; urgent: boolean }

export interface Talk { id: number; who: RegularId; scene: Scene; stage: 'lines' | 'replies' | 'answer'; line: number; answer: Text | null }

export interface ShiftOptions {
  night?: number
  plan?: Night
  tutorial?: boolean
  upgrades?: Iterable<UpgradeId>
  scenes?: Partial<Record<RegularId, number>>
  cat?: boolean
  rng?: () => number
}

const COOKED: ProductId[] = ['ramyeon', 'cup']
const EAT_IN: ProductId[] = ['dosirak', 'kimbap', 'sandwich', 'bread']
const PROMO_POOL: ProductId[] = ['coffee', 'milk', 'choco', 'chips', 'tea', 'jelly', 'corn', 'bread']

export class Shift {
  night: number
  plan: Night
  upgrades: Set<UpgradeId>
  time = 0
  over = false
  customers: Customer[] = []
  queue: number[] = []
  stock = Object.fromEntries(PRODUCTS.map((p) => [p.id, RULES.startStock])) as Record<ProductId, number>
  expired = Object.fromEntries(PRODUCTS.map((p) => [p.id, 0])) as Record<ProductId, number>
  held: Held | null = null
  water: number
  burners = BURNERS.map(() => ({ user: 0, dirty: false }))
  seats: { user: number; dirty: boolean }[]
  puddles = PUDDLES.map(() => false)
  power = true
  cat: 'none' | 'waiting' | 'friend'
  delivery = CRATES.map(() => 'none' as 'none' | 'here' | 'taken')
  delivered = 0
  promos: ProductId[]
  change = 0
  idCheck: number | null = null
  talk: Talk | null = null
  /** Scenes seen so far, and warmth earned tonight. */
  scenes: Record<RegularId, number>
  warmth: Record<RegularId, number> = { minjae: 0, park: 0, sora: 0 }
  step: number
  stats = {
    revenue: 0, costs: 0, bonus: 0, fines: 0, served: 0, lost: 0, deals: 0, chats: 0, cleaned: 0, bowls: 0,
    parcels: 0, refused: 0, underage: 0, expiredSold: 0, ratings: [] as number[],
  }
  events: GameEvent[] = []

  private done = new Set<StepId>()
  private pending: { at: number; run: () => void }[] = []
  private nextId = 1
  private spawnIn = 3
  private petted = false
  private rng: () => number

  constructor(options: ShiftOptions = {}) {
    const rng = (this.rng = options.rng ?? Math.random)
    this.night = options.night ?? 1
    this.plan = options.plan ?? nightPlan(this.night, rng)
    this.upgrades = new Set(options.upgrades)
    this.scenes = { minjae: 0, park: 0, sora: 0, ...options.scenes }
    this.cat = options.cat ? 'friend' : 'none'
    this.water = this.waterMax
    this.seats = SEATS.slice(0, this.upgrades.has('table') ? SEATS.length : BASE_SEATS).map(() => ({ user: 0, dirty: false }))
    const pool = [...PROMO_POOL]
    this.promos = [0, 1].map(() => pool.splice(Math.floor(rng() * pool.length), 1)[0])
    this.step = options.tutorial ? 0 : TUTORIAL.length
    if (options.tutorial) {
      this.promos = ['coffee', 'corn']
      this.stock.choco = 2
      this.water = 1
      this.seats[0].dirty = true
      this.spawn({ type: CUSTOMERS[1], plan: ['milk', 'bread'], pay: 'card' })
    }
    const at = (fraction: number) => fraction * RULES.shiftSeconds
    for (const e of this.plan.events) this.pending.push({ at: at(e.at), run: () => this.trigger(e.id) })
    for (const v of this.plan.visits) this.pending.push({ at: at(v.at), run: () => this.visit(v.who) })
  }

  get waterMax() { return this.upgrades.has('tank') ? 8 : RULES.waterMax }
  get cookSeconds() { return this.upgrades.has('burner') ? 6 : RULES.cookSeconds }
  get boxSize() { return this.upgrades.has('trolley') ? 10 : RULES.boxSize }
  get tutorial() { return TUTORIAL[this.step] ?? null }

  get clock(): string {
    const hours = RULES.startHour + Math.min(1, this.time / RULES.shiftSeconds) * RULES.shiftHours
    const minutes = Math.floor(hours * 60 + 1e-6)
    return `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
  }

  get profit() { return this.stats.revenue + this.stats.bonus - this.stats.costs - this.stats.fines }

  get rating() {
    const r = this.stats.ratings
    return r.length ? r.reduce((a, b) => a + b, 0) / r.length : 0
  }

  find(id: number | null | undefined): Customer | null { return this.customers.find((c) => c.id === id) ?? null }

  get atTill(): Customer | null {
    const c = this.find(this.queue[0])
    return c?.phase === 'till' ? c : null
  }

  get allScanned() {
    const c = this.atTill
    return !!c && c.parcel !== 'waiting' && c.basket.every((i) => i.scanned)
  }

  isPromo(pid: ProductId) { return this.promos.includes(pid) }

  total(items: Item[], parcel = false): number {
    return PRODUCTS.reduce((sum, p) => {
      const n = items.filter((i) => i.pid === p.id).length
      return sum + p.price * (this.isPromo(p.id) ? Math.ceil(n / 2) : n)
    }, parcel ? RULES.parcelFee : 0)
  }

  due(c: Customer) { return this.total(c.basket, c.parcel !== 'none') }

  /** The 1+1 product this customer has only half claimed, if any. */
  missedDeal(c: Customer): ProductId | null {
    return this.promos.find((pid) => c.basket.filter((i) => i.pid === pid).length % 2 === 1) ?? null
  }

  get changeDue() { return this.atTill ? this.atTill.tender - this.due(this.atTill) : 0 }
  get awaitingChange() { return this.power && this.allScanned && this.atTill!.pay === 'cash' && !this.idCheck }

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

  answerId(sell: boolean) {
    const c = this.find(this.idCheck)
    if (!c) return
    this.idCheck = null
    const minor = c.born > BORN_BY
    if (sell) {
      c.idOk = true
      if (minor) {
        this.stats.underage++
        this.stats.fines += RULES.underageFine
        this.toast(tx(`Sold alcohol to a minor: ${WON(-RULES.underageFine)}`, `미성년자에게 주류 판매: ${WON(-RULES.underageFine)}`), 'bad')
        this.sound('error')
      } else this.sound('scan')
      for (const i of c.basket) if (product(i.pid).adult) i.scanned = true
      if (this.allScanned) this.beginPayment(c)
      return
    }
    for (const i of c.basket) if (product(i.pid).adult) this.putBack(i)
    c.basket = c.basket.filter((i) => !product(i.pid).adult)
    if (minor) {
      this.stats.refused++
      this.toast(tx('Good catch: under age', '잘했어요: 미성년자였어요'), 'good')
      this.say(c, tx('…Worth a try.', '…안 되네요.'))
    } else {
      c.mood -= 25
      this.say(c, tx("But I'm old enough!", '저 성인인데요!'))
      this.sound('error')
    }
    if (!c.basket.length && c.parcel === 'none') {
      this.queue.shift()
      this.leave(c)
    } else if (this.allScanned) this.beginPayment(c)
  }

  /** Moves a conversation forward. `choice` picks a reply when one is offered. */
  advanceTalk(choice?: 0 | 1) {
    const t = this.talk
    const c = this.find(t?.id)
    if (!t || !c) { this.talk = null; return }
    if (t.stage === 'lines') {
      if (++t.line >= t.scene.lines.length) { t.stage = 'replies'; t.line = t.scene.lines.length - 1 }
      this.sound('chat')
    } else if (t.stage === 'replies') {
      if (choice === undefined) return
      const r = t.scene.replies[choice]
      this.warmth[t.who] += r.warmth
      t.answer = r.answer
      t.stage = 'answer'
      this.scenes[t.who]++
      this.stats.chats++
      c.chatted = true
      c.mood = 100
      this.sound('chat')
    } else {
      this.talk = null
      c.timer = Math.max(c.timer, 5)
    }
  }

  endTalk() { this.talk = null }

  skipTutorial() { this.step = TUTORIAL.length }

  describe(a: Action): Prompt | null {
    const dark: Prompt = { text: tx('No power. The breaker is in the storeroom', '정전이에요. 차단기는 창고에 있어요'), disabled: true }
    switch (a.t) {
      case 'item': {
        const item = this.atTill?.basket[a.i]
        if (!item || item.scanned) return null
        if (!this.power) return dark
        if (this.idCheck) return { text: tx('Check the ID first', '먼저 신분증을 확인하세요'), disabled: true }
        const p = product(item.pid)
        return { text: tx(`Scan ${p.name}`, `${p.ko} 스캔하기`) }
      }
      case 'parcel':
        if (this.atTill?.parcel !== 'waiting') return null
        return this.power ? { text: tx('Weigh and label the parcel', '택배 무게 재고 송장 붙이기'), hold: 1.2 } : dark
      case 'cust': {
        const c = this.find(a.id)
        if (!c || this.talk) return null
        if (c.phase === 'till' && !c.reminded && !this.idCheck) {
          const pid = this.missedDeal(c)
          if (pid && this.stock[pid] > 0) return { text: tx(`Tell them ${product(pid).name} is 1+1`, `${product(pid).ko} 1+1 행사라고 알려 주기`) }
        }
        if (c.phase !== 'eating' || c.moving || c.chatted) return null
        if (c.regular) return { text: tx(`Talk with ${REGULARS[c.regular].name.en}`, `${REGULARS[c.regular].name.ko}와 이야기하기`.replace('기사님와', '기사님과')) }
        return { text: tx(`Chat with the ${c.type.label.en.toLowerCase()}`, `${c.type.label.ko}과 이야기하기`) }
      }
      case 'card':
        if (!this.atTill) return null
        if (!this.power) return dark
        if (!this.allScanned) return { text: tx('Scan everything first', '먼저 모두 스캔하세요'), disabled: true }
        return this.atTill.pay === 'card' ? { text: tx('Take card payment', '카드 결제하기') } : { text: tx('Paying cash: count change with 1–4', '현금 결제: 1–4 키로 거스름돈 세기'), disabled: true }
      case 'shelf': {
        const p = product(a.pid)
        const n = this.stock[a.pid]
        if (this.held?.kind === 'box' && this.held.pid === a.pid) {
          return n >= RULES.shelfCapacity ? { text: tx(`${p.name} shelf is full`, `${p.ko} 진열대가 가득 찼어요`), disabled: true } : { text: tx(`Stock ${p.name} (${n}/${RULES.shelfCapacity})`, `${p.ko} 채우기 (${n}/${RULES.shelfCapacity})`), repeat: true }
        }
        const old = this.expired[a.pid]
        if (old) return { text: tx(`Pull ${old} expired ${p.name}`, `유통기한 지난 ${p.ko} ${old}개 빼기`), hold: 1 }
        return { text: tx(`${p.name}: ${n} left${this.held ? '' : '. Boxes are in the storeroom'}`, `${p.ko}: ${n}개 남음${this.held ? '' : '. 상자는 창고에 있어요'}`), disabled: true }
      }
      case 'crate': {
        if (this.held?.kind === 'delivery') return { text: tx('Put the delivery on the pallet first', '배송 상자를 먼저 팔레트에 놓으세요'), disabled: true }
        const p = product(a.pid)
        if (this.held?.pid === a.pid) return { text: tx(`Put ${p.name} box back`, `${p.ko} 상자 돌려놓기`) }
        const cost = WON(this.boxCost(a.pid, this.boxSize))
        return { text: tx(`${this.held ? 'Swap for' : 'Take'} ${p.name} box (${cost})`, `${p.ko} 상자${this.held ? '로 바꾸기' : ' 들기'} (${cost})`) }
      }
      case 'water':
        return this.water < this.waterMax ? { text: tx(`Refill cooker water (${this.water}/${this.waterMax})`, `조리기 물 채우기 (${this.water}/${this.waterMax})`), hold: 1.2 } : { text: tx('Cooker water is full', '조리기 물이 가득 찼어요'), disabled: true }
      case 'burner':
        return this.burners[a.i].dirty ? { text: tx('Wipe up the spill', '흘린 국물 닦기'), hold: 1 } : null
      case 'seat':
        return this.seats[a.i]?.dirty ? { text: tx('Clear the table', '자리 치우기'), hold: 1 } : null
      case 'puddle':
        return this.puddles[a.i] ? { text: tx('Mop the wet floor', '젖은 바닥 닦기'), hold: 0.9 } : null
      case 'delivery':
        if (this.delivery[a.i] !== 'here') return null
        return this.held ? { text: tx('Put your stock box back in the storeroom first', '들고 있는 상자를 먼저 창고에 돌려놓으세요'), disabled: true } : { text: tx('Lift the delivery', '배송 상자 들기') }
      case 'dropoff':
        return this.held?.kind === 'delivery' ? { text: tx('Put the delivery down', '배송 상자 내려놓기') } : null
      case 'breaker':
        return this.power ? { text: tx('Breaker: on', '차단기: 켜짐'), disabled: true } : { text: tx('Reset the breaker', '차단기 올리기'), hold: 1.4 }
      case 'cat':
        if (this.cat === 'none') return null
        if (this.cat === 'waiting') return { text: tx('Give the cat a fish sausage', '고양이에게 어육 소시지 주기'), hold: 1 }
        return this.petted ? null : { text: tx('Pet the cat', '고양이 쓰다듬기'), hold: 0.6 }
    }
  }

  perform(a: Action) {
    const p = this.describe(a)
    if (!p || p.disabled) return
    switch (a.t) {
      case 'item': {
        const c = this.atTill!
        const item = c.basket[a.i]
        if (product(item.pid).adult && c.type.young && !c.idOk) {
          this.idCheck = c.id
          this.say(c, tx('My ID? Here.', '신분증이요? 여기요.'))
          this.sound('chat')
          break
        }
        item.scanned = true
        this.sound('scan')
        if (this.allScanned) this.beginPayment(c)
        break
      }
      case 'parcel':
        this.atTill!.parcel = 'done'
        this.stats.parcels++
        this.sound('scan')
        if (this.allScanned) this.beginPayment(this.atTill!)
        break
      case 'cust': {
        const c = this.find(a.id)!
        if (c.phase === 'till') {
          c.reminded = true
          c.mood = Math.min(100, c.mood + 15)
          c.phase = 'fetch'
          this.change = 0
          this.stats.deals++
          this.say(c, tx('Oh, one is free? Be right back!', '아, 하나 더 주는 거예요? 금방 가져올게요!'))
          this.go(c, SHELVES[this.missedDeal(c)!].stand)
          break
        }
        const scene = c.regular && REGULARS[c.regular].scenes[this.scenes[c.regular]]
        if (c.regular && scene) this.talk = { id: c.id, who: c.regular, scene, stage: 'lines', line: 0, answer: null }
        else {
          c.chatted = true
          c.mood = Math.min(100, c.mood + 15)
          c.timer += 3
          this.stats.chats++
          this.say(c, this.pick(c.type.chat.length ? c.type.chat : c.type.hello), 6)
        }
        c.speech = scene ? null : c.speech
        this.sound('chat')
        break
      }
      case 'card':
        this.completeSale(this.atTill!)
        break
      case 'shelf':
        if (this.held?.kind === 'box' && this.held.pid === a.pid) {
          this.stock[a.pid]++
          if (--this.held.count === 0) this.held = null
          this.sound('stock')
          if (a.pid === 'choco') this.did('stock')
        } else {
          this.stock[a.pid] -= this.expired[a.pid]
          this.expired[a.pid] = 0
          this.stats.cleaned++
          this.sound('lift')
        }
        break
      case 'crate': {
        const held = this.held as Extract<Held, { kind: 'box' }> | null
        const same = held?.pid === a.pid
        if (held) this.stats.costs -= this.boxCost(held.pid, held.count)
        this.held = same ? null : { kind: 'box', pid: a.pid, count: this.boxSize }
        if (!same) {
          this.stats.costs += this.boxCost(a.pid, this.boxSize)
          if (a.pid === 'choco') this.did('box')
        }
        this.sound('lift')
        break
      }
      case 'water':
        this.water = this.waterMax
        this.sound('water')
        this.did('water')
        break
      case 'burner':
        this.burners[a.i].dirty = false
        this.clean()
        break
      case 'seat':
        this.seats[a.i].dirty = false
        this.clean()
        this.did('wipe')
        break
      case 'puddle':
        this.puddles[a.i] = false
        this.clean()
        break
      case 'delivery':
        this.delivery[a.i] = 'taken'
        this.held = { kind: 'delivery' }
        this.sound('lift')
        break
      case 'dropoff':
        this.held = null
        this.sound('lift')
        if (++this.delivered === CRATES.length) {
          this.stats.bonus += RULES.deliveryBonus
          for (const pid of FRESH) this.stock[pid] = Math.min(RULES.shelfCapacity, this.stock[pid] + 3)
          this.toast(tx(`Delivery stored: +${WON(RULES.deliveryBonus)}, fresh food topped up`, `배송 정리 완료: +${WON(RULES.deliveryBonus)}, 신선식품 보충`), 'good')
        }
        break
      case 'breaker':
        this.power = true
        this.sound('powerup')
        this.toast(tx('Power is back', '전기가 들어왔어요'), 'good')
        break
      case 'cat':
        if (this.cat === 'waiting') {
          this.cat = 'friend'
          this.toast(tx('The cat has decided this is its store', '고양이가 이 가게를 제집으로 정했어요'), 'good')
        }
        this.petted = true
        for (const c of this.customers) c.mood = Math.min(100, c.mood + 6)
        this.sound('meow')
        break
    }
  }

  get alerts(): Alert[] {
    const out: Alert[] = []
    const add = (urgent: boolean, en: string, ko: string) => out.push({ text: tx(en, ko), urgent })
    if (!this.power) add(true, 'Power cut! Reset the breaker', '정전! 차단기를 올리세요')
    const waiting = this.queue.length
    if (this.atTill) waiting > 1 ? add(true, `${waiting} people at the till`, `계산대에 ${waiting}명 대기 중`) : add(false, 'Customer at the till', '계산대에 손님이 있어요')
    if (this.water === 0) add(true, 'Ramyeon cooker is out of water', '라면 조리기에 물이 없어요')
    for (const p of PRODUCTS) if (this.stock[p.id] === 0) add(true, `${p.name} sold out`, `${p.ko} 품절`)
    const old = PRODUCTS.filter((p) => this.expired[p.id] > 0)
    if (old.length) add(true, `Expired: ${old.map((p) => p.name).join(', ')}`, `유통기한 지남: ${old.map((p) => p.ko).join(', ')}`)
    const crates = this.delivery.filter((d) => d === 'here').length
    if (crates) add(false, `${crates} delivery ${crates > 1 ? 'crates' : 'crate'} outside`, `밖에 배송 상자 ${crates}개`)
    const spills = this.burners.filter((b) => b.dirty).length
    if (spills) spills > 1 ? add(true, 'Both ramyeon burners need wiping', '라면 화구 두 곳 모두 닦아야 해요') : add(false, 'Ramyeon spill to wipe', '흘린 라면 국물 닦기')
    if (this.puddles.some(Boolean)) add(false, 'Wet floor by the door', '문 앞 바닥이 젖었어요')
    const dirty = this.seats.filter((s) => s.dirty).length
    if (dirty) add(dirty > 3, `${dirty} table ${dirty > 1 ? 'spots' : 'spot'} to clear`, `치울 자리 ${dirty}곳`)
    if (this.cat === 'waiting') add(false, 'Something small is waiting outside', '밖에 작은 손님이 있어요')
    for (const p of PRODUCTS) if (this.stock[p.id] > 0 && this.stock[p.id] <= 2) add(false, `${p.name} running low`, `${p.ko} 얼마 안 남음`)
    if (this.water === 1) add(false, 'Cooker water is low', '조리기 물 부족')
    return out
  }

  update(dt: number) {
    if (this.over) return
    if (this.tutorial) return this.updateTutorial(dt)
    this.time += dt
    for (const p of this.pending.filter((p) => p.at <= this.time)) p.run()
    this.pending = this.pending.filter((p) => p.at > this.time)
    this.spawnIn -= dt
    const f = this.time / RULES.shiftSeconds
    if (this.spawnIn <= 0 && f < RULES.lastEntryFraction && this.customers.length < 10) {
      this.spawn()
      const gap = f < 0.3 ? 12 : f < 0.7 ? 18 : 14
      this.spawnIn = gap * (0.7 + this.rng() * 0.6) * (this.upgrades.has('sign') ? 0.8 : 1)
    }
    this.stepAll(dt)
    const past = this.time - RULES.shiftSeconds
    if (past >= 0 && (this.customers.length === 0 || past > RULES.overtimeSeconds)) this.over = true
  }

  /** The clock and new arrivals wait until the player has tried each job once. */
  private updateTutorial(dt: number) {
    if (!this.customers.length && !this.done.has('pay')) this.spawn({ type: CUSTOMERS[1], plan: ['milk'], pay: 'card' })
    this.stepAll(dt)
    if (this.atTill && this.allScanned) this.did('scan')
  }

  private did(id: StepId) {
    this.done.add(id)
    while (this.tutorial && this.done.has(this.tutorial.id)) this.step++
  }

  private stepAll(dt: number) {
    for (const c of this.customers) this.stepCustomer(c, dt)
    this.customers = this.customers.filter((c) => c.phase !== 'gone')
    if (this.talk && !this.find(this.talk.id)) this.talk = null
  }

  private trigger(id: EventId) {
    switch (id) {
      case 'rush':
        for (let i = 0; i < 5; i++) this.pending.push({ at: this.time + i * 2.2, run: () => this.spawn({ type: CUSTOMERS[0] }) })
        this.toast(tx('A team dinner just let out', '회식이 막 끝났나 봐요'), 'info')
        break
      case 'blackout':
        this.power = false
        this.sound('powerdown')
        break
      case 'cat':
        if (this.cat === 'none') { this.cat = 'waiting'; this.sound('meow') }
        break
      case 'expiry':
        for (const pid of FRESH) this.expired[pid] = Math.min(this.stock[pid], 1 + Math.floor(this.rng() * 3))
        this.toast(tx("Some of today's fresh food just expired", '신선식품 일부의 유통기한이 지났어요'), 'info')
        break
      case 'delivery':
        this.delivery = this.delivery.map(() => 'here')
        this.sound('truck')
        this.toast(tx('The morning delivery is outside', '새벽 배송이 도착했어요'), 'info')
        break
    }
  }

  private visit(who: RegularId) {
    const r = REGULARS[who]
    this.spawn({ type: r.type, model: r.model, plan: r.order, regular: who })
  }

  spawn(o: { type?: CustomerType; plan?: ProductId[]; model?: Model; regular?: RegularId; pay?: 'card' | 'cash'; parcel?: boolean } = {}): Customer {
    const from = this.pick(STREET)
    const type = o.type ?? this.pick(CUSTOMERS)
    const parcel = o.parcel ?? (!o.plan && this.plan.parcels && this.rng() < 0.14)
    const c: Customer = {
      id: this.nextId++, type, model: o.model ?? this.pick(type.models), regular: o.regular ?? null, look: Math.floor(this.rng() * 1000),
      x: from.x, z: from.z, heading: Math.PI, moving: false, path: [], dest: null,
      phase: 'shop', timer: 0, mood: RULES.startMood,
      plan: o.plan ? [...o.plan] : parcel ? [] : this.makePlan(type), basket: [], parcel: parcel ? 'waiting' : 'none',
      pay: o.pay ?? (this.rng() < type.cashChance ? 'cash' : 'card'), tender: 0,
      reminded: false, chatted: false, idOk: false,
      born: this.rng() < 0.35 ? BORN_BY + 1 + Math.floor(this.rng() * 2) : BORN_BY - Math.floor(this.rng() * 8), entered: false,
      burner: -1, seat: -1, stays: !!o.regular || this.rng() < type.staysChance, served: false, speech: null, speechTime: 0,
    }
    this.customers.push(c)
    return c
  }

  private makePlan(type: CustomerType): ProductId[] {
    const likes = type.likes.filter((pid) => this.plan.alcohol || !product(pid).adult)
    const wanted = new Set<ProductId>()
    const size = 1 + Math.floor(this.rng() * 3)
    for (let i = 0; i < size; i++) wanted.add(this.pick(likes))
    return [...wanted].flatMap((pid) => (this.isPromo(pid) && this.rng() < 0.45 ? [pid, pid] : [pid]))
  }

  private stepCustomer(c: Customer, dt: number) {
    if (c.speechTime > 0 && (c.speechTime -= dt) <= 0) c.speech = null
    const arrived = this.walk(c, dt)
    if (!c.entered && c.z < 4) this.enter(c)
    if (['queue', 'till', 'cook', 'seat'].includes(c.phase) && !this.tutorial && this.idCheck !== c.id) {
      let rate = c.phase === 'till' ? 0.35 : 0.9
      if (!this.power) rate *= 1.3
      if (this.upgrades.has('speaker')) rate *= 0.8
      if (c.regular) rate *= 0.4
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
        this.say(c, this.greeting(c), 4.5)
      }
      return
    }
    if (!arrived) return
    switch (c.phase) {
      case 'shop': {
        const next = c.plan[0]
        if (next) {
          c.phase = 'pick'
          c.timer = 1.3
          this.go(c, SHELVES[next].stand)
        } else if (c.basket.length || c.parcel === 'waiting') {
          c.phase = 'queue'
          this.queue.push(c.id)
        } else {
          this.stats.lost++
          this.leave(c)
        }
        break
      }
      case 'pick':
        if ((c.timer -= dt) > 0) break
        this.takeFrom(c, c.plan.shift()!)
        c.phase = 'shop'
        break
      case 'fetch': {
        const pid = this.missedDeal(c)
        if (pid && this.stock[pid] > 0) this.takeFrom(c, pid)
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
        if (i >= 0 && this.water > 0 && this.power) {
          this.burners[i].user = c.id
          this.water--
          c.burner = i
          c.phase = 'cooking'
          c.timer = this.cookSeconds
          this.go(c, BURNERS[i])
        } else {
          if (c.dest !== COOK_WAIT) this.go(c, COOK_WAIT)
          if (!c.speech) this.say(c, !this.power ? tx('Did the lights just go?', '방금 불 나갔어요?') : this.water === 0 ? tx('The cooker has no water…', '조리기에 물이 없네…') : tx('Waiting for a clean burner.', '지금 쓸 수 있는 화구가 없네요.'), 5)
        }
        break
      }
      case 'cooking':
        if (!this.power) break
        if (c.timer === this.cookSeconds) this.sound('sizzle')
        if ((c.timer -= dt) > 0) break
        this.burners[c.burner] = { user: 0, dirty: !c.regular && this.rng() < 0.32 }
        c.burner = -1
        this.stats.bowls++
        c.phase = 'seat'
        break
      case 'seat': {
        const free = this.seats.flatMap((s, i) => (!s.user && !s.dirty && !(this.plan.rain && SEATS[i].outside && this.rng() < 0.5) ? [i] : []))
        if (free.length) {
          c.seat = this.pick(free)
          this.seats[c.seat].user = c.id
          c.phase = 'eating'
          c.timer = RULES.eatSeconds + (c.regular ? 25 : 0)
          this.go(c, SEATS[c.seat])
        } else {
          if (c.dest !== SEAT_WAIT) this.go(c, SEAT_WAIT)
          if (!c.speech) this.say(c, tx('Nowhere clean to sit…', '앉을 만한 자리가 없네…'), 5)
        }
        break
      }
      case 'eating':
        if (this.talk?.id === c.id || (c.timer -= dt) > 0) break
        this.seats[c.seat] = { user: 0, dirty: !c.regular && this.rng() < 0.65 }
        c.seat = -1
        this.leave(c)
        break
      case 'leave':
        c.phase = 'gone'
        break
    }
  }

  private enter(c: Customer) {
    c.entered = true
    this.sound('door')
    if (!this.plan.rain) return
    c.mood -= 4 * this.puddles.filter(Boolean).length
    const free = this.puddles.flatMap((p, i) => (p ? [] : [i]))
    if (free.length && this.rng() < 0.4) this.puddles[this.pick(free)] = true
  }

  private greeting(c: Customer): Text {
    if (c.parcel === 'waiting') return tx('I would like to send this parcel.', '이 택배 좀 보내려고요.')
    if (!c.regular) return this.pick(c.type.hello)
    const list = REGULARS[c.regular].greetings
    return list[Math.min(this.scenes[c.regular], list.length - 1)]
  }

  private takeFrom(c: Customer, pid: ProductId) {
    if (this.stock[pid] <= 0) {
      c.mood -= 15
      this.say(c, tx(`No ${product(pid).name.toLowerCase()} left?`, `${product(pid).ko} 없어요?`))
      return
    }
    const old = this.expired[pid] > 0 && this.rng() < this.expired[pid] / this.stock[pid]
    if (old) this.expired[pid]--
    this.stock[pid]--
    c.basket.push({ pid, scanned: false, expired: old })
  }

  private putBack(i: Item) { this.stock[i.pid] = Math.min(RULES.shelfCapacity, this.stock[i.pid] + 1) }

  private beginPayment(c: Customer) {
    this.did('scan')
    const total = this.due(c)
    c.tender = Math.ceil(total / 5000) * 5000
    if (c.tender % 10000 && this.rng() < 0.4) c.tender += 5000
    this.say(c, c.pay === 'card' ? tx('Card, please.', '카드로 할게요.') : tx(`Here's ${WON(c.tender)}.`, `여기 ${WON(c.tender)}이요.`))
  }

  private completeSale(c: Customer) {
    const total = this.due(c)
    const missed = this.missedDeal(c)
    this.stats.revenue += total
    this.stats.served++
    c.served = true
    this.change = 0
    this.queue.shift()
    this.sound('pay')
    this.did('pay')
    this.toast(tx(`+${WON(total)}`, `+${WON(total)}`), 'good')
    if (c.basket.some((i) => i.expired)) {
      c.mood -= 22
      this.stats.expiredSold++
      this.say(c, tx('Hey, this one is past its date!', '저기요, 이거 유통기한 지났는데요!'))
    } else if (missed && !c.reminded && this.stock[missed] > 0 && this.rng() < 0.5) {
      c.mood -= 12
      this.say(c, tx(`Wait, wasn't the ${product(missed).name.toLowerCase()} 1+1?`, `잠깐, ${product(missed).ko} 1+1 아니었어요?`))
    } else this.say(c, tx('Thanks. See you again!', '감사합니다. 또 올게요!'))
    const has = (list: ProductId[]) => c.basket.some((i) => list.includes(i.pid))
    if (has(COOKED)) c.phase = 'cook'
    else if (c.regular || (c.stays && has(EAT_IN))) c.phase = 'seat'
    else this.leave(c)
  }

  private walkOut(c: Customer) {
    if (!c.served) {
      c.basket.forEach((i) => this.putBack(i))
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

  private clean() { this.stats.cleaned++; this.sound('wipe') }
  private boxCost(pid: ProductId, count: number) { return Math.round((product(pid).price * RULES.wholesale * count) / 10) * 10 }
  private say(c: Customer, text: Text, seconds = 3.5) { c.speech = text; c.speechTime = seconds }
  private pick<T>(list: readonly T[]): T { return list[Math.floor(this.rng() * list.length)] }
  private sound(name: SoundName) { this.events.push({ t: 'sound', name }) }
  private toast(text: Text, tone: 'good' | 'bad' | 'info') { this.events.push({ t: 'toast', text, tone }) }
}
