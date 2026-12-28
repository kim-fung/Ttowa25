import * as THREE from 'three'
import { CASH_KEYS, PRODUCTS, WON, product } from './data'
import type { Customer, Prompt, Shift } from './game'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

export type Screen = 'loading' | 'title' | 'playing' | 'pause' | 'summary' | 'failed'

const BEST_KEY = 'ttowa25.best'

function readBest(): number {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0 } catch { return 0 }
}

function saveBest(n: number) {
  try { localStorage.setItem(BEST_KEY, String(n)) } catch { /* Private browsing: the shift still counts, it just isn't remembered. */ }
}

export class UI {
  private bubbles = new Map<number, { root: HTMLElement; text: HTMLElement; meter: HTMLMeterElement }>()
  private cache = new Map<string, string>()

  show(screen: Screen) {
    document.body.dataset.screen = screen
    const focus = { title: 'start', pause: 'resume', summary: 'again' }[screen as string]
    if (focus) $(focus).focus()
    if (screen === 'title') {
      const best = readBest()
      $('best').textContent = best > 0 ? `Best shift: ${WON(best)} profit` : ''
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
    this.html('alerts', s.alerts.slice(0, 4).map((a) => `<li${a.urgent ? ' class="urgent"' : ''}>${a.text}</li>`).join(''))
    $('carrying').hidden = !s.held
    if (s.held) this.html('carrying', `Carrying ${product(s.held.pid).name} box: ${s.held.count} left`)
    const c = s.atTill
    $('receipt').hidden = !c || !nearTill
    if (c && nearTill) this.html('receipt', this.receipt(s, c))
  }

  private receipt(s: Shift, c: Customer): string {
    const rows = PRODUCTS.flatMap((p) => {
      const items = c.basket.filter((i) => i.pid === p.id)
      return items.map((item, n) => {
        const free = s.isPromo(p.id) && n % 2 === 1
        return `<li class="${item.scanned ? (free ? 'free' : '') : 'waiting'}"><span>${p.name}</span><span>${item.scanned ? (free ? '1+1 free' : WON(p.price)) : 'to scan'}</span></li>`
      })
    }).join('')
    const deal = !c.reminded && s.missedDeal(c)
    const dealRow = deal && s.stock[deal] > 0 ? `<p class="deal">${product(deal).name} is 1+1 and they only took one. Look at them to tell them.</p>` : ''
    let pay = ''
    if (s.awaitingChange) {
      pay = `<div class="cash"><div class="row"><span>Cash given</span><span>${WON(c.tender)}</span></div>
        <div class="row total"><span>Your change</span><span>${WON(s.change)}</span></div>
        <div class="drawer">${CASH_KEYS.map((k, i) => `<span><kbd>${i + 1}</kbd>${WON(k)}</span>`).join('')}</div>
        <small><kbd>Enter</kbd> hand over &nbsp; <kbd>⌫</kbd> start again</small></div>`
    } else if (s.allScanned) pay = '<div class="cash"><small>Paying by card. Use the card reader.</small></div>'
    return `<h2>${c.type.label}</h2><ul>${rows}</ul><div class="row total"><span>Total</span><span>${WON(s.total(c.basket.filter((i) => i.scanned)))}</span></div>${dealRow}${pay}`
  }

  prompt(p: Prompt | null, progress: number) {
    const el = $('prompt')
    el.hidden = !p
    $('crosshair').classList.toggle('on', !!p && !p.disabled)
    if (!p) return
    el.classList.toggle('info', !!p.disabled)
    el.querySelector('span')!.textContent = p.hold ? `Hold: ${p.text.charAt(0).toLowerCase()}${p.text.slice(1)}` : p.text
    el.querySelector('i')!.style.transform = `scaleX(${progress})`
  }

  toast(text: string, tone: string) {
    const el = document.createElement('div')
    el.className = `toast ${tone}`
    el.textContent = text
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
        meter.setAttribute('aria-label', 'Patience')
        root.append(text, meter)
        $('bubbles').append(root)
        b = { root, text, meter }
        this.bubbles.set(c.id, b)
      }
      const waiting = ['queue', 'till', 'cook', 'seat'].includes(c.phase)
      const head = headOf(c)
      const near = head.distanceTo(camera.position) < 9
      const v = head.project(camera)
      const visible = near && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.2 && (!!c.speech || waiting)
      b.root.style.visibility = visible ? 'visible' : 'hidden'
      if (!visible) continue
      if (b.text.textContent !== c.speech) b.text.textContent = c.speech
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
      early ? ['Clocked off early', 'The morning shift will have questions.']
      : stats.served === 0 ? ['A very quiet night', 'People came in. Nobody got served.']
      : s.rating >= 4 ? ['또 올게요. They’ll be back.', 'The regulars are telling people about this place.']
      : s.rating >= 3 ? ['A decent night', 'Shorter waits and clean tables would win a few more over.']
      : ['A rough night', 'Keep the queue moving first, then the shelves, then the tables.']
    $('summary-title').textContent = title
    $('summary-note').textContent = record && best > 0 ? `${note} That's a new best.` : note
    const messes = s.seats.filter((x) => x.dirty).length + s.burners.filter((x) => x.dirty).length
    const rows: [string, string, boolean?][] = [
      ['Customers served', String(stats.served)],
      ['Left without buying', String(stats.lost)],
      ['Customer rating', stats.ratings.length ? `${s.rating.toFixed(1)} out of 5` : 'None yet'],
      ['Bowls of ramyeon', String(stats.bowls)],
      ['1+1 deals pointed out', String(stats.deals)],
      ['Chats', String(stats.chats)],
      ['Messes left behind', String(messes)],
      ['Takings', WON(stats.revenue)],
      ['Stock bought', `−${WON(stats.costs)}`],
      ['Profit', `${s.profit < 0 ? '−' : ''}${WON(Math.abs(s.profit))}`, true],
    ]
    $('summary-rows').innerHTML = rows.map(([k, v, sum]) => `<div${sum ? ' class="sum"' : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join('')
  }
}
