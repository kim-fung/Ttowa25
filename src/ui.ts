import * as THREE from 'three'
import { CASH_KEYS, PRODUCTS, WON, product, tx, type Text } from './data'
import type { Customer, Prompt, Shift } from './game'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

export type Screen = 'loading' | 'title' | 'playing' | 'pause' | 'summary' | 'failed'

const BEST_KEY = 'ttowa25.best'
const LANG_KEY = 'ttowa25.lang'
const LANGS = ['both', 'en', 'ko']

/** Both languages are always in the page. CSS shows one or both, so switching is instant. */
const pair = (t: Text) => t.en === t.ko ? t.en : `<span class="t"><span lang="en">${t.en}</span> <span lang="ko">${t.ko}</span></span>`
const both = (en: string, ko: string) => pair(tx(en, ko))

function readBest(): number {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0 } catch { return 0 }
}

function saveBest(n: number) {
  try { localStorage.setItem(BEST_KEY, String(n)) } catch { /* Private browsing: the shift still counts, it just isn't remembered. */ }
}

export class UI {
  private bubbles = new Map<number, { root: HTMLElement; text: HTMLElement; meter: HTMLMeterElement; said: Text | null }>()
  private cache = new Map<string, string>()

  constructor() {
    let saved: string | null = null
    try { saved = localStorage.getItem(LANG_KEY) } catch { /* Falls back to both languages. */ }
    this.language(LANGS.includes(saved!) ? saved! : 'both')
    for (const input of document.querySelectorAll<HTMLInputElement>('.language input')) {
      input.addEventListener('change', () => {
        this.language(input.value)
        try { localStorage.setItem(LANG_KEY, input.value) } catch { /* Lasts until the page closes. */ }
      })
    }
  }

  private language(value: string) {
    document.body.dataset.lang = value
    document.documentElement.lang = value === 'ko' ? 'ko' : 'en'
    for (const input of document.querySelectorAll<HTMLInputElement>('.language input')) input.checked = input.value === value
  }

  show(screen: Screen) {
    document.body.dataset.screen = screen
    const focus = { title: 'start', pause: 'resume', summary: 'again' }[screen as string]
    if (focus) $(focus).focus()
    if (screen === 'title') {
      const best = readBest()
      $('best').innerHTML = best > 0 ? both(`Best shift: ${WON(best)} profit`, `최고 기록: 순이익 ${WON(best)}`) : ''
    }
  }

  /** Writes only when the markup changed, so the DOM stays idle most frames. */
  private html(id: string, markup: string) {
    if (this.cache.get(id) === markup) return
    this.cache.set(id, markup)
    $(id).innerHTML = markup
  }

  hud(s: Shift, nearTill: boolean) {
    this.html('clock', s.clock)
    this.html('money', WON(s.stats.revenue))
    this.html('served', String(s.stats.served))
    this.html('alerts', s.alerts.slice(0, 4).map((a) => `<li${a.urgent ? ' class="urgent"' : ''}>${pair(a.text)}</li>`).join(''))
    $('carrying').hidden = !s.held
    if (s.held) this.html('carrying', both(`Carrying ${product(s.held.pid).name} box: ${s.held.count} left`, `${product(s.held.pid).ko} 상자 운반 중: ${s.held.count}개 남음`))
    const c = s.atTill
    $('receipt').hidden = !c || !nearTill
    if (c && nearTill) this.html('receipt', this.receipt(s, c))
  }

