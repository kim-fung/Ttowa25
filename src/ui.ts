import * as THREE from 'three'
import { AREAS, BOOK_REWARDS, BORN_BY, CASH_KEYS, DECOR, FLAVOURS, LOCKED, PRODUCTS, RULES, UPGRADES, WON, product, tx, type DecorId, type Text } from './data'
import type { Customer, Prompt, Shift } from './game'
import { KEEPSAKES, forecast, type KeepsakeId } from './extras'
import { OPTIONS, SETS, cleanName, coloursOf, lookNews, option, type Part } from './looks'
import type { Card } from './postcard'
import { ending, lookCost, owns, type Purchase, type Save, type Trying } from './save'
import { CHAPTER_ONE, NIGHTS, REGULARS, TUTORIAL, type RegularId } from './story'
import { TIPS } from './tips'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

export type Screen = 'loading' | 'title' | 'playing' | 'pause' | 'morning' | 'summary' | 'book' | 'style' | 'failed'
export type StyleTab = 'store' | 'cat'
export interface Dressing { save: Save; trying: Trying; tab: StyleTab; cat: boolean; outside: boolean }
export interface Settings { lang: 'both' | 'en' | 'ko'; quality: 'auto' | 'low' | 'medium' | 'high'; tips: 'on' | 'off'; sensitivity: number; volume: number; music: number }

const KEY = 'ttowa25.settings'
const CHOICES = { lang: ['both', 'en', 'ko'], quality: ['auto', 'low', 'medium', 'high'], tips: ['on', 'off'] } as const

