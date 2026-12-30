import {
  AREAS, BANTER, BOOK_REWARDS, BORN_BY, CASH_KEYS, CHILD, CUSTOMERS, FLAVOURS, FRESH, GRANNY, LOCKED, NIGHT_OWLS, PRODUCTS, RULES, TASTES, WISHES, WON, areaOf, flavour, heat, isNoodle, named, product, tx,
  type Area, type CustomerType, type Flavour, type Model, type DecorId, type Noodle, type ProductId, type Text, type UpgradeId, type Wish,
} from './data'
import { KEEPSAKES, REMARKS, requestFor, type KeepsakeId, type Request, type RequestId } from './extras'
import {
  ASK_SPOT, TASTE_SPOT, BASE_SEATS, BURNERS, COOK_WAIT, CRATES, PUDDLES, BROWSE, BRUSH, NEAR, OPEN, QUEUE, SEATS, SEAT_PAIRS, SEAT_WAIT, SHELVES, STREET, beside, blocked, clear, findPath, placeNear, type Point, type Spot,
} from './layout'
import { LOST, REGULARS, REGULAR_BANTER, SEASONS, TUTORIAL, nightPlan, perRegular, type EventId, type Night, type RegularId, type Scene, type StepId } from './story'
import { TIPS, pickTip, type Shown, type TipId } from './tips'

export type Phase =
  | 'shop' | 'pick' | 'queue' | 'till' | 'fetch' | 'return'
  | 'cook' | 'cooking' | 'seat' | 'eating' | 'leave' | 'gone'
  | 'ask' | 'where' | 'detour' | 'follow' | 'asleep' | 'lost' | 'seek' | 'found'

/** `v` is which flavour or design was picked up. */
export interface Item { pid: ProductId; scanned: boolean; expired?: boolean; v?: number }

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
  /** Where they meant to go. `dest` is beside it when someone is already there. */
  goal: Spot | null
  /** How long someone has been in their way, and when they next look for a way round. */
  held: number
  retry: number
  /** Standing still until someone moves. */
  stuck: boolean
  /** Just stepped off their path to get round someone. */
  aside: boolean
  /** Where they were when they were first held up. */
  since: Point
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
  /** What they feel like eating, until someone recommends it. */
  wish: Wish | null
  tries: number
  /** Something they can't find. */
  where: ProductId | null
  /** Whoever they came in with. `leader` is only set on the one who tags along. */
  leader: number
  friend: number
  anchor: Spot | null
  chatIn: number
  /** How far the lost child has been looked after. */
  care: number
}

/** Two people talking to each other. Lines take turns. */
interface Duet { a: number; b: number; lines: Text[]; i: number; wait: number; done?: () => void }
export interface Choice { id: number; pid: ProductId; options: Area[] }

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
  | { t: 'flavour'; pid: Noodle; v: number }
  | { t: 'keepsake'; id: KeepsakeId | 'board' }

/** `hold` is seconds the key must be held. `repeat` keeps firing while held. */
export interface Prompt { text: Text; hold?: number; repeat?: boolean; disabled?: boolean }

export type SoundName =
  | 'door' | 'scan' | 'pay' | 'error' | 'stock' | 'lift' | 'wipe' | 'water' | 'sizzle' | 'chat' | 'meow' | 'powerdown' | 'powerup' | 'truck' | 'step'
  | 'coin' | 'bill' | 'drawer' | 'receipt' | 'bag' | 'card' | 'found' | 'sob' | 'page'

/** Moments the counter acts out. They never affect the rules. */
export type Effect = { name: 'scan'; i: number } | { name: 'change'; n: number } | { name: 'undo' } | { name: 'reset' } | { name: 'sale'; cash: boolean; total: number; bag: boolean }

export type GameEvent =
  | { t: 'sound'; name: SoundName }
  | { t: 'toast'; text: Text; tone: 'good' | 'bad' | 'info' }
  | { t: 'effect'; effect: Effect }
  | { t: 'voice'; id: number; model: Model; length: number }

export interface Alert { text: Text; urgent: boolean; ask?: boolean }

export interface Talk { id: number; who: RegularId; scene: Scene; stage: 'lines' | 'replies' | 'answer'; line: number; answer: Text | null }

export interface ShiftOptions {
  night?: number
  plan?: Night
  tutorial?: boolean
  /** Tips already used. Without it, the player knows everything. */
  learned?: Iterable<TipId>
  upgrades?: Iterable<UpgradeId>
  scenes?: Partial<Record<RegularId, number>>
  cat?: boolean
  /** New products bought so far, flavours already in the book and decorations on show. */
  goods?: Iterable<ProductId>
  tasted?: Iterable<string>
  decor?: Iterable<DecorId>
  keepsakes?: Iterable<KeepsakeId>
  /** The name on the player's badge, and the cat's. Either can be left out. */
  you?: string
  catName?: string
  rng?: () => number
}

const COOKED: ProductId[] = ['ramyeon', 'cup']
const EAT_IN: ProductId[] = ['dosirak', 'kimbap', 'sandwich', 'bread', 'steamed', 'chicken', 'skewer', 'gangjeong', 'corndog']
const PROMO_POOL: ProductId[] = ['coffee', 'milk', 'choco', 'chips', 'tea', 'jelly', 'corn', 'bread', 'potato', 'vitamin']

/** How many notes and coins it takes to make an amount. */
export const pieces = (amount: number) => CASH_KEYS.reduce((n, k) => { const count = Math.floor(amount / k); amount -= count * k; return n + count }, 0)

export class Shift {
  night: number
  plan: Night
  upgrades: Set<UpgradeId>
  time = 0
  over = false
  customers: Customer[] = []
  queue: number[] = []
  /** Everything on sale tonight. */
  products: (typeof PRODUCTS)[number][]
  stock: Record<ProductId, number>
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
  /** Notes and coins counted out so far. */
  tray: number[] = []
  /** Seconds the right money has been on the counter. */
  private settled = 0
  idCheck: number | null = null
  talk: Talk | null = null
  choice: Choice | null = null
  /** Every flavour in the book, and the ones added tonight. */
  tasted: Set<string>
  found: string[] = []
  /** Scenes seen so far, and warmth earned tonight. */
  scenes: Record<RegularId, number>
  warmth = perRegular(() => 0)
  step: number
  learned: Set<TipId>
  tip: Shown | null = null
  /** Whether the player is at the till, so tips about other jobs can wait. */
  atCounter = false
  /** Regulars who left before telling their story. */
  missed: RegularId[] = []
  /** The manager's favour for tonight. */
  request: Request | null
  keepsakes: Set<KeepsakeId>
  /** Dana found her granny, with some help. */
  reunited = false
  stats = {
    revenue: 0, costs: 0, bonus: 0, fines: 0, served: 0, lost: 0, deals: 0, chats: 0, cleaned: 0, bowls: 0,
    parcels: 0, refused: 0, underage: 0, expiredSold: 0, helped: 0, ratings: [] as number[],
  }
  events: GameEvent[] = []

  private done = new Set<StepId>()
  private pending: { at: number; run: () => void }[] = []
  private nextId = 1
  private spawnIn = 3
  private tipRest = 0
  /** Seconds each tip has been up tonight. */
  private tipShown = new Map<TipId, number>()
  private petted = false
  private duets: Duet[] = []
  private heard = new Set<string>()
  /** Lines used tonight, so nobody says the same thing twice until everything has been said. */
  private used = new Set<Text>()
  /** Night owls who have already been in tonight. */
  private met = new Set<CustomerType['id']>()
  private decor: Set<DecorId>
  private startMood: number
  private you = ''
  private catName = ''
  private aboutCat: Text | null = null
  private rng: () => number

