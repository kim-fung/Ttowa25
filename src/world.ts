import * as THREE from 'three'
import { Builder, boxReflections, ignoreShopLight, softenLamps } from './build'
import { stepAside, type Aside } from './aside'
import { Board } from './board'
import { Counter } from './counter'
import { FRESH, PRODUCTS, WON, isNoodle, product, type DecorId, type Fixture, type Product, type ProductId } from './data'
import { CAT_HOME, Decor } from './decor'
import type { Action, Customer, Effect, Shift } from './game'
import { Hands, type Pose } from './hands'
import { BREAKER, BURNERS, CAT, CRATES, CUBBIES, CUBBY, DOOR, DROPOFF, PUDDLES, SEATS, SHELVES, SOLID } from './layout'
import { makeMaterials, surfacesReady, type Materials } from './materials'
import type { KeepsakeId } from './extras'
import { HANDHELD, PALETTE, canvasTexture, environments, lottery, text } from './paint'
import { Cast, type Motion, type Person } from './people'
import { Stock } from './stock'
import { CRATE, buildStore, carton, cartonFace, crateSpot } from './store'
import { buildStreet, type Street, type Weather } from './street'

const TAG_ROWS = Math.ceil(PRODUCTS.length / 2)
/** How much of the shop's light is even glow. The rest comes from the ceiling and casts shadows. */
const GLOW = 0.64

/** `joy` and `wave` are how many seconds of each are left. */
interface Guest { person: Person; meal: THREE.Group; fed: string; stayed: boolean; aside: Aside; mood: number; joy: number; wave: number; greeted: boolean }

/** Sitting at a table or the window, whether or not they are eating. */
const seated = (c: Customer) => c.seat >= 0 && !c.moving && ['eating', 'asleep', 'follow'].includes(c.phase)
/** People who want something from the clerk turn towards them. */
const ASKING = ['ask', 'where', 'lost']

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

const SUNRISE = new THREE.Color('#ffc9a0')

export class World {
  scene = new THREE.Scene()

  private m: Materials
  private renderer: THREE.WebGLRenderer
  private street!: Street
  private stock!: Stock
  private cast!: Cast
  private targets: THREE.Object3D[] = []
  private guests = new Map<number, Guest>()
  private counter!: Counter
  private decor!: Decor
  private board!: Board
  private hands!: Hands
  private tags = document.createElement('canvas')
  private tagTexture = new THREE.CanvasTexture(this.tags)
  private tagKey = ''
  private expired = {} as Record<ProductId, THREE.Object3D>
  private doors: THREE.Object3D[] = []
  private spills: THREE.Object3D[] = []
  private pots: THREE.Group[] = []
  private steam: THREE.Sprite[][] = []
  private mess: THREE.Object3D[] = []
  private puddles: THREE.Object3D[] = []
  private solid: THREE.Mesh[] = []
  private crates: THREE.Object3D[] = []
  private stored: THREE.Object3D[] = []
  private waterLevel!: THREE.Mesh
  private breaker = { lever: new THREE.Group(), lamp: new THREE.MeshBasicMaterial() }
  private cat = new THREE.Group()
  private catTail!: THREE.Object3D
  private handKey = ''
  private handMaterials: THREE.MeshStandardMaterial[] = []
  private armful!: THREE.Object3D
  private newCartons = new Map<ProductId, THREE.Object3D>()
  private bowl!: THREE.Group
  private level = 1
  /** 0 through the night, then up to 1 while the sun rises over the street. */
  sunrise = 0
  private skylight = new THREE.HemisphereLight('#8fa6d8', '#3c3f49', 0.75)
  private lamps: { light: THREE.PointLight; power: number; inside: boolean }[] = []
  private ceiling: THREE.DirectionalLight[] = []
  /** Shadows still to redraw after a shelf changed, and seconds until the next one. */
  private redraw = 0
  private rest = 0
  private traffic = { x: 60, wait: 14 }
  /** Where the player was, and which way they last walked. */
  private last = { x: 0, z: 0 }
  private way = { x: 0, z: -1 }

  constructor(renderer: THREE.WebGLRenderer, private camera: THREE.PerspectiveCamera, private calm: boolean) {
    this.renderer = renderer
    // Fixtures never move, so their shadows are drawn once and again only when shelves change.
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.VSMShadowMap
    renderer.shadowMap.autoUpdate = false
    this.m = makeMaterials(renderer)
  }

  /** Builds the store a piece at a time, then photographs it once its textures arrive, so shiny surfaces reflect the real room. */
  async load(loaded: (share: number) => Promise<void>) {
    const jobs = [
      () => { this.cast = new Cast(this.m.env.inside); this.lights(); buildStore(this.scene, this.m) },
      () => { this.street = buildStreet(this.scene, this.m, this.calm) },
      () => { this.stock = new Stock(this.scene, this.m.env.inside) },
      () => { this.counter = new Counter(this.scene, this.m, (pid, v) => this.pack(pid, v), this.calm) },
      () => { this.decor = new Decor(this.scene, this.m); this.board = new Board(this.scene, this.m, (id, w, h, x, y, z) => this.target({ t: 'keepsake', id }, 0.02, h, w, x, y, z)); this.hands = new Hands(this.m.env.inside, this.calm) },
      () => { this.shelfTags(); this.frontDoors(); this.cooking(); this.tables(); this.jobs(); this.buildCat() },
    ]
    for (const [i, job] of jobs.entries()) { job(); await loaded((i + 1) / 8) }
    this.camera.add(this.hands.group)
    this.scene.add(this.camera)
    await surfacesReady
    await loaded(7 / 8)
    this.capture()
    await loaded(1)
  }

