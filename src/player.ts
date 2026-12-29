import * as THREE from 'three'
import { PLAYER_START, blocked } from './layout'

const EYE = 1.62
const RADIUS = 0.26
const SPEED = 2.9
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
  /** Metres walked, for footsteps. */
  walked = 0

  private yaw = 0
  private pitch = 0
  private down = new Set<string>()
  private dragging = false
  private velocity = new THREE.Vector2()
  private bob = 0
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

  update(dt: number) {
    let x = 0
    let f = 0
    for (const k of this.down) { x += KEYS[k][0]; f += KEYS[k][1] }
    const len = Math.hypot(x, f) || 1
    const sin = Math.sin(this.yaw)
    const cos = Math.cos(this.yaw)
    const wish = new THREE.Vector2((x * cos - f * sin) / len, (-x * sin - f * cos) / len).multiplyScalar(SPEED)
    this.velocity.lerp(wish, 1 - Math.exp(-14 * dt))
    const p = this.camera.position
    const nx = p.x + this.velocity.x * dt
    if (!blocked(nx, p.z, RADIUS)) p.x = nx
    const nz = p.z + this.velocity.y * dt
    if (!blocked(p.x, nz, RADIUS)) p.z = nz
    const speed = this.velocity.length()
    this.walked += speed * dt
    this.bob += speed * dt * 3.2
    p.y = EYE + (this.calm.matches ? 0 : Math.sin(this.bob) * 0.016 * Math.min(1, speed / SPEED))
  }

  private apply() { this.camera.rotation.set(this.pitch, this.yaw, 0) }
}
