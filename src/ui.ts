import * as THREE from 'three'
import { BORN_BY, CASH_KEYS, PRODUCTS, RULES, UPGRADES, WON, product, tx, type Text, type UpgradeId } from './data'
import type { Customer, Prompt, Shift } from './game'
import { ending, type Save } from './save'
import { NIGHTS, REGULARS, TUTORIAL, type RegularId } from './story'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

export type Screen = 'loading' | 'title' | 'playing' | 'pause' | 'summary' | 'failed'
export interface Settings { lang: 'both' | 'en' | 'ko'; quality: 'auto' | 'high' | 'low'; sensitivity: number; volume: number; music: number }

const KEY = 'ttowa25.settings'
const CHOICES = { lang: ['both', 'en', 'ko'], quality: ['auto', 'high', 'low'] } as const

function readSettings(): Settings {
  const s: Settings = { lang: 'both', quality: 'auto', sensitivity: 1, volume: 0.7, music: 0.6 }
  try {
    const old = localStorage.getItem('ttowa25.lang')
    const saved = { lang: old, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
    for (const k of ['lang', 'quality'] as const) if ((CHOICES[k] as readonly string[]).includes(saved[k])) Object.assign(s, { [k]: saved[k] })
    for (const k of ['sensitivity', 'volume', 'music'] as const) if (Number.isFinite(saved[k])) s[k] = saved[k]
  } catch { /* Damaged or blocked storage: defaults are fine. */ }
  return s
}

/** Both languages are always in the page. CSS shows one or both, so switching is instant. */
const pair = (t: Text) => t.en === t.ko ? t.en : `<span class="t"><span lang="en">${t.en}</span> <span lang="ko">${t.ko}</span></span>`
const both = (en: string, ko: string) => pair(tx(en, ko))
const key = (k: string) => `<kbd>${k}</kbd>`

export class UI {
  settings = readSettings()
  onSettings = (_: Settings) => {}
  onBuy = (_: UpgradeId) => {}
  private bubbles = new Map<number, { root: HTMLElement; text: HTMLElement; meter: HTMLMeterElement; said: Text | null }>()
  private cache = new Map<string, string>()
  private introTimer = 0

  constructor() {
    for (const el of document.querySelectorAll<HTMLElement>('[data-en]')) el.innerHTML = both(el.dataset.en!, el.dataset.ko!)
    for (const set of document.querySelectorAll<HTMLElement>('[data-setting]')) {
      const name = set.dataset.setting as 'lang' | 'quality'
      set.addEventListener('change', (e) => this.change({ [name]: (e.target as HTMLInputElement).value }))
    }
    for (const name of ['sensitivity', 'volume', 'music'] as const) {
      const input = $<HTMLInputElement>(name)
      input.value = String(this.settings[name])
      input.addEventListener('input', () => this.change({ [name]: +input.value }))
    }
    $('upgrades').addEventListener('click', (e) => {
      const id = (e.target as HTMLElement).closest('button')?.dataset.id
      if (id) this.onBuy(id as UpgradeId)
    })
    $('reload').addEventListener('click', () => location.reload())
    this.change({})
  }

  private change(part: Partial<Record<keyof Settings, unknown>>) {
    Object.assign(this.settings, part)
    const { lang } = this.settings
    document.body.dataset.lang = lang
    document.documentElement.lang = lang === 'ko' ? 'ko' : 'en'
    for (const set of document.querySelectorAll<HTMLElement>('[data-setting]')) {
      for (const input of set.querySelectorAll('input')) input.checked = input.value === this.settings[set.dataset.setting as 'lang' | 'quality']
    }
    try { localStorage.setItem(KEY, JSON.stringify(this.settings)) } catch { /* Lasts until the page closes. */ }
    this.onSettings(this.settings)
  }

  show(screen: Screen) {
    document.body.dataset.screen = screen
    const focus = { title: 'start', pause: 'resume', summary: 'again', failed: 'reload' }[screen as string]
    if (focus) $(focus).focus()
    if (screen === 'summary') $('summary').scrollTop = 0
  }

  progress(done: number, total: number) { $<HTMLProgressElement>('progress').value = done / total }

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
    $('restart').hidden = !started
    this.askRestart(false)
    $('best').innerHTML = started ? both(`Savings ${WON(save.money)}. Best night ${WON(save.best)}.`, `모은 돈 ${WON(save.money)}. 최고 기록 ${WON(save.best)}.`) : ''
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
    el.innerHTML = `<h2>${s.night <= NIGHTS.length ? both(`Night ${s.night}: ${s.plan.title.en}`, `${s.night}일차: ${s.plan.title.ko}`) : pair(s.plan.title)}</h2><p>${pair(s.plan.intro)}</p>`
    this.introTimer = window.setTimeout(() => { el.hidden = true }, 7000)
  }

  hud(s: Shift, nearTill: boolean) {
    this.html('clock', s.clock)
    this.html('money', WON(s.stats.revenue))
    this.html('served', String(s.stats.served))
    const lesson = s.tutorial
    this.section('lesson', lesson ? `<strong>${both(`First night: job ${s.step + 1} of ${TUTORIAL.length}`, `첫날 배우기: ${s.step + 1} / ${TUTORIAL.length}`)}</strong><p>${pair(lesson.text)}</p><small>${key('T')} ${both('I know how this works', '이미 알아요, 건너뛰기')}</small>` : '')
    this.html('alerts', lesson ? '' : s.alerts.slice(0, 4).map((a) => `<li${a.urgent ? ' class="urgent"' : ''}>${pair(a.text)}</li>`).join(''))
    this.section('carrying', !s.held ? '' : s.held.kind === 'delivery' ? both('Carrying a delivery to the storeroom pallet', '배송 상자를 창고 팔레트로 옮기는 중')
      : both(`Carrying ${product(s.held.pid).name}: ${s.held.count} left`, `${product(s.held.pid).ko} 상자 운반 중: ${s.held.count}개 남음`))
    const c = s.atTill
    this.section('receipt', c && nearTill ? this.receipt(s, c) : '')
    const id = s.find(s.idCheck)
    this.section('idcard', id ? this.idCard(id) : '')
    this.section('talk', this.talk(s))
  }

  private idCard(c: Customer): string {
    const day = `${String((c.look % 12) + 1).padStart(2, '0')}.${String((c.look % 27) + 1).padStart(2, '0')}`
    return `<div class="card"><h2>${both('ID card', '신분증')}</h2><div class="face" aria-hidden="true"></div>
      <dl><div><dt>${both('Name', '이름')}</dt><dd>${both('Kim ○○', '김○○')}</dd></div><div><dt>${both('Born', '생년월일')}</dt><dd class="born">${c.born}.${day}</dd></div></dl></div>
      <p>${both(`It's ${RULES.gameYear}. Alcohol only for people born in ${BORN_BY} or earlier.`, `올해는 ${RULES.gameYear}년. 주류는 ${BORN_BY}년생까지만 살 수 있어요.`)}</p>
      <div class="answers"><span>${key('1')} ${both('Sell it', '판매하기')}</span><span>${key('2')} ${both('Refuse', '거절하기')}</span></div>`
  }

  private talk(s: Shift): string {
    const t = s.talk
    if (!t) return ''
    const r = REGULARS[t.who]
    const line = t.stage === 'answer' ? t.answer! : t.scene.lines[t.line]
    const next = t.stage === 'replies'
      ? `<ol>${t.scene.replies.map((x, i) => `<li>${key(String(i + 1))} ${pair(x.text)}</li>`).join('')}</ol>`
      : `<small>${key('E')} ${t.stage === 'answer' ? both('Back to work', '다시 일하기') : both('Go on', '계속')}</small>`
    return `<h2>${pair(r.name)}</h2><p class="about">${pair(r.about)}</p><p class="line">${pair(line)}</p>${next}`
  }

  private receipt(s: Shift, c: Customer): string {
    const rows = PRODUCTS.flatMap((p) => {
      const items = c.basket.filter((i) => i.pid === p.id)
      return items.map((item, n) => {
        const free = s.isPromo(p.id) && n % 2 === 1
        return `<li class="${item.scanned ? (free ? 'free' : '') : 'waiting'}"><span>${both(p.name, p.ko)}</span><span>${item.scanned ? (free ? both('1+1 free', '1+1 무료') : WON(p.price)) : both('to scan', '스캔 전')}</span></li>`
      })
    }).join('')
    const parcel = c.parcel === 'none' ? '' : `<li class="${c.parcel === 'done' ? '' : 'waiting'}"><span>${both('Parcel', '택배')}</span><span>${c.parcel === 'done' ? WON(RULES.parcelFee) : both('to weigh', '접수 전')}</span></li>`
    const deal = !c.reminded && s.missedDeal(c)
    const dealRow = deal && s.stock[deal] > 0 ? `<p class="deal">${both(`${product(deal).name} is 1+1 and they only took one. Look at them to tell them.`, `${product(deal).ko} 1+1인데 하나만 가져왔어요. 손님을 보고 알려 주세요.`)}</p>` : ''
    let pay = ''
    if (s.awaitingChange) {
      pay = `<div class="cash"><div class="row"><span>${both('Cash given', '받은 돈')}</span><span>${WON(c.tender)}</span></div>
        <div class="row total"><span>${both('Your change', '거스름돈')}</span><span>${WON(s.change)}</span></div>
        <div class="drawer">${CASH_KEYS.map((k, i) => `<span>${key(String(i + 1))}${WON(k)}</span>`).join('')}</div>
        <small><span>${key('Enter')} ${both('hand over', '건네기')}</span><span>${key('⌫')} ${both('start again', '다시 세기')}</span></small></div>`
    } else if (s.allScanned) pay = `<div class="cash"><small>${both('Paying by card. Use the card reader.', '카드 결제예요. 카드 단말기를 사용하세요.')}</small></div>`
    const total = s.total(c.basket.filter((i) => i.scanned), c.parcel === 'done')
    return `<h2>${pair(c.regular ? REGULARS[c.regular].name : c.type.label)}</h2><ul>${rows}${parcel}</ul><div class="row total"><span>${both('Total', '합계')}</span><span>${WON(total)}</span></div>${dealRow}${pay}`
  }

  prompt(p: Prompt | null, progress: number) {
    const el = $('prompt')
    el.hidden = !p
    $('crosshair').classList.toggle('on', !!p && !p.disabled)
    if (!p) return
    el.classList.toggle('info', !!p.disabled)
    this.html('prompt-text', p.hold ? both(`Hold: ${p.text.en.charAt(0).toLowerCase()}${p.text.en.slice(1)}`, `길게 누르기: ${p.text.ko}`) : pair(p.text))
    el.querySelector('i')!.style.transform = `scaleX(${progress})`
  }

  toast(text: Text, tone: string) {
    const el = document.createElement('div')
    el.className = `toast ${tone}`
    el.innerHTML = pair(text)
    el.addEventListener('animationend', () => el.remove())
    $('toasts').append(el)
    while ($('toasts').childElementCount > 3) $('toasts').firstElementChild!.remove()
  }

  speech(customers: Customer[], talking: number | null, camera: THREE.Camera, headOf: (c: Customer) => THREE.Vector3) {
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
        root.append(text, meter)
        $('bubbles').append(root)
        b = { root, text, meter, said: null }
        this.bubbles.set(c.id, b)
      }
      const waiting = ['queue', 'till', 'cook', 'seat'].includes(c.phase)
      const head = headOf(c)
      const near = head.distanceTo(camera.position) < 9
      const v = head.project(camera)
      const visible = near && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.2 && (!!c.speech || waiting) && talking !== c.id
      b.root.style.visibility = visible ? 'visible' : 'hidden'
      if (!visible) continue
      if (b.said !== c.speech) { b.said = c.speech; b.text.innerHTML = c.speech ? pair(c.speech) : '' }
      b.meter.hidden = !waiting
      b.meter.value = c.mood
      const x = (v.x * 0.5 + 0.5) * innerWidth
      const y = Math.max(70, (-v.y * 0.5 + 0.5) * innerHeight)
      b.root.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`
    }
  }

  summary(s: Shift, early: boolean, save: Save, record: boolean) {
    const { stats } = s
    const [title, note] =
      early ? [tx('Clocked off early', '조기 퇴근'), tx('The morning shift will have questions. This night was not saved.', '아침 근무자가 궁금해하겠네요. 이번 밤은 저장되지 않았어요.')]
      : stats.served === 0 ? [tx('A very quiet night', '아주 조용한 밤'), tx('People came in. Nobody got served.', '손님은 왔지만 아무도 계산하지 못했어요.')]
      : s.rating >= 4 ? [tx('They’ll be back', '또 올게요!'), tx('The regulars are telling people about this place.', '단골들이 여기저기 소문내고 있어요.')]
      : s.rating >= 3 ? [tx('A decent night', '괜찮은 밤이었어요'), tx('Shorter waits and clean tables would win a few more over.', '덜 기다리게 하고 자리를 깨끗이 치우면 더 좋아할 거예요.')]
      : [tx('A rough night', '힘든 밤이었어요'), tx('Keep the queue moving first, then the shelves, then the tables.', '계산을 먼저, 그다음 진열, 그다음 자리 정리 순서로 해 보세요.')]
    $('summary-title').innerHTML = pair(title)
    $('summary-note').innerHTML = record ? both(`${note.en} That's a new best.`, `${note.ko} 최고 기록이에요!`) : pair(note)
    $('endings').innerHTML = !early && s.night === NIGHTS.length
      ? `<h3>${both('Six in the morning', '아침 여섯 시')}</h3>${(Object.keys(REGULARS) as RegularId[]).map((id) => `<p>${pair(ending(save, id))}</p>`).join('')}<p class="after">${both('That is the end of the story. The nights go on for as long as you like.', '이야기는 여기까지예요. 밤 근무는 원하는 만큼 계속할 수 있어요.')}</p>` : ''
    const messes = s.seats.filter((x) => x.dirty).length + s.burners.filter((x) => x.dirty).length
    const rows: ([string, string, boolean?] | false)[] = [
      [both('Customers served', '응대한 손님'), String(stats.served)],
      [both('Left without buying', '그냥 나간 손님'), String(stats.lost)],
      [both('Customer rating', '손님 평점'), stats.ratings.length ? `${s.rating.toFixed(1)} / 5` : both('None yet', '아직 없음')],
      [both('Bowls of ramyeon', '끓인 라면'), String(stats.bowls)],
      stats.deals > 0 && [both('1+1 deals pointed out', '1+1 안내'), String(stats.deals)],
      stats.parcels > 0 && [both('Parcels taken', '접수한 택배'), String(stats.parcels)],
      stats.refused > 0 && [both('Under-age sales refused', '미성년자 판매 거절'), String(stats.refused)],
      stats.expiredSold > 0 && [both('Expired food sold', '기한 지난 상품 판매'), String(stats.expiredSold)],
      [both('Chats', '나눈 이야기'), String(stats.chats)],
      messes > 0 && [both('Messes left behind', '못 치운 곳'), String(messes)],
      [both('Takings', '매출'), WON(stats.revenue)],
      stats.bonus > 0 && [both('Delivery bonus', '배송 정리 수당'), WON(stats.bonus)],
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
    $('upgrades').innerHTML = UPGRADES.map((u) => {
      const owned = save.upgrades.includes(u.id)
      const short = save.money < u.price
      return `<li><div><strong>${pair(u.name)}</strong><p>${pair(u.note)}</p></div>${owned ? `<span class="owned">${both('Yours', '구매함')}</span>` : `<button data-id="${u.id}"${short ? ' disabled' : ''} aria-label="${u.name.en} ${u.name.ko} ${WON(u.price)}">${WON(u.price)}</button>`}</li>`
    }).join('')
  }
}