  /** Phones can throw away everything drawn on the graphics chip. Painted textures come back by themselves, but light does not. */
  restore() {
    this.castAll()
    const { env, inside, outside, glassIn, glassOut } = this.m
    environments(this.renderer, env.targets)
    inside.floor.envMap = glassIn.envMap = inside.mirror.envMap = inside.steel.envMap = env.inside
    outside.asphalt.envMap = outside.pavement.envMap = glassOut.envMap = env.outside
    for (const p of this.puddles) ((p as THREE.Mesh).material as THREE.MeshStandardMaterial).envMap = env.inside
    // Take the photographs in the same light as the first time, with nobody in them
    const level = this.level
    this.level = 1
    this.light(true, 0, 1, 1)
    for (const g of this.guests.values()) g.person.group.visible = false
    this.capture()
    this.level = level
  }

  private capture() {
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    const { inside, outside, glassIn, glassOut, storeCentre, roadCentre } = this.m
    const showing = [glassIn, glassOut]
    for (const g of showing) g.visible = false
    this.hands.group.visible = false
    this.stock.show(Object.fromEntries(PRODUCTS.map((p) => [p.id, 12])) as Record<ProductId, number>)
    this.castAll()
    const store = pmrem.fromScene(this.scene, 0, 0.05, 90, { size: 512, position: storeCentre }).texture
    const road = pmrem.fromScene(this.scene, 0, 0.05, 90, { size: 512, position: roadCentre }).texture
    for (const g of showing) g.visible = true
    this.hands.group.visible = true
    pmrem.dispose()
    // Only mirror-like surfaces use the photographs. Everything else keeps the even studio light.
    inside.floor.envMap = glassIn.envMap = inside.mirror.envMap = inside.steel.envMap = store
    outside.asphalt.envMap = outside.pavement.envMap = glassOut.envMap = road
    for (const p of this.puddles) ((p as THREE.Mesh).material as THREE.MeshStandardMaterial).envMap = store
  }

  private lights() {
    const lamp = (color: string, power: number, range: number, x: number, y: number, z: number, inside: boolean) => {
      const light = new THREE.PointLight(color, power, range, 1.6)
      light.position.set(x, y, z)
      this.scene.add(light)
      this.lamps.push({ light, power, inside })
    }
    lamp('#fff6ea', 11, 9, -2.8, 2.4, 6.1, true)
    lamp('#fff6ea', 11, 9, 3, 2.4, 6.1, true)
    lamp('#ffe0bb', 17, 14, 5.85, 5, 9.3, false)
    // Two soft sheets of light from the ceiling tubes, one for each side of the shelves
    for (const s of [-1, 1]) {
      const light = new THREE.DirectionalLight('#fffaf0', 1)
      light.position.set(s * 3.4, 7, s * 5.2)
      light.castShadow = true
      light.shadow.autoUpdate = false
      light.shadow.mapSize.setScalar(HANDHELD ? 1024 : 2048)
      light.shadow.radius = HANDHELD ? 3 : 6
      light.shadow.blurSamples = 13
      light.shadow.bias = -0.0012
      light.shadow.normalBias = 0.02
      Object.assign(light.shadow.camera, { left: -7, right: 7, top: 5.6, bottom: -5.6, near: 1, far: 17 })
      this.scene.add(light, light.target)
      this.ceiling.push(light)
    }
    this.scene.add(this.skylight)
  }

