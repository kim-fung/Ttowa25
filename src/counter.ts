import * as THREE from 'three'
import { Builder } from './build'
import { WON, type ProductId } from './data'
import type { Action, Effect, Shift } from './game'
import type { Materials } from './materials'
import { BRAND, canvasTexture, text } from './paint'

const TOP = 0.974
const TRAY = { x: 3.42, y: 0.994, z: 1.6 }
const PRINTER = { x: 3.85, y: 1.092, z: 3.14 }
const TILL = { x: 3.96, y: 0.87, z: 2.75 }
/** Where the customer's hands are. */
const CUSTOMER = { x: 2.86, y: 1.02, z: 1.6 }

interface Point { x: number; y: number; z: number }
interface Move { o: THREE.Object3D; from: THREE.Vector3; to: THREE.Vector3; t: number; wait: number; time: number; hop: number; spin: number; turn: number; size: [number, number]; end?: () => void }
interface Piece { pid: ProductId; v: number; o: THREE.Object3D; pad: THREE.Mesh; scanned: boolean }

/** Everything that happens on top of the counter: goods, parcels, change, receipts and bags. */
export class Counter {
  private root = new THREE.Group()
  private m: Materials
  private pack: (pid: ProductId, v: number) => THREE.Object3D
  private calm: boolean
  private who = 0
  private pieces: Piece[] = []
  private parcel: { o: THREE.Object3D; pad: THREE.Mesh; done: boolean } | null = null
  private moves: Move[] = []
  private money: THREE.Object3D[] = []
  private drawer = new THREE.Group()
  private moulds: { coin: Record<number, THREE.Object3D>; bag: THREE.Object3D }
  private paper: { g: CanvasRenderingContext2D; texture: THREE.CanvasTexture; strip: THREE.Mesh }
  private screen: { g: CanvasRenderingContext2D; texture: THREE.CanvasTexture; shown: string }

