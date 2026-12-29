import * as THREE from 'three'
import { Builder, ignoreShopLight } from './build'

export type Gesture = 'scan' | 'press' | 'place' | 'give'
export type Pose = 'free' | 'scanner' | 'box' | 'wipe' | 'pet'

const SKIN = '#f3c6a2'
const UNIFORM = '#27406e'
const CUFF = '#e8552b'
const SECONDS: Record<Gesture, number> = { scan: 0.42, press: 0.34, place: 0.3, give: 0.4 }

/** Where the right hand rests in each pose, in front of the camera. */
const REST: Record<Pose, [x: number, y: number, z: number, rx: number, ry: number, rz: number]> = {
  free: [0.3, -0.66, -0.44, 0.4, 0.2, 0],
  scanner: [0.25, -0.235, -0.52, 0.06, 0.2, -0.06],
  box: [0.285, -0.43, -0.74, 0.5, 0.5, -0.9],
  wipe: [0.05, -0.03, -0.68, -0.12, 0.3, 0],
  pet: [0.06, -0.22, -0.62, -0.16, 0.2, 0],
}
/** How far the hand travels at the peak of each gesture. */
const REACH: Record<Gesture, [x: number, y: number, z: number, rx: number]> = {
  scan: [-0.13, 0.1, -0.16, -0.22], press: [-0.2, 0.42, -0.24, -0.2], place: [-0.14, 0.22, -0.2, -0.5], give: [-0.22, 0.4, -0.26, 0.1],
}

/** The player's own hands: rounded like everyone else's, in the store uniform. */
export class Hands {
  group = new THREE.Group()
  /** Carried boxes go in here so they move with the hands. */
  load = new THREE.Group()
  private right = new THREE.Group()
  private left = new THREE.Group()
  private open = new THREE.Group()
  private fist = new THREE.Group()
  private scanner = new THREE.Group()
  private cloth = new THREE.Group()
  private laser: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
  private materials: THREE.MeshStandardMaterial[]
  private gesture: { name: Gesture; t: number } | null = null
  private at = new THREE.Vector3(0.3, -0.66, -0.44)
  private turn = new THREE.Vector3(0.4, 0.2, 0)
  private time = 0
  private calm: boolean