function readSettings(): Settings {
  const s: Settings = { lang: 'both', quality: 'auto', tips: 'on', sensitivity: 1, volume: 0.7, music: 0.6 }
  try {
    const old = localStorage.getItem('ttowa25.lang')
    const saved = { lang: old, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
    for (const k of ['lang', 'quality', 'tips'] as const) if ((CHOICES[k] as readonly string[]).includes(saved[k])) Object.assign(s, { [k]: saved[k] })
    for (const k of ['sensitivity', 'volume', 'music'] as const) if (Number.isFinite(saved[k])) s[k] = saved[k]
  } catch { /* Damaged or blocked storage: defaults are fine. */ }
  return s
}

/** Both languages are always in the page. CSS shows one or both, so switching is instant. */
const pair = (t: Text) => t.en === t.ko ? t.en : `<span class="t"><span lang="en">${t.en}</span> <span lang="ko">${t.ko}</span></span>`
const both = (en: string, ko: string) => pair(tx(en, ko))
const key = (k: string) => `<kbd>${k}</kbd>`
/** What each tab offers, in order. */
const RACKS: Record<StyleTab, [Part, Text][]> = {
  store: [['colours', tx('Signs and stripes', '간판과 줄무늬')], ['wall', tx('Walls', '벽')], ['floor', tx('Floor', '바닥')]],
  cat: [['fur', tx('Fur', '털')], ['outfit', tx('Outfit', '옷')]],
}
const TABS: [StyleTab, Text][] = [['store', tx('Store', '매장')], ['cat', tx('Cat', '고양이')]]

/** Something with a key on a keyboard that phones can tap instead. */
const button = (command: string | number, k: string, label: string) => `<button type="button" tabindex="-1" data-do="${command}">${key(k)}<span>${label}</span></button>`

export class UI {
  settings = readSettings()
  onSettings = (_: Settings) => {}
  onBuy = (_: Purchase) => {}
  onArrange = (_: DecorId) => {}
  onStyle = (_: { tab?: StyleTab; pick?: Trying; buy?: boolean; outside?: boolean }) => {}
  onName = (_who: 'you' | 'cat', _name: string) => {}
  /** True while the player is using their fingers. It follows whatever they touched last. */
  touch = matchMedia('(hover: none) and (pointer: coarse)').matches
  private bubbles = new Map<number, { root: HTMLElement; text: HTMLElement; meter: HTMLMeterElement; sign: HTMLElement; said?: Text | null; tall: number; wide: number }>()
  private cache = new Map<string, string>()
  private introTimer = 0

  constructor() {
    for (const el of document.querySelectorAll<HTMLElement>('[data-en]')) el.innerHTML = both(el.dataset.en!, el.dataset.ko!)
    for (const set of document.querySelectorAll<HTMLElement>('[data-setting]')) {
      const name = set.dataset.setting as keyof typeof CHOICES
      set.addEventListener('change', (e) => this.change({ [name]: (e.target as HTMLInputElement).value }))
    }
    for (const name of ['sensitivity', 'volume', 'music'] as const) {
      const input = $<HTMLInputElement>(name)
      input.value = String(this.settings[name])
      input.addEventListener('input', () => this.change({ [name]: +input.value }))
    }
    $('shop').addEventListener('click', (e) => {
      const { id, show } = (e.target as HTMLElement).closest('button')?.dataset ?? {}
      if (id) this.onBuy(id as Purchase)
      if (show) this.onArrange(show as DecorId)
    })
    $('style').addEventListener('click', (e) => {
      const d = (e.target as HTMLElement).closest('button')?.dataset
      if (!d) return
      if (d.tab) this.onStyle({ tab: d.tab as StyleTab })
      else if (d.set) this.onStyle({ pick: { ...SETS.find((s) => s.id === d.set)!.look } })
      else if (d.part) this.onStyle({ pick: { [d.part]: d.pick } })
      else if ('buy' in d) this.onStyle({ buy: true })
      else if ('outside' in d) this.onStyle({ outside: true })
    })
    $('style').addEventListener('input', (e) => { const el = e.target as HTMLInputElement; if (el.dataset.name) this.onName(el.dataset.name as 'you' | 'cat', el.value) })
    // Tidied once they have finished, because changing it mid-word breaks typing in Korean
    $('style').addEventListener('change', (e) => { const el = e.target as HTMLInputElement; if (el.dataset.name) el.value = cleanName(el.value) })
    const input = (touch: boolean) => { this.touch = touch; document.body.dataset.input = touch ? 'touch' : 'keys' }
    input(this.touch)
    addEventListener('pointerdown', (e) => { if (e.pointerType !== 'pen') input(e.pointerType === 'touch') }, true)
    addEventListener('keydown', () => input(false), true)
    $('reload').addEventListener('click', () => location.reload())
    this.change({})
  }

  private change(part: Partial<Record<keyof Settings, unknown>>) {
    Object.assign(this.settings, part)
    const { lang } = this.settings
    document.body.dataset.lang = lang
    document.documentElement.lang = lang === 'ko' ? 'ko' : 'en'
    for (const set of document.querySelectorAll<HTMLElement>('[data-setting]')) {
      for (const input of set.querySelectorAll('input')) input.checked = input.value === this.settings[set.dataset.setting as keyof typeof CHOICES]
    }
    try { localStorage.setItem(KEY, JSON.stringify(this.settings)) } catch { /* Lasts until the page closes. */ }
    this.onSettings(this.settings)
  }

  /** Moves the loading bar, then gives the browser a moment to show it before the next heavy job. */
  async loaded(share: number) {
    $('loaded').setAttribute('aria-valuenow', String(Math.round(share * 100)))
    $('loaded').querySelector('i')!.style.transform = `translateX(${(share - 1) * 100}%)`
    // Hidden tabs draw no frames, so a timer keeps them loading
    await new Promise<void>((done) => { requestAnimationFrame(() => setTimeout(done)); setTimeout(done, 400) })
  }

  show(screen: Screen) {
    document.body.dataset.screen = screen
    if (screen !== 'loading') setTimeout(() => document.getElementById('loading')?.remove(), 600)
    const focus = { title: 'start', pause: 'resume', morning: 'morning', summary: 'again', book: 'book-close', failed: 'reload' }[screen as string]
    if (focus) $(focus).focus({ preventScroll: true })
    if (screen === 'summary') ($('accounts') as HTMLDetailsElement).open = false
    if (screen === 'pause') this.html('help-list', [...TUTORIAL, ...TIPS].map((x) => `<li>${pair((this.touch && x.touch) || x.text)}</li>`).join(''))
    if (screen === 'style') { $('style-options').scrollTop = 0; ($('style-tabs').hidden ? $('style-done') : $('style-tabs').querySelector<HTMLElement>('[aria-pressed="true"]')!).focus({ preventScroll: true }) }
    if (screen === 'summary' || screen === 'book') $(screen).scrollTop = 0
  }

  fail(reason: 'graphics' | 'files') {
    $('failed-note').innerHTML = reason === 'graphics'
      ? both("Your browser couldn't start 3D graphics. Turn on hardware acceleration in its settings, or try an up-to-date Chrome, Edge or Firefox.", '브라우저에서 3D 그래픽을 시작하지 못했어요. 설정에서 하드웨어 가속을 켜거나 최신 Chrome, Edge, Firefox를 사용해 보세요.')
      : both("Some of the store's files didn't load. Check your connection and try again.", '가게 파일 일부를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.')
    this.show('failed')
  }

  title(save: Save) {
    const started = save.night > 1
    const plan = NIGHTS[save.night - 1]
    $('start').innerHTML = started ? both(`Start night ${save.night}${plan ? `: ${plan.title.en}` : ''}`, `${save.night}일차 시작${plan ? `: ${plan.title.ko}` : ''}`) : both('Start the first night', '첫 번째 밤 시작')
    $('restart').hidden = $('title-style').hidden = !started
    this.askRestart(false)
    $('best').innerHTML = started ? both(`Savings ${WON(save.money)}. Best night ${WON(save.best)}.`, `모은 돈 ${WON(save.money)}. 최고 기록 ${WON(save.best)}.`) : ''
  }

  /** Shows tonight's favour on the pause screen. */
  request(s: Shift) {
    $('pause-style').hidden = s.night < 2
    const r = s.request
    this.section('request', r ? `<strong>${both('A note from the manager', '점장님 쪽지')}</strong> ${pair(r.text)} <b>${r.done === r.goal ? both('Done!', '완료!') : `${r.done} / ${r.goal}`}</b>` : '')
  }

  /** Starting over deletes the save, so it takes a second press. */
  askRestart(sure: boolean) {
    const el = $('restart')
    el.dataset.sure = sure ? 'yes' : ''
    el.innerHTML = sure ? both('Erase my progress and start over', '기록을 지우고 처음부터 시작') : both('Start over from night one', '처음부터 다시 시작')
  }

  /** Writes only when the markup changed, so the DOM stays idle most frames. */
  private html(id: string, markup: string) {
    if (this.cache.get(id) === markup) return
    this.cache.set(id, markup)
    $(id).innerHTML = markup
  }

  /** Same, for sections that disappear when empty. */
  private section(id: string, markup: string) {
    $(id).hidden = !markup
    if (markup) this.html(id, markup)
  }

  intro(s: Shift) {
    const el = $('intro')
    clearTimeout(this.introTimer)
    el.hidden = false
    el.innerHTML = `<h2>${s.night <= NIGHTS.length ? both(`Night ${s.night}: ${s.plan.title.en}`, `${s.night}일차: ${s.plan.title.ko}`) : pair(s.plan.title)}</h2><p>${pair(s.plan.intro)}</p>${s.request ? `<p class="request">${pair(s.request.text)}</p>` : ''}`
    // The first lesson is underneath, so the first night keeps this short
    const seconds = s.tutorial ? 4 : 7
    el.style.animationDuration = `${seconds}s`
    this.introTimer = window.setTimeout(() => { el.hidden = true }, seconds * 1000)
  }

  hud(s: Shift, nearTill: boolean) {
    this.html('clock', s.clock)
    this.html('money', WON(s.stats.revenue))
    this.html('served', String(s.stats.served))
    const lesson = s.tutorial
    const c = s.atTill
    const tip = this.settings.tips === 'on' && !lesson && !s.reading ? s.tip?.tip : undefined
    const advice = tip && pair((this.touch && tip.touch) || tip.text)
    const receipt = !!c && nearTill
    const asker = lesson || receipt || s.reading ? null : s.asker
    this.section('wish', asker ? this.wish(asker, tip?.id === 'suggest' ? advice : undefined) : '')
    this.section('lesson', lesson ? `<strong>${both(`First night: job ${s.step + 1} of ${TUTORIAL.length}`, `첫날 배우기: ${s.step + 1} / ${TUTORIAL.length}`)}</strong><p>${pair((this.touch && lesson.touch) || lesson.text)}</p>${button('skip', 'T', both('I know how this works', '이미 알아요, 건너뛰기'))}`
      // Next to the receipt there is only room for one card, so the tip goes on it
      : advice && !receipt && !(asker && tip?.id === 'suggest') ? `<p>${advice}</p>${button('skip', 'T', both('Got it', '알겠어요'))}` : '')
    this.html('alerts', lesson ? '' : s.alerts.filter((a) => !a.ask || !asker).slice(0, 4).map((a) => `<li${a.urgent ? ' class="urgent"' : ''}>${pair(a.text)}</li>`).join(''))
    this.section('carrying', !s.held ? '' : s.held.kind === 'delivery' ? both('Carrying a delivery to the storeroom pallet', '배송 상자를 창고 팔레트로 옮기는 중')
      : both(`Carrying ${product(s.held.pid).name}: ${s.held.count} left`, `${product(s.held.pid).ko} 상자 운반 중: ${s.held.count}개 남음`))
    this.section('receipt', receipt ? this.receipt(s, c, advice) : '')
    const id = s.find(s.idCheck)
    this.section('idcard', id ? this.idCard(id) : '')
    this.section('talk', this.talk(s))
    this.section('where', s.choice && !s.talk && !id ? this.where(s.choice) : '')
  }

  /** What someone at the ramyeon wall is after, in the words used on the shelf labels. */
  private wish({ wish, tries }: Customer, advice?: string): string {
    const left = RULES.askTries - tries
    const arrow = this.settings.tips === 'on' ? tx(' Follow the arrow.', ' 화살표를 따라가 보세요.') : tx('', '')
    return `<p>${pair(wish!.line)}</p><p class="look"><span>${both('Look for', '찾을 라면')}</span> <strong>${pair(wish!.look)}</strong></p>${advice ? `<p class="how">${advice}</p>` : tries ? `<p class="how">${left > 1 ? both(`${left} more tries.${arrow.en}`, `${left}번 더 추천할 수 있어요.${arrow.ko}`) : both(`Last try.${arrow.en}`, `마지막 기회예요.${arrow.ko}`)}</p>` : ''}`
  }

  private where({ pid, options }: NonNullable<Shift['choice']>): string {
    const { name, ko } = product(pid)
    return `<h2>${both(`Where is the ${name.toLowerCase()}?`, `${ko} 어디 있어요?`)}</h2><div class="answers">${options.map((area, i) => button(i, String(i + 1), pair(AREAS[area]))).join('')}</div>`
  }

  private idCard(c: Customer): string {
    const day = `${String((c.look % 12) + 1).padStart(2, '0')}.${String((c.look % 27) + 1).padStart(2, '0')}`
    return `<div class="card"><h2>${both('ID card', '신분증')}</h2><div class="face" aria-hidden="true"></div>
      <dl><div><dt>${both('Name', '이름')}</dt><dd>${both('Kim ○○', '김○○')}</dd></div><div><dt>${both('Born', '생년월일')}</dt><dd class="born">${c.born}.${day}</dd></div></dl></div>
      <p>${both(`It's ${RULES.gameYear}. Alcohol only for people born in ${BORN_BY} or earlier.`, `올해는 ${RULES.gameYear}년. 주류는 ${BORN_BY}년생까지만 살 수 있어요.`)}</p>
      <div class="answers">${button(0, '1', both('Sell it', '판매하기'))}${button(1, '2', both('Refuse', '거절하기'))}</div>`
  }

  private talk(s: Shift): string {
    const t = s.talk
    if (!t) return ''
    const r = REGULARS[t.who]
    const line = t.stage === 'answer' ? t.answer! : t.scene.lines[t.line]
    const next = t.stage === 'replies'
      ? `<div class="answers">${t.scene.replies.map((x, i) => button(i, String(i + 1), pair(x.text))).join('')}</div>${s.learned.has('talk') ? '' : `<p class="hint">${both('What you say shapes how their story ends.', '어떤 말을 하느냐에 따라 이야기의 끝이 달라져요.')}</p>`}`
      : button('next', 'E', t.stage === 'answer' ? both('Back to work', '다시 일하기') : both('Go on', '계속'))
    return `<h2>${pair(r.name)}</h2><p class="about">${pair(r.about)}</p><p class="line">${pair(line)}</p>${next}`
  }

  private receipt(s: Shift, c: Customer, advice?: string): string {
    const rows = PRODUCTS.flatMap((p) => {
      const items = c.basket.filter((i) => i.pid === p.id)
      return items.map((item, n) => {
        const free = s.isPromo(p.id) && n % 2 === 1
        return `<li class="${item.scanned ? (free ? 'free' : '') : 'waiting'}"><span>${both(p.name, p.ko)}</span><span>${item.scanned ? (free ? both('1+1 free', '1+1 무료') : WON(p.price)) : both('to scan', '스캔 전')}</span></li>`
      })
    }).join('')
    const parcel = c.parcel === 'none' ? '' : `<li class="${c.parcel === 'done' ? '' : 'waiting'}"><span>${both('Parcel', '택배')}</span><span>${c.parcel === 'done' ? WON(RULES.parcelFee) : both('to weigh', '접수 전')}</span></li>`
    const deal = !c.reminded && s.missedDeal(c)
    const dealRow = advice ? `<p class="deal">${advice}</p>` : deal && s.stock[deal] > 0 ? `<p class="deal">${both(`${product(deal).name} is 1+1 and they only took one. Let them know.`, `${product(deal).ko} 1+1인데 하나만 가져왔어요. 손님을 보고 알려 주세요.`)}</p>` : ''
    let pay = ''
    if (s.allScanned && !s.power) pay = `<div class="cash"><small>${both('No power, so the till is off.', '정전이라 계산대가 꺼졌어요.')}</small></div>`
    else if (s.awaitingChange && !s.changeDue) pay = `<div class="cash"><div class="row"><span>${both('Cash given', '받은 돈')}</span><span>${WON(c.tender)}</span></div><div class="row total exact"><span>${both('Exact', '딱 맞아요')}</span><span>✓</span></div></div>`
    else if (s.awaitingChange) {
      const left = s.changeDue - s.change
      pay = `<div class="cash"><div class="row"><span>${both('Cash given', '받은 돈')}</span><span>${WON(c.tender)}</span></div>
        <div class="row"><span>${both('Change to give', '거스름돈')}</span><span>${WON(s.changeDue)}</span></div>
        <div class="row total${left < 0 ? ' over' : left ? '' : ' exact'}"><span>${left < 0 ? both('Too much', '더 많아요') : left ? both('Still to count', '남은 금액') : both('Exact', '딱 맞아요')}</span><span>${left ? WON(Math.abs(left)) : '✓'}</span></div>
        <div class="drawer">${CASH_KEYS.map((k, i) => button(i, String(i + 1), WON(k))).join('')}</div>
        <div class="handover">${button('undo', '⌫', both('Take one back', '하나 빼기'))}</div></div>`
    } else if (s.allScanned) pay = `<div class="cash"><small>${both('Paying by card. Use the card reader.', '카드 결제예요. 카드 단말기를 사용하세요.')}</small></div>`
    const total = s.total(c.basket.filter((i) => i.scanned), c.parcel === 'done')
    return `<h2>${pair(c.regular ? REGULARS[c.regular].name : c.type.label)}</h2><ul>${rows}${parcel}</ul><div class="row total"><span>${both('Total', '합계')}</span><span>${WON(total)}</span></div>${dealRow}${pay}`
  }

  prompt(p: Prompt | null, progress: number) {
    const el = $('prompt')
    el.hidden = !p
    if (!p) $('use').classList.remove('ready')
    $('crosshair').classList.toggle('on', !!p && !p.disabled)
    if (!p) return
    el.classList.toggle('info', !!p.disabled)
    $('use').classList.toggle('ready', !p.disabled)
    this.html('prompt-text', p.hold ? both(`Hold: ${p.text.en.charAt(0).toLowerCase()}${p.text.en.slice(1)}`, `길게 누르기: ${p.text.ko}`) : pair(p.text))
    el.querySelector('i')!.style.transform = `scaleX(${progress})`
    $('use').style.setProperty('--done', String(progress))
  }

  toast(text: Text, tone: string) {
    const el = document.createElement('div')
    el.className = `toast ${tone}`
    el.innerHTML = pair(text)
    el.addEventListener('animationend', () => el.remove())
    $('toasts').append(el)
    while ($('toasts').childElementCount > 3) $('toasts').firstElementChild!.remove()
  }

  /** An arrow over whatever the tip is about, or at the edge of the view that is quickest to turn towards. */
  point(at: THREE.Vector3 | null, camera: THREE.Camera, person: boolean) {
    const el = $('pointer')
    el.hidden = !at || this.settings.tips === 'off'
    if (!at || el.hidden) return
    const side = at.clone().applyMatrix4(camera.matrixWorldInverse)
    const v = at.clone().project(camera)
    const away = side.z > 0 || Math.abs(v.x) > 0.9
    const dir = Math.sign(side.x) || 1
    // People in view already have a sign over their head
    el.hidden = person && !away
    el.dataset.way = away ? (dir > 0 ? 'right' : 'left') : 'down'
    const x = away ? (dir > 0 ? innerWidth - 14 : 14) : (v.x * 0.5 + 0.5) * innerWidth
    const y = away ? innerHeight * 0.42 : Math.min(innerHeight * 0.85, Math.max(innerHeight * 0.16, (-v.y * 0.5 + 0.5) * innerHeight))
    el.style.transform = `translate(${x}px, ${y}px)`
  }

  /** `wanted` picks out people worth walking over to. They get a sign that shows from further away. */
  speech(customers: Customer[], talking: number | null, camera: THREE.Camera, headOf: (c: Customer) => THREE.Vector3, wanted: (c: Customer) => boolean) {
    for (const [id, b] of this.bubbles) if (!customers.some((c) => c.id === id)) { b.root.remove(); this.bubbles.delete(id) }
    for (const c of customers) {
      let b = this.bubbles.get(c.id)
      if (!b) {
        const root = document.createElement('div')
        root.className = 'bubble'
        const text = document.createElement('p')
        const meter = document.createElement('meter')
        Object.assign(meter, { min: 0, max: 100, low: 30, high: 60, optimum: 100 })
        meter.setAttribute('aria-label', 'Patience 인내심')
        const sign = document.createElement('b')
        sign.textContent = '!'
        sign.setAttribute('aria-hidden', 'true')
        root.append(text, meter, sign)
        $('bubbles').append(root)
        b = { root, text, meter, sign, said: null, tall: 0, wide: 0 }
        this.bubbles.set(c.id, b)
      }
      const waiting = ['queue', 'till', 'cook', 'seat'].includes(c.phase)
      const calling = wanted(c)
      const head = headOf(c)
      const near = calling || head.distanceTo(camera.position) < 9
      const v = head.project(camera)
      const visible = near && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.2 && (!!c.speech || waiting || calling) && talking !== c.id
      b.root.style.visibility = visible ? 'visible' : 'hidden'
      if (!visible) continue
      b.meter.hidden = !waiting
      if (b.sign.hidden === calling) { b.sign.hidden = !calling; b.said = undefined }
      if (b.said !== c.speech) { b.said = c.speech; b.text.innerHTML = c.speech ? pair(c.speech) : ''; b.tall = b.root.offsetHeight; b.wide = b.root.offsetWidth }
      b.meter.value = c.mood
      const side = c.speech ? b.wide / 2 + 6 : 0
      const x = Math.min(innerWidth - side, Math.max(side, (v.x * 0.5 + 0.5) * innerWidth))
      const y = Math.max(b.tall + 10, (-v.y * 0.5 + 0.5) * innerHeight)
      b.root.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`
    }
  }

  /** The one thing worth remembering about tonight. */
  private highlight(s: Shift, added: KeepsakeId[]): Text {
    const talked = Object.entries(s.warmth).filter(([, w]) => w > 0).map(([id]) => REGULARS[id as RegularId].name)
    if (added.length) { const k = KEEPSAKES.find((k) => k.id === added.at(-1))!; return tx(`New on the board by the till: ${k.name.en}`, `계산대 옆 게시판에 새로 붙은 것: ${k.name.ko}`) }
    if (s.reunited) return tx('Dana found her granny.', '다나가 할머니를 찾았어요.')
    if (talked.length) return tx(`A good talk with ${talked.map((n) => n.en).join(' and ')}.`, `이야기를 나눈 단골: ${talked.map((n) => n.ko).join(', ')}`)
    if (s.found.length) { const f = FLAVOURS.find((f) => f.id === s.found.at(-1))!; return tx(`Someone met their new favourite: ${f.name.en}.`, `누군가의 새 단골 라면: ${f.name.ko}`) }
    if (s.stats.bowls) return tx(`${s.stats.bowls} bowls of ramyeon, all eaten warm.`, `따뜻하게 비운 라면 ${s.stats.bowls}그릇.`)
    return tx('Another night behind the counter.', '오늘도 계산대에서 하룻밤을 보냈어요.')
  }

  /** The words for a postcard, in the language the player reads. Both languages at once would not fit. */
  card(s: Shift, added: KeepsakeId[]): Card {
    const say = (t: Text) => (this.settings.lang === 'ko' ? t.ko : t.en)
    const { served, bowls } = s.stats
    const [story, bowlLine] = [this.highlight(s, added), tx(`${bowls} bowls of ramyeon`, `라면 ${bowls}그릇`)]
    return {
      title: say(s.night <= NIGHTS.length ? tx(`Night ${s.night}: ${s.plan.title.en}`, `${s.night}일차: ${s.plan.title.ko}`) : s.plan.title),
      lines: [say(tx(`${served} people looked after`, `손님 ${served}명과 함께`)), ...(bowls && !story.en.startsWith(String(bowls)) ? [say(bowlLine)] : [])],
      note: say(story),
    }
  }

  morning(s: Shift) {
    $('morning').innerHTML = `<strong>6:00</strong><span>${s.plan.rain ? both('The rain has stopped. Good morning.', '비가 그쳤어요. 좋은 아침이에요.') : both('You made it to morning.', '아침까지 잘 버텼어요.')}</span>`
  }

  summary(s: Shift, early: boolean, save: Save, record: boolean, added: KeepsakeId[] = []) {
    const { stats } = s
    const [title, note] =
      early ? [tx('Clocked off early', '조기 퇴근'), tx('The morning shift will have questions. This night was not saved.', '아침 근무자가 궁금해하겠네요. 이번 밤은 저장되지 않았어요.')]
      : stats.served === 0 ? [tx('A very quiet night', '아주 조용한 밤'), tx('People came in. Nobody got served.', '손님은 왔지만 아무도 계산하지 못했어요.')]
      : s.rating >= 4 ? [tx('They’ll be back', '또 올게요!'), tx('The regulars are telling people about this place.', '단골들이 여기저기 소문내고 있어요.')]
      : s.rating >= 3 ? [tx('A decent night', '괜찮은 밤이었어요'), tx('Shorter waits and clean tables would win a few more over.', '덜 기다리게 하고 자리를 깨끗이 치우면 더 좋아할 거예요.')]
      : [tx('A rough night', '힘든 밤이었어요'), tx('Keep the queue moving first, then the shelves, then the tables.', '계산을 먼저, 그다음 진열, 그다음 자리 정리 순서로 해 보세요.')]
    $('summary-title').innerHTML = pair(title)
    $('summary-note').innerHTML = record ? both(`${note.en} That's a new best.`, `${note.ko} 최고 기록이에요!`) : pair(note)
    const last = s.night === NIGHTS.length
    const lines = (Object.keys(REGULARS) as RegularId[]).flatMap((id) => { const t = ending(save, id, last); return t ? [`<p>${pair(t)}</p>`] : [] })
    $('endings').innerHTML = !early && (last || s.night === CHAPTER_ONE)
      ? `<h3>${last ? both('One year later', '일 년 뒤') : both('Six in the morning', '아침 여섯 시')}</h3>${lines.join('')}<p class="after">${last
        ? both('That is the end of the story. The nights go on for as long as you like, with a new season every other night.', '이야기는 여기까지예요. 밤 근무는 원하는 만큼 계속할 수 있고, 이틀에 한 번 새로운 계절이 찾아와요.')
        : both('They keep coming back. The next nights follow them through the year.', '단골들은 계속 찾아와요. 다음 밤부터는 한 해를 함께 보내게 돼요.')}</p>` : ''
    $('highlight').hidden = early
    $('highlight').innerHTML = pair(this.highlight(s, added))
    $('headline').innerHTML = [[both('Served', '손님'), String(stats.served)], [both('Rating', '평점'), stats.ratings.length ? s.rating.toFixed(1) : '–'], [both('Profit', '순이익'), WON(s.profit)]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')
    const next = forecast(save.night)
    $('tomorrow').hidden = early
    $('tomorrow').innerHTML = `<h3>${both('Tomorrow', '내일')}: ${pair(next.title)}</h3><p>${pair(next.note)}</p>`
    $('share').hidden = $('dress-up').hidden = early
    const news = lookNews(save)
    this.section('look-news', news ? pair(news) : '')
    $('dress-up').classList.toggle('new', !!news)
    const messes = s.seats.filter((x) => x.dirty).length + s.burners.filter((x) => x.dirty).length
    const rows: ([string, string, boolean?] | false)[] = [
      !!s.request && [both("The manager's request", '점장님 부탁'), s.request.done === s.request.goal ? both('Done', '완료') : `${s.request.done} / ${s.request.goal}`],
      [both('Customers served', '응대한 손님'), String(stats.served)],
      [both('Left without buying', '그냥 나간 손님'), String(stats.lost)],
      [both('Customer rating', '손님 평점'), stats.ratings.length ? `${s.rating.toFixed(1)} / 5` : both('None yet', '아직 없음')],
      [both('Bowls of ramyeon', '끓인 라면'), String(stats.bowls)],
      stats.deals > 0 && [both('1+1 deals pointed out', '1+1 안내'), String(stats.deals)],
      stats.parcels > 0 && [both('Parcels taken', '접수한 택배'), String(stats.parcels)],
      stats.refused > 0 && [both('Under-age sales refused', '미성년자 판매 거절'), String(stats.refused)],
      stats.expiredSold > 0 && [both('Expired food sold', '기한 지난 상품 판매'), String(stats.expiredSold)],
      s.missed.length > 0 && [both('Left without telling their story', '이야기를 못 나눈 단골'), s.missed.map((id) => pair(REGULARS[id].name)).join(', ')],
      stats.helped > 0 && [both('People helped', '도와준 손님'), String(stats.helped)],
      s.found.length > 0 && [both('New in the flavour book', '맛 도감 새 기록'), `${s.found.length} (${s.tasted.size}/${FLAVOURS.length})`],
      [both('Chats', '나눈 이야기'), String(stats.chats)],
      messes > 0 && [both('Messes left behind', '못 치운 곳'), String(messes)],
      [both('Takings', '매출'), WON(stats.revenue)],
      stats.bonus > 0 && [both('Tips and bonuses', '팁과 수당'), WON(stats.bonus)],
      stats.fines > 0 && [both('Fines', '과태료'), WON(-stats.fines)],
      [both('Stock bought', '상품 매입'), WON(-stats.costs)],
      [both('Profit', '순이익'), WON(s.profit), true],
    ]
    $('summary-rows').innerHTML = rows.filter((r) => !!r).map(([k, v, sum]) => `<div${sum ? ' class="sum"' : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('')
    $('shop').hidden = early
    $('summary').classList.toggle('wide', !early)
    $('again').innerHTML = early ? both(`Try night ${s.night} again`, `${s.night}일차 다시 하기`) : both(`Start night ${save.night}`, `${save.night}일차 시작`)
    this.shop(save)
  }

  shop(save: Save) {
    $('savings').innerHTML = both(`Savings: ${WON(save.money)}`, `모은 돈: ${WON(save.money)}`)
    const row = (id: Purchase, name: Text, note: Text, price: number, owned: string) =>
      `<li><div><strong>${pair(name)}</strong><p>${pair(note)}</p></div>${owned || `<button data-id="${id}"${save.money < price ? ' disabled' : ''} aria-label="${name.en} ${name.ko} ${WON(price)}">${WON(price)}</button>`}</li>`
    const yours = `<span class="owned">${both('Yours', '구매함')}</span>`
    $('upgrades').innerHTML = UPGRADES.map((u) => row(u.id, u.name, u.note, u.price, save.upgrades.includes(u.id) ? yours : '')).join('')
    $('goods').innerHTML = LOCKED.map((id) => {
      const p = product(id)
      return row(id, tx(p.name, p.ko), tx(`Sells for ${WON(p.price)}, starting next shift.`, `다음 근무부터 ${WON(p.price)}에 팔 수 있어요.`), p.unlock!, save.goods.includes(id) ? yours : '')
    }).join('')
    $('decor').innerHTML = DECOR.map((d) => {
      const out = save.shown.includes(d.id)
      return row(d.id, d.name, d.note, d.price, save.decor.includes(d.id) ? `<button data-show="${d.id}" aria-pressed="${out}" aria-label="${d.name.en} ${d.name.ko}">${out ? both('On show', '진열 중') : both('Put away', '보관 중')}</button>` : '')
    }).join('')
  }

  /** Everything that can be changed about the store and the cat. The real thing shows behind it. */
  style({ save, trying, tab, cat, outside }: Dressing) {
    const look = { ...save.look, ...trying }
    const c = coloursOf(look.colours)
    const swatch = (list: readonly string[]) => {
      const paint = list.map((x) => (x === 'main' || x === 'stripe' || x === 'dark' ? c[x] : x))
      return paint.length ? `<i style="background:linear-gradient(90deg,${paint.map((x, i) => `${x} ${(i / paint.length) * 100}% ${((i + 1) / paint.length) * 100}%`).join(',')})"></i>` : '<i class="none"></i>'
    }
    const chip = (attributes: string, paint: string, name: Text, on: boolean, cost: { price: number; after: number }) =>
      `<button type="button" ${attributes} aria-pressed="${on}">${paint}<span>${pair(name)}</span>${cost.after ? `<small>${both(`After night ${cost.after}`, `${cost.after}일차 뒤`)}</small>` : cost.price ? `<small>${WON(cost.price)}</small>` : ''}</button>`
    const rack = (title: Text, chips: string[]) => `<h3>${pair(title)}</h3><div class="rack">${chips.join('')}</div>`
    const badge = (who: 'you' | 'cat', title: Text, note: Text, hint: Text) =>
      `<label class="badge"><span>${pair(title)}</span><span class="card" style="--trim:${c.main}"><b aria-hidden="true">또와25</b><input data-name="${who}" value="${save.look[who]}" maxlength="12" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="${this.settings.lang === 'ko' ? hint.ko : hint.en}" /></span><small>${pair(note)}</small></label>`

    // Until the cat moves in there is only the store
    this.section('style-tabs', !cat ? '' : TABS.map(([id, name]) => `<button type="button" data-tab="${id}" aria-pressed="${id === tab}">${pair(name)}</button>`).join(''))
    const racks = RACKS[tab].map(([part, title]) => rack(title, OPTIONS[part].map((o) => chip(`data-part="${part}" data-pick="${o.id}"`, swatch(o.swatch), o.name, look[part] === o.id, lookCost(save, { [part]: o.id })))))
    if (tab === 'store') racks.unshift(
      `<button type="button" class="plain" data-outside aria-pressed="${outside}">${outside ? both('Look inside', '안에서 보기') : both('Look from the street', '밖에서 보기')}</button>`,
      rack(tx('Matching sets', '어울리는 세트'), SETS.map((s) => chip(`data-set="${s.id}"`, swatch([coloursOf(s.look.colours).main, option('wall', s.look.wall).swatch[0], ...option('floor', s.look.floor).swatch.slice(0, 2)]), s.name, (['colours', 'wall', 'floor'] as const).every((p) => look[p] === s.look[p]), lookCost(save, s.look)))))
    if (tab === 'store') racks.push(badge('you', tx('Your name badge', '내 명찰'), tx('Customers read it. Leave it empty to stay a mystery.', '손님들이 보고 불러 줘요. 비워 두면 비밀이에요.'), tx('Jiwoo', '지우')))
    if (tab === 'cat') racks.unshift(badge('cat', tx("The cat's name", '고양이 이름'), tx('Some customers will ask after them.', '안부를 묻는 손님도 있을 거예요.'), tx('Mandu', '만두')))
    this.html('style-options', racks.join(''))

    const parts = (Object.keys(trying) as Part[]).filter((part) => !owns(save, part, trying[part]!))
    const { price, after } = lookCost(save, trying)
    const names = parts.map((part) => option(part, trying[part]!).name)
    const line = `<p><strong>${both('Trying on', '미리보기')}</strong> ${pair(tx(names.map((n) => n.en).join(', '), names.map((n) => n.ko).join(', ')))}</p>`
    this.section('style-buy', !parts.length ? '' : line + (after ? `<p>${both(`Opens once night ${after} is done.`, `${after}일차를 마치면 열려요.`)}</p>`
      : price > save.money ? `<p>${both(`${WON(price - save.money)} more to save up.`, `${WON(price - save.money)} 더 모으면 살 수 있어요.`)}</p>`
      : `<button type="button" data-buy>${both(`Buy for ${WON(price)}`, `${WON(price)}에 사기`)}</button><p>${both(`You have ${WON(save.money)}.`, `모은 돈 ${WON(save.money)}`)}</p>`))
  }

  /** The flavour book: every ramyeon in the library, filled in as people take your suggestions. */
  book(tasted: ReadonlySet<string>) {
    $('book-count').innerHTML = both(`${tasted.size} of ${FLAVOURS.length} flavours`, `${FLAVOURS.length}가지 중 ${tasted.size}가지`)
    $('book-rewards').innerHTML = Object.entries(BOOK_REWARDS).map(([n, won]) => `<li${tasted.size >= +n ? ' class="done"' : ''}>${both(`${n} flavours: ${WON(won)}`, `${n}가지: ${WON(won)}`)}</li>`).join('')
    $('flavours').innerHTML = FLAVOURS.map((f) => {
      const { color, accent } = PRODUCTS.find((p) => p.id === f.pid)!.variants[f.v]
      const known = tasted.has(f.id)
      const heat = `<span class="heat" role="img" aria-label="Spice 맵기 ${f.spice}/4">${[1, 2, 3, 4].map((n) => `<i${n <= f.spice ? ' class="hot"' : ''}></i>`).join('')}</span>`
      return known
        ? `<li><span class="pack ${f.pid}" style="--pack:${color};--trim:${accent}" aria-hidden="true"></span><div><strong>${pair(f.name)}</strong>${heat}<p>${pair(f.note)}</p></div></li>`
        : `<li class="unknown"><span class="pack ${f.pid}" aria-hidden="true">?</span><div><strong>${both('Not suggested yet', '아직 추천 전')}</strong><p>${f.pid === 'cup' ? both('A cup', '컵라면') : both('A packet', '봉지라면')}</p></div></li>`
    }).join('')
  }
}
