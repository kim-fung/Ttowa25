import * as THREE from 'three'
import { PRODUCTS, RULES, WON, product, type ProductId } from './data'
import type { Action, Customer, Shift } from './game'
import { BACKBAR, COOLER, COUNTER, DOOR, GONDOLA, RACK, SEATS, SECTION_WIDTH, SHELVES, STATION, TABLE, WALLS, WINDOW_BAR, type Rect } from './layout'
import { PALETTE, canvasTexture, makePerson, productModel, text, type Person } from './models'

const CEILING = 2.9
const TIERS = { cooler: [1.3, 0.85, 0.4], gondola: [1.12, 0.66, 0.2] }
const PER_TIER = 4

const lambert = (color: string) => new THREE.MeshLambertMaterial({ color })
const glow = (color: string) => new THREE.MeshBasicMaterial({ color })

export class World {
  scene = new THREE.Scene()
  /** Meshes the crosshair can hit. Each carries its Action in userData. */
  targets: THREE.Object3D[] = []

  private models = Object.fromEntries(PRODUCTS.map((p) => [p.id, productModel(p)])) as Record<ProductId, ReturnType<typeof productModel>>
  private shelfStock = {} as Record<ProductId, THREE.InstancedMesh>
  private tags = {} as Record<ProductId, { mesh: THREE.Mesh; promo: boolean | null }>
  private people = new Map<number, { person: Person; bowl: THREE.Object3D }>()
  private counterGroup = new THREE.Group()
  private counterKey = ''
  private doors: THREE.Mesh[] = []
  private spills: THREE.Object3D[] = []
  private pots: THREE.Object3D[] = []
  private mess: THREE.Object3D[] = []
  private waterLevel!: THREE.Mesh
  private rain!: THREE.LineSegments
  private till!: { ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture; shown: string }
  private hand = new THREE.Group()
  private handPid: ProductId | null = null

  constructor(camera: THREE.Camera) {
    this.scene.background = new THREE.Color('#0d1424')
    this.scene.fog = new THREE.Fog('#0d1424', 14, 42)
    this.lights()
    this.shell()
    this.street()
    this.shelves()
    this.checkout()
    this.ramyeonCorner()
    this.seating()
    this.storeroom()
    this.scene.add(this.counterGroup)
    this.hand.position.set(0.34, -0.5, -0.85)
    this.hand.rotation.set(0.12, -0.25, 0)
    camera.add(this.hand)
    this.scene.add(camera)
  }

