import type { Player } from './player'

/** A point on the screen, from -1 to 1 in both directions. */
export interface Point { x: number; y: number }

interface Hooks {
  playing: () => boolean
  /** Whether a finger landed on the label that says what can be done. */
  label: (x: number, y: number) => boolean
  /** A quick tap on something. */
  tap: (at: Point, label: boolean) => void
  /** A finger resting on something. False leaves it free to become a tap or a look around. */
  hold: (at: Point, label: boolean, thumb: boolean) => boolean
  release: () => void
}

const STICK = 56
const STILL = 11
const REST_MS = 260
const LOOK = 2.3

/** Phone and tablet controls: a stick that appears under the left thumb, drag to look, and tap or hold things directly. */
export class Touch {
  private stick: { id: number; x: number; y: number } | null = null
  private looks = new Map<number, { x: number; y: number }>()
  private starts = new Map<number, { x: number; y: number; at: number; label: boolean; moved: boolean; timer: number; holding: boolean }>()
  private base = document.getElementById('stick')!
  private knob = this.base.firstElementChild as HTMLElement
  private player: Player

  constructor(dom: HTMLElement, player: Player, hooks: Hooks) {
    this.player = player
    const spot = (e: PointerEvent): Point => ({ x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 })
    dom.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' || !hooks.playing()) return
      // Otherwise the browser follows up with a pretend mouse click
      e.preventDefault()
      dom.setPointerCapture(e.pointerId)
      const label = hooks.label(e.clientX, e.clientY)
      const thumb = !label && !this.stick && e.clientX < innerWidth * 0.42 && e.clientY > innerHeight * 0.42
      if (thumb) { this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.draw(e.clientX, e.clientY) }
      else this.looks.set(e.pointerId, { x: e.clientX, y: e.clientY })
      const start = { x: e.clientX, y: e.clientY, at: e.timeStamp, label, moved: false, holding: false, timer: 0 }
      start.timer = window.setTimeout(() => { if (!start.moved) start.holding = hooks.hold(spot(e), label, thumb) }, REST_MS)
      this.starts.set(e.pointerId, start)
    })
    dom.addEventListener('pointermove', (e) => {
      const start = this.starts.get(e.pointerId)
      if (!start) return
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > STILL) start.moved = true
      if (this.stick?.id === e.pointerId) {
        // Setting off always wins over a job the thumb happened to rest on
        if (start.holding && start.moved) { start.holding = false; hooks.release() }
        return this.draw(e.clientX, e.clientY)
      }
      const last = this.looks.get(e.pointerId)!
      // A finger that is holding something should not swing the view away from it
      if (!start.holding && start.moved) player.look((e.clientX - last.x) * LOOK, (e.clientY - last.y) * LOOK)
      Object.assign(last, { x: e.clientX, y: e.clientY })
    })
    const end = (e: PointerEvent, cancelled: boolean) => {
      const start = this.starts.get(e.pointerId)
      if (!start) return
      clearTimeout(start.timer)
      this.starts.delete(e.pointerId)
      this.looks.delete(e.pointerId)
      const thumb = this.stick?.id === e.pointerId
      if (thumb) this.letGo()
      if (start.holding) hooks.release()
      // However long it took, a still finger that never became a press is a tap. A resting walking thumb is not.
      else if (!cancelled && !start.moved && (!thumb || e.timeStamp - start.at < REST_MS)) hooks.tap(spot(e), start.label)
    }
    dom.addEventListener('pointerup', (e) => end(e, false))
    dom.addEventListener('pointercancel', (e) => end(e, true))
  }

  /** Lets go of everything, for example when the game pauses. */
  reset() {
    for (const s of this.starts.values()) clearTimeout(s.timer)
    this.starts.clear()
    this.looks.clear()
    this.letGo()
  }

  private letGo() {
    this.stick = null
    this.player.stick.set(0, 0)
    this.base.style.transform = ''
    this.knob.style.transform = ''
    this.base.classList.remove('on')
  }

  private draw(x: number, y: number) {
    const { x: ox, y: oy } = this.stick!
    const [dx, dy] = [x - ox, y - oy]
    const far = Math.hypot(dx, dy)
    const k = Math.min(1, STICK / (far || 1))
    // Small wobbles do nothing, and a full push is full speed
    const strength = Math.min(1, Math.max(0, far - 6) / (STICK - 6)) / (far || 1)
    this.player.stick.set(dx * strength, -dy * strength)
    const box = this.base.getBoundingClientRect()
    if (!this.base.classList.contains('on')) {
      this.base.style.transform = `translate(${ox - box.left - box.width / 2}px, ${oy - box.top - box.height / 2}px)`
      this.base.classList.add('on')
    }
    this.knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`
  }
}