  constructor(options: ShiftOptions = {}) {
    const rng = (this.rng = options.rng ?? Math.random)
    this.night = options.night ?? 1
    this.plan = options.plan ?? nightPlan(this.night, rng)
    this.upgrades = new Set(options.upgrades)
    this.scenes = { ...perRegular(() => 0), ...options.scenes }
    const goods = new Set(options.goods)
    this.products = PRODUCTS.filter((p) => !(LOCKED as ProductId[]).includes(p.id) || goods.has(p.id))
    this.stock = Object.fromEntries(PRODUCTS.map((p) => [p.id, this.products.includes(p) ? RULES.startStock : 0])) as Record<ProductId, number>
    this.tasted = new Set(options.tasted)
    this.decor = new Set(options.decor)
    this.keepsakes = new Set(options.keepsakes)
    this.request = options.plan ? null : requestFor(this)
    this.startMood = Math.min(94, RULES.startMood + this.decor.size * RULES.decorMood)
    this.cat = options.cat ? 'friend' : 'none'
    this.rename(options.you, options.catName)
    this.water = this.waterMax
    this.seats = SEATS.slice(0, this.upgrades.has('table') ? SEATS.length : BASE_SEATS).map(() => ({ user: 0, dirty: false }))
    const pool = [...PROMO_POOL]
    this.promos = [0, 1].map(() => pool.splice(Math.floor(rng() * pool.length), 1)[0])
    this.step = options.tutorial ? 0 : TUTORIAL.length
    this.learned = new Set(options.learned ?? TIPS.map((t) => t.id))
    if (options.tutorial) {
      this.promos = ['coffee', 'corn']
      this.stock.choco = 2
      this.spawn({ type: CUSTOMERS[1], plan: ['milk', 'bread'], pay: 'card' })
    }
    const at = (fraction: number) => fraction * RULES.shiftSeconds
    for (const e of this.plan.events) this.pending.push({ at: at(e.at), run: () => this.trigger(e.id) })
    // Favours that depend on who walks in always get enough chances, and one to spare
    if (this.request?.id === 'taste') for (const f of [0.26, 0.46, 0.66]) this.pending.push({ at: at(f), run: () => { this.spawn({ plan: [this.pick(['ramyeon', 'cup'])] }).wish = this.makeWish() } })
    if (this.request?.id === 'tidy') for (const f of [0.14, 0.3, 0.46, 0.62]) this.pending.push({ at: at(f), run: () => this.spawn({ plan: [this.pick(['ramyeon', 'cup'])] }) })
    if (this.request?.id === 'deal') for (const f of [0.22, 0.42, 0.62]) this.pending.push({ at: at(f), run: () => this.spawn({ plan: [this.pick(this.promos)] }) })
    // Anyone who missed the cat gets another chance
    if (this.night > 2 && this.cat === 'none') this.pending.push({ at: at(0.32), run: () => this.trigger('cat') })
    for (const v of this.plan.visits) this.pending.push({ at: at(v.at), run: () => this.visit(v.who) })
  }

  /** Names can change during a break. */
  rename(you = '', cat = '') {
    this.you = you
    if (cat === this.catName) return
    this.catName = cat
    this.aboutCat = cat ? tx(`Is ${cat} on shift tonight too?`, `${cat}도 오늘 야간 근무예요?`) : null
  }

  get waterMax() { return this.upgrades.has('tank') ? 8 : RULES.waterMax }
  get cookSeconds() { return this.upgrades.has('burner') ? 6 : RULES.cookSeconds }
  get boxSize() { return this.upgrades.has('trolley') ? 10 : RULES.boxSize }
  get tutorial() { return TUTORIAL[this.step] ?? null }

  /** Counts on past midnight, so 24 is midnight. */
  private get hour() { return RULES.startHour + Math.min(1, this.time / RULES.shiftSeconds) * RULES.shiftHours }

  get clock(): string {
    const minutes = Math.floor(this.hour * 60 + 1e-6)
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

  get change() { return this.tray.reduce((a, b) => a + b, 0) }
  get changeDue() { return this.atTill ? this.atTill.tender - this.due(this.atTill) : 0 }
  /** Whoever is standing at the ramyeon library waiting for a suggestion. */
  /** Whoever wants help choosing a ramyeon. Only one person asks at a time, so it is always clear who an answer is for. */
  get asker(): Customer | null { return this.customers.find((c) => c.phase === 'ask' && !c.moving) ?? null }
  /** Flavours on the shelf that would suit someone. */
  fitting(c: Customer): Flavour[] { return FLAVOURS.filter((f) => c.wish?.test(f) && this.stock[f.pid] > 0) }
  get season() { return this.plan.season ? SEASONS[this.plan.season] : null }
  onSale(pid: ProductId) { return this.products.some((p) => p.id === pid) }

  get serving() { return this.atCounter && !!this.atTill }
  /** The player is reading something, so nobody runs out of patience meanwhile. */
  get reading() { return !!(this.talk || this.choice || this.idCheck) }
  hasStory(c: Customer) { return !!c.regular && c.phase === 'eating' && !c.moving && !c.chatted && !!REGULARS[c.regular].scenes[this.scenes[c.regular]] }
  /** People worth walking over to. They get a sign above their head. */
  wants(c: Customer) { return !c.moving && !this.reading && (['ask', 'where', 'asleep'].includes(c.phase) || (c.phase === 'lost' && c.care === 0) || this.hasStory(c)) }

  /** What the lesson or tip on show points at. */
  get target(): Action | null {
    const c = this.atTill
    if (this.reading) return null
    if (!this.tutorial) {
      // Someone who has turned one down is worth a hint
      const [f] = this.asker?.tries && !this.serving ? this.fitting(this.asker) : []
      if (f) return { t: 'flavour', pid: f.pid, v: f.v }
      return this.tip && this.tip.target !== true ? this.tip.target : null
    }
    if (!c) return null
    const i = c.basket.findIndex((x) => !x.scanned)
    return i < 0 ? { t: 'card' } : { t: 'item', i }
  }

  get awaitingChange() { return this.power && this.allScanned && this.atTill!.pay === 'cash' && !this.idCheck }

  addChange(n: number) {
    if (!this.awaitingChange || this.change === this.changeDue) return
    this.tray.push(n)
    this.effect({ name: 'change', n })
    this.sound(n >= 1000 ? 'bill' : 'coin')
    if (this.change > this.changeDue) this.say(this.atTill!, tx("That's a bit too much.", '거스름돈이 조금 더 많은데요?'))
  }

  undoChange() {
    // Once it is right, it is already on its way to the customer
    if (this.awaitingChange && this.change === this.changeDue) return
    const n = this.tray.pop()
    if (!n) return
    this.effect({ name: 'undo' })
    this.sound(n >= 1000 ? 'bill' : 'coin')
  }

  private clearChange() { this.tray = []; this.effect({ name: 'reset' }) }

  /** The right money finishes the sale by itself, after a moment to see it land. */
  private finishCash(dt: number) {
    if (!this.awaitingChange || this.change !== this.changeDue) { this.settled = 0; return }
    if ((this.settled += dt) < (this.changeDue ? 0.5 : 1.3)) return
    this.settled = 0
    this.completeSale(this.atTill!)
  }

  /** Answers someone who asked where a product is. */
  direct(i: number) {
    const area = this.choice?.options[i]
    const c = this.find(this.choice?.id)
    if (!area || !c) return
    const { pid } = this.choice!
    this.choice = null
    this.learn('where')
    c.where = null
    if (area === areaOf(pid)) {
      c.mood = Math.min(100, c.mood + 12)
      c.phase = 'shop'
      this.stats.helped++
      this.say(c, tx('Oh, right there. Thank you!', '아, 바로 저기네요. 감사합니다!'))
      this.sound('chat')
      return
    }
    c.mood -= 8
    c.phase = 'detour'
    this.say(c, tx('Over there? Okay.', '저쪽이요? 네.'))
    this.go(c, SHELVES[PRODUCTS.find((p) => areaOf(p.id) === area)!.id].stand)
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
      c.basket.forEach((item, i) => {
        if (!product(item.pid).adult || item.scanned) return
        item.scanned = true
        this.effect({ name: 'scan', i })
      })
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
      if (++t.line < t.scene.lines.length) return this.voice(c, t.scene.lines[t.line])
      t.stage = 'replies'
      t.line = t.scene.lines.length - 1
      this.sound('chat')
    } else if (t.stage === 'replies') {
      if (choice === undefined) return
      const r = t.scene.replies[choice]
      this.learn('talk')
      this.favour('regulars')
      this.warmth[t.who] += r.warmth
      t.answer = r.answer
      t.stage = 'answer'
      this.scenes[t.who]++
      this.stats.chats++
      c.chatted = true
      c.mood = 100
      this.voice(c, r.answer)
    } else {
      this.talk = null
      c.timer = Math.max(c.timer, 5)
    }
  }

