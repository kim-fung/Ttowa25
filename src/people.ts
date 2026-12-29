import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { MODEL_SEX, type Model } from './data'

/** People and motion capture are from Microsoft Rocketbox (MIT). See CREDITS.md. */
const BASE = `${import.meta.env.BASE_URL}assets/people/`

export type Motion = 'walk' | 'idle' | 'look' | 'sit' | 'talk' | 'drunk' | 'phone' | 'take'

const gltf = new GLTFLoader()
const textures = new THREE.TextureLoader()
const shadow = {
  geometry: new THREE.PlaneGeometry(1.05, 1.05).rotateX(-Math.PI / 2),
  material: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: '#000' }),
}
const hitGeometry = new THREE.BoxGeometry(0.62, 1.8, 0.62)
const hitMaterial = new THREE.MeshBasicMaterial()

function blob(): THREE.Texture {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 32)
  r.addColorStop(0, 'rgba(0,0,0,.55)')
  r.addColorStop(0.45, 'rgba(0,0,0,.28)')
  r.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

export class Cast {
  private clips = new Map<string, THREE.AnimationClip>()
  private models = new Map<Model, THREE.Object3D>()
  private light = { level: 1 }
  private env: THREE.Texture

  constructor(env: THREE.Texture) {
    this.env = env
    shadow.material.map = blob()
  }

  async load(onProgress: (done: number, total: number) => void) {
    const names = Object.keys(MODEL_SEX) as Model[]
    let done = 0
    const tick = () => onProgress(++done, names.length + 1)
    await Promise.all([
      gltf.loadAsync(`${BASE}clips.glb`).then((g) => { for (const c of g.animations) {
          c.tracks = c.tracks.filter((t) => t.name.startsWith('Bip01'))
          this.clips.set(c.name, c)
        }; tick() }),
      ...names.map((n) => this.loadModel(n).then(tick)),
    ])
  }

  private async loadModel(name: Model) {
    const color = async (part: string) => {
      const t = await textures.loadAsync(`${BASE}${name}-${part}.webp`)
      t.anisotropy = 4
      if (!part.endsWith('-n')) t.colorSpace = THREE.SRGBColorSpace
      return t
    }
    const { scene } = await gltf.loadAsync(`${BASE}${name}.glb`)
    const parts = new Set<string>()
    scene.traverse((o) => { if (o instanceof THREE.Mesh) for (const m of [o.material].flat()) parts.add(m.name.split('_').pop()!) })
    const material = new Map<string, THREE.MeshStandardMaterial>()
    await Promise.all([...parts].map(async (part) => {
      const m = new THREE.MeshStandardMaterial({ roughness: part === 'head' ? 0.62 : 0.86, envMap: this.env, envMapIntensity: 0.95 })
      if (part === 'opacity') {
        m.map = await color('hair')
        Object.assign(m, { alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.6, alphaToCoverage: true })
      } else [m.map, m.normalMap] = await Promise.all([color(part), color(`${part}-n`)])
      material.set(part, m)
    }))
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      const swap = (m: THREE.Material) => material.get(m.name.split('_').pop()!)!
      o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material)
      o.frustumCulled = false
    })
    this.models.set(name, scene)
  }

  /** Dims everyone during a power cut. */
  setLight(level: number) { this.light.level = level }

  make(name: Model, look: number): Person { return new Person(clone(this.models.get(name)!), MODEL_SEX[name], this.clips, look, this.light) }
}

export class Person {
  group = new THREE.Group()
  hit = new THREE.Mesh(hitGeometry, hitMaterial)
  private mixer: THREE.AnimationMixer
  private actions = new Map<Motion, THREE.AnimationAction>()
  private current: Motion | null = null
  private body: THREE.Object3D
  private head: THREE.Object3D | null = null
  private turn = 0
  private sex: 'm' | 'f'
  private clips: Map<string, THREE.AnimationClip>
  private look: number
  private light: { level: number }
  private materials = new Map<THREE.Material, THREE.MeshStandardMaterial>()

  constructor(body: THREE.Object3D, sex: 'm' | 'f', clips: Map<string, THREE.AnimationClip>, look: number, light: { level: number }) {
    this.light = light
    this.body = body
    this.sex = sex
    this.clips = clips
    this.look = look
    body.scale.multiplyScalar(0.01 * (0.96 + (look % 5) * 0.01))
    this.mixer = new THREE.AnimationMixer(body)
    const own = (m: THREE.Material) => {
      if (!this.materials.has(m)) this.materials.set(m, m.clone() as THREE.MeshStandardMaterial)
      return this.materials.get(m)!
    }
    body.traverse((o) => {
      if (o.name === 'Bip01_Head') this.head = o
      if (o instanceof THREE.Mesh) o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material)
    })
    const s = new THREE.Mesh(shadow.geometry, shadow.material)
    s.position.y = 0.014
    this.hit.position.y = 0.9
    this.hit.visible = false
    this.group.add(body, s, this.hit)
  }

  play(motion: Motion, speed = 1) {
    let a = this.actions.get(motion)
    if (!a) {
      a = this.mixer.clipAction(this.clips.get(`${this.sex}_${motion}`)!)
      if (motion !== 'walk') a.setLoop(THREE.LoopPingPong, Infinity)
      this.actions.set(motion, a)
    }
    a.timeScale = speed
    if (this.current === motion) return
    const from = this.current && this.actions.get(this.current)
    a.reset().setEffectiveWeight(1).play()
    a.time = (this.look % 10) / 10
    if (from) a.crossFadeFrom(from, 0.28, false)
    this.current = motion
  }

  /** `face` is where to look, as an angle relative to the body. `glow` is how much shop light reaches them. */
  update(dt: number, seat: number, face: number, glow: number) {
    for (const m of this.materials.values()) m.envMapIntensity = 0.95 * this.light.level * glow
    this.mixer.update(dt)
    this.body.position.y = seat
    this.turn += (THREE.MathUtils.clamp(face, -1, 1) - this.turn) * Math.min(1, dt * 4)
    if (this.head && Math.abs(this.turn) > 0.01) this.head.rotateX(this.turn)
  }

  dispose() {
    this.mixer.stopAllAction()
    this.mixer.uncacheRoot(this.body)
    for (const m of this.materials.values()) m.dispose()
  }
}
