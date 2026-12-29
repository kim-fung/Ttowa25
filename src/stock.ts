import * as THREE from 'three'
import { LOCKED, PRODUCTS, RULES, type Art, type Fixture, type Pack, type Product, type ProductId, type Variant } from './data'
import { softenLamps } from './build'
import { BACKBAR, CUBBIES, CUBBY, ENDS, GONDOLA_A, GONDOLA_B, GONDOLA_C, SHELVES, WALL_RACK, type Cubby } from './layout'
import { packModel, type PackModel } from './packs'
import { lottery } from './paint'

const GONDOLA = [1.26, 0.97, 0.68, 0.39, 0.13]

export const TIERS: Record<Fixture | 'wall' | 'end', number[]> = {
  cooler: [1.56, 1.28, 1, 0.72, 0.42],
  fridge: [1.68, 1.34, 1, 0.66, 0.32],
  library: Array.from({ length: 7 }, (_, i) => CUBBY.base + CUBBY.h * i),
  gondolaA: GONDOLA,
  gondolaB: GONDOLA,
  gondolaC: GONDOLA,
  wall: [1.92, 1.64, 1.36, 1.08, 0.8, 0.5, 0.16],
  end: [1.2, 0.92, 0.64, 0.38, 0.13],
}

interface Slot { x: number; y: number; z: number; ry: number; row: number; keep: number; variant: number }
/** A stretch of shelf: the middle of its front edge, the way it faces and how long it is. */
export interface Run { x: number; z: number; turn: number; width: number }

const q = new THREE.Quaternion()
const e = new THREE.Euler()
const one = new THREE.Vector3(1, 1, 1)
const at = new THREE.Vector3()
const m4 = new THREE.Matrix4()
const colour = new THREE.Color()

function instances(model: PackModel, slots: Slot[], tray: boolean): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(model.shelf, model.material, slots.length)
  const lean = tray ? model.tilt : -model.tilt
  slots.forEach((s, i) => {
    e.set(s.row < 0 ? 0 : lean, s.ry, 0, 'YXZ')
    at.set(s.x, s.y + (tray ? (Math.sin(model.tilt) * model.d) / 2 : 0.002), s.z)
    mesh.setMatrixAt(i, m4.compose(at, q.setFromEuler(e), one))
    mesh.setColorAt(i, colour.setScalar([1, 0.62, 0.4][Math.max(0, s.row)]))
  })
  mesh.castShadow = mesh.receiveShadow = true
  mesh.computeBoundingSphere()
  return mesh
}

const place = (run: Run, across: number, back: number) => ({
  x: run.x + across * Math.cos(run.turn) - back * Math.sin(run.turn),
  z: run.z - across * Math.sin(run.turn) - back * Math.cos(run.turn),
})

/** Rows of facings, filled from the shopper's left. */
function facings(model: PackModel, run: Run, tiers: number[], variants: number, depth: number, seed: number): Slot[] {
  const rnd = lottery(seed)
  const cols = Math.max(1, Math.round((run.width - 0.02) / (model.w * 1.03)))
  const rows = Math.max(1, Math.min(3, Math.round(depth / (model.d * 1.12))))
  const slots: Slot[] = []
  tiers.forEach((y, t) => {
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      // People put things back crooked, and take the front one
      const [twist, gap] = [rnd(), rnd()]
      if (r === 0 && rows > 1 && gap < 0.05) continue
      const askew = r === 0 && twist < 0.09 ? (twist < 0.045 ? 0.55 : -0.45) : 0
      slots.push({
        ...place(run, (c - (cols - 1) / 2) * ((run.width - 0.03) / cols) + (rnd() - 0.5) * 0.008, 0.03 + model.d * (0.5 + r * 1.1) + rnd() * 0.01),
        y, ry: run.turn + askew + (rnd() - 0.5) * 0.16, row: r,
        keep: (rows - r) * 10 + rnd() * 7 + t * 0.4,
        variant: Math.floor((c / cols) * variants),
      })
    }
  })
  return slots
}

/** One flavour per cubby: the first pack faces out and the rest stand edge-on, like books. */
function shelved(model: PackModel, boxes: Cubby[], turn: number, seed: number): Slot[] {
  const rnd = lottery(seed)
  const slots: Slot[] = []
  const inner = CUBBY.w - 0.03
  for (const { x, y, z, v: variant } of boxes) {
    const run: Run = { x, z, turn, width: CUBBY.w }
    const left = -CUBBY.w / 2 + 0.015
    slots.push({ ...place(run, left + model.w / 2 + 0.004, 0.05 + model.d / 2), y, ry: run.turn, row: 0, keep: 40 + rnd() * 8, variant })
    const books = Math.floor((inner - model.w - 0.02) / (model.d * 0.66))
    for (let i = 0; i < books; i++) slots.push({
      ...place(run, left + model.w + 0.02 + model.d * (0.4 + i * 0.66), 0.045 + model.w / 2 + rnd() * 0.014),
      y, ry: run.turn + Math.PI / 2 + (rnd() - 0.5) * 0.16, row: -1, keep: (books - i) * 4 + rnd() * 3, variant,
    })
  }
  return slots
}

