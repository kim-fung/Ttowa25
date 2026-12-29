import * as THREE from 'three'
import { PLAYER_START, blocked } from './layout'

const EYE = 1.62
const RADIUS = 0.26
const SPEED = 2.9
/** How close people can stand, in metres. */
const PERSONAL = 0.5
const KEYS: Record<string, [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
}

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
    addEventListener('keydown', (e) => { if (KEYS[e.code]) this.down.add(e.code) })
    addEventListener('keyup', (e) => this.down.delete(e.code))
    addEventListener('blur', () => this.down.clear())
    addEventListener('mousemove', (e) => {
      if (this.locked || (this.dragMode && this.dragging)) this.look(e.movementX, e.movementY)
    })
    dom.addEventListener('mousedown', () => { this.dragging = true })
    addEventListener('mouseup', () => { this.dragging = false })
    document.addEventListener('pointerlockchange', () => {
      const now = document.pointerLockElement === dom
      if (this.locked && !now) this.onUnlock()
      this.locked = now
      this.down.clear()
    })
  }

  async capture() {
    try {
      await this.dom.requestPointerLock()
      this.dragMode = false
    } catch {
      this.dragMode = true
    }
  }

  release() {
    this.locked = false
    this.dragging = false
    this.down.clear()
    this.stick.set(0, 0)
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
    this.yaw -= dx * 0.0022 * this.sensitivity
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0022 * this.sensitivity, -1.45, 1.45)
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

  /** `people` are walked around when they stand still, and gently step past you when they move. */
  update(dt: number, people: readonly { x: number; z: number; moving: boolean }[] = []) {
    let { x, y: f } = this.stick
    for (const k of this.down) { x += KEYS[k][0]; f += KEYS[k][1] }
    const len = Math.max(1, Math.hypot(x, f))
    const sin = Math.sin(this.yaw)
    const cos = Math.cos(this.yaw)
    const wish = new THREE.Vector2((x * cos - f * sin) / len, (-x * sin - f * cos) / len).multiplyScalar(SPEED)
    this.velocity.lerp(wish, 1 - Math.exp(-14 * dt))
    const p = this.camera.position
    const nx = p.x + this.velocity.x * dt
    const free = (x: number, z: number) => !blocked(x, z, RADIUS) && !people.some((c) => !c.moving && Math.hypot(x - c.x, z - c.z) < Math.min(PERSONAL, Math.hypot(p.x - c.x, p.z - c.z)))
    if (free(nx, p.z)) p.x = nx
    const nz = p.z + this.velocity.y * dt
    if (free(p.x, nz)) p.z = nz
    for (const c of people) {
      const d = Math.hypot(p.x - c.x, p.z - c.z)
      if (d >= PERSONAL || d < 0.01) continue
      const step = Math.min(PERSONAL - d, dt) / d
      const [x, z] = [p.x + (p.x - c.x) * step, p.z + (p.z - c.z) * step]
      if (!blocked(x, z, RADIUS)) { p.x = x; p.z = z }
    }
    const speed = this.velocity.length()
    this.walked += speed * dt
    this.bob += speed * dt * 3.2
    this.height += ((this.kneeling ? 1.02 : EYE) - this.height) * Math.min(1, dt * 6)
    p.y = this.height + (this.calm.matches ? 0 : Math.sin(this.bob) * 0.016 * Math.min(1, speed / SPEED))
  }

  private apply() { this.camera.rotation.set(this.pitch, this.yaw, 0) }
}