  private target(action: Action, w: number, h: number, d: number, x: number, y: number, z: number) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d))
    mesh.position.set(x, y, z)
    mesh.visible = false
    mesh.userData.action = action
    mesh.updateMatrixWorld()
    this.scene.add(mesh)
    this.targets.push(mesh)
    return mesh
  }

  /** A small movable object made with the same merging as the room. */
  private prop(parent: THREE.Object3D, x: number, y: number, z: number, build: (b: Builder) => void): THREE.Group {
    const g = new THREE.Group()
    const b = new Builder()
    build(b)
    b.flush(g)
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }

  private shelfTags() {
    this.tags.width = 1280
    this.tags.height = 128 * TAG_ROWS
    this.tagTexture.colorSpace = THREE.SRGBColorSpace
    this.tagTexture.anisotropy = 8
    const material = new THREE.MeshStandardMaterial({ map: this.tagTexture, roughness: 0.42, envMap: this.m.env.inside })
    softenLamps(material)
    this.m.inside.print.userData.tags = material
    const place: Record<Fixture, [y: number, dz: number, max: number]> = { cooler: [2.13, -0.044, 1.15], fridge: [2.14, -0.014, 0.6], library: [2.262, 0.03, 0.92], gondolaA: [1.61, -0.03, 1.02], gondolaB: [1.61, -0.03, 1.02], gondolaC: [1.61, -0.03, 1.02], aisle: [1.61, -0.03, 1.02], rack: [2.255, -0.02, 0.48], steamer: [1.5, 0.004, 0.34] }
    const b = new Builder()
    PRODUCTS.forEach((p: Product, i) => {
      const s = SHELVES[p.id as ProductId]
      const [y, dz, max] = place[p.fixture]
      const w = Math.min(s.width * 0.94, max)
      const geo = new THREE.PlaneGeometry(w, w * 0.2)
      const uv = geo.attributes.uv
      const [col, row] = [i % 2, Math.floor(i / 2)]
      for (let k = 0; k < uv.count; k++) uv.setXY(k, (col + uv.getX(k)) / 2, 1 - (row + 1 - uv.getY(k)) / TAG_ROWS)
      const [nx, nz] = [Math.sin(s.turn), Math.cos(s.turn)]
      b.add(material, '#fff', geo, s.x + nx * (dz + 0.004), y, s.z + nz * (dz + 0.004), { ry: s.turn })
      if (p.fixture === 'steamer') {
        // Filled from behind the counter and emptied from in front, so it works from both sides
        b.add(material, '#fff', geo.clone(), 3.846, y, s.z, { ry: -s.turn })
        this.target({ t: 'shelf', pid: p.id as ProductId }, 0.44, 0.6, 0.42, 3.64, 1.26, s.z)
        return
      }
      // A coloured back, so signs standing on a shelf still look finished from the next aisle
      if (y === 1.61) {
        b.box(this.m.inside.gloss, PALETTE.persimmon, w + 0.02, w * 0.2 + 0.016, 0.012, s.x + nx * (dz - 0.004), y, s.z + nz * (dz - 0.004), { ry: s.turn })
        b.box(this.m.inside.gloss, '#fff6e6', w + 0.02, 0.022, 0.013, s.x + nx * (dz - 0.0045), y - 0.05, s.z + nz * (dz - 0.0045), { ry: s.turn })
      }
      const back = s.turn === 0 && !p.fixture.startsWith('gondola') ? 0.24 : 0.16
      const shelf = this.target({ t: 'shelf', pid: p.id as ProductId }, s.width * 0.98, 2.1, back * 2, s.x - nx * (back - 0.03), 1.1, s.z - nz * (back - 0.03))
      shelf.rotation.y = s.turn
      shelf.updateMatrixWorld()
      shelf.userData.turn = s.turn
    })
    // One target per flavour, just in front of the shelf it belongs to and reaching down over its label
    for (const c of CUBBIES) this.target({ t: 'flavour', pid: c.pid, v: c.v }, 0.2, CUBBY.h - 0.01, CUBBY.w - 0.01, c.x - 0.05, c.y + CUBBY.h / 2 - 0.042, c.z)
    for (const r of SOLID) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(r.x1 - r.x0, r.top, r.z1 - r.z0))
      mesh.position.set((r.x0 + r.x1) / 2, r.top / 2, (r.z0 + r.z1) / 2)
      mesh.updateMatrixWorld()
      this.solid.push(mesh)
    }
    b.flush(this.scene)
    const map = canvasTexture(320, 96, (g, w, h) => {
      g.fillStyle = '#c0281c'
      g.fillRect(0, 0, w, h)
      text(g, '기한 지남', w / 2, h * 0.36, h * 0.44, '#fff')
      text(g, 'Past its date', w / 2, h * 0.77, h * 0.27, '#fff')
    })
    for (const pid of FRESH) {
      const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.09), new THREE.MeshBasicMaterial({ map }))
      tag.position.set(SHELVES[pid].x, 1.19, SHELVES[pid].z + 0.03)
      this.scene.add(tag)
      this.expired[pid] = tag
    }
  }

  private drawTags(s: Shift) {
    const key = [...s.promos, ...s.products.map((p) => p.id)].join()
    if (key === this.tagKey) return
    this.tagKey = key
    const g = this.tags.getContext('2d')!
    PRODUCTS.forEach((p, i) => {
      const promo = s.isPromo(p.id)
      const soon = !s.onSale(p.id)
      g.save()
      g.translate((i % 2) * 640, Math.floor(i / 2) * 128)
      g.fillStyle = promo ? PALETTE.persimmon : '#fffaf0'
      g.fillRect(0, 0, 640, 128)
      g.fillStyle = promo ? '#ffd75a' : PALETTE.persimmon
      g.fillRect(0, 118, 640, 10)
      const ink = promo ? '#fff6e6' : '#22304f'
      if (soon) {
        // Until it is bought, the space just carries the store's stripes
        for (const [y, h, c] of [[22, 40, PALETTE.persimmon], [66, 12, '#f4a259'], [84, 16, '#27406e']] as const) { g.fillStyle = c; g.fillRect(0, y, 640, h) }
        g.restore()
        return
      }
      text(g, p.ko, 22, 42, 58, ink, { align: 'left', max: 360 })
      text(g, p.name, 22, 92, 32, ink, { align: 'left', max: 360 })
      text(g, WON(p.price), 618, promo ? 92 : 60, promo ? 36 : 56, ink, { align: 'right', max: 220 })
      if (promo) text(g, '1+1', 618, 42, 68, '#ffe45c', { align: 'right' })
      g.restore()
    })
    this.tagTexture.needsUpdate = true
  }

  private frontDoors() {
    const { matte, steel, print } = this.m.inside
    for (const side of [-1, 1]) {
      const door = this.prop(this.scene, 1.9 + side * 0.4, 0, side < 0 ? 4.56 : 4.54, (b) => {
        for (const x of [-0.385, 0.385]) b.box(matte, '#3a3f46', 0.04, 2.38, 0.035, x, 1.21, 0)
        for (const y of [0.05, 2.38]) b.box(matte, '#3a3f46', 0.8, 0.08, 0.035, 0, y, 0)
        b.box(steel, '#c9ced3', 0.022, 0.7, 0.022, -side * 0.31, 1.12, 0.04)
        b.box(steel, '#c9ced3', 0.022, 0.7, 0.022, -side * 0.31, 1.12, -0.04)
        for (const z of [0.004, -0.004]) b.add(print, '#fff', this.m.inside.signs.sign(0.7, 0.09, 200, (g, w, h) => { g.fillStyle = PALETTE.persimmon; g.fillRect(0, 0, w, h); text(g, '또와25 · TTOWA25', w / 2, h * 0.54, h * 0.68, '#fff', { max: w * 0.9 }) }), 0, 1.35, z, { ry: z < 0 ? Math.PI : 0 })
      })
      this.doors.push(door)
    }
  }

  private cooking() {
    const { steel } = this.m.inside
    const soup = canvasTexture(256, 256, (g) => {
      const rnd = lottery(40)
      const c = g.createRadialGradient(110, 110, 10, 128, 128, 128)
      c.addColorStop(0, '#ef8b38'); c.addColorStop(1, '#a92c12')
      g.fillStyle = c
      g.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 120; i++) { g.strokeStyle = ['#ffdf94', '#f4c768', '#ffeab8'][i % 3]; g.lineWidth = 4.5; const r = 14 + rnd() * 46; g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, r, r * 0.6, rnd() * 3, rnd() * 3, 2.5 + rnd() * 3); g.stroke() }
      g.fillStyle = '#fffdf4'; g.beginPath(); g.ellipse(160, 110, 42, 34, 0.3, 0, 7); g.fill()
      g.fillStyle = '#f7a41e'; g.beginPath(); g.arc(164, 108, 17, 0, 7); g.fill()
      for (let i = 0; i < 26; i++) { g.strokeStyle = '#4f9a3c'; g.lineWidth = 4; g.beginPath(); g.arc(50 + rnd() * 90, 100 + rnd() * 100, 6, 0, 7); g.stroke() }
    })
    const broth = new THREE.MeshStandardMaterial({ map: soup, roughness: 0.2, envMap: this.m.env.inside })
    const makeBowl = (parent: THREE.Object3D, x: number, y: number, z: number) => {
      const g = this.prop(parent, x, y, z, (b) => b.lathe(steel, '#f0ede4', [[0, 0], [0.08, 0], [0.115, 0.066], [0.121, 0.068], [0.119, 0.072], [0.111, 0.069], [0.1, 0.05], [0, 0.05]], 0, 0, 0, 28))
      const top = new THREE.Mesh(new THREE.CircleGeometry(0.106, 24).rotateX(-Math.PI / 2), broth)
      top.position.y = 0.056
      g.add(top)
      return g
    }
    this.bowl = makeBowl(new THREE.Group(), 0, 0, 0)

    const puff = canvasTexture(64, 64, (g) => {
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
      r.addColorStop(0, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = r; g.fillRect(0, 0, 64, 64)
    })
    BURNERS.forEach(({ z }, i) => {
      const pot = makeBowl(this.scene, -5.62, 1.022, z)
      this.pots.push(pot)
      this.steam.push(Array.from({ length: 5 }, () => {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0.2 }))
        pot.add(s)
        return s
      }))
      this.spills.push(this.splash(-5.52, 1.024, z, 0.2, 60 + i, new THREE.MeshStandardMaterial({ color: '#7d2410', roughness: 0.16, envMap: this.m.env.inside, envMapIntensity: 0.6 })))
      this.target({ t: 'burner', i }, 0.8, 0.5, 0.8, -5.6, 1.15, z)
    })
    this.waterLevel = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.44, 0.07), new THREE.MeshBasicMaterial({ color: '#63bdea' }))
    this.waterLevel.position.set(-5.56, 1.26, 0.1)
    this.scene.add(this.waterLevel)
    this.target({ t: 'water' }, 0.55, 0.95, 0.62, -5.68, 1.3, 0.1)
    this.target({ t: 'card' }, 0.34, 0.36, 0.4, 3.56, 1.08, 0.55)
  }

  /** An uneven, slightly raised patch of liquid. */
  private splash(x: number, y: number, z: number, r: number, seed: number, material: THREE.Material) {
    const rnd = lottery(seed)
    const waves = Array.from({ length: 5 }, (_, i) => [i + 2, rnd() * 6.28, (0.24 * rnd()) / (i * 0.5 + 1)])
    const shape = new THREE.Shape(Array.from({ length: 56 }, (_, i) => {
      const a = (i / 56) * Math.PI * 2
      const k = r * (1 + waves.reduce((s, [n, p, amp]) => s + Math.sin(a * n + p) * amp, 0))
      return new THREE.Vector2(Math.cos(a) * k, Math.sin(a) * k * 0.86)
    }))
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape, 1).rotateX(-Math.PI / 2), material)
    mesh.position.set(x, y, z)
    this.scene.add(mesh)
    return mesh
  }

  private seatTop(i: number) {
    const s = SEATS[i]
    return s.outside ? { x: s.x + Math.sin(s.face) * 0.56, y: 0.772, z: s.z } : { x: s.x, y: 1.03, z: 4.2 }
  }

  private tables() {
    const { gloss, matte, steel, oak } = this.m.inside
    SEATS.forEach((_, i) => {
      const at = this.seatTop(i)
      this.mess.push(this.prop(this.scene, at.x, at.y, at.z, (b) => {
        b.lathe(steel, '#d8d3c6', [[0, 0], [0.08, 0], [0.115, 0.066], [0.121, 0.068], [0.111, 0.066], [0.1, 0.02], [0, 0.02]], 0, 0.004, 0, 24, { rz: 0.05 })
        b.tube(gloss, '#b8421a', 0.095, 0.09, 0.004, 0, 0.026, 0)
        b.tube(gloss, '#c92f22', 0.032, 0.032, 0.12, 0.17, 0.033, 0.06, { rz: Math.PI / 2, ry: 0.5 })
        for (const [x, z, r] of [[-0.15, -0.06, 0.5], [-0.12, 0.07, 1.4], [0.1, -0.1, 2.2]]) b.add(matte, '#fbfaf6', new THREE.IcosahedronGeometry(0.032, 0), x, 0.022, z, { ry: r, rx: r })
        b.box(oak, '#ffffff', 0.21, 0.006, 0.006, 0.02, 0.075, 0.01, { ry: 0.4 })
        b.box(oak, '#ffffff', 0.21, 0.006, 0.006, 0.03, 0.075, 0.035, { ry: 0.25 })
        b.round(gloss, '#d23a26', 0.11, 0.008, 0.09, -0.02, 0.008, 0.15, 0.003, { ry: 0.7 })
      }))
      this.target({ t: 'seat', i }, 0.65, 0.5, 0.6, at.x, at.y + 0.1, at.z)
    })
  }

  private jobs() {
    const { gloss, matte } = this.m.inside
    const water = new THREE.MeshStandardMaterial({ color: '#6b7075', roughness: 0.04, transparent: true, opacity: 0.45, envMap: this.m.env.inside })
    boxReflections(water, new THREE.Vector3(-6, 0, -4.5), new THREE.Vector3(6, 2.9, 4.55), this.m.storeCentre)
    PUDDLES.forEach((p, i) => {
      this.puddles.push(this.splash(p.x, 0.0095, p.z, 0.34, 11 + i * 3, water))
      this.target({ t: 'puddle', i }, 0.75, 0.1, 0.7, p.x, 0.05, p.z)
    })
    const crateModel = (parent: THREE.Object3D, x: number, y: number, z: number) => this.prop(parent, x, y, z, (b) => {
      b.round(gloss, '#2459a8', 0.52, 0.28, 0.4, 0, 0.14, 0, 0.015)
      b.box(matte, '#0f2342', 0.47, 0.01, 0.35, 0, 0.281, 0)
      for (let i = 0; i < 8; i++) b.box(matte, '#173c74', 0.034, 0.15, 0.004, -0.21 + i * 0.06, 0.13, 0.2)
      for (let i = 0; i < 6; i++) b.round(gloss, ['#f3e6a4', '#e9e8e4', '#c8322b', '#3d8a4e', '#f0b64a', '#2f6fb3'][i], 0.13, 0.08, 0.15, -0.15 + (i % 3) * 0.15, 0.3, -0.08 + Math.floor(i / 3) * 0.17, 0.02, { ry: i * 0.3 })
    })
    CRATES.forEach((p, i) => {
      this.crates.push(crateModel(this.scene, p.x, 0.005, p.z))
      this.stored.push(crateModel(this.scene, DROPOFF.x + (i === 2 ? 0.03 : 0), 0.125 + i * 0.285, DROPOFF.z))
      this.target({ t: 'delivery', i }, 0.6, 0.45, 0.5, p.x, 0.22, p.z)
    })
    this.target({ t: 'dropoff' }, 1, 1.3, 1, DROPOFF.x, 0.6, DROPOFF.z)
    this.armful = crateModel(new THREE.Group(), 0, -0.16, 0)
    PRODUCTS.forEach((p, i) => {
      const s = crateSpot(i)
      this.target({ t: 'crate', pid: p.id }, CRATE - 0.01, 0.55, 0.7, s.x, s.y + 0.02, s.z + 0.08)
      if ('unlock' in p) this.newCartons.set(p.id, this.prop(this.scene, 0, 0, 0, (b) => carton(b, this.m, p, s)))
    })

    const lever = this.breaker.lever
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.04), new THREE.MeshStandardMaterial({ color: '#c0281c', roughness: 0.3, envMap: this.m.env.inside }))
    handle.position.y = 0.05
    lever.add(handle)
    lever.position.set(BREAKER.x + 0.075, 1.4, BREAKER.z)
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), this.breaker.lamp)
    lamp.position.set(BREAKER.x + 0.07, 1.44, BREAKER.z + 0.11)
    this.scene.add(lever, lamp)
    this.target({ t: 'breaker' }, 0.3, 0.6, 0.55, BREAKER.x + 0.1, 1.45, BREAKER.z)
    this.target({ t: 'cat' }, 0.5, 0.5, 0.5, 0, 0, 0)
  }

  private buildCat() {
    const { matte, gloss } = this.m.inside
    const orange = '#d98a3d'
    const ball = (b: Builder, c: string, r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, o = {}) => b.add(c === '#111' || c === '#9ad04a' ? gloss : matte, c, new THREE.SphereGeometry(r, 18, 14).scale(sx, sy, sz), x, y, z, o)
    const stripes = (_x: number, y: number, z: number) => (Math.sin(y * 95 + z * 40) > 0.45 ? 0.62 : 1)
    this.scene.add(this.cat)
    this.prop(this.cat, 0, 0, 0, (b) => {
      ball(b, orange, 0.1, 0.95, 1.05, 1.15, 0, 0.1, -0.05, { shade: stripes })
      ball(b, orange, 0.085, 0.86, 1.3, 0.85, 0, 0.18, 0.03, { shade: stripes, rx: 0.2 })
      ball(b, '#f7efe2', 0.05, 0.9, 1.4, 0.7, 0, 0.17, 0.075)
      ball(b, orange, 0.068, 1.08, 0.95, 0.98, 0, 0.315, 0.06, { shade: (x: number, y: number) => (y > 0.03 && Math.sin(x * 160) > 0.3 ? 0.62 : 1) })
      ball(b, '#f7efe2', 0.03, 1.2, 0.8, 0.9, 0, 0.297, 0.112)
      ball(b, '#d9707a', 0.007, 1.3, 0.8, 1, 0, 0.308, 0.138)
      for (const s of [-1, 1]) {
        b.add(matte, orange, new THREE.ConeGeometry(0.028, 0.055, 4), s * 0.042, 0.385, 0.05, { rz: -s * 0.22, ry: 0.78 })
        b.add(matte, '#e8b0a0', new THREE.ConeGeometry(0.016, 0.036, 4), s * 0.041, 0.38, 0.06, { rz: -s * 0.22, ry: 0.78 })
        ball(b, '#9ad04a', 0.0125, 1, 1, 0.6, s * 0.027, 0.325, 0.117)
        ball(b, '#111', 0.0075, 0.6, 1.2, 0.6, s * 0.027, 0.325, 0.1225)
        ball(b, '#f7efe2', 0.026, 0.95, 0.7, 1.4, s * 0.035, 0.018, 0.1)
        b.tube(matte, orange, 0.024, 0.022, 0.13, s * 0.035, 0.08, 0.085, undefined, 12)
        ball(b, orange, 0.05, 0.75, 0.9, 1.3, s * 0.075, 0.048, -0.02, { shade: stripes })
      }
    })
    this.catTail = this.prop(this.cat, 0.03, 0.03, -0.14, (b) => {
      const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0.09, -0.005, -0.03], [0.17, -0.005, 0.03], [0.19, 0, 0.12], [0.16, 0.01, 0.18]].map(([x, y, z]) => new THREE.Vector3(x, y, z)))
      b.add(matte, orange, new THREE.TubeGeometry(curve, 24, 0.018, 10), 0, 0, 0, { shade: (x, _y, z) => (Math.sin((x + z) * 110) > 0.3 ? 0.62 : 1) })
    })
  }

  reset() {
    for (const id of [...this.guests.keys()]) this.dismiss(id)
    this.sunrise = 0
    this.counter.reset()
    this.tagKey = ''
    this.traffic = { x: 60, wait: 14 }
  }

  /** Just above someone's head, for speech bubbles. */
  headOf(c: Customer): THREE.Vector3 {
    const lift = seated(c) ? (c.phase === 'asleep' ? -0.12 : SEATS[c.seat].outside ? 0.02 : 0.19) : 0
    const g = this.guests.get(c.id)
    return new THREE.Vector3(c.x + (g?.aside.x ?? 0), (g?.person.top ?? 1.6) + lift + 0.12, c.z + (g?.aside.z ?? 0))
  }

  /** Puts out the chosen decorations and keepsakes, and dresses the store for the time of year. */
  dress(shown: readonly DecorId[], s: Shift, keepsakes: readonly KeepsakeId[]) {
    this.board.show(keepsakes)
    if (this.decor.show(shown, s.plan.season)) this.castAll()
  }

  /** Plays out something that just happened at the till. */
  effect(e: Effect, s: Shift) {
    this.counter.effect(e, s)
    if (e.name === 'scan') this.hands.play('scan')
    else if (e.name === 'change') this.hands.play('give')
  }

  /** Reaches out for whatever was just done. Scans and change have their own movements. */
  reach(action: Action) { if (action.t !== 'item') this.hands.play(action.t === 'shelf' ? 'place' : action.t === 'card' || action.t === 'flavour' ? 'give' : 'press') }

  /** Turning shadows off is the biggest saving on a slow computer. */
  setDetail(high: boolean) {
    if (this.ceiling[0].castShadow === high) return
    for (const l of this.ceiling) l.castShadow = high
    this.castAll()
  }

  private castAll() {
    for (const l of this.ceiling) l.shadow.needsUpdate = true
    this.renderer.shadowMap.needsUpdate = true
  }

  /** A shadow costs about as much as a whole frame, so shelf changes redraw one light at a time, with a rest in between. */
  private castNext(dt: number) {
    if (this.stock.changed) { this.stock.changed = false; this.redraw = this.ceiling.length }
    this.rest -= dt
    if (!this.redraw || this.rest > 0) return
    this.ceiling[--this.redraw].shadow.needsUpdate = true
    this.renderer.shadowMap.needsUpdate = true
    this.rest = this.redraw ? 0.3 : 3
  }

  sync(s: Shift, player: { x: number; z: number; walked: number }, t: number, dt: number, doing: Action | null = null) {
    this.stock.show(s.stock, (pid) => s.onSale(pid))
    this.castNext(dt)
    this.drawTags(s)
    this.light(s.power, dt)
    this.syncGuests(s, player, dt)
    this.counter.sync(s, dt)
    this.syncHand(s, player, dt, doing)
    this.decor.update(t, dt, this.level)
    this.syncTaxi(s, dt)

    const near = (p: { x: number; z: number }) => Math.hypot(p.x - 1.9, p.z - DOOR.z) < 1.7
    const open = s.power && (near(player) || s.customers.some(near)) ? 0.74 : 0
    this.doors.forEach((d, i) => {
      const x = 1.9 + (i ? 1 : -1) * (0.4 + open)
      d.position.x += (x - d.position.x) * Math.min(1, dt * 7)
    })

    s.burners.forEach((b, i) => {
      const user = s.find(b.user)
      this.pots[i].visible = !!user && !user.moving
      this.spills[i].visible = b.dirty
      this.steam[i].forEach((puff, k) => {
        const f = (t * 0.45 + k / 5) % 1
        puff.position.set(Math.sin(f * 5 + k * 2) * 0.05, 0.1 + f * 0.55, 0)
        puff.scale.setScalar(0.12 + f * 0.26)
        puff.material.opacity = 0.24 * Math.sin(f * Math.PI) * this.level
      })
    })
    this.mess.forEach((m, i) => { m.visible = !!s.seats[i]?.dirty })
    this.puddles.forEach((p, i) => { p.visible = s.puddles[i] })
    this.crates.forEach((c, i) => { c.visible = s.delivery[i] === 'here' })
    this.stored.forEach((c, i) => { c.visible = i < s.delivered })
    for (const pid of FRESH) this.expired[pid].visible = s.expired[pid] > 0
    this.scene.getObjectByName('second-table')!.visible = s.seats.length > 5
    const level = Math.max(0.02, s.water / s.waterMax)
    this.waterLevel.scale.y = level
    this.waterLevel.position.y = 1.04 + 0.22 * level

    this.breaker.lever.rotation.z = s.power ? 0 : Math.PI
    this.breaker.lamp.color.set(s.power ? '#3dff7a' : Math.sin(t * 7) > 0 ? '#ff2a1c' : '#4a0a06')
    this.cat.visible = s.cat !== 'none'
    const home = s.cat === 'friend' ? { ...CAT_HOME, y: CAT_HOME.y + (this.decor.has('catbed') ? 0.036 : 0), ry: Math.PI } : { x: CAT.x, y: 0.005, z: CAT.z, ry: 0.5 }
    this.cat.position.set(home.x, home.y, home.z)
    this.cat.rotation.y = home.ry
    this.catTail.rotation.y = Math.sin(t * 1.3) * 0.14
    this.targets.find((x) => x.userData.action.t === 'cat')!.position.set(home.x, home.y + 0.2, home.z)

    for (const [pid, box] of this.newCartons) box.visible = s.onSale(pid)
    this.street.update(dt, this.weather(s), THREE.MathUtils.smoothstep(s.time / 360, 0.86, 1), this.level, this.sunrise)
    this.skylight.intensity = 0.75 + this.sunrise * 1.5
    this.skylight.color.set('#8fa6d8').lerp(SUNRISE, this.sunrise)
  }

  private weather(s: Shift): Weather {
    const { season, rain } = s.plan
    return season === 'snow' || season === 'christmas' ? 'snow' : season === 'spring' ? 'petals' : rain ? 'rain' : 'clear'
  }

  /** Power cuts dim the whole store without changing any scene objects. */
  private light(power: boolean, dt: number, glow = GLOW, tubes = 1.85) {
    const goal = power ? 1 : 0.045
    const flicker = !power || this.level > 0.98 ? 1 : 0.55 + Math.random() * 0.45
    this.level += (goal - this.level) * Math.min(1, dt * (power ? 5 : 14))
    if (Math.abs(goal - this.level) < 0.004) this.level = goal
    const k = this.level * flicker
    const { inside, outside, glassIn } = this.m
    for (const m of [inside.matte, inside.gloss, inside.steel, inside.oak, inside.floor, inside.print, inside.paper, inside.tiles, inside.print.userData.tags, glassIn] as THREE.MeshStandardMaterial[]) m.envMapIntensity = k * glow
    inside.floor.envMapIntensity = glassIn.envMapIntensity = inside.mirror.envMapIntensity = k
    inside.steel.envMapIntensity = k * 0.9
    inside.mist.color.setScalar(0.1 + 0.9 * k)
    this.hands.setLight(k)
    for (const l of this.ceiling) l.intensity = tubes * k
    for (const m of this.handMaterials) m.envMapIntensity = 0.12 + 0.6 * k
    this.stock.setLight(k * glow)
    this.cast.setLight(0.12 + 0.88 * k)
    inside.glow.color.setScalar(k)
    inside.lit.color.setScalar(k)
    outside.own.color.setScalar(0.12 + 0.88 * k)
    for (const l of this.lamps) if (l.inside) l.light.intensity = l.power * k
  }

  /** Where something the player can use is. From the shop floor, the storeroom is found through its doorway. */
  spotOf(a: Action, from: THREE.Vector3): THREE.Vector3 | null {
    const key = JSON.stringify(a)
    // Some flavours are on the wall more than once, so this picks the closest
    const [at] = [...this.targets, ...this.counter.targets].filter((m) => JSON.stringify(m.userData.action) === key)
      .map((m) => new THREE.Vector3().setFromMatrixPosition(m.matrixWorld)).sort((p, q) => p.distanceTo(from) - q.distanceTo(from))
    if (!at) return null
    return at.z < -4.7 && from.z > -4.5 ? at.set(-4.8, 1.5, -4.6) : at
  }

  /** Shelves only answer to someone standing in front of them. */
  faces(o: THREE.Object3D, ray: THREE.Vector3): boolean {
    const { turn } = o.userData as { turn?: number }
    return turn === undefined || ray.x * Math.sin(turn) + ray.z * Math.cos(turn) < 0
  }

  /** Everything under the crosshair can change each frame, so targets are gathered on demand. */
  activeTargets(): THREE.Object3D[] {
    return [...this.solid, ...this.targets, ...this.counter.targets, ...[...this.guests.values()].filter((g) => g.person.group.visible).map((g) => g.person.hit)]
  }

  private dismiss(id: number) {
    const g = this.guests.get(id)!
    this.scene.remove(g.person.group, g.meal)
    g.person.dispose()
    this.guests.delete(id)
  }

  private motion(c: Customer, talking: boolean, g: Guest): Motion {
    const upright = !seated(c) && c.phase !== 'asleep' && c.phase !== 'lost'
    if (c.moving) return g.joy > 0 || (c.phase === 'leave' && c.mood >= 95) ? 'skip' : 'walk'
    if (upright && g.joy > 0) return 'cheer'
    if (upright && g.wave > 0) return 'wave'
    if (c.phase === 'follow' && c.seat >= 0) return c.basket.length && !c.speech ? 'sit' : 'rest'
    switch (c.phase) {
      case 'asleep': return 'sleep'
      case 'lost': return c.care ? (c.speech ? 'talk' : 'idle') : 'cry'
      case 'ask': return c.speech ? 'talk' : 'look'
      case 'eating': return c.speech ? 'rest' : 'sit'
      case 'pick': return 'take'
      case 'cooking': return 'look'
      case 'queue': case 'cook': case 'seat': return c.look % 3 === 0 ? 'phone' : c.type.id === 'office' && c.look % 3 === 1 ? 'drunk' : 'idle'
      default: return talking || c.speech ? 'talk' : 'idle'
    }
  }

  private syncGuests(s: Shift, player: { x: number; z: number }, dt: number) {
    const [mx, mz] = [player.x - this.last.x, player.z - this.last.z]
    const moved = Math.hypot(mx, mz)
    if (moved > 0.004) this.way = { x: mx / moved, z: mz / moved }
    this.last = { x: player.x, z: player.z }
    for (const id of [...this.guests.keys()]) if (!s.find(id)) this.dismiss(id)
    for (const c of s.customers) {
      let g = this.guests.get(c.id)
      if (!g) {
        const person = this.cast.make(c.model, c.look)
        person.hit.userData.action = { t: 'cust', id: c.id } satisfies Action
        g = { person, meal: new THREE.Group(), fed: '', stayed: false, aside: { x: 0, z: 0, side: 0 }, mood: c.mood, joy: 0, wave: 0, greeted: false }
        this.guests.set(c.id, g)
        this.scene.add(person.group, g.meal)
        person.group.rotation.y = c.heading
      }
      const { person, meal } = g
      const sitting = seated(c)
      g.stayed ||= sitting
      // Anyone busy with something stays where it is
      const settled = sitting || c.phase === 'asleep' || c.phase === 'lost' || s.talk?.id === c.id || (c.phase === 'cook' && !c.moving)
      stepAside(g.aside, c, player, this.way, settled ? 0 : c.moving ? 0.25 : 0.42, dt)
      const [px, pz] = [c.x + g.aside.x, c.z + g.aside.z]
      person.group.position.set(px, 0, pz)
      // Nobody wants to see the inside of a head
      person.group.visible = Math.hypot(player.x - px, player.z - pz) > (person.group.visible ? 0.38 : 0.45)
      person.carry(c.phase === 'leave' && c.served && !g.stayed && c.basket.length > 0)
      const [dx, dz] = [player.x - c.x, player.z - c.z]
      const heading = ASKING.includes(c.phase) && !c.moving && Math.hypot(dx, dz) < 2.6 ? Math.atan2(dx, dz) : c.heading
      const talking = s.talk?.id === c.id
      // Stools swivel, so whoever sits at the window can turn round to talk.
      const swivel = talking && sitting && !SEATS[c.seat].outside ? THREE.MathUtils.clamp(wrap(Math.atan2(dx, dz) - c.heading), -2, 2) * 0.85 : 0
      person.group.rotation.y += wrap(heading + swivel - person.group.rotation.y) * Math.min(1, dt * (swivel ? 4 : 9))
      // Something lovely just happened, or it is their turn at the till
      if (c.mood - g.mood >= 12) g.joy = 1.8
      else g.joy -= dt
      g.mood = c.mood
      if (c.phase === 'till' && !c.moving && !g.greeted) { g.greeted = true; g.wave = 1.5 } else g.wave -= dt
      person.play(this.motion(c, talking, g), c.moving ? c.type.speed / 1.3 : 1)
      person.feel(c.mood, !!c.speech || (talking && s.talk?.stage !== 'replies'))
      const angle = wrap(Math.atan2(dx, dz) - person.group.rotation.y)
      const attentive = c.phase !== 'asleep' && !c.moving && Math.hypot(dx, dz) < 3.2 && Math.abs(angle) < 1.7 && (c.phase === 'till' || c.phase === 'eating' || !!c.speech)
      person.update(dt, sitting ? (SEATS[c.seat]?.outside ? 0.02 : 0.19) : 0, attentive ? angle : 0, THREE.MathUtils.clamp((8.5 - c.z) / 4.5, 0.42, 1))
      meal.visible = sitting
      const plate = `${c.seat}:${c.basket.length}`
      if (sitting && g.fed !== plate) {
        g.fed = plate
        meal.clear()
        const at = this.seatTop(c.seat)
        meal.position.set(at.x, at.y, at.z)
        const facing = SEATS[c.seat].face
        const food = c.basket.filter((x, i) => c.basket.findIndex((y) => y.pid === x.pid) === i).sort((a, b) => +isNoodle(b.pid) - +isNoodle(a.pid)).slice(0, 3)
        food.forEach(({ pid, v }, i) => {
          const spread = [0, 0.2, -0.2][i]
          const holder = isNoodle(pid) ? this.bowl.clone() : this.pack(pid, v)
          holder.position.set(Math.cos(facing) * -spread, 0.002, Math.sin(facing) * spread + (i ? 0.02 : 0))
          holder.rotation.y += facing + Math.PI
          meal.add(holder)
        })
      }
    }
  }

  private pack(pid: ProductId, look = 0): THREE.Object3D {
    const models = this.stock.models.get(pid)!
    const m = models[look % models.length]
    return new THREE.Mesh(m.geometry, m.material)
  }

  /** Shows what the player is holding and what their hands are busy with. */
  private syncHand(s: Shift, player: { x: number; z: number; walked: number }, dt: number, doing: Action | null) {
    const cleaning = doing && ['seat', 'puddle', 'burner', 'dropoff'].includes(doing.t)
    const pose: Pose = s.held ? 'box' : cleaning ? 'wipe' : doing?.t === 'cat' ? 'pet' : s.atTill && Math.hypot(player.x - 4.6, player.z - 1.6) < 1.7 ? 'scanner' : 'free'
    this.hands.update(pose, dt, player.walked, Math.min(1, Math.max(0.5, this.camera.aspect)))
    const key = !s.held ? '' : s.held.kind === 'box' ? s.held.pid : 'delivery'
    if (key === this.handKey) return
    this.handKey = key
    this.hands.load.clear()
    if (!s.held) return
    if (s.held.kind === 'delivery') { this.hands.load.add(this.armful); return }
    const env = this.m.env.inside
    const card = new THREE.MeshStandardMaterial({ color: '#c39a6b', roughness: 0.85, envMap: env })
    const front = new THREE.MeshStandardMaterial({ map: canvasTexture(384, 244, cartonFace(product(s.held.pid))), roughness: 0.85, envMap: env })
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.34), [card, card, front, card, front, card])
    ignoreShopLight(card, front)
    this.handMaterials = [card, front]
    this.hands.load.add(box)
  }

  /** The taxi passes now and then, and waits outside whenever Mr. Park is in. */
  private syncTaxi(s: Shift, dt: number) {
    const parked = s.customers.some((c) => c.regular === 'park' && c.phase !== 'leave')
    const tr = this.traffic
    if (parked && tr.x < 3.2 && tr.x > -50) tr.x = 60
    const stop = parked ? 3.4 : -62
    if (tr.x <= -62) { if ((tr.wait -= dt) < 0) Object.assign(tr, { x: 62, wait: 18 + Math.random() * 20 }) }
    else tr.x = Math.max(stop, tr.x - dt * Math.min(9.5, 0.4 + Math.abs(tr.x - stop) * 1.1))
    this.street.taxi.position.set(tr.x, -0.12, 11.75)
    this.street.taxi.rotation.y = Math.PI
    // Nothing drives past in front of the sunrise or the postcard
    this.street.taxi.visible = !this.sunrise
  }
}
