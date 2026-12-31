import * as THREE from 'three'
import { PLAYER_START, slide } from './layout'

const EYE = 1.62
const RADIUS = 0.26
const SPEED = 2.9
const WALK: Record<string, [number, number]> = { KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] }
/** Windows ignores a touchpad while keys are held, so there has to be a way to look round without one. */
const LOOK: Record<string, [number, number]> = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }
const LOOK_SPEED = 2
/** How long to leave it before asking for the mouse again, in milliseconds. */
const ASK_AGAIN = 300

/** First-person movement. Falls back to drag-to-look where the browser refuses pointer lock. */
export class Player {
  sensitivity = 1
  locked = false
  dragMode = false
  onUnlock = () => {}
  /** Pushed by a thumb on phones: right and forwards, each from -1 to 1. */
  readonly stick = new THREE.Vector2()
  /** Bending down to talk to someone small. */
  kneeling = false
  /** Metres walked, for footsteps. */
  walked = 0

  private yaw = 0
  private pitch = 0
  private down = new Set<string>()
  private dragging = false
  /** Whether the game should have the mouse, even if the browser hasn't handed it over yet. */
  private wanted = false
  private asking = false
  private asked = -Infinity
  private turning = new THREE.Vector2()
  private velocity = new THREE.Vector2()
  private bob = 0
  private height = EYE
  private camera: THREE.PerspectiveCamera
  private dom: HTMLElement
  private calm = matchMedia('(prefers-reduced-motion: reduce)')

  constructor(camera: THREE.PerspectiveCamera, dom: HTMLElement) {
    this.camera = camera
    this.dom = dom
    camera.rotation.order = 'YXZ'
    addEventListener('keydown', (e) => {
      if (!WALK[e.code] && !LOOK[e.code]) return
      this.down.add(e.code)
      this.askAgain()
    })
    addEventListener('keyup', (e) => this.down.delete(e.code))
    addEventListener('blur', () => this.down.clear())
    addEventListener('mousemove', (e) => {
      if (this.locked || (this.dragMode && this.dragging)) this.look(e.movementX, e.movementY)
    })
    dom.addEventListener('mousedown', () => { this.dragging = true; this.askAgain() })
    addEventListener('mouseup', () => { this.dragging = false })
    document.addEventListener('pointerlockchange', () => {
      const now = document.pointerLockElement === dom
      // It can arrive late, after the game has already been paused
      if (now && !this.wanted) { document.exitPointerLock(); return }
      if (this.locked && !now) this.onUnlock()
      this.locked = now
      if (now) this.dragMode = false
      else this.down.clear()
    })
    document.addEventListener('pointerlockerror', () => { if (this.wanted) this.dragMode = true })
  }

  async capture() {
    this.wanted = true
    if (this.asking) return
    this.asking = true
    this.asked = performance.now()
    try {
      await this.dom.requestPointerLock()
      this.dragMode = false
    } catch {
      this.dragMode = this.wanted
    }
    this.asking = false
  }

  /** Browsers refuse the mouse for about a second after giving it back, so a quick pause used to leave the player unable to look round. */
  private askAgain() {
    if (this.wanted && !this.locked && performance.now() - this.asked > ASK_AGAIN) void this.capture()
  }

  release() {
    this.wanted = false
    this.locked = false
    this.dragging = false
    this.down.clear()
    this.stick.set(0, 0)
    this.turning.set(0, 0)
    if (document.pointerLockElement) document.exitPointerLock()
  }

  reset() {
    this.camera.position.set(PLAYER_START.x, EYE, PLAYER_START.z)
    this.yaw = Math.PI / 2
    this.pitch = -0.18
    this.velocity.set(0, 0)
    this.apply()
  }

  look(dx: number, dy: number) {
    this.turn(-dx * 0.0022 * this.sensitivity, -dy * 0.0022 * this.sensitivity)
  }

  private turn(yaw: number, pitch: number) {
    this.yaw += yaw
    this.pitch = THREE.MathUtils.clamp(this.pitch + pitch, -1.45, 1.45)
    this.apply()
  }

  /** Turns smoothly towards a point, used while someone is talking to you. */
  face(p: THREE.Vector3, dt: number) {
    const d = p.clone().sub(this.camera.position)
    const k = Math.min(1, dt * 5)
    const turn = Math.atan2(-d.x, -d.z) - this.yaw
    this.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * k
    this.pitch += (Math.atan2(d.y, Math.hypot(d.x, d.z)) - this.pitch) * k
    this.velocity.set(0, 0)
    this.apply()
  }

  /** People are never in the way here. A full queue used to shut the player out of the counter, so they step aside instead. */
  update(dt: number) {
    let { x, y: f } = this.stick
    const turn = new THREE.Vector2()
    for (const k of this.down) {
      if (WALK[k]) { x += WALK[k][0]; f += WALK[k][1] } else turn.add({ x: LOOK[k][0], y: LOOK[k][1] * 0.6 })
    }
    this.turning.lerp(turn.multiplyScalar(LOOK_SPEED * this.sensitivity), 1 - Math.exp(-12 * dt))
    if (this.turning.lengthSq() > 1e-5) this.turn(-this.turning.x * dt, this.turning.y * dt)
    const len = Math.max(1, Math.hypot(x, f))
    const sin = Math.sin(this.yaw)
    const cos = Math.cos(this.yaw)
    const wish = new THREE.Vector2((x * cos - f * sin) / len, (-x * sin - f * cos) / len).multiplyScalar(SPEED)
    this.velocity.lerp(wish, 1 - Math.exp(-14 * dt))
    const p = this.camera.position
    slide(p, this.velocity.x * dt, this.velocity.y * dt, RADIUS)
    const speed = this.velocity.length()
    this.walked += speed * dt
    this.bob += speed * dt * 3.2
    this.height += ((this.kneeling ? 1.02 : EYE) - this.height) * Math.min(1, dt * 6)
    p.y = this.height + (this.calm.matches ? 0 : Math.sin(this.bob) * 0.016 * Math.min(1, speed / SPEED))
  }

  private apply() { this.camera.rotation.set(this.pitch, this.yaw, 0) }
}