  endTalk() { this.talk = null }

  skipTutorial() { this.step = TUTORIAL.length }

  learn(id: TipId) {
    this.learned.add(id)
    if (this.tip?.tip.id === id) { this.tip = null; this.tipRest = RULES.tipRest }
  }

  private favour(id: RequestId) {
    const r = this.request
    if (r?.id !== id || r.done === r.goal || ++r.done < r.goal) return
    this.stats.bonus += RULES.requestBonus
    this.sound('found')
    this.toast(tx(`The manager will be pleased: +${WON(RULES.requestBonus)}`, `점장님이 좋아하시겠어요: +${WON(RULES.requestBonus)}`), 'good')
  }

  private updateTip(dt: number) {
    this.tipRest -= dt
    if (this.tip) this.tipShown.set(this.tip.tip.id, (this.tipShown.get(this.tip.tip.id) ?? 0) + dt)
    // Anyone who ignores a tip has read it by now, so it leaves them alone until tomorrow
    const next = pickTip(this, this.tip, (id) => (this.tipShown.get(id) ?? 0) > RULES.tipSeconds)
    if (this.tip && !next) this.tipRest = RULES.tipRest
    if (this.tip || this.tipRest <= 0 || next?.tip.till || next?.tip.id === 'power') this.tip = next
  }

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
        if (c.phase === 'asleep' && !c.moving) return { text: tx('Wake them gently', '살살 깨우기'), hold: 1 }
        if (c.phase === 'where' && !c.moving && !this.choice) return { text: tx(`Help them find the ${product(c.where!).name.toLowerCase()}`, `${product(c.where!).ko} 자리 알려 주기`) }
        if (c.phase === 'ask' && !c.moving) return { text: tx(`Find it on the wall: ${c.wish!.look.en}`, `벽 선반에서 찾아 주세요: ${c.wish!.look.ko}`), disabled: true }
        if (c.phase === 'lost' && !c.moving) {
          if (c.care === 0) return { text: tx('Kneel down and talk', '눈높이를 맞추고 말 걸기') }
          if (c.care > 1) return null
          return this.stock.milk > 0 ? { text: tx('Give them a banana milk', '바나나우유 건네기'), hold: 0.8 } : { text: tx('The banana milk is sold out', '바나나우유가 다 떨어졌어요'), disabled: true }
        }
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
        return this.atTill.pay === 'card' ? { text: tx('Take card payment', '카드 결제하기') } : { text: this.changeDue ? tx('Paying cash: count out the change', '현금 결제: 거스름돈을 세어 주세요') : tx('Paid in cash, exactly right', '현금 결제: 딱 맞게 받았어요'), disabled: true }
      case 'shelf': {
        if (!this.onSale(a.pid)) return null
        const p = product(a.pid)
        const n = this.stock[a.pid]
        if (this.held?.kind === 'box' && this.held.pid === a.pid) {
          return n >= RULES.shelfCapacity ? { text: tx(`${p.name} shelf is full`, `${p.ko} 진열대가 가득 찼어요`), disabled: true } : { text: tx(`Stock ${p.name} (${n}/${RULES.shelfCapacity})`, `${p.ko} 채우기 (${n}/${RULES.shelfCapacity})`), repeat: true }
        }
        const old = this.expired[a.pid]
        if (old) return { text: tx(`Pull ${old} expired ${p.name}`, `유통기한 지난 ${p.ko} ${old}개 빼기`), hold: 1 }
        return { text: tx(`${p.name}: ${n} left${this.held ? '' : '. Boxes are in the storeroom'}`, `${p.ko}: ${n}개 남음${this.held ? '' : '. 상자는 창고에 있어요'}`), disabled: true }
      }
      case 'flavour': {
        // With a box in hand, the shelf behind this answers instead
        if (this.held?.kind === 'box' && this.held.pid === a.pid) return null
        const f = flavour(a.pid, a.v)
        const taste = (l: 'en' | 'ko') => [heat(f.spice)[l], ...f.tastes.map((t) => TASTES[t][l])].join(', ')
        const n = this.stock[a.pid]
        if (this.asker && n > 0) return { text: tx(`Suggest ${f.name.en} (${taste('en')})`, `${f.name.ko} 추천하기 (${taste('ko')})`) }
        return { text: n ? tx(`${f.name.en} (${taste('en')})`, `${f.name.ko} (${taste('ko')})`) : tx(`${product(a.pid).name} sold out. Boxes are in the storeroom`, `${product(a.pid).ko} 품절. 상자는 창고에 있어요`), disabled: true }
      }
      case 'crate': {
        if (!this.onSale(a.pid)) return null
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
        return this.petted ? null : { text: this.catName ? tx(`Pet ${this.catName}`, `${this.catName} 쓰다듬기`) : tx('Pet the cat', '고양이 쓰다듬기'), hold: 0.6 }
      case 'keepsake': {
        const k = KEEPSAKES.find((k) => k.id === a.id)
        if (k) return this.keepsakes.has(k.id) ? { text: k.note, disabled: true } : null
        const n = this.keepsakes.size
        return { text: n ? tx(`Keepsakes: ${n} of ${KEEPSAKES.length}`, `추억 게시판: ${KEEPSAKES.length}개 중 ${n}개`) : tx('An empty board. Something will turn up.', '빈 게시판. 곧 뭔가 붙겠지.'), disabled: true }
      }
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
        this.effect({ name: 'scan', i: a.i })
        this.sound('scan')
        if (this.allScanned) this.beginPayment(c)
        break
      }
      case 'parcel':
        this.atTill!.parcel = 'done'
        this.stats.parcels++
        this.learn('parcel')
        this.sound('scan')
        if (this.allScanned) this.beginPayment(this.atTill!)
        break
      case 'cust': {
        const c = this.find(a.id)!
        if (c.phase === 'till') {
          c.reminded = true
          c.mood = Math.min(100, c.mood + 15)
          c.phase = 'fetch'
          this.clearChange()
          this.stats.deals++
          this.learn('deal')
          this.say(c, tx('Oh, one is free? Be right back!', '아, 하나 더 주는 거예요? 금방 가져올게요!'))
          this.go(c, SHELVES[this.missedDeal(c)!].stand)
          break
        }
        if (c.phase === 'where') {
          const others = (Object.keys(AREAS) as Area[]).filter((x) => x !== areaOf(c.where!))
          const options = [areaOf(c.where!), ...[0, 1].map(() => others.splice(Math.floor(this.rng() * others.length), 1)[0])]
          this.choice = { id: c.id, pid: c.where!, options: options.sort(() => this.rng() - 0.5) }
          c.timer = Math.max(c.timer, 14)
          this.sound('chat')
          break
        }
        if (c.phase === 'asleep') {
          c.mood = Math.min(100, c.mood + 12)
          this.stats.helped++
          this.learn('wake')
          this.wake(c, tx('What time is it? …Thank you. Really.', '지금 몇 시예요? …고마워요. 정말로요.'))
          break
        }
        if (c.phase === 'lost') {
          c.care++
          c.timer = 7
          this.learn('lost')
          if (c.care === 1) {
            this.say(c, LOST.kneel, 5)
            this.pending.push({ at: this.time + 16, run: () => this.fetchGranny(c) })
          } else {
            this.stock.milk--
            c.mood = 96
            this.say(c, LOST.milk, 5)
          }
          this.sound('chat')
          break
        }
        const scene = c.regular && REGULARS[c.regular].scenes[this.scenes[c.regular]]
        if (c.regular && scene) this.talk = { id: c.id, who: c.regular, scene, stage: 'lines', line: 0, answer: null }
        else {
          c.chatted = true
          c.mood = Math.min(100, c.mood + 15)
          c.timer += 3
          this.stats.chats++
          this.learn('chat')
          this.say(c, this.fresh(c.type.chat.length ? c.type.chat : c.type.hello), 6)
        }
        c.speech = scene ? null : c.speech
        this.sound('chat')
        break
      }
      case 'flavour':
        this.suggest(this.asker!, a.pid, a.v)
        break
      case 'card':
        this.sound('card')
        this.completeSale(this.atTill!)
        break
      case 'shelf':
        if (this.held?.kind === 'box' && this.held.pid === a.pid) {
          this.stock[a.pid]++
          if (--this.held.count === 0) this.held = null
          if (!this.held || this.stock[a.pid] >= RULES.shelfCapacity) this.learn('stock')
          this.sound('stock')
        } else {
          this.stock[a.pid] -= this.expired[a.pid]
          this.expired[a.pid] = 0
          this.learn('expired')
          this.stats.cleaned++
          this.sound('lift')
        }
        break
      case 'crate': {
        const held = this.held as Extract<Held, { kind: 'box' }> | null
        const same = held?.pid === a.pid
        if (held) {
          this.stats.costs -= this.boxCost(held.pid, held.count)
          this.learn('return')
        }
        this.held = same ? null : { kind: 'box', pid: a.pid, count: this.boxSize }
        if (!same) {
          this.stats.costs += this.boxCost(a.pid, this.boxSize)
          this.learn('box')
        }
        this.sound('lift')
        break
      }
      case 'water':
        this.water = this.waterMax
        this.sound('water')
        this.learn('water')
        break
      case 'burner':
        this.burners[a.i].dirty = false
        this.clean()
        break
      case 'seat':
        this.seats[a.i].dirty = false
        this.clean()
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
        this.learn('delivery')
        this.favour('delivery')
        this.sound('lift')
        if (++this.delivered === CRATES.length) {
          this.stats.bonus += RULES.deliveryBonus
          for (const pid of FRESH) this.stock[pid] = Math.min(RULES.shelfCapacity, this.stock[pid] + 3)
          this.toast(tx(`Delivery stored: +${WON(RULES.deliveryBonus)}, fresh food topped up`, `배송 정리 완료: +${WON(RULES.deliveryBonus)}, 신선식품 보충`), 'good')
        }
        break
      case 'breaker':
        this.power = true
        this.learn('power')
        this.sound('powerup')
        this.toast(tx('Power is back', '전기가 들어왔어요'), 'good')
        break
      case 'cat':
        if (this.cat === 'waiting') {
          this.cat = 'friend'
          this.toast(tx('The cat has decided this is its store', '고양이가 이 가게를 제집으로 정했어요'), 'good')
        }
        this.petted = true
        this.learn('cat')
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
    for (const c of this.customers) {
      if (c.moving) continue
      if (c.phase === 'lost' && c.care === 0) add(true, 'A child is crying by the jelly', '젤리 앞에서 아이가 울고 있어요')
      if (c.phase === 'ask') out.push({ text: tx('Someone wants help choosing a ramyeon', '라면을 추천해 달라는 손님이 있어요'), urgent: true, ask: true })
      if (this.hasStory(c) && !this.reading && this.tip?.tip.id !== 'talk') add(false, `${REGULARS[c.regular!].name.en} has something to tell you`, `${REGULARS[c.regular!].name.ko}: 하고 싶은 이야기가 있대요`)
      if (c.phase === 'where') add(true, 'Someone by the door needs directions', '문 앞에 길을 묻는 손님이 있어요')
      if (c.phase === 'asleep') add(false, 'Someone fell asleep at the window', '창가에서 잠든 손님이 있어요')
    }
    for (const p of this.products) if (this.stock[p.id] === 0) add(true, `${p.name} sold out`, `${p.ko} 품절`)
    const old = this.products.filter((p) => this.expired[p.id] > 0)
    if (old.length) add(true, `Expired: ${old.map((p) => p.name).join(', ')}`, `유통기한 지남: ${old.map((p) => p.ko).join(', ')}`)
    const crates = this.delivery.filter((d) => d === 'here').length
    if (crates) add(false, `${crates} delivery ${crates > 1 ? 'crates' : 'crate'} outside`, `밖에 배송 상자 ${crates}개`)
    const spills = this.burners.filter((b) => b.dirty).length
    if (spills) spills > 1 ? add(true, 'Both ramyeon burners need wiping', '라면 화구 두 곳 모두 닦아야 해요') : add(false, 'Ramyeon spill to wipe', '흘린 라면 국물 닦기')
    if (this.puddles.some(Boolean)) add(false, 'Wet floor by the door', '문 앞 바닥이 젖었어요')
    const dirty = this.seats.filter((s) => s.dirty).length
    if (dirty) add(dirty > 3, `${dirty} table ${dirty > 1 ? 'spots' : 'spot'} to clear`, `치울 자리 ${dirty}곳`)
    if (this.cat === 'waiting') add(false, 'Something small is waiting outside', '밖에 작은 손님이 있어요')
    for (const p of this.products) if (this.stock[p.id] > 0 && this.stock[p.id] <= 2) add(false, `${p.name} running low`, `${p.ko} 얼마 안 남음`)
    if (this.water === 1) add(false, 'Cooker water is low', '조리기 물 부족')
    return out
  }

  update(dt: number) {
    if (this.over) return
    if (this.reading) {
      // People finish the step they are on, then everything waits
      for (const c of this.customers) this.walk(c, dt)
      return
    }
    if (this.tutorial) return this.updateTutorial(dt)
    this.updateTip(dt)
    this.time += dt
    // Taken off the list first, because running one can add another that is due at once
    const due = this.pending.filter((p) => p.at <= this.time)
    this.pending = this.pending.filter((p) => p.at > this.time)
    for (const p of due) p.run()
    this.spawnIn -= dt
    const f = this.time / RULES.shiftSeconds
    if (this.spawnIn <= 0 && f < RULES.lastEntryFraction && this.customers.length < 10) {
      if (this.night > 1 && this.rng() < 0.17) this.spawnPair()
      else this.spawn()
      const gap = f < 0.3 ? 12 : f < 0.7 ? 18 : 14
      this.spawnIn = gap * (0.7 + this.rng() * 0.6) * (this.upgrades.has('sign') ? 0.8 : 1)
    }
    this.finishCash(dt)
    this.stepAll(dt)
    const past = this.time - RULES.shiftSeconds
    if (past >= 0 && (this.customers.length === 0 || past > RULES.overtimeSeconds)) {
      this.over = true
      // A box still in hand goes back, the same as if the player had returned it
      if (this.held?.kind === 'box') this.stats.costs -= this.boxCost(this.held.pid, this.held.count)
      this.held = null
    }
  }

  /** The clock and new arrivals wait until the first sale is done. */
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
    this.converse(dt)
    this.customers = this.customers.filter((c) => c.phase !== 'gone')
    if (this.talk && !this.find(this.talk.id)) this.talk = null
    if (this.choice && this.find(this.choice.id)?.phase !== 'where') this.choice = null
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
      case 'craving':
        // The first one deserves the player's full attention
        if (this.queue.length > 1) this.pending.push({ at: this.time + 10, run: () => this.trigger('craving') })
        else if (!this.learned.has('suggest')) this.spawn({ type: CUSTOMERS[1], plan: ['cup'], pay: 'card' }).wish = WISHES[0]
        break
      case 'cat':
        if (this.cat === 'none') { this.cat = 'waiting'; this.sound('meow') }
        break
      case 'child': {
        const c = this.spawn({ type: CHILD, plan: [] })
        c.phase = 'lost'
        c.mood = 42
        this.go(c, SHELVES.jelly.stand)
        this.pending.push({ at: this.time + 75, run: () => this.fetchGranny(c) })
        break
      }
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
    const street = this.pick(STREET)
    const from = placeNear(street, this.customers) ?? street
    const type = o.type ?? this.passerBy()
    const social = this.night > 1 && !o.plan && !o.regular && !o.parcel
    const parcel = o.parcel ?? (!o.plan && this.plan.parcels && this.rng() < 0.14)
    const c: Customer = {
      id: this.nextId++, type, model: o.model ?? this.pick(type.models), regular: o.regular ?? null, look: Math.floor(this.rng() * 1000),
      x: from.x, z: from.z, heading: Math.PI, moving: false, path: [], dest: null, goal: null, held: 0, retry: 0, stuck: false, aside: false, since: { x: from.x, z: from.z },
      phase: 'shop', timer: 0, mood: this.startMood,
      plan: o.plan ? [...o.plan] : parcel ? [] : this.makePlan(type), basket: [], parcel: parcel ? 'waiting' : 'none',
      pay: o.pay ?? (this.rng() < type.cashChance ? 'cash' : 'card'), tender: 0,
      reminded: false, chatted: false, idOk: false,
      born: this.rng() < 0.35 ? BORN_BY + 1 + Math.floor(this.rng() * 2) : BORN_BY - Math.floor(this.rng() * 8), entered: false,
      burner: -1, seat: -1, stays: !!o.regular || this.rng() < type.staysChance, served: false, speech: null, speechTime: 0,
      wish: null, tries: 0, where: null, leader: 0, friend: 0, anchor: null, chatIn: 3, care: 0,
    }
    if (social && c.plan.some(isNoodle) && this.rng() < 0.5) c.wish = this.makeWish()
    else if (social && c.plan.length && !isNoodle(c.plan[0]) && this.rng() < 0.16) c.where = c.plan[0]
    this.customers.push(c)
    return c
  }

  /** Whoever walks in next. New faces come first, so every night has a few. */
  private passerBy(): CustomerType {
    const out = NIGHT_OWLS.filter((o) => this.night >= o.from! && this.hour >= (o.after ?? 0) && !(o.cool && this.plan.season === 'heat') && !this.customers.some((c) => c.type === o))
    if (!out.length || this.rng() < 0.5) return this.pick(CUSTOMERS)
    const fresh = out.filter((o) => !this.met.has(o.id))
    const type = this.pick(fresh.length ? fresh : out)
    this.met.add(type.id)
    return type
  }

  /** Two friends: one shops and pays, the other keeps them company. */
  spawnPair(): [Customer, Customer] {
    const a = this.spawn({ parcel: false })
    a.stays = true
    const type = a.type.banter || this.rng() < 0.7 ? a.type : this.pick(CUSTOMERS)
    const others = type.models.filter((m) => m !== a.model)
    const b = this.spawn({ type, plan: [], model: others.length ? this.pick(others) : undefined })
    // The next colour along, so friends never look like twins
    if (b.model === a.model) b.look = a.look + 7
    Object.assign(b, { phase: 'follow', leader: a.id, friend: a.id, ...placeNear({ x: a.x, z: a.z, face: 0 }, this.customers.filter((c) => c !== b)) })
    a.friend = b.id
    return [a, b]
  }

  /** Leans towards flavours that are not in the book yet, so it can always be finished. */
  private makeWish(): Wish {
    // The first one is easy, because the tip explains it
    if (!this.learned.has('suggest')) return WISHES[0]
    const fresh = FLAVOURS.filter((f) => !this.tasted.has(f.id))
    const target = this.pick(fresh.length && this.rng() < 0.75 ? fresh : FLAVOURS)
    if (this.rng() < 0.35) return named(target)
    return this.pick(WISHES.filter((w) => w.test(target)))
  }

  private suggest(c: Customer, pid: Noodle, v: number) {
    const f = flavour(pid, v)
    if (!c.wish!.test(f)) {
      const practice = !this.learned.has('suggest')
      if (!practice) c.mood -= 6
      this.sound('error')
      if (!practice && ++c.tries >= RULES.askTries) return this.settle(c, tx("It's fine, I'll just take this one.", '괜찮아요, 그냥 이걸로 할게요.'))
      this.say(c, c.wish!.miss(f), 5)
      return
    }
    c.mood = Math.min(100, c.mood + 20)
    c.wish = null
    c.plan.splice(c.plan.findIndex(isNoodle), 1)
    this.takeFrom(c, pid, v)
    c.phase = 'shop'
    this.stats.helped++
    this.stats.bonus += RULES.tip
    this.learn('suggest')
    this.favour('taste')
    this.say(c, tx('That is exactly it. How did you know?', '바로 그거예요. 어떻게 아셨어요?'))
    if (this.tasted.has(f.id)) { this.sound('chat'); return }
    this.tasted.add(f.id)
    this.found.push(f.id)
    this.sound('found')
    this.toast(tx(`New in the flavour book: ${f.name.en} (${this.tasted.size}/${FLAVOURS.length})`, `맛 도감에 추가: ${f.name.ko} (${this.tasted.size}/${FLAVOURS.length})`), 'good')
    const reward = BOOK_REWARDS[this.tasted.size]
    if (reward) {
      this.stats.bonus += reward
      this.toast(tx(`${this.tasted.size} flavours collected: +${WON(reward)}`, `${this.tasted.size}가지 맛 달성: +${WON(reward)}`), 'good')
    }
  }

  /** Gives up on a suggestion and goes to choose for themselves. */
  private settle(c: Customer, line: Text) {
    c.wish = null
    c.phase = 'shop'
    this.say(c, line)
  }

  private wake(c: Customer, line: Text) {
    this.seats[c.seat] = { user: 0, dirty: this.rng() < 0.65 }
    c.seat = -1
    this.leave(c)
    this.say(c, line)
  }

  private fetchGranny(child: Customer) {
    if (child.friend || child.phase !== 'lost') return
    const g = this.spawn({ type: GRANNY, plan: [] })
    g.phase = 'seek'
    child.friend = g.id
    g.friend = child.id
    this.go(g, beside(SHELVES.jelly.stand))
  }

  private neighbours(seat: number) {
    return SEAT_PAIRS.filter((p) => p.includes(seat)).map((p) => p.find((i) => i !== seat)!).filter((i) => i < this.seats.length)
  }

  /** Friends chat while they wait, and regulars talk to each other over a meal. */
  private converse(dt: number) {
    const engaged = (id: number) => this.duets.some((d) => d.a === id || d.b === id)
    for (const c of this.customers) {
      const l = c.phase === 'follow' && this.find(c.leader)
      if (!l || c.moving || l.moving || l.phase === 'till' || l.phase === 'ask' || l.phase === 'where' || engaged(c.id) || (c.chatIn -= dt) > 0) continue
      c.chatIn = 26
      this.duets.push({ a: l.id, b: c.id, lines: this.pick(l.type === c.type && l.type.banter && this.rng() < 0.6 ? l.type.banter : BANTER), i: 0, wait: 0 })
    }
    const eating = this.customers.filter((c) => c.regular && c.phase === 'eating' && !c.moving && (c.chatted || c.timer < RULES.eatSeconds + 14))
    for (const { who, lines } of this.talk || eating.length < 2 ? [] : [...REGULAR_BANTER].sort(() => this.rng() - 0.5)) {
      const [a, b] = who.map((id) => eating.find((c) => c.regular === id))
      if (!a || !b || engaged(a.id) || engaged(b.id) || this.heard.has(who.join())) continue
      this.heard.add(who.join())
      this.duets.push({ a: a.id, b: b.id, lines, i: 0, wait: 0.5 })
    }
    const over: Duet[] = []
    for (const d of this.duets) {
      const [a, b] = [this.find(d.a), this.find(d.b)]
      if (!a || !b || a.phase === 'leave' || b.phase === 'leave') { over.push(d); continue }
      if (a.moving || b.moving || a.phase === 'till' || this.talk?.id === d.a || this.talk?.id === d.b || (d.wait -= dt) > 0) continue
      if (d.i === d.lines.length) { over.push(d); d.done?.(); continue }
      this.say(d.i % 2 ? b : a, d.lines[d.i++], 3)
      d.wait = 3.2
    }
    this.duets = this.duets.filter((d) => !over.includes(d))
  }

  private makePlan(type: CustomerType): ProductId[] {
    const likes = [...type.likes, ...(this.season?.wants ?? [])].filter((pid) => this.onSale(pid) && (this.plan.alcohol || !product(pid).adult))
    const wanted = new Set<ProductId>()
    const size = 1 + Math.floor(this.rng() * 3)
    for (let i = 0; i < size; i++) wanted.add(this.pick(likes))
    return [...wanted].flatMap((pid) => (this.isPromo(pid) && this.rng() < 0.45 ? [pid, pid] : [pid]))
  }

  private stepCustomer(c: Customer, dt: number) {
    if (c.speechTime > 0 && (c.speechTime -= dt) <= 0) c.speech = null
    const arrived = this.walk(c, dt)
    if (!c.entered && c.z < 4) this.enter(c)
    // Getting past other people takes a while, so patience only runs down for someone standing and waiting
    if (['queue', 'till', 'cook', 'seat'].includes(c.phase) && !c.moving && !this.tutorial && this.idCheck !== c.id) {
      let rate = c.phase === 'till' ? 0.35 : 0.9
      if (!this.power) rate *= 1.3
      if (this.upgrades.has('speaker')) rate *= 0.8
      if (c.regular) rate *= 0.4
      rate /= this.season?.patience ?? 1
      c.mood -= (rate * dt) / c.type.patience
      if (c.mood <= 0) return this.walkOut(c)
    }
    if (c.phase === 'queue') {
      const slot = this.line.indexOf(c.id)
      const spot = QUEUE[slot] ?? BROWSE
      if (c.goal !== spot) this.go(c, spot)
      else if (arrived && slot === 0) {
        c.phase = 'till'
        this.tray = []
        this.say(c, this.greeting(c), 4.5)
      }
      return
    }
    if (c.phase === 'follow') return this.tagAlong(c)
    if (!arrived) return
    switch (c.phase) {
      case 'shop': {
        const next = c.plan[0]
        if (c.where) {
          c.phase = 'where'
          c.timer = 24
          this.go(c, ASK_SPOT)
        } else if (next) {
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
        if (c.wish && isNoodle(c.plan[0]) && this.fitting(c).length) {
          if (this.customers.some((o) => o.phase === 'ask')) break
          c.phase = 'ask'
          c.timer = RULES.askSeconds * (this.learned.has('suggest') ? 1 : 3)
          this.go(c, TASTE_SPOT)
          break
        }
        if ((c.timer -= dt) > 0) break
        this.takeFrom(c, c.plan.shift()!)
        c.phase = 'shop'
        break
      case 'ask':
        if ((c.timer -= dt) <= 0) {
          c.mood -= 4
          this.settle(c, tx("I'll pick one myself.", '그냥 제가 고를게요.'))
        } else if (!this.fitting(c).length) {
          c.mood -= 10
          c.plan.splice(c.plan.findIndex(isNoodle), 1)
          this.settle(c, tx("Sold out? I'll find something else.", '다 팔렸어요? 그럼 다른 거 고를게요.'))
        } else if (!c.speech) {
          this.say(c, c.wish!.line, 9)
          this.sound('chat')
        }
        break
      case 'where':
        if ((c.timer -= dt) <= 0) {
          c.where = null
          c.mood -= 6
          c.phase = 'shop'
          this.say(c, tx("Never mind, I'll look around.", '괜찮아요, 찾아볼게요.'))
        } else if (!c.speech) this.say(c, tx(`Excuse me, where is the ${product(c.where!).name.toLowerCase()}?`, `저기요, ${product(c.where!).ko} 어디 있어요?`), 9)
        break
      case 'detour':
        c.phase = 'shop'
        this.say(c, tx('It is not here…', '여기 없는데…'))
        break
      case 'asleep':
        if ((c.timer -= dt) > 0 && this.time < RULES.shiftSeconds * 0.94) break
        c.mood -= 15
        this.wake(c, tx('The first train! Why did nobody wake me?', '첫차! 왜 아무도 안 깨워 줬지?'))
        break
      case 'lost':
        if (c.care > 1 || (c.timer -= dt) > 0) break
        c.timer = 6
        this.say(c, this.pick(LOST.sob), 3.5)
        this.sound('sob')
        break
      case 'seek': {
        const child = this.find(c.friend)
        if (!child) { this.leave(c); break }
        c.phase = child.phase = 'found'
        const kind = child.care > 0
        const lines = !kind ? LOST.alone : child.care > 1 ? LOST.found : [LOST.found[0], LOST.found[3]]
        this.duets.push({ a: c.id, b: child.id, lines, i: 0, wait: 0, done: () => {
          this.leave(c)
          this.leave(child, c.dest!)
          if (!kind) return
          this.stats.helped++
          this.reunited = true
          for (const x of this.customers) x.mood = Math.min(100, x.mood + 8)
          this.toast(tx('Dana is back with her granny', '다나가 할머니를 다시 만났어요'), 'good')
        } })
        break
      }
      case 'fetch': {
        const pid = this.missedDeal(c)
        if (pid && this.stock[pid] > 0) { this.takeFrom(c, pid); this.favour('deal') }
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
          if (c.goal !== COOK_WAIT) this.go(c, COOK_WAIT)
          if (!c.speech) this.say(c, !this.power ? tx('Did the lights just go?', '방금 불 나갔어요?') : this.water === 0 ? tx('The cooker has no water…', '조리기에 물이 없네…') : tx('Waiting for a clean burner.', '지금 쓸 수 있는 화구가 없네요.'), 5)
        }
        break
      }
      case 'cooking':
        if (!this.power) break
        if (c.timer === this.cookSeconds) this.sound('sizzle')
        if ((c.timer -= dt) > 0) break
        this.burners[c.burner] = { user: 0, dirty: !c.regular && this.messy(0.32) }
        c.burner = -1
        this.stats.bowls++
        c.phase = 'seat'
        break
      case 'seat': {
        const free = this.seats.flatMap((s, i) => (!s.user && !s.dirty && !(this.plan.rain && SEATS[i].outside && this.rng() < 0.5) ? [i] : []))
        if (free.length) {
          // Friends look for two seats together, and regulars like to sit by each other
          const company = free.filter((i) => this.neighbours(i).some((k) => (c.friend ? free.includes(k) : !!c.regular && !!this.find(this.seats[k].user)?.regular)))
          c.seat = this.pick(company.length ? company : free)
          this.seats[c.seat].user = c.id
          c.phase = 'eating'
          c.timer = RULES.eatSeconds + (c.regular ? 25 : 0)
          this.go(c, SEATS[c.seat])
        } else {
          if (c.goal !== SEAT_WAIT) this.go(c, SEAT_WAIT)
          if (!c.speech) this.say(c, tx('Nowhere clean to sit…', '앉을 만한 자리가 없네…'), 5)
        }
        break
      }
      case 'eating':
        // Regulars wait to tell their story, so a busy till never costs the player an ending
        if (c.timer < 8 && this.hasStory(c) && this.time < RULES.shiftSeconds * 0.9) break
        if (this.talk?.id === c.id || (c.regular && this.duets.some((d) => d.a === c.id || d.b === c.id)) || (c.timer -= dt) > 0) break
        if (this.night > 1 && !c.regular && !c.friend && !SEATS[c.seat].outside && this.time < RULES.shiftSeconds * 0.8 && this.rng() < 0.2 && !this.customers.some((x) => x.phase === 'asleep')) {
          c.phase = 'asleep'
          c.timer = RULES.napSeconds
          c.speech = null
          break
        }
        this.seats[c.seat] = { user: 0, dirty: !c.regular && this.messy(0.65) }
        c.seat = -1
        this.leave(c)
        break
      case 'leave':
        c.phase = 'gone'
        break
    }
  }

  /** Keeps a friend close to whoever they came with, including at the table. */
  private tagAlong(c: Customer) {
    const l = this.find(c.leader)
    if (!l || l.phase === 'leave') {
      if (c.seat >= 0) this.seats[c.seat] = { user: 0, dirty: false }
      c.seat = -1
      this.leave(c, l?.dest ?? undefined)
      return
    }
    if (c.seat >= 0) return
    const seat = l.seat < 0 ? undefined : this.neighbours(l.seat).find((i) => !this.seats[i].user && !this.seats[i].dirty)
    if (seat !== undefined) {
      this.seats[seat].user = c.id
      c.seat = seat
      this.go(c, SEATS[seat])
    } else if (this.queue.includes(l.id)) {
      // Friends take the next place in line, instead of a place of their own beside it
      const spot = QUEUE[this.line.indexOf(c.id)] ?? BROWSE
      c.anchor = null
      if (c.goal !== spot) this.go(c, spot)
    } else if (l.dest && c.anchor !== l.dest) {
      c.anchor = l.dest
      this.go(c, beside(l.dest))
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
    if (!c.regular) {
      if (this.season && this.rng() < 0.35) return this.fresh(this.season.hello)
      const { rain, season } = this.plan
      const now = {
        rain, snow: season === 'snow' || season === 'christmas', heat: season === 'heat', cat: this.cat === 'friend', hour: this.hour,
        buys: (...pids: ProductId[]) => c.basket.some((i) => pids.includes(i.pid)), shown: (id: DecorId) => this.decor.has(id),
      }
      const remarks = REMARKS.filter((r) => !this.used.has(r.line) && r.when(now)).map((r) => r.line)
      if (this.aboutCat && now.cat && !this.used.has(this.aboutCat)) remarks.push(this.aboutCat)
      return this.fresh(remarks.length && this.rng() < (c.type.banter ? 0.25 : 0.65) ? remarks : c.type.hello)
    }
    const list = REGULARS[c.regular].greetings
    return list[Math.min(this.scenes[c.regular], list.length - 1)]
  }

  /** Regulars often use the name on the badge. Others only now and then. */
  private farewell(c: Customer): Text {
    const { you } = this
    if (!you || this.rng() > (c.regular ? 0.6 : 0.2)) return tx('Thanks. See you again!', '감사합니다. 또 올게요!')
    switch (c.regular) {
      case 'minjae': return tx(`Thanks, ${you}. Wish me luck.`, `고마워요, ${you} 님. 행운을 빌어 주세요.`)
      case 'park': return tx(`Hold the fort, ${you}.`, `${you}, 가게 잘 지키고 있어.`)
      case 'sora': return tx(`You saved my night, ${you}.`, `${you} 님 덕분에 살았어요.`)
      case 'okja': return tx(`Eat something warm, ${you}.`, `${you}, 따뜻한 것 좀 챙겨 먹어.`)
      default: return tx(`Thanks, ${you}. See you again!`, `${you} 님, 감사합니다. 또 올게요!`)
    }
  }

  private takeFrom(c: Customer, pid: ProductId, v = Math.floor(this.rng() * product(pid).variants.length)) {
    if (this.stock[pid] <= 0) {
      c.mood -= 15
      this.say(c, tx(`No ${product(pid).name.toLowerCase()} left?`, `${product(pid).ko} 없어요?`))
      return
    }
    const old = this.expired[pid] > 0 && this.rng() < this.expired[pid] / this.stock[pid]
    if (old) this.expired[pid]--
    this.stock[pid]--
    c.basket.push({ pid, scanned: false, expired: old, v })
  }

  private putBack(i: Item) {
    if (this.stock[i.pid] >= RULES.shelfCapacity) return
    this.stock[i.pid]++
    if (i.expired) this.expired[i.pid]++
  }

  private beginPayment(c: Customer) {
    this.did('scan')
    const total = this.due(c)
    c.tender = this.tenderFor(c, total)
    this.say(c, c.pay === 'card' ? tx('Card, please.', '카드로 할게요.') : c.tender === total ? tx(`Here's ${WON(total)} exactly.`, `여기 ${WON(total)} 딱 맞게 드릴게요.`) : tx(`Here's ${WON(c.tender)}.`, `여기 ${WON(c.tender)}이요.`))
  }

  /** Some people have the exact money. The rest hand over something that takes no more than four notes and coins to change. */
  private tenderFor(c: Customer, total: number): number {
    // Exact money finishes the sale, so it waits while there is still a free item to mention
    const deal = !c.reminded && this.missedDeal(c)
    if (!(deal && this.stock[deal] > 0) && this.rng() < 0.2) return total
    const coins = total % 1000
    const easy = [Math.ceil(total / 1000) * 1000, Math.ceil(total / 5000) * 5000, Math.ceil(total / 10000) * 10000, (Math.floor((total - coins) / 5000) + 1) * 5000 + coins]
    return this.pick(easy.filter((t) => t > total && pieces(t - total) <= 4))
  }

  private completeSale(c: Customer) {
    const total = this.due(c)
    const missed = this.missedDeal(c)
    this.stats.revenue += total
    this.stats.served++
    c.served = true
    this.tray = []
    this.queue.shift()
    if (c.pay === 'cash') this.sound('drawer')
    this.sound('pay')
    this.sound('receipt')
    this.did('pay')
    if (c.pay === 'cash' && c.tender > total) this.learn('cash')
    if (this.tip?.tip.id === 'queue') this.learn('queue')
    this.toast(tx(`+${WON(total)}`, `+${WON(total)}`), 'good')
    if (c.basket.some((i) => i.expired)) {
      c.mood -= 22
      this.stats.expiredSold++
      this.say(c, tx('Hey, this one is past its date!', '저기요, 이거 유통기한 지났는데요!'))
    } else if (missed && !c.reminded && this.stock[missed] > 0 && this.rng() < 0.5) {
      c.mood -= 12
      this.say(c, tx(`Wait, wasn't the ${product(missed).name.toLowerCase()} 1+1?`, `잠깐, ${product(missed).ko} 1+1 아니었어요?`))
    } else if (c.regular && !this.learned.has('talk')) this.say(c, tx("I'll be sitting down. Come and talk when you're free.", '저기 앉아 있을게요. 한가하면 얘기해요.'), 6)
    else this.say(c, this.farewell(c))
    const has = (list: ProductId[]) => c.basket.some((i) => list.includes(i.pid))
    if (has(COOKED)) c.phase = 'cook'
    else if (c.regular || (c.stays && has(EAT_IN))) c.phase = 'seat'
    else this.leave(c)
    this.effect({ name: 'sale', cash: c.pay === 'cash', total, bag: c.phase === 'leave' && c.basket.length > 0 })
    // A friend gets a share of the shopping, so nobody sits in front of an empty table
    const friend = this.find(c.friend)
    if (friend?.leader === c.id && c.basket.length > 1) friend.basket = [c.basket.pop()!]
  }

  private walkOut(c: Customer) {
    if (!c.served) {
      c.basket.forEach((i) => this.putBack(i))
      c.basket = []
      this.stats.lost++
    }
    // Someone else giving up must not disturb the change being counted
    if (this.queue[0] === c.id) this.clearChange()
    this.queue = this.queue.filter((id) => id !== c.id)
    c.mood = 0
    this.say(c, c.served ? tx("I'll eat it at home…", '그냥 집에서 먹을게요…') : tx("I can't wait any longer.", '더는 못 기다리겠어요.'))
    this.toast(c.served ? tx('A customer gave up on eating here', '손님이 먹고 가기를 포기했어요') : tx('A customer walked out', '기다리던 손님이 나가 버렸어요'), 'bad')
    this.sound('error')
    this.leave(c)
  }

  private leave(c: Customer, to = this.pick(STREET)) {
    if (c.regular && !c.chatted && REGULARS[c.regular].scenes[this.scenes[c.regular]]) this.missed.push(c.regular)
    if (!c.leader && c.type !== CHILD) this.stats.ratings.push(Math.max(1, Math.min(5, Math.round(c.mood / 20))))
    c.phase = 'leave'
    this.go(c, to)
  }

  /** Everyone in line, with friends behind whoever they came with. */
  private get line(): number[] {
    return this.queue.flatMap((id) => {
      const friend = this.customers.find((c) => c.leader === id && c.phase === 'follow' && c.seat < 0)
      return friend ? [id, friend.id] : [id]
    })
  }

  /** Where everyone else is standing or going to stand. */
  private taken(c: Customer | null): Point[] {
    return this.customers.flatMap((o) => (o === c || !o.dest || o.phase === 'leave' ? [] : [o.dest]))
  }

  private go(c: Customer, goal: Spot) {
    c.goal = goal
    const own = [...QUEUE, ...SEATS, ...BURNERS, ...STREET].includes(goal)
    // People looking around leave enough room to be walked past
    const taken = own ? [] : [...this.taken(c), ...QUEUE, ...SEATS, ...BURNERS]
    c.dest = own ? goal : (goal === BROWSE && placeNear(goal, taken, 1.35)) || placeNear(goal, taken) || goal
    this.route(c)
  }

  private route(c: Customer) {
    c.path = findPath(c, c.dest!, [], this.customers.filter((o) => o !== c && !o.moving)) ?? [c.dest!]
    c.moving = true
    c.held = c.retry = 0
    c.since = { x: c.x, z: c.z }
  }

  private walk(c: Customer, dt: number): boolean {
    let left = c.type.speed * dt
    c.moving = c.path.length > 0
    c.stuck = false
    if (c.phase === 'leave' && c.dest && Math.hypot(c.dest.x - c.x, c.dest.z - c.z) < 0.8) { c.path = []; return true }
    while (c.path.length && left > 0) {
      const p = c.path[0]
      const dx = p.x - c.x
      const dz = p.z - c.z
      const d = Math.hypot(dx, dz)
      const step = Math.min(d, left)
      if (d > 0.001 && this.inWay(c, c.x + (dx / d) * step, c.z + (dz / d) * step)) { this.wait(c, Math.atan2(dx, dz), step, dt); return false }
      if (c.aside) {
        c.aside = false
        // Stepping round someone can leave a shelf between them and where they were going
        if (!clear(c, p, [], BRUSH)) c.path = findPath(c, c.dest!, [], this.customers.filter((o) => o !== c && !o.moving)) ?? [c.dest!]
        if (c.path[0] !== p) return false
      }
      // Shuffling back and forth on the spot doesn't count as getting past
      if (c.held && Math.hypot(c.x - c.since.x, c.z - c.since.z) > 0.7) {
        c.held = c.retry = 0
        c.since = { x: c.x, z: c.z }
      }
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

  /** Whether stepping there would put someone inside another person. Moving apart is always fine. */
  private inWay(c: Customer, x: number, z: number): boolean {
    return this.customers.some((o) => {
      if (o === c || o.phase === 'gone') return false
      const d = Math.hypot(o.x - x, o.z - z)
      return d < NEAR && d < Math.hypot(o.x - c.x, o.z - c.z)
    })
  }

  /** Steps to the right of whoever is in the way, as everyone else does, and looks for another way round if that is no use. */
  private wait(c: Customer, way: number, step: number, dt: number) {
    if (!c.held) c.since = { x: c.x, z: c.z }
    c.held += dt
    c.stuck = true
    // Straight along the shelves first, which gets two people past each other in an aisle.
    // The left only after a moment, and backwards only when completely stuck.
    const [side, ahead] = [Math.sign(Math.sin(way)) * (Math.PI / 2), Math.cos(way) < 0 ? Math.PI : 0]
    const along = Math.abs(Math.sin(way)) > Math.abs(Math.cos(way)) ? [side, ahead] : [ahead, side]
    for (const heading of [...along, ...[-0.6, -1.1, -1.6, ...(c.held > 0.8 ? [0.6, 1.1, 1.6] : []), ...(c.held > 2.5 ? [-2.3, 2.3, 3.1] : [])].map((turn) => way + turn)]) {
      const [x, z] = [c.x + Math.sin(heading) * step, c.z + Math.cos(heading) * step]
      if (blocked(x, z, 0.2) || this.inWay(c, x, z)) continue
      Object.assign(c, { x, z, heading, stuck: false, aside: true })
      break
    }
    if (c.held < c.retry + 0.25) return
    // Not everyone tries again at the same moment, or two people would keep stepping the same way
    c.retry = c.held + 0.3 + (c.id % 5) * 0.12
    // Anywhere will do for someone who is only going to wait
    if (c.held > 2 && (this.waiting(c) || c.phase === 'lost' || c.phase === 'found')) {
      c.dest = { x: c.x, z: c.z, face: c.heading }
      c.path = []
      return
    }
    const others = this.customers.filter((o) => o !== c)
    // Whoever is close by is in the way now. Anyone further off will have moved on by the time it matters.
    const near = others.filter((o) => Math.hypot(o.x - c.x, o.z - c.z) < 1.8)
    const path = findPath(c, c.dest!, near, others.filter((o) => !o.moving && !near.includes(o)))
    if (path) c.path = path
    if (c.held > 1.2) this.makeWay(c)
    if (c.held > (path ? 6 : 3)) {
      // Someone has to back out of a jam before anybody can get through it
      const back = OPEN.filter((p) => Math.hypot(p.x - c.x, p.z - c.z) > 0.9).sort((p, q) => Math.hypot(p.x - c.x, p.z - c.z) - Math.hypot(q.x - c.x, q.z - c.z))
      for (const p of back) {
        const out = findPath(c, p, others)
        if (!out) continue
        c.path = [...out, ...(findPath(p, c.dest!) ?? [c.dest!])]
        break
      }
    }
  }

  /** Whether someone is just passing the time, so it doesn't matter where they do it. */
  private waiting(c: Customer) {
    return c.goal === COOK_WAIT || c.goal === SEAT_WAIT || c.goal === BROWSE || (c.phase === 'follow' && c.seat < 0 && !QUEUE.includes(c.goal!))
  }

  /** Anyone who is only waiting around moves out of the way of someone who can't get past. */
  private makeWay(c: Customer) {
    const keep = [...QUEUE, ...SEATS, ...BURNERS]
    for (const o of this.customers) {
      // A step to the side is still close enough to reach a shelf, or to talk
      if (o === c || o.moving || !(this.waiting(o) || ['pick', 'ask', 'where', 'lost'].includes(o.phase)) || Math.hypot(o.x - c.x, o.z - c.z) > 1.3) continue
      const spot = placeNear({ x: o.x, z: o.z, face: o.heading }, [...this.taken(o), ...keep, c, c.dest!, ...c.path], 0.8)
      if (!spot) continue
      o.dest = spot
      this.route(o)
    }
  }

  /** Whether someone leaves a mess. Always, while a tidying favour still needs one. */
  private messy(chance: number): boolean {
    const r = this.request
    const waiting = [...this.seats, ...this.burners].filter((x) => x.dirty).length + this.puddles.filter(Boolean).length
    return this.rng() < chance || (r?.id === 'tidy' && r.done + waiting < r.goal)
  }
  private clean() { this.stats.cleaned++; this.learn('clean'); this.favour('tidy'); this.sound('wipe') }
  private boxCost(pid: ProductId, count: number) { return Math.round((product(pid).price * RULES.wholesale * count) / 10) * 10 }
  private say(c: Customer, text: Text, seconds = 3.5) {
    c.speech = text
    c.speechTime = seconds
    this.voice(c, text)
  }

  private voice(c: Customer, text: Text) { this.events.push({ t: 'voice', id: c.id, model: c.model, length: text.ko.length }) }
  /** A line nobody has said tonight, if there is one left. */
  private fresh(lines: readonly Text[]): Text {
    const unused = lines.filter((l) => !this.used.has(l))
    const line = this.pick(unused.length ? unused : lines)
    this.used.add(line)
    return line
  }
  private pick<T>(list: readonly T[]): T { return list[Math.floor(this.rng() * list.length)] }
  private effect(effect: Effect) { this.events.push({ t: 'effect', effect }) }
  private sound(name: SoundName) { this.events.push({ t: 'sound', name }) }
  private toast(text: Text, tone: 'good' | 'bad' | 'info') { this.events.push({ t: 'toast', text, tone }) }
}