/** Cups stand two deep and two high, one flavour per cubby. */
function stacked(model: PackModel, boxes: Cubby[], turn: number, seed: number): Slot[] {
  const rnd = lottery(seed)
  const slots: Slot[] = []
  for (const { x, y, z, v: variant } of boxes) {
    for (let i = 0; i < 4; i++) for (let r = 0; r < 2; r++) for (let up = 0; up < 2; up++) slots.push({
      ...place({ x, z, turn, width: CUBBY.w }, (i - 1.5) * 0.138, 0.05 + model.d * (0.5 + r * 1.04)),
      y: y + up * model.h, ry: turn + (rnd() - 0.5) * 0.3, row: r, keep: (2 - up) * 20 + (2 - r) * 6 + rnd() * 5, variant,
    })
  }
  return slots
}

/** Everyday goods on the shelves the game does not sell from. */
const extra = (pack: Pack, ko: string, en: string, color: string, accent: string, art: Art = 'none'): [Product, Variant] => {
  const variant = { ko, en, color, accent }
  return [{ id: en, name: '', ko, price: 0, pack, art, fixture: 'gondolaA', variants: [] }, variant]
}
const EXTRAS = {
  tissue: extra('carton', '부드러운 티슈', 'Soft tissue', '#7fb6d6', '#ffffff'),
  wipes: extra('flat', '물티슈', 'Wet wipes', '#dfeef0', '#2a7f8e'),
  paste: extra('carton', '박하치약', 'Mint toothpaste', '#1d7a68', '#e9fff6'),
  shampoo: extra('pet', '동백샴푸', 'Camellia shampoo', '#c23a55', '#fff2f0'),
  soap: extra('flat', '세탁세제', 'Laundry soap', '#4c57a8', '#fff06a'),
  battery: extra('flat', '건전지', 'Batteries', '#1c1c1f', '#f0a62a'),
  mask: extra('flat', '마스크', 'Face masks', '#f1f4f6', '#2b67a8'),
  sleep: extra('flat', '수면양말', 'Sleep socks', '#b7a3d9', '#fff6e6'),
  socks: extra('flat', '양말', 'Socks', '#39424f', '#f3e6d0'),
  pet: extra('pouch', '멍멍간식', 'Dog treats', '#8a5a34', '#ffe7b5', 'bread'),
  rice: extra('cup', '즉석밥', 'Instant rice', '#f3efe6', '#b3261e'),
  porridge: extra('cup', '전복죽', 'Abalone porridge', '#28594e', '#f6e3b0'),
  tuna: extra('can', '참치캔', 'Tuna', '#2356a0', '#ffd75a'),
  ham: extra('can', '햄통조림', 'Canned ham', '#1f3f7a', '#ffd23f'),
  curry: extra('carton', '노란카레', 'Yellow curry', '#e9a916', '#7a2a12'),
  sauce: extra('pet', '양조간장', 'Soy sauce', '#2a1510', '#f2d9a0'),
  drink: extra('can', '숙취해소', 'Hangover cure', '#c98b1e', '#2b1605'),
  vitamin: extra('carton', '비타민C', 'Vitamin C', '#f3a51f', '#ffffff'),
  ginseng: extra('carton', '홍삼스틱', 'Red ginseng', '#7d1420', '#f3cf7a'),
  potato: extra('pouch', '감자칩', 'Potato chips', '#3f8f4a', '#fff3c2', 'chips'),
  onion: extra('pouch', '양파과자', 'Onion rings', '#e7b43a', '#7a2f10', 'corn'),
  pumpkin: extra('pouch', '단호박칩', 'Pumpkin chips', '#c96a1c', '#fff0c2', 'chips'),
  rusk: extra('pouch', '누룽지칩', 'Rice crust', '#c9924a', '#4a230c', 'corn'),
  berry: extra('pouch', '딸기젤리', 'Strawberry', '#e0425c', '#fff0ee', 'gummy'),
  mint: extra('carton', '박하사탕', 'Mint candy', '#4fb3a5', '#ffffff'),
}
type Extra = keyof typeof EXTRAS

/** All goods on display. Sold goods are instanced per flavour and thin out as stock falls. */
export class Stock {
  models = new Map<ProductId, PackModel[]>()
  /** True whenever goods have moved, so the shadows need drawing again. */
  changed = true
  private shelves: { pid: ProductId; mesh: THREE.InstancedMesh; counts: number[] }[] = []
  private materials: THREE.MeshStandardMaterial[] = []
  private shown = {} as Record<ProductId, number>
  /** Everyday goods that fill a new product's shelf until it is bought. */
  private fillers = new Map<ProductId, THREE.Object3D>()

