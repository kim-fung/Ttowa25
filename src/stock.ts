import * as THREE from 'three'
import { PRODUCTS, RULES, type Fixture, type Product, type ProductId, type Variant } from './data'
import { BACKBAR, FIXTURES, GONDOLA_A, GONDOLA_B, SHELVES } from './layout'
import { packModel, type PackModel } from './packs'
import { lottery } from './paint'

export const TIERS: Record<Fixture, number[]> = {
  cooler: [1.56, 1.28, 1, 0.72, 0.42],
  fridge: [1.68, 1.34, 1, 0.66, 0.32],
  gondolaA: [1.26, 0.97, 0.68, 0.39, 0.13],
  gondolaB: [1.26, 0.97, 0.68, 0.39, 0.13],
}

interface Slot { x: number; y: number; z: number; ry: number; row: number; keep: number; variant: number }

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
    e.set(lean, s.ry, 0, 'YXZ')
    at.set(s.x, s.y + (tray ? (Math.sin(model.tilt) * model.d) / 2 : 0.002), s.z)
    mesh.setMatrixAt(i, m4.compose(at, q.setFromEuler(e), one))
    mesh.setColorAt(i, colour.setScalar([1, 0.55, 0.32][s.row]))
  })
  mesh.computeBoundingSphere()
  return mesh
}

/** Rows of facings across a stretch of shelf. `dir` is which way the shopper is: +1 street side, -1 cooler side. */
function facings(model: PackModel, x0: number, width: number, front: number, tiers: number[], dir: 1 | -1, variants: number, depth: number, seed: number): Slot[] {
  const rnd = lottery(seed)
  const cols = Math.max(1, Math.round((width - 0.02) / (model.w * 1.03)))
  const rows = Math.max(1, Math.min(3, Math.round(depth / (model.d * 1.12))))
  const slots: Slot[] = []
  tiers.forEach((y, t) => {
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      slots.push({
        x: x0 + width / 2 + (c - (cols - 1) / 2) * ((width - 0.03) / cols) + (rnd() - 0.5) * 0.006,
        y, z: front - dir * (0.035 + model.d * (0.5 + r * 1.1) + rnd() * 0.008),
        ry: (dir < 0 ? Math.PI : 0) + (rnd() - 0.5) * 0.12, row: r,
        keep: (rows - r) * 10 + rnd() * 7 + t * 0.4,
        variant: Math.floor((c / cols) * variants),
      })
    }
  })
  return slots.sort((a, b) => b.keep - a.keep)
}

/** Everyday goods on the shelves the game does not sell from. */
const v = (ko: string, en: string, color: string, accent: string): Variant => ({ ko, en, color, accent })
const extra = (pack: Product['pack'], variant: Variant, art: Product['art'] = 'none'): [Product, Variant] =>
  [{ id: variant.en, name: '', ko: variant.ko, price: 0, pack, art, fixture: 'gondolaA', variants: [] }, variant]
const EXTRAS = {
  tissue: extra('carton', v('부드러운 티슈', 'Soft tissue', '#7fb6d6', '#ffffff')),
  wipes: extra('flat', v('물티슈', 'Wet wipes', '#dfeef0', '#2a7f8e')),
  paste: extra('carton', v('박하치약', 'Mint toothpaste', '#1d7a68', '#e9fff6')),
  rice: extra('cup', v('즉석밥', 'Instant rice', '#f3efe6', '#b3261e')),
  tuna: extra('can', v('참치캔', 'Tuna', '#2356a0', '#ffd75a')),
  soap: extra('flat', v('세탁세제', 'Laundry soap', '#4c57a8', '#fff06a')),
  battery: extra('flat', v('건전지', 'Batteries', '#1c1c1f', '#f0a62a')),
  pet: extra('pouch', v('멍멍간식', 'Dog treats', '#8a5a34', '#ffe7b5'), 'bread'),
  drink: extra('can', v('숙취해소', 'Hangover cure', '#c98b1e', '#2b1605')),
  vitamin: extra('carton', v('비타민C', 'Vitamin C', '#f3a51f', '#ffffff')),
  porridge: extra('cup', v('전복죽', 'Abalone porridge', '#28594e', '#f6e3b0')),
}