  private receipt(s: Shift, c: Customer): string {
    const rows = PRODUCTS.flatMap((p) => {
      const items = c.basket.filter((i) => i.pid === p.id)
      return items.map((item, n) => {
        const free = s.isPromo(p.id) && n % 2 === 1
        return `<li class="${item.scanned ? (free ? 'free' : '') : 'waiting'}"><span>${both(p.name, p.ko)}</span><span>${item.scanned ? (free ? both('1+1 free', '1+1 무료') : WON(p.price)) : both('to scan', '스캔 전')}</span></li>`
      })
    }).join('')
    const deal = !c.reminded && s.missedDeal(c)
    const dealRow = deal && s.stock[deal] > 0 ? `<p class="deal">${both(`${product(deal).name} is 1+1 and they only took one. Look at them to tell them.`, `${product(deal).ko} 1+1인데 하나만 가져왔어요. 손님을 보고 알려 주세요.`)}</p>` : ''
    let pay = ''
    if (s.awaitingChange) {
      pay = `<div class="cash"><div class="row"><span>${both('Cash given', '받은 돈')}</span><span>${WON(c.tender)}</span></div>
        <div class="row total"><span>${both('Your change', '거스름돈')}</span><span>${WON(s.change)}</span></div>
        <div class="drawer">${CASH_KEYS.map((k, i) => `<span><kbd>${i + 1}</kbd>${WON(k)}</span>`).join('')}</div>
        <small><span><kbd>Enter</kbd> ${both('hand over', '건네기')}</span><span><kbd>⌫</kbd> ${both('start again', '다시 세기')}</span></small></div>`
    } else if (s.allScanned) pay = `<div class="cash"><small>${both('Paying by card. Use the card reader.', '카드 결제예요. 카드 단말기를 사용하세요.')}</small></div>`
    return `<h2>${pair(c.type.label)}</h2><ul>${rows}</ul><div class="row total"><span>${both('Total', '합계')}</span><span>${WON(s.total(c.basket.filter((i) => i.scanned)))}</span></div>${dealRow}${pay}`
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
  }

  speech(customers: Customer[], camera: THREE.Camera, headOf: (c: Customer) => THREE.Vector3) {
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
      const visible = near && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.2 && (!!c.speech || waiting)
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

  summary(s: Shift, early: boolean) {
    const { stats } = s
    const best = readBest()
    const record = !early && s.profit > best && s.profit > 0
    if (record) saveBest(s.profit)
    const [title, note] =
      early ? [tx('Clocked off early', '조기 퇴근'), tx('The morning shift will have questions.', '아침 근무자가 궁금해하겠네요.')]
      : stats.served === 0 ? [tx('A very quiet night', '아주 조용한 밤'), tx('People came in. Nobody got served.', '손님은 왔지만 아무도 계산하지 못했어요.')]
      : s.rating >= 4 ? [tx('They’ll be back', '또 올게요!'), tx('The regulars are telling people about this place.', '단골들이 여기저기 소문내고 있어요.')]
      : s.rating >= 3 ? [tx('A decent night', '괜찮은 밤이었어요'), tx('Shorter waits and clean tables would win a few more over.', '덜 기다리게 하고 자리를 깨끗이 치우면 더 좋아할 거예요.')]
      : [tx('A rough night', '힘든 밤이었어요'), tx('Keep the queue moving first, then the shelves, then the tables.', '계산을 먼저, 그다음 진열, 그다음 자리 정리 순서로 해 보세요.')]
    $('summary-title').innerHTML = pair(title)
    $('summary-note').innerHTML = record && best > 0 ? both(`${note.en} That's a new best.`, `${note.ko} 최고 기록이에요!`) : pair(note)
    const messes = s.seats.filter((x) => x.dirty).length + s.burners.filter((x) => x.dirty).length
    const rows: [string, string, boolean?][] = [
      [both('Customers served', '응대한 손님'), String(stats.served)],
      [both('Left without buying', '그냥 나간 손님'), String(stats.lost)],
      [both('Customer rating', '손님 평점'), stats.ratings.length ? `${s.rating.toFixed(1)} / 5` : both('None yet', '아직 없음')],
      [both('Bowls of ramyeon', '끓인 라면'), String(stats.bowls)],
      [both('1+1 deals pointed out', '1+1 안내'), String(stats.deals)],
      [both('Chats', '나눈 이야기'), String(stats.chats)],
      [both('Messes left behind', '못 치운 곳'), String(messes)],
      [both('Takings', '매출'), WON(stats.revenue)],
      [both('Stock bought', '상품 매입'), `−${WON(stats.costs)}`],
      [both('Profit', '순이익'), `${s.profit < 0 ? '−' : ''}${WON(Math.abs(s.profit))}`, true],
    ]
    $('summary-rows').innerHTML = rows.map(([k, v, sum]) => `<div${sum ? ' class="sum"' : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('')
  }
}