  constructor(parent: THREE.Object3D, env: THREE.Texture) {
    PRODUCTS.forEach((p: Product, n) => {
      const pid = p.id as ProductId
      const models = p.variants.map((variant) => packModel(p, variant, env))
      this.models.set(pid, models)
      this.materials.push(...models.map((m) => m.material))
      const slots = this.slots(pid, models, 100 + n * 7).sort((a, b) => b.keep - a.keep)
      models.forEach((model, i) => {
        const mine = slots.flatMap((slot, rank) => (slot.variant === i ? [{ slot, rank }] : []))
        const mesh = instances(model, mine.map((x) => x.slot), p.pack === 'tray')
        const counts = Array.from({ length: RULES.shelfCapacity + 1 }, (_, k) => {
          const visible = Math.ceil((k / RULES.shelfCapacity) * slots.length)
          return mine.filter((x) => x.rank < visible).length
        })
        this.shelves.push({ pid, mesh, counts })
        parent.add(mesh)
      })
    })
    this.decorate(parent, env)
    softenLamps(...new Set(this.materials))
  }

  private slots(pid: ProductId, models: PackModel[], seed: number): Slot[] {
    const s = SHELVES[pid]
    if (s.fixture === 'library') return (pid === 'cup' ? stacked : shelved)(models[0], CUBBIES.filter((c) => c.pid === pid), s.turn, seed)
    const inset = s.fixture === 'fridge' ? 0.1 : 0.01
    const run = { ...s, ...place(s, 0, inset), width: s.width * (s.fixture === 'cooler' ? 0.97 : 0.96) }
    return facings(models[0], run, TIERS[s.fixture], models.length, s.fixture.startsWith('gondola') ? 0.3 : 0.4, seed)
  }

  private decorate(parent: THREE.Object3D, env: THREE.Texture) {
    const names = Object.keys(EXTRAS) as Extra[]
    const models = Object.fromEntries(names.map((k) => [k, packModel(...EXTRAS[k], env)])) as Record<Extra, PackModel>
    let seed = 900
    /** Splits one side of a unit into equal stretches of goods, named from the shopper's left. */
    const fill = (list: Extra[], run: Run, tiers: number[], depth: number) => {
      const w = run.width / list.length
      // Each stretch is its own mesh, so goods behind the player are skipped
      list.forEach((k, i) => parent.add(instances(models[k], facings(models[k], { ...run, ...place(run, (i - (list.length - 1) / 2) * w, 0.01), width: w - 0.03 }, tiers, 1, depth, seed++), false)))
    }
    const mid = (GONDOLA_A.x0 + GONDOLA_A.x1) / 2
    const long = GONDOLA_A.x1 - GONDOLA_A.x0
    fill(['shampoo', 'soap', 'mask'], { x: GONDOLA_A.x0 + 1.22, z: GONDOLA_A.z1, turn: 0, width: 2.4 }, GONDOLA, 0.3)
    fill(['tissue', 'wipes', 'paste', 'socks', 'sleep', 'battery'], { x: mid, z: GONDOLA_A.z0, turn: Math.PI, width: long }, GONDOLA, 0.24)
    fill(['curry', 'rice', 'tuna', 'porridge', 'ham', 'sauce'], { x: mid, z: GONDOLA_B.z0, turn: Math.PI, width: long }, GONDOLA, 0.24)
    LOCKED.forEach((pid, i) => {
      const [group, s] = [new THREE.Group(), SHELVES[pid]]
      const k = (['rusk', 'potato', 'berry', 'pumpkin'] as const)[i]
      group.add(instances(models[k], facings(models[k], { ...s, ...place(s, 0, 0.01), width: s.width - 0.04 }, GONDOLA, 1, 0.24, seed++), false))
      this.fillers.set(pid, group)
      parent.add(group)
    })
    fill(['mint', 'onion', 'pet', 'vitamin', 'potato'], { x: mid, z: GONDOLA_C.z0, turn: Math.PI, width: long }, GONDOLA, 0.24)
    ENDS.forEach((r, i) => fill([(['sleep', 'rusk', 'onion'] as const)[i]], { x: r.x1, z: (r.z0 + r.z1) / 2, turn: Math.PI / 2, width: 0.62 }, TIERS.end, 0.26))
    fill(['ginseng', 'vitamin', 'berry', 'pumpkin'], { x: WALL_RACK.x0, z: (WALL_RACK.z0 + WALL_RACK.z1) / 2, turn: -Math.PI / 2, width: WALL_RACK.z1 - WALL_RACK.z0 }, TIERS.wall, 0.22)
    fill(['vitamin', 'drink', 'battery', 'ginseng', 'mint', 'paste'], { x: 5.77, z: BACKBAR.z0 + 2.5, turn: -Math.PI / 2, width: 3 }, [1.42, 1.72, 2.02], 0.12)
    for (const k of names) this.materials.push(models[k].material)
  }

  show(stock: Record<ProductId, number>, onSale: (pid: ProductId) => boolean = () => true) {
    for (const [pid, filler] of this.fillers) if (filler.visible === onSale(pid)) { filler.visible = !filler.visible; this.changed = true }
    for (const s of this.shelves) {
      if (this.shown[s.pid] === stock[s.pid]) continue
      s.mesh.count = s.counts[stock[s.pid]]
      this.changed = true
    }
    Object.assign(this.shown, stock)
  }

  setLight(level: number) { for (const m of this.materials) m.envMapIntensity = level }
}