/** All goods on display. Sold goods are instanced per flavour and thin out as stock falls. */
export class Stock {
  models = new Map<ProductId, PackModel[]>()
  private shelves: { pid: ProductId; mesh: THREE.InstancedMesh; counts: number[] }[] = []
  private materials: THREE.MeshStandardMaterial[] = []
  private shown = {} as Record<ProductId, number>

  constructor(parent: THREE.Object3D, env: THREE.Texture) {
    PRODUCTS.forEach((p: Product, n) => {
      const pid = p.id as ProductId
      const models = p.variants.map((variant) => packModel(p, variant, env))
      this.models.set(pid, models)
      this.materials.push(...models.map((m) => m.material))
      const s = SHELVES[pid]
      const width = s.width * (s.fixture === 'cooler' ? 0.97 : 0.95)
      const depth = s.fixture.startsWith('gondola') ? 0.32 : 0.4
      const slots = facings(models[0], s.x - width / 2, width, s.front - (s.fixture === 'fridge' ? 0.1 : 0.01), TIERS[s.fixture], 1, models.length, depth, 100 + n * 7)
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
  }

  private decorate(parent: THREE.Object3D, env: THREE.Texture) {
    const models = Object.fromEntries(Object.entries(EXTRAS).map(([k, [p, variant]]) => [k, packModel(p, variant, env)])) as Record<keyof typeof EXTRAS, PackModel>
    const slots = Object.fromEntries(Object.keys(EXTRAS).map((k) => [k, [] as Slot[]])) as Record<keyof typeof EXTRAS, Slot[]>
    let seed = 900
    const run = (list: (keyof typeof EXTRAS)[], x0: number, x1: number, front: number, tiers: number[], dir: 1 | -1) => {
      const w = (x1 - x0) / list.length
      list.forEach((k, i) => slots[k].push(...facings(models[k], x0 + w * i + 0.02, w - 0.04, front, tiers, dir, 1, 0.24, seed++)))
    }
    const { gondolaA: a, gondolaB: b } = FIXTURES
    run(['rice', 'tuna', 'porridge', 'pet', 'tissue', 'soap'], a.rect.x0, a.rect.x1, GONDOLA_A.z0 + 0.01, TIERS.gondolaA, -1)
    run(['wipes', 'paste', 'battery', 'vitamin', 'tissue'], b.rect.x0, b.rect.x1, GONDOLA_B.z0 + 0.01, TIERS.gondolaB, -1)
    // Behind the till the shelves face left, so the run is laid out along z and turned.
    const back: (keyof typeof EXTRAS)[] = ['vitamin', 'drink', 'battery', 'paste']
    const w = (BACKBAR.z1 - BACKBAR.z0 - 1) / back.length
    back.forEach((k, i) => {
      for (const s of facings(models[k], 0, w - 0.05, 0, [1.42, 1.72, 2.02], 1, 1, 0.12, seed++)) {
        slots[k].push({ ...s, x: 5.76 - s.z, z: BACKBAR.z0 + 1 + w * i + s.x, ry: s.ry - Math.PI / 2 })
      }
    })
    for (const k of Object.keys(EXTRAS) as (keyof typeof EXTRAS)[]) {
      parent.add(instances(models[k], slots[k], false))
      this.materials.push(models[k].material)
    }
  }

  show(stock: Record<ProductId, number>) {
    for (const s of this.shelves) {
      if (this.shown[s.pid] === stock[s.pid]) continue
      s.mesh.count = s.counts[stock[s.pid]]
    }
    Object.assign(this.shown, stock)
  }

  setLight(level: number) { for (const m of this.materials) m.envMapIntensity = level }
  setEnvironment(env: THREE.Texture) { for (const m of this.materials) m.envMap = env }
}