  constructor(scene: THREE.Scene, m: Materials, pack: (pid: ProductId, v: number) => THREE.Object3D, calm: boolean) {
    this.m = m
    this.pack = pack
    this.calm = calm
    scene.add(this.root)

    const canvas = (w: number, h: number) => {
      const texture = canvasTexture(w, h, () => {})
      return { g: (texture.image as HTMLCanvasElement).getContext('2d')!, texture }
    }
    this.screen = { ...canvas(384, 256), shown: '?' }
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.285), new THREE.MeshBasicMaterial({ map: this.screen.texture, toneMapped: false }))
    screen.position.set(3.737, 1.284, 2.75)
    screen.rotation.set(-0.12, Math.PI / 2, 0, 'YXZ')
    scene.add(screen)

    const slip = canvas(128, 256)
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.17).translate(0, 0.085, 0), new THREE.MeshStandardMaterial({ map: slip.texture, roughness: 0.8, envMap: m.env.inside, side: THREE.DoubleSide }))
    strip.visible = false
    this.root.add(strip)
    this.paper = { ...slip, strip }

    this.moulds = { coin: this.coins(), bag: this.bag() }
    this.buildDrawer()
    this.root.add(this.drawer)
  }

  private made(build: (b: Builder) => void): THREE.Group {
    const [g, b] = [new THREE.Group(), new Builder()]
    build(b)
    b.flush(g)
    for (const child of g.children) child.matrixAutoUpdate = true
    return g
  }

  private coins(): Record<number, THREE.Object3D> {
    const { steel, paper, notes } = this.m.inside
    const coin = (r: number, color: string) => this.made((b) => {
      b.tube(steel, color, r, r, 0.004, 0, 0.002, 0, undefined, 22)
      b.add(steel, color, new THREE.TorusGeometry(r * 0.94, 0.0014, 5, 22).rotateX(Math.PI / 2), 0, 0.0042, 0)
    })
    // Plain play-money notes, drawn from scratch
    const bill = (n: number, bg: string, ink: string) => {
      const face = notes.sign(0.16, 0.074, 260, (g, w, h) => {
        g.fillStyle = bg
        g.fillRect(0, 0, w, h)
        g.strokeStyle = ink
        g.globalAlpha = 0.5
        for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(w * 0.3, h * 0.5, 6 + i * 7, 0, 7); g.stroke() }
        g.globalAlpha = 1
        g.lineWidth = 3
        g.strokeRect(5, 5, w - 10, h - 10)
        text(g, n.toLocaleString('en-US'), w * 0.7, h * 0.42, h * 0.42, ink)
        text(g, '원', w * 0.7, h * 0.74, h * 0.24, ink)
        text(g, '25', w * 0.3, h * 0.52, h * 0.4, ink)
      }).rotateX(-Math.PI / 2)
      return this.made((b) => b.add(paper, '#fff', face, 0, 0.002, 0))
    }
    return { 100: coin(0.021, '#d5d9dd'), 500: coin(0.026, '#e6e9ec'), 1000: bill(1000, '#cfdcee', '#33588f'), 5000: bill(5000, '#f3d3bb', '#a5502a') }
  }

  private bag(): THREE.Object3D {
    const { matte } = this.m.inside
    return this.made((b) => {
      const side = (_x: number, y: number) => 0.84 + 0.16 * (y / 0.3 + 0.5)
      b.add(matte, '#fbfaf5', new THREE.CylinderGeometry(0.15, 0.125, 0.3, 22, 3, true).scale(1, 1, 0.72), 0, 0.15, 0, { shade: side })
      b.add(matte, '#e9e4d6', new THREE.CylinderGeometry(0.147, 0.122, 0.298, 22, 1, true).scale(-1, 1, 0.72), 0, 0.151, 0)
      b.add(matte, '@main', new THREE.CylinderGeometry(0.1422, 0.1372, 0.07, 22, 1, true).scale(1.006, 1, 0.728), 0, 0.17, 0)
      for (const s of [-1, 1]) b.add(matte, '#fbfaf5', new THREE.TorusGeometry(0.055, 0.008, 6, 14, Math.PI), 0, 0.3, s * 0.1)
    })
  }

  private buildDrawer() {
    const { gloss, steel, matte } = this.m.inside
    const b = new Builder()
    b.round(gloss, '#33383f', 0.03, 0.12, 0.44, 0.035, 0, 0, 0.008)
    b.box(gloss, '#22262b', 0.3, 0.012, 0.4, -0.13, -0.045, 0)
    for (const z of [-0.2, 0.2]) b.box(gloss, '#22262b', 0.3, 0.09, 0.012, -0.13, -0.005, z)
    b.tube(steel, '#c9ced3', 0.011, 0.011, 0.012, 0.052, 0.015, 0, { rz: Math.PI / 2 })
    ;['#cfdcee', '#f3d3bb', '#cfe6c9', '#f2e2a4'].forEach((c, i) => b.round(matte, c, 0.14, 0.022, 0.075, -0.2, -0.025, -0.14 + i * 0.094, 0.003))
    ;['#e6e9ec', '#d5d9dd', '#d9b36a', '#c98a5a'].forEach((c, i) => { for (let k = 0; k < 6; k++) b.tube(steel, c, 0.019, 0.019, 0.004, -0.05 + (k % 2) * 0.03, -0.036 + k * 0.004, -0.14 + i * 0.094 + (k % 3) * 0.008, undefined, 14) })
    b.flush(this.drawer)
    this.drawer.position.set(TILL.x, TILL.y, TILL.z)
  }

  /** Slides something along an arc. Pass \`size\` to grow or shrink it on the way. */
  private move(o: THREE.Object3D, to: Point, time: number, extra: Partial<Pick<Move, 'wait' | 'hop' | 'turn' | 'size' | 'end'>> = {}) {
    this.moves = this.moves.filter((x) => x.o !== o)
    this.moves.push({ o, from: o.position.clone(), to: new THREE.Vector3(to.x, to.y, to.z), t: 0, wait: 0, time: this.calm ? time * 0.5 : time, hop: 0, spin: o.rotation.y, turn: 0, size: [o.scale.x, o.scale.x], ...extra, ...(this.calm ? { hop: 0, turn: 0 } : {}) })
  }

  /** Draws the till's screen again, after its colours change. */
  repaint() { this.screen.shown = '?' }

  private step(dt: number) {
    const finished: Move[] = []
    for (const m of this.moves) {
      if ((m.wait -= dt) > 0) continue
      m.t = Math.min(1, m.t + dt / m.time)
      const k = 1 - (1 - m.t) ** 3
      m.o.position.lerpVectors(m.from, m.to, k)
      m.o.position.y += Math.sin(k * Math.PI) * m.hop
      m.o.rotation.y = m.spin + m.turn * k
      m.o.scale.setScalar(Math.max(0.001, THREE.MathUtils.lerp(m.size[0], m.size[1], k)))
      if (m.t >= 1) finished.push(m)
    }
    this.moves = this.moves.filter((m) => !finished.includes(m))
    for (const m of finished) m.end?.()
  }

  /** Everything the crosshair can land on. */
  get targets(): THREE.Object3D[] {
    return [...this.pieces, ...(this.parcel ? [this.parcel] : [])].flatMap((p) => [p.o, p.pad])
  }

  private pad(action: Action, o: THREE.Object3D, z: number) {
    o.traverse((k) => { k.userData.action = action })
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.27))
    pad.position.set(3.4, 1.1, z)
    pad.visible = false
    pad.userData.action = action
    pad.updateMatrixWorld()
    this.root.add(o, pad)
    return pad
  }

  private spot = (s: Shift, i: number, scanned: boolean): Point => ({ x: scanned ? 3.8 : 3.4, y: TOP, z: (s.atTill && s.atTill.parcel !== 'none' ? 1.45 : 0.98) + i * 0.27 })

  private clear() {
    for (const p of [...this.pieces, ...(this.parcel ? [this.parcel] : [])]) this.root.remove(p.o, p.pad)
    this.pieces = []
    this.parcel = null
  }

  reset() {
    this.clear()
    for (const m of this.moves) this.root.remove(m.o)
    for (const o of this.money) this.root.remove(o)
    this.root.add(this.paper.strip, this.drawer)
    this.paper.strip.visible = false
    this.moves = []
    this.money = []
    this.who = 0
  }

  effect(e: Effect, s: Shift) {
    if (e.name === 'scan') {
      const p = this.pieces[e.i]
      if (!p) return
      p.scanned = true
      this.move(p.o, this.spot(s, e.i, true), 0.42, { hop: 0.07, turn: p.v % 2 ? 0.7 : -0.7, wait: 0.1 })
      p.pad.position.x = 3.8
      p.pad.updateMatrixWorld()
    } else if (e.name === 'change') {
      const o = this.moulds.coin[e.n].clone()
      const paper = e.n >= 1000
      const n = this.money.length
      const at = paper
        ? { x: TRAY.x + ((n * 7) % 5 - 2) * 0.012, y: TRAY.y + n * 0.0016, z: TRAY.z - 0.07 + ((n * 3) % 4) * 0.012 }
        : { x: TRAY.x + (((n * 5) % 7) / 6 - 0.5) * 0.17, y: TRAY.y + n * 0.0016, z: TRAY.z + 0.05 + (((n * 3) % 5) / 4) * 0.09 }
      o.position.set(3.72, 1.2, 1.9)
      o.rotation.y = Math.PI / 2 + ((n * 37) % 10) * 0.05
      this.root.add(o)
      this.money.push(o)
      // A coin lands, jumps once and settles
      this.move(o, at, paper ? 0.3 : 0.24, { hop: 0.05, turn: paper ? 0.2 : 2, end: paper ? undefined : () => this.move(o, at, 0.16, { hop: 0.022, turn: 0.6 }) })
    } else if (e.name === 'undo') {
      const o = this.money.pop()
      if (o) this.move(o, { x: TILL.x, y: TILL.y, z: TILL.z }, 0.22, { hop: 0.05, size: [1, 0.3], end: () => this.root.remove(o) })
    } else if (e.name === 'reset') {
      this.sweep({ x: TILL.x, y: TILL.y, z: TILL.z }, 0.26)
    } else this.sale(e)
  }

  /** Sends all the money on the tray somewhere. */
  private sweep(to: Point, time: number, wait = 0) {
    for (const o of this.money) this.move(o, to, time, { wait, hop: 0.05, size: [1, 0.3], end: () => this.root.remove(o) })
    this.money = []
  }

  private sale(e: Extract<Effect, { name: 'sale' }>) {
    if (e.cash) this.sweep(CUSTOMER, 0.45, 0.15)
    const goods = this.pieces.map((p) => p.o)
    for (const p of this.pieces) this.root.remove(p.pad)
    this.pieces = []
    if (this.parcel) {
      const { o, pad } = this.parcel
      this.root.remove(pad)
      this.move(o, { x: 4.3, y: 0.5, z: 1.05 }, 0.5, { hop: 0.12, size: [1, 0.4], end: () => this.root.remove(o) })
      this.parcel = null
    }
    if (e.bag && goods.length) {
      const bag = this.moulds.bag.clone()
      bag.position.set(3.5, TOP, 1.62)
      bag.rotation.y = Math.PI / 2
      bag.scale.setScalar(0.01)
      this.root.add(bag)
      const last = 0.24 + goods.length * 0.11 + 0.3
      this.move(bag, { x: 3.5, y: TOP, z: 1.62 }, 0.24, { size: [0.3, 1], end: () => this.move(bag, CUSTOMER, 0.45, { wait: last - 0.24, hop: 0.12, size: [1, 0.8], end: () => this.root.remove(bag) }) })
      goods.forEach((o, i) => this.move(o, { x: 3.5, y: TOP + 0.16, z: 1.62 }, 0.32, { wait: 0.2 + i * 0.11, hop: 0.26, turn: 1.4, size: [1, 0.45], end: () => this.root.remove(o) }))
    } else goods.forEach((o, i) => this.move(o, { ...CUSTOMER, z: 1.4 + i * 0.1 }, 0.42, { wait: i * 0.06, hop: 0.08, size: [1, 0.6], end: () => this.root.remove(o) }))
    this.print(e.total)
  }

  private print(total: number) {
    const { g, texture, strip } = this.paper
    g.fillStyle = '#fdfcf7'
    g.fillRect(0, 0, 128, 256)
    text(g, '또와25', 64, 26, 32, '#1d1f24')
    g.fillStyle = '#6b6e75'
    for (let i = 0; i < 6; i++) { g.fillRect(14, 56 + i * 17, 44 + ((i * 23) % 26), 6); g.fillRect(94, 56 + i * 17, 20, 6) }
    text(g, WON(total), 64, 182, 26, '#1d1f24', { max: 108 })
    for (let i = 0; i < 26; i++) { g.fillStyle = '#1d1f24'; g.fillRect(16 + i * 3.7, 206, (i * 7) % 3 + 0.8, 30) }
    texture.needsUpdate = true
    strip.visible = true
    strip.position.set(PRINTER.x, PRINTER.y - 0.16, PRINTER.z)
    strip.rotation.set(0, Math.PI / 2, 0)
    strip.scale.setScalar(1)
    this.move(strip, PRINTER, 0.7, { end: () => this.move(strip, CUSTOMER, 0.5, { wait: 0.25, hop: 0.2, turn: 1.6, size: [1, 0.7], end: () => { strip.visible = false } }) })
  }

  sync(s: Shift, dt: number) {
    const c = s.atTill
    const same = c && c.id === this.who && this.pieces.length <= c.basket.length && this.pieces.every((p, i) => p.pid === c.basket[i].pid)
    if (!same) {
      this.clear()
      this.who = c?.id ?? 0
      if (c && c.parcel !== 'none') this.layParcel(c.parcel === 'done')
    }
    c?.basket.slice(this.pieces.length).forEach((item, k) => {
      const i = this.pieces.length
      const v = item.v ?? 0
      const o = this.pack(item.pid, v)
      o.rotation.y = -Math.PI / 2 + (i % 3 - 1) * 0.16
      o.position.set(CUSTOMER.x, 1.14, 1.5 + i * 0.06)
      const pad = this.pad({ t: 'item', i }, o, this.spot(s, i, false).z)
      this.pieces.push({ pid: item.pid, v, o, pad, scanned: item.scanned })
      this.move(o, this.spot(s, i, item.scanned), 0.36, { wait: k * 0.1, hop: 0.09, size: [0.7, 1] })
    })
    if (this.parcel && c && this.parcel.done !== (c.parcel === 'done')) { this.root.remove(this.parcel.o, this.parcel.pad); this.layParcel(c.parcel === 'done') }

    const open = s.awaitingChange ? 0.25 : 0
    this.drawer.position.x += (TILL.x + open - this.drawer.position.x) * Math.min(1, dt * 12)
    this.step(dt)
    this.drawScreen(s)
  }

  private layParcel(done: boolean) {
    const { matte } = this.m.inside
    const o = this.made((b) => {
      b.round(matte, '#bd9361', 0.34, 0.24, 0.38, 0, 0.12, 0, 0.006)
      b.box(matte, '#dcc79a', 0.345, 0.243, 0.05, 0, 0.12, 0)
      if (done) { b.box(matte, '#ffffff', 0.17, 0.002, 0.12, 0.06, 0.2425, 0.1); b.box(matte, '#2a2a2a', 0.12, 0.002, 0.03, 0.06, 0.2435, 0.12); b.box(matte, BRAND.main, 0.17, 0.002, 0.02, 0.06, 0.2435, 0.05) }
    })
    o.position.set(3.55, TOP, 1.05)
    const pad = this.pad({ t: 'parcel' }, o, 1.05)
    this.parcel = { o, pad, done }
  }

  private drawScreen(s: Shift) {
    const c = s.atTill
    const shown = !s.power ? 'off' : c ? WON(s.total(c.basket.filter((i) => i.scanned), c.parcel === 'done')) : ''
    if (shown === this.screen.shown) return
    this.screen.shown = shown
    const { g, texture } = this.screen
    g.fillStyle = s.power ? '#f4f1ea' : '#050607'
    g.fillRect(0, 0, 384, 256)
    if (s.power) {
      g.fillStyle = BRAND.main
      g.fillRect(0, 0, 384, 50)
      text(g, '또와25 POS', 16, 27, 30, '#fff', { align: 'left' })
      text(g, c ? '합계 Total' : '어서 오세요', 192, 98, 34, '#4b5262')
      text(g, c ? shown : 'Welcome', 192, 162, c ? 72 : 48, '#1b2233', { max: 350 })
      for (let i = 0; i < 4; i++) { g.fillStyle = ['#2f7d4a', '#27406e', '#f0a62a', '#b3261e'][i]; g.fillRect(16 + i * 90, 212, 82, 32) }
    }
    texture.needsUpdate = true
  }
}