  constructor(env: THREE.Texture, calm: boolean) {
    this.calm = calm
    const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, envMap: env })
    const shell = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, envMap: env })
    this.materials = [skin, shell]
    ignoreShopLight(skin, shell)

    const make = (parent: THREE.Object3D, build: (b: Builder) => void) => { const b = new Builder(); build(b); b.flush(parent) }
    const capsule = (b: Builder, r: number, l: number, x: number, y: number, z: number, o = {}) => b.add(skin, SKIN, new THREE.CapsuleGeometry(r, l, 4, 10), x, y, z, o)
    const sleeve = (b: Builder, y: number, z: number, rx: number) => b.at(0, y, z, 0, () => {
      b.add(skin, UNIFORM, new THREE.CylinderGeometry(0.052, 0.105, 1.1, 18).translate(0, -0.58, 0), 0, 0, 0, { rx })
      b.add(skin, CUFF, new THREE.TorusGeometry(0.05, 0.013, 8, 20).rotateX(Math.PI / 2).translate(0, -0.035, 0), 0, 0, 0, { rx })
    })
    const flat = (side: number) => (b: Builder) => {
      b.add(skin, SKIN, new THREE.SphereGeometry(0.052, 18, 12).scale(0.96, 0.56, 1.08), 0, 0, 0)
      for (let i = 0; i < 4; i++) capsule(b, 0.0145, 0.05 - Math.abs(i - 1.4) * 0.007, -0.036 + i * 0.024, 0.001, -0.068 + Math.abs(i - 1.4) * 0.005, { rx: Math.PI / 2 - 0.16 })
      capsule(b, 0.0165, 0.036, -side * 0.054, -0.004, -0.018, { rx: Math.PI / 2, rz: side * 0.75 })
      sleeve(b, 0.004, 0.04, -0.85)
    }
    make(this.open, flat(1))
    make(this.left, flat(-1))
    make(this.fist, (b) => {
      b.add(skin, SKIN, new THREE.SphereGeometry(0.05, 18, 12).scale(0.86, 1, 0.86), 0.006, -0.004, 0.016)
      for (let i = 0; i < 4; i++) capsule(b, 0.0145, 0.034, -0.004, 0.03 - i * 0.0235, -0.027, { rz: Math.PI / 2, ry: 0.2 })
      capsule(b, 0.0165, 0.034, -0.034, 0.03, 0.002, { rx: 0.9, rz: 0.3 })
      sleeve(b, -0.03, 0.03, -0.6)
    })
    make(this.scanner, (b) => {
      b.add(shell, '#24282e', new THREE.CapsuleGeometry(0.0185, 0.11, 4, 12), 0, -0.004, 0.002, { rx: 0.18 })
      b.round(shell, '#2d3238', 0.058, 0.05, 0.135, 0, 0.082, -0.03, 0.014)
      b.round(shell, '#e8552b', 0.06, 0.012, 0.09, 0, 0.1, -0.02, 0.004)
      b.round(shell, '#8f1210', 0.046, 0.032, 0.008, 0, 0.082, -0.098, 0.003)
      b.round(shell, '#f0a62a', 0.012, 0.024, 0.012, 0, 0.04, -0.028, 0.004)
    })
    // A flat fan of red light, opening out from the scanner's window
    const fan = new THREE.BufferGeometry()
    fan.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.2, -0.24, -0.72, 0.2, -0.24, -0.72], 3))
    fan.setAttribute('color', new THREE.Float32BufferAttribute([1, 0.1, 0.05, 0.1, 1, 0.12, 0.06, 0.5, 1, 0.12, 0.06, 0.5], 4))
    this.laser = new THREE.Mesh(fan, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false }))
    this.laser.position.set(0, 0.082, -0.1)
    this.scanner.add(this.laser)
    make(this.cloth, (b) => {
      b.round(skin, '#ffd75a', 0.15, 0.022, 0.12, 0, -0.03, -0.055, 0.01)
      b.round(skin, '#fff3c2', 0.151, 0.008, 0.03, 0, -0.026, -0.08, 0.003)
    })
    this.right.add(this.open, this.fist, this.scanner, this.cloth)
    this.left.position.set(-0.285, -0.43, -0.74)
    this.left.rotation.set(0.5, -0.5, 0.9)
    this.load.position.set(0, -0.5, -0.82)
    this.load.rotation.x = 0.3
    this.group.add(this.right, this.left, this.load)
  }

  setLight(level: number) { for (const m of this.materials) m.envMapIntensity = 0.12 + 0.66 * level }

  play(name: Gesture) { this.gesture = { name, t: 0 } }

  /** `narrow` is 1 on wide screens and less on upright phones, where the hands move in to stay in view. */
  update(pose: Pose, dt: number, walked: number, narrow = 1) {
    this.time += dt
    const holding = pose === 'box'
    this.left.visible = this.load.visible = holding
    this.scanner.visible = pose === 'scanner'
    this.cloth.visible = pose === 'wipe'
    this.fist.visible = pose === 'scanner'
    this.open.visible = !this.fist.visible
    const [x, y, z, rx, ry, rz] = REST[pose]
    const goal = new THREE.Vector3(pose === 'box' ? x : x * narrow, pose === 'wipe' ? y : y - (1 - narrow) * 0.22, z)
    const angle = new THREE.Vector3(rx, ry, rz)
    if (pose === 'wipe') goal.add(new THREE.Vector3(Math.cos(this.time * 9) * 0.09, Math.sin(this.time * 9) * 0.03, Math.sin(this.time * 9) * 0.06))
    if (pose === 'pet') goal.add(new THREE.Vector3(Math.sin(this.time * 5) * 0.03, 0, Math.sin(this.time * 5) * 0.07))
    this.laser.visible = false
    if (this.gesture) {
      const { name } = this.gesture
      this.gesture.t += dt / SECONDS[name]
      const k = Math.sin(Math.min(1, this.gesture.t) * Math.PI)
      const [dx, dy, dz, turn] = REACH[name]
      goal.add(new THREE.Vector3(dx, dy, dz).multiplyScalar(k))
      angle.x += turn * k
      this.laser.visible = name === 'scan' && this.gesture.t > 0.12 && this.gesture.t < 0.72
      if (this.gesture.t >= 1) this.gesture = null
    }
    const ease = 1 - Math.exp(-dt * (this.gesture || pose === 'wipe' || pose === 'pet' ? 26 : 12))
    this.at.lerp(goal, ease)
    this.turn.lerp(angle, ease)
    this.right.position.copy(this.at)
    this.right.rotation.set(this.turn.x, this.turn.y, this.turn.z)
    // A gentle sway in step with walking and breathing
    this.group.position.set(this.calm ? 0 : Math.cos(walked * 4.4) * 0.006, this.calm ? 0 : Math.abs(Math.sin(walked * 4.4)) * 0.008 + Math.sin(this.time * 1.6) * 0.002, 0)
    this.right.visible = pose !== 'free' || !!this.gesture || this.at.y > -0.6
  }
}