  private box(w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, parent: THREE.Object3D = this.scene) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }

  private block(r: Rect, y0: number, y1: number, m: THREE.Material) {
    return this.box(r.x1 - r.x0, y1 - y0, r.z1 - r.z0, m, (r.x0 + r.x1) / 2, (y0 + y1) / 2, (r.z0 + r.z1) / 2)
  }

  private plane(w: number, h: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = this.scene) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }

  private cylinder(r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = this.scene) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 20), m)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }

  private target(action: Action, w: number, h: number, d: number, x: number, y: number, z: number) {
    const mesh = this.box(w, h, d, glow('#fff'), x, y, z)
    mesh.visible = false
    mesh.userData.action = action
    this.targets.push(mesh)
    return mesh
  }

  private lights() {
    this.scene.add(new THREE.HemisphereLight('#eef1ff', '#c4b5a2', 1.5))
    const lamp = (color: string, power: number, range: number, x: number, y: number, z: number) => {
      const l = new THREE.PointLight(color, power, range, 1.1)
      l.position.set(x, y, z)
      this.scene.add(l)
    }
    lamp('#fff8ec', 3.2, 10, -3.4, 2.3, 1.4)
    lamp('#fff8ec', 3.2, 10, 1.2, 2.3, 1.6)
    lamp('#fff8ec', 2.6, 9, -0.6, 2.3, -2.2)
    lamp('#fff8ec', 2.4, 8, 4.7, 2.3, 1.2)
    lamp('#ffd9a8', 2.6, 6, -3, 2.2, -5.9)
    lamp('#ffb978', 9, 13, 5.5, 4.3, 8.6)
  }

  private shell() {
    const tiles = canvasTexture(256, 256, (g) => {
      g.fillStyle = '#e4e2dc'
      g.fillRect(0, 0, 256, 256)
      g.fillStyle = '#dbd8d0'
      g.fillRect(0, 0, 128, 128)
      g.fillRect(128, 128, 128, 128)
      g.strokeStyle = '#c6c2b8'
      g.lineWidth = 2
      for (const i of [0, 128]) { g.strokeRect(i, 0, 128, 256); g.strokeRect(0, i, 256, 128) }
    })
    tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping
    tiles.repeat.set(10, 7.5)
    const floor = this.plane(12, 9.1, new THREE.MeshLambertMaterial({ map: tiles }), 0, 0.004, 0)
    floor.rotation.x = -Math.PI / 2
    const back = this.plane(6, 3.5, lambert('#8d8a84'), -3, 0.004, -6.25)
    back.rotation.x = -Math.PI / 2

    const wall = lambert(PALETTE.white)
    for (const w of WALLS) if (w.z0 !== 4.5) this.block(w, 0, CEILING, wall)
    this.box(6.2, CEILING, 0.2, wall, -3, CEILING / 2, -8.1)
    this.box(1.2, CEILING - 2.15, 0.2, wall, -4.8, 2.15 + (CEILING - 2.15) / 2, -4.6)
    const stripe = lambert(PALETTE.persimmon)
    this.box(10.2, 0.22, 0.02, stripe, 0.9, 2.62, -4.49)
    this.box(0.02, 0.22, 9, stripe, 5.99, 2.62, 0)
    this.box(0.02, 0.22, 9, stripe, -5.99, 2.62, 0)

    this.box(12.4, 0.12, 12.8, glow('#cfcdc6'), 0, CEILING + 0.06, -1.75)
    const panel = glow('#fffdf4')
    for (const x of [-4.2, -1.4, 1.4, 4.6]) for (const z of [-2.6, 0.2, 3]) this.box(1.5, 0.03, 0.28, panel, x, CEILING - 0.015, z)
    this.box(1.2, 0.03, 0.2, panel, -3, CEILING - 0.015, -6.3)

    const frame = lambert('#3c4148')
    const glass = new THREE.MeshBasicMaterial({ color: '#bcd6e6', transparent: true, opacity: 0.09, depthWrite: false })
    for (const [x0, x1] of [[-6, DOOR.x0], [DOOR.x1, 6]]) {
      const w = x1 - x0
      const x = (x0 + x1) / 2
      this.box(w, 0.35, 0.1, frame, x, 0.175, 4.55)
      this.box(w, 0.12, 0.1, frame, x, 2.5, 4.55)
      this.plane(w, 2.1, glass, x, 1.4, 4.55).material.side = THREE.DoubleSide
      const n = Math.round(w / 1.8)
      for (let i = 0; i <= n; i++) this.box(0.07, 2.5, 0.12, frame, x0 + (w * i) / n, 1.25, 4.55)
    }
    this.box(DOOR.x1 - DOOR.x0, 0.12, 0.1, frame, 1.9, 2.5, 4.55)
    this.box(12.4, CEILING - 2.5, 0.14, wall, 0, (CEILING + 2.5) / 2, 4.55)
    for (const side of [-1, 1]) {
      const door = this.box(0.8, 2.4, 0.04, new THREE.MeshBasicMaterial({ color: '#d2e6f0', transparent: true, opacity: 0.16, depthWrite: false }), 1.9 + side * 0.4, 1.22, 4.55)
      this.box(0.04, 0.5, 0.08, lambert(PALETTE.persimmon), -side * 0.3, -0.1, 0, door)
      this.doors.push(door)
    }
    const mat = this.plane(1.7, 0.9, lambert('#4a4d50'), 1.9, 0.012, 3.95)
    mat.rotation.x = -Math.PI / 2
  }

  private street() {
    const ground = (w: number, d: number, color: string, z: number, y: number) => {
      const m = this.plane(w, d, lambert(color), 0, y, z)
      m.rotation.x = -Math.PI / 2
    }
    ground(60, 5.5, '#6d7178', 7.3, 0)
    ground(60, 9, '#2b3038', 14.4, -0.1)
    ground(60, 26, '#4b5058', 31, 0)
    this.box(60, 0.12, 0.2, lambert('#8b9097'), 0, -0.05, 10)
    for (let x = -24; x <= 24; x += 4) {
      const line = this.plane(1.8, 0.12, glow('#8f8b78'), x, -0.09, 14.4)
      line.rotation.x = -Math.PI / 2
    }

    const sign = canvasTexture(2048, 176, (g) => {
      g.fillStyle = PALETTE.persimmon
      g.fillRect(0, 0, 2048, 176)
      g.fillStyle = PALETTE.navy
      g.fillRect(0, 150, 2048, 26)
      for (const [x, name] of [[400, '또와25'], [1600, 'TTOWA25']] as const) {
        g.fillStyle = '#ffd98a'
        g.beginPath()
        g.arc(x - 170, 76, 40, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = PALETTE.persimmon
        g.beginPath()
        g.arc(x - 152, 66, 34, 0, Math.PI * 2)
        g.fill()
        text(g, name, x + (name === 'TTOWA25' ? 95 : 30), 80, name === 'TTOWA25' ? 108 : 128, PALETTE.cream)
      }
      text(g, '밤새 열려 있어요', 950, 50, 56, PALETTE.cream)
      text(g, 'Open all night', 950, 110, 48, PALETTE.cream)
    })
    this.box(12.6, 1.05, 0.3, lambert(PALETTE.persimmon), 0, 3.42, 4.72)
    this.plane(12.6, 1.05, new THREE.MeshBasicMaterial({ map: sign }), 0, 3.42, 4.88)
    this.box(12.6, 0.08, 1.1, lambert('#30353d'), 0, 2.86, 5.1)

    const poster = (title: string, sub: string, en: string, color: string, x: number) => {
      const map = canvasTexture(256, 340, (g) => {
        g.fillStyle = color
        g.fillRect(0, 0, 256, 340)
        text(g, title, 128, 112, 88, PALETTE.cream, 230)
        text(g, sub, 128, 222, 40, PALETTE.cream, 230)
        text(g, en, 128, 276, 34, PALETTE.cream, 230)
      })
      this.plane(0.75, 1, new THREE.MeshBasicMaterial({ map }), x, 1.25, 4.62)
    }
    poster('1+1', '오늘의 행사', "Today's deals", '#2f7d4a', 4.4)
    poster('라면', '끓여 드세요', 'Cook ramyeon here', '#b3261e', 5.3)

    let seed = 7
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let x = -26; x < 26;) {
      const w = 3.5 + rnd() * 3
      const h = 6 + rnd() * 9
      const map = canvasTexture(128, 256, (g) => {
        g.fillStyle = ['#1d2536', '#232a38', '#1a2130'][Math.floor(rnd() * 3)]
        g.fillRect(0, 0, 128, 256)
        for (let wy = 14; wy < 230; wy += 24) for (let wx = 10; wx < 112; wx += 27) {
          g.fillStyle = rnd() < 0.24 ? ['#ffd591', '#f7e6bd', '#a9c8dc'][Math.floor(rnd() * 3)] : '#121927'
          g.fillRect(wx, wy, 16, 13)
        }
      })
      const m = new THREE.MeshBasicMaterial({ map })
      this.box(w, h, 5, m, x + w / 2, h / 2, 22.5)
      x += w + 0.25
    }
    for (const [s, en, x, y, color] of [['노래방', 'Karaoke', -8, 4.4, '#ff8f6b'], ['치킨', 'Fried chicken', 3.5, 3.6, '#ffd15c'], ['24시 약국', '24h pharmacy', 11, 4.2, '#7fd6a4']] as const) {
      const map = canvasTexture(256, 96, (g) => {
        g.fillStyle = '#10151f'
        g.fillRect(0, 0, 256, 96)
        text(g, s, 128, 36, 48, color, 236)
        text(g, en, 128, 76, 28, color, 236)
      })
      const m = this.plane(2.6, 1, new THREE.MeshBasicMaterial({ map }), x, y, 19.9)
      m.rotation.y = Math.PI
    }

    const metal = lambert('#3c4148')
    this.cylinder(0.05, 0.07, 4.6, metal, 5.9, 2.3, 9.3)
    this.box(0.9, 0.07, 0.16, metal, 5.55, 4.6, 9.2)
    this.box(0.5, 0.04, 0.12, glow('#ffe0b0'), 5.4, 4.55, 9.2)

    const drops = new Float32Array(420 * 6)
    for (let i = 0; i < drops.length; i += 6) {
      const x = (Math.random() - 0.5) * 30
      const y = Math.random() * 7
      const z = 5.8 + Math.random() * 14
      drops.set([x, y, z, x + 0.02, y + 0.28, z], i)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(drops, 3))
    this.rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#9db4cc', transparent: true, opacity: 0.4 }))
    this.rain.frustumCulled = false
    this.scene.add(this.rain)
  }

  private shelves() {
    const steel = lambert('#dfe2e4')
    const dark = lambert('#4a5058')
    this.block({ ...COOLER, z1: COOLER.z0 + 0.08 }, 0, 2.15, lambert('#eef4f6'))
    this.block(COOLER, 0, 0.3, dark)
    this.block({ ...COOLER, z1: COOLER.z1 - 0.1 }, 2.05, 2.15, steel)
    this.box(6.2, 0.03, 0.06, glow('#eaf7ff'), 0, 2.03, COOLER.z1 - 0.2)
    for (const x of [COOLER.x0, COOLER.x1]) this.box(0.06, 2.15, 0.7, steel, x, 1.075, -4.15)
    this.block(GONDOLA, 0, 0.16, dark)
    this.block({ ...GONDOLA, z0: -1.3, z1: -1.24 }, 0, 1.55, steel)
    for (const x of [GONDOLA.x0, GONDOLA.x1]) this.box(0.05, 1.55, 0.6, steel, x, 0.775, -1)
    for (const [r, tiers] of [[COOLER, TIERS.cooler], [GONDOLA, TIERS.gondola]] as const) {
      for (const y of tiers) {
        this.block({ x0: r.x0, x1: r.x1, z0: r.z0 + 0.06, z1: r.z1 }, y - 0.04, y, steel)
        this.box(r.x1 - r.x0, 0.05, 0.015, lambert(PALETTE.cream), (r.x0 + r.x1) / 2, y - 0.02, r.z1 + 0.008)
      }
    }

    const m4 = new THREE.Matrix4()
    for (const p of PRODUCTS) {
      const s = SHELVES[p.id]
      const w = SECTION_WIDTH[s.fixture]
      const model = this.models[p.id]
      const mesh = new THREE.InstancedMesh(model.geometry, model.material, RULES.shelfCapacity)
      for (let i = 0; i < RULES.shelfCapacity; i++) {
        const y = TIERS[s.fixture][Math.floor(i / PER_TIER)]
        const x = s.x + ((i % PER_TIER) - 1.5) * (w * 0.235)
        mesh.setMatrixAt(i, m4.makeTranslation(x, y + 0.002, s.front - 0.2))
      }
      mesh.computeBoundingSphere()
      this.scene.add(mesh)
      this.shelfStock[p.id] = mesh
      const y = s.fixture === 'cooler' ? 1.86 : 1.66
      const tag = this.plane(w * 0.94, w * 0.94 * 0.2, new THREE.MeshBasicMaterial(), s.x, y, s.front + 0.01)
      this.tags[p.id] = { mesh: tag, promo: null }
      this.target({ t: 'shelf', pid: p.id }, w * 0.98, 1.75, 0.6, s.x, 1, s.front - 0.28)
    }
  }

  private drawTag(p: ProductId, promo: boolean) {
    const tag = this.tags[p]
    if (tag.promo === promo) return
    tag.promo = promo
    const info = product(p)
    const material = tag.mesh.material as THREE.MeshBasicMaterial
    material.map?.dispose()
    material.map = canvasTexture(640, 128, (g) => {
      g.fillStyle = promo ? PALETTE.persimmon : PALETTE.cream
      g.fillRect(0, 0, 640, 128)
      const ink = promo ? PALETTE.cream : PALETTE.navy
      text(g, info.ko, 24, 44, 56, ink, 380, 'left')
      text(g, info.name, 24, 98, 32, ink, 380, 'left')
      text(g, WON(info.price), 616, promo ? 100 : 66, promo ? 36 : 54, ink, 200, 'right')
      if (promo) text(g, '1+1', 616, 44, 68, '#ffe08a', 200, 'right')
    })
    material.needsUpdate = true
  }

  private checkout() {
    this.block({ ...COUNTER, z1: 4.4 }, 0, 0.92, lambert('#efe9dc'))
    this.block({ x0: 3.14, x1: 4.06, z0: -0.46, z1: 4.4 }, 0.92, 0.97, lambert('#a87b52'))
    this.block({ x0: 3.17, x1: 3.2, z0: -0.4, z1: 4.4 }, 0.3, 0.5, lambert(PALETTE.persimmon))
    this.block(BACKBAR, 0, 0.9, lambert('#d8d2c4'))
    this.block({ x0: 5.55, x1: 6, z0: -0.05, z1: 4.05 }, 0.9, 0.95, lambert('#a87b52'))
    const dark = lambert('#2c3036')

    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 160
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    this.till = { ctx: canvas.getContext('2d')!, texture, shown: '?' }
    this.box(0.24, 0.1, 0.3, dark, 3.72, 1.02, 2.75)
    const monitor = this.box(0.04, 0.3, 0.46, dark, 3.72, 1.26, 2.75)
    const screen = this.plane(0.42, 0.26, new THREE.MeshBasicMaterial({ map: texture }), 0.022, 0, 0, monitor)
    screen.rotation.y = Math.PI / 2
    const scanner = this.box(0.1, 0.16, 0.08, dark, 3.75, 1.05, 2.3)
    this.box(0.012, 0.03, 0.06, glow('#ff4b36'), 0.05, 0.05, 0, scanner)

    this.box(0.14, 0.05, 0.2, dark, 3.6, 1.0, 0.55).rotation.z = -0.25
    this.box(0.1, 0.012, 0.14, glow('#8fd0b2'), 3.59, 1.032, 0.55).rotation.z = -0.25
    this.target({ t: 'card' }, 0.34, 0.34, 0.4, 3.6, 1.08, 0.55)

    const mug = this.cylinder(0.045, 0.04, 0.1, lambert('#2f7d4a'), 5.75, 1, 3.4)
    mug.rotation.y = 1
    this.box(0.4, 0.4, 0.55, lambert('#50565e'), 5.78, 1.15, 1.2)
    this.box(0.012, 0.28, 0.36, glow('#26323a'), 5.575, 1.16, 1.26)
    const board = canvasTexture(512, 256, (g) => {
      g.fillStyle = PALETTE.navy
      g.fillRect(0, 0, 512, 256)
      text(g, '또와25', 256, 96, 120, PALETTE.persimmon)
      text(g, '또 오세요 · Come again', 256, 196, 48, PALETTE.cream, 480)
    })
    const plate = this.plane(2.2, 1.1, new THREE.MeshBasicMaterial({ map: board }), 5.97, 1.9, 2)
    plate.rotation.y = -Math.PI / 2
  }

  private ramyeonCorner() {
    this.block(STATION, 0, 0.88, lambert('#efe9dc'))
    this.block({ x0: -6, x1: -5.25, z0: -1.45, z1: 1.65 }, 0.88, 0.93, lambert('#c9ced3'))
    const dark = lambert('#2c3036')
    const sign = canvasTexture(768, 160, (g) => {
      g.fillStyle = '#b3261e'
      g.fillRect(0, 0, 768, 160)
      text(g, '라면 코너', 384, 58, 84, '#ffe08a')
      text(g, 'Ramyeon corner', 384, 126, 44, '#ffe08a')
    })
    const s = this.plane(2.4, 0.5, new THREE.MeshBasicMaterial({ map: sign }), -5.97, 2.15, 0.1)
    s.rotation.y = Math.PI / 2
    ;[-0.8, 1].forEach((z, i) => {
      this.box(0.46, 0.07, 0.5, dark, -5.62, 0.965, z)
      this.cylinder(0.17, 0.17, 0.012, glow('#5a2a20'), -5.62, 1.006, z)
      const pot = new THREE.Group()
      this.cylinder(0.17, 0.13, 0.1, lambert('#f7f0df'), 0, 0.05, 0, pot)
      this.cylinder(0.15, 0.15, 0.01, lambert('#d8692a'), 0, 0.096, 0, pot)
      for (let k = 0; k < 3; k++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.22, depthWrite: false }))
        puff.userData.phase = k / 3
        pot.add(puff)
      }
      pot.position.set(-5.62, 1.01, z)
      this.scene.add(pot)
      this.pots.push(pot)
      const spill = new THREE.Group()
      for (const [dx, dz, r] of [[0, 0, 0.16], [0.12, 0.13, 0.09], [0.1, -0.15, 0.07]]) {
        const blob = new THREE.Mesh(new THREE.CircleGeometry(r, 16), new THREE.MeshLambertMaterial({ color: '#c4501d' }))
        blob.rotation.x = -Math.PI / 2
        blob.position.set(dx, 0, dz)
        spill.add(blob)
      }
      spill.position.set(-5.55, 1.016, z)
      this.scene.add(spill)
      this.spills.push(spill)
      this.target({ t: 'burner', i }, 0.8, 0.5, 0.8, -5.6, 1.1, z)
    })
    this.box(0.36, 0.62, 0.42, lambert('#e6e9ea'), -5.72, 1.24, 0.1)
    this.box(0.02, 0.46, 0.09, dark, -5.535, 1.26, 0.1)
    this.waterLevel = this.box(0.025, 0.44, 0.06, glow('#6fc1e8'), -5.53, 1.26, 0.1)
    this.target({ t: 'water' }, 0.55, 0.9, 0.62, -5.68, 1.3, 0.1)
  }

  private seating() {
    const wood = lambert('#b98a5e')
    const dark = lambert('#3c4148')
    this.block({ ...WINDOW_BAR, z1: 4.45 }, 0.98, 1.03, wood)
    for (const x of [-5.3, -2.9, -0.5]) this.box(0.05, 0.98, 0.3, dark, x, 0.49, 4.28)
    const cx = (TABLE.x0 + TABLE.x1) / 2
    const cz = (TABLE.z0 + TABLE.z1) / 2
    this.cylinder(0.5, 0.5, 0.04, lambert('#f0ece2'), cx, 0.78, cz)
    this.cylinder(0.03, 0.03, 2.5, lambert('#d6d6d2'), cx, 1.25, cz)
    this.cylinder(0.05, 1.5, 0.4, lambert(PALETTE.persimmon), cx, 2.6, cz)
    SEATS.forEach((s, i) => {
      if (s.outside) {
        const c = lambert('#2f7d4a')
        this.box(0.44, 0.04, 0.44, c, s.x, 0.5, s.z)
        this.box(0.04, 0.5, 0.44, c, s.x + (s.x < cx ? -0.22 : 0.22), 0.76, s.z)
        for (const dx of [-0.19, 0.19]) for (const dz of [-0.19, 0.19]) this.box(0.035, 0.5, 0.035, c, s.x + dx, 0.25, s.z + dz)
      } else {
        this.cylinder(0.18, 0.18, 0.05, lambert(PALETTE.persimmon), s.x, 0.62, s.z)
        this.cylinder(0.025, 0.025, 0.6, dark, s.x, 0.3, s.z)
        this.cylinder(0.17, 0.17, 0.02, dark, s.x, 0.012, s.z)
      }
      const at = this.seatTop(i)
      const mess = new THREE.Group()
      this.cylinder(0.1, 0.075, 0.09, lambert('#f7f0df'), 0, 0.045, 0, mess).rotation.z = 0.12
      this.cylinder(0.035, 0.03, 0.1, lambert('#d8322a'), 0.15, 0.035, 0.06, mess).rotation.z = Math.PI / 2
      this.box(0.13, 0.012, 0.09, lambert('#fff'), -0.14, 0.01, -0.05, mess).rotation.y = 0.5
      this.box(0.22, 0.01, 0.012, wood, 0.02, 0.1, 0.02, mess).rotation.y = 0.4
      mess.position.set(at.x, at.y, at.z)
      this.scene.add(mess)
      this.mess.push(mess)
      this.target({ t: 'seat', i }, 0.65, 0.5, 0.55, at.x, at.y + 0.1, at.z)
    })
  }

  private seatTop(i: number) {
    const s = SEATS[i]
    return s.outside ? { x: s.x + (s.x < -3.5 ? 0.62 : -0.62), y: 0.8, z: s.z } : { x: s.x, y: 1.03, z: 4.22 }
  }

  private storeroom() {
    const steel = lambert('#7c838b')
    for (const y of [0.15, 1.05]) this.block(RACK, y - 0.04, y, steel)
    for (const x of [RACK.x0, RACK.x1]) for (const z of [RACK.z0 + 0.05, RACK.z1 - 0.05]) this.box(0.05, 1.9, 0.05, steel, x, 0.95, z)
    PRODUCTS.forEach((p, i) => {
      const x = RACK.x0 + 0.66 + (i % 4) * 1.33
      const y = i < 4 ? 1.05 : 0.15
      const front = new THREE.MeshLambertMaterial({ map: this.boxLabel(p.id) })
      const card = lambert('#c39a6b')
      this.box(0.95, 0.62, 0.55, [card, card, card, card, front, card], x, y + 0.31, -7.62)
      this.target({ t: 'crate', pid: p.id }, 1.2, 0.8, 0.7, x, y + 0.36, -7.6)
    })
    const plate = canvasTexture(384, 96, (g) => {
      g.fillStyle = PALETTE.navy
      g.fillRect(0, 0, 384, 96)
      text(g, '창고 · Storeroom', 192, 50, 46, PALETTE.cream, 350)
    })
    this.plane(1.1, 0.27, new THREE.MeshBasicMaterial({ map: plate }), -4.8, 2.32, -4.48)
  }

  private boxLabel(pid: ProductId) {
    const p = product(pid)
    return canvasTexture(384, 250, (g) => {
      g.fillStyle = '#c39a6b'
      g.fillRect(0, 0, 384, 250)
      g.fillStyle = p.color
      g.fillRect(32, 40, 320, 170)
      g.fillStyle = p.accent
      g.fillRect(32, 190, 320, 20)
      const ink = p.shape === 'triangle' ? p.accent : p.shape === 'milk' ? '#3a3115' : '#fff8ea'
      text(g, p.ko, 192, 98, 70, ink, 290)
      text(g, p.name, 192, 158, 34, ink, 290)
    })
  }

  reset() {
    for (const { person, bowl } of this.people.values()) this.scene.remove(person.group, bowl)
    this.people.clear()
    this.counterKey = ''
  }

  headOf(c: Customer): THREE.Vector3 { return new THREE.Vector3(c.x, 1.98, c.z) }

  sync(s: Shift, player: { x: number; z: number }, t: number, dt: number) {
    for (const p of PRODUCTS) {
      this.shelfStock[p.id].count = s.stock[p.id]
      this.drawTag(p.id, s.isPromo(p.id))
    }
    this.syncPeople(s, t, dt)
    this.syncCounter(s)
    this.syncHand(s)

    const near = (p: { x: number; z: number }) => Math.hypot(p.x - 1.9, p.z - DOOR.z) < 1.7
    const open = near(player) || s.customers.some(near) ? 0.74 : 0
    this.doors.forEach((d, i) => {
      const x = 1.9 + (i ? 1 : -1) * (0.4 + open)
      d.position.x += (x - d.position.x) * Math.min(1, dt * 7)
    })

    s.burners.forEach((b, i) => {
      const user = s.customers.find((c) => c.id === b.user)
      this.pots[i].visible = !!user && !user.moving
      this.spills[i].visible = b.dirty
      for (const puff of this.pots[i].children) {
        if (puff.userData.phase === undefined) continue
        const f = (t * 0.5 + puff.userData.phase) % 1
        puff.position.set(Math.sin(f * 5 + i) * 0.05, 0.14 + f * 0.5, 0)
        puff.scale.setScalar(0.6 + f)
      }
    })
    s.seats.forEach((seat, i) => { this.mess[i].visible = seat.dirty })
    const level = Math.max(0.02, s.water / RULES.waterMax)
    this.waterLevel.scale.y = level
    this.waterLevel.position.y = 1.04 + 0.22 * level

    const rain = this.rain.geometry.attributes.position as THREE.BufferAttribute
    const a = rain.array as Float32Array
    for (let i = 1; i < a.length; i += 6) {
      let y = a[i] - dt * 9
      if (y < -0.1) y += 7
      a[i] = y
      a[i + 3] = y + 0.28
    }
    rain.needsUpdate = true
  }

  /** Everything under the crosshair can change each frame, so targets are gathered on demand. */
  activeTargets(): THREE.Object3D[] {
    return [...this.targets, ...this.counterGroup.children, ...[...this.people.values()].map((p) => p.person.hit)]
  }

  private syncPeople(s: Shift, t: number, dt: number) {
    for (const [id, { person, bowl }] of this.people) {
      if (s.customers.some((c) => c.id === id)) continue
      this.scene.remove(person.group, bowl)
      this.people.delete(id)
    }
    for (const c of s.customers) {
      let entry = this.people.get(c.id)
      if (!entry) {
        const person = makePerson(c.type.id, c.look)
        person.hit.userData.action = { t: 'cust', id: c.id } satisfies Action
        const bowl = this.cylinder(0.11, 0.08, 0.1, lambert('#f7f0df'), 0, 0, 0)
        entry = { person, bowl }
        this.people.set(c.id, entry)
        this.scene.add(person.group)
        person.group.rotation.y = c.heading
      }
      const { person, bowl } = entry
      person.group.position.set(c.x, 0, c.z)
      const turn = Math.atan2(Math.sin(c.heading - person.group.rotation.y), Math.cos(c.heading - person.group.rotation.y))
      person.group.rotation.y += turn * Math.min(1, dt * 9)
      const sitting = c.phase === 'eating' && !c.moving
      person.pose(c.moving, sitting, t)
      bowl.visible = sitting
      if (sitting) {
        const at = this.seatTop(c.seat)
        bowl.position.set(at.x, at.y + 0.05, at.z)
      }
    }
  }

  private syncCounter(s: Shift) {
    const c = s.atTill
    const key = c ? `${c.id}:${c.basket.map((i) => +i.scanned).join('')}` : ''
    if (key !== this.counterKey) {
      this.counterKey = key
      this.counterGroup.clear()
      c?.basket.forEach((item, i) => {
        const model = this.models[item.pid]
        const mesh = new THREE.Mesh(model.geometry, model.material)
        mesh.position.set(item.scanned ? 3.36 : 3.62, 0.972, 1 + i * 0.29)
        mesh.rotation.y = Math.PI / 2
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 0.28), glow('#fff'))
        pad.position.copy(mesh.position).setY(1.1)
        pad.visible = false
        const action: Action = { t: 'item', i }
        mesh.userData.action = action
        pad.userData.action = action
        this.counterGroup.add(mesh, pad)
      })
    }
    const shown = c ? WON(s.total(c.basket.filter((i) => i.scanned))) : ''
    if (shown !== this.till.shown) {
      this.till.shown = shown
      const g = this.till.ctx
      g.fillStyle = '#10241c'
      g.fillRect(0, 0, 256, 160)
      text(g, c ? '합계 Total' : '또와25', 128, 42, 34, '#8fd0b2', 236)
      text(g, c ? shown : '어서 오세요', 128, c ? 104 : 88, c ? 62 : 38, '#e8fff4', 236)
      if (!c) text(g, 'Welcome', 128, 128, 30, '#e8fff4', 236)
      this.till.texture.needsUpdate = true
    }
  }

  private syncHand(s: Shift) {
    const pid = s.held?.pid ?? null
    if (pid === this.handPid) return
    this.handPid = pid
    this.hand.clear()
    if (!pid) return
    const card = lambert('#c39a6b')
    const front = new THREE.MeshLambertMaterial({ map: this.boxLabel(pid) })
    this.box(0.46, 0.28, 0.32, [card, card, card, card, front, card], 0, 0, 0, this.hand)
  }
}
