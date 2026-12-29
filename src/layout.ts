import { PRODUCTS, type Fixture, type ProductId } from './data'

// Metres. +z is the street, -z is the storeroom, +x is the till.
export interface Rect { x0: number; x1: number; z0: number; z1: number }
export interface Spot { x: number; z: number; face: number }
export interface Point { x: number; z: number }

const rect = (x0: number, x1: number, z0: number, z1: number): Rect => ({ x0, x1, z0, z1 })

export const BOUNDS = rect(-8, 8, -8, 10)

export const COOLER = rect(-3.2, 3.2, -4.5, -3.8)
export const FRIDGE = rect(3.4, 6, -4.5, -3.8)
export const GONDOLA_A = rect(-3.4, 1.8, -1.45, -0.65)
export const GONDOLA_B = rect(-3.4, 1.2, 1.1, 1.9)
export const COUNTER = rect(3.2, 4, -0.4, 4.5)
export const BACKBAR = rect(5.6, 6, 0, 4)
export const STATION = rect(-6, -5.3, -1.4, 1.6)
export const BINS = rect(-6, -5.5, 2.1, 3.1)
export const WINDOW_BAR = rect(-5.4, -0.5, 4.05, 4.5)
export const FREEZER = rect(-0.3, 0.8, 3.8, 4.5)
export const RACK = rect(-5.7, -0.4, -8, -7.35)
export const TABLES = [rect(-3.9, -3.1, 6.2, 7), rect(-6.7, -5.9, 6.6, 7.4)]
export const PALLET = rect(5, 6, 4.75, 5.5)
export const POLE = rect(7.1, 7.4, 9.1, 9.4)
export const DOOR = { x0: 1.1, x1: 2.7, z: 4.55 }

export const WALLS: Rect[] = [
  rect(-6.2, -6, -8, 4.6),
  rect(6, 6.2, -4.7, 4.6),
  rect(-6, -5.4, -4.7, -4.5),
  rect(-4.2, 6, -4.7, -4.5),
  rect(0, 0.2, -8, -4.7),
  rect(-6, DOOR.x0, 4.5, 4.6),
  rect(DOOR.x1, 6, 4.5, 4.6),
]

export const COLLIDERS: Rect[] = [
  ...WALLS,
  COOLER, FRIDGE, GONDOLA_A, GONDOLA_B, COUNTER, BACKBAR, STATION, BINS, WINDOW_BAR, FREEZER, RACK, PALLET, POLE, ...TABLES,
  rect(-8, -6.2, -8, 4.6),
  rect(6.2, 8, -8, 4.6),
  rect(0.2, 6.2, -8, -4.7),
]

export const FIXTURES: Record<Fixture, { rect: Rect; width: number }> = {
  cooler: { rect: COOLER, width: 1.6 },
  fridge: { rect: FRIDGE, width: 0.65 },
  gondolaA: { rect: GONDOLA_A, width: 1.3 },
  gondolaB: { rect: GONDOLA_B, width: 1.15 },
}

const FACE = { street: 0, till: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 }

export const SHELVES = Object.fromEntries(
  (Object.keys(FIXTURES) as Fixture[]).flatMap((fixture) =>
    PRODUCTS.filter((p) => p.fixture === fixture).map((p, i) => {
      const { rect: base, width } = FIXTURES[fixture]
      const x = base.x0 + width * (i + 0.5)
      return [p.id, { fixture, x, width, front: base.z1, stand: { x: Math.min(x, 5.7), z: base.z1 + 0.6, face: FACE.back } }]
    }),
  ),
) as Record<ProductId, { fixture: Fixture; x: number; width: number; front: number; stand: Spot }>

export const QUEUE: Spot[] = [
  { x: 2.5, z: 1.6, face: FACE.till },
  { x: 2.5, z: 0.7, face: FACE.street },
  { x: 2.5, z: -0.2, face: FACE.street },
  { x: 1.6, z: 0.2, face: FACE.till },
  { x: 0.7, z: 0.2, face: FACE.till },
]

export const BURNERS: Spot[] = [
  { x: -4.8, z: -0.8, face: FACE.left },
  { x: -4.8, z: 1, face: FACE.left },
]
export const COOK_WAIT: Spot = { x: -3.9, z: 0.1, face: FACE.left }

export const SEATS: (Spot & { outside: boolean })[] = [
  { x: -4.6, z: 3.65, face: FACE.street, outside: false },
  { x: -3, z: 3.65, face: FACE.street, outside: false },
  { x: -1.4, z: 3.65, face: FACE.street, outside: false },
  { x: -4.45, z: 6.6, face: FACE.till, outside: true },
  { x: -2.55, z: 6.6, face: FACE.left, outside: true },
  { x: -7.25, z: 7, face: FACE.till, outside: true },
  { x: -5.35, z: 7, face: FACE.left, outside: true },
]
/** The last two seats only open with the second outdoor table. */
export const BASE_SEATS = 5
export const SEAT_WAIT: Spot = { x: -0.6, z: 2.9, face: FACE.left }

export const PUDDLES: Point[] = [{ x: 1.9, z: 3.2 }, { x: 1.55, z: 2.55 }, { x: 2.25, z: 2.7 }]
export const CRATES: Point[] = [{ x: 3.3, z: 5.25 }, { x: 3.95, z: 5.25 }, { x: 4.6, z: 5.25 }]
export const DROPOFF: Point = { x: -0.55, z: -5.6 }
export const BREAKER: Point = { x: -5.97, z: -5.5 }
export const CAT: Point = { x: 0.35, z: 5.05 }

export const STREET: Spot[] = [
  { x: 7.4, z: 8.4, face: 0 },
  { x: -7.4, z: 8.4, face: 0 },
]
export const PLAYER_START: Spot = { x: 4.8, z: 1.6, face: FACE.left }

const CELL = 0.25
const RADIUS = 0.2
const COLS = Math.round((BOUNDS.x1 - BOUNDS.x0) / CELL)
const ROWS = Math.round((BOUNDS.z1 - BOUNDS.z0) / CELL)

export function blocked(x: number, z: number, r: number): boolean {
  if (x < BOUNDS.x0 + r || x > BOUNDS.x1 - r || z < BOUNDS.z0 + r || z > BOUNDS.z1 - r) return true
  return COLLIDERS.some((c) => x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r)
}

const centre = (i: number): Point => ({
  x: BOUNDS.x0 + ((i % COLS) + 0.5) * CELL,
  z: BOUNDS.z0 + (Math.floor(i / COLS) + 0.5) * CELL,
})

const FREE = Array.from({ length: COLS * ROWS }, (_, i) => {
  const c = centre(i)
  return !blocked(c.x, c.z, RADIUS)
})

function nearestFree(p: Point): number {
  let best = -1
  let bestD = Infinity
  for (let i = 0; i < FREE.length; i++) {
    if (!FREE[i]) continue
    const c = centre(i)
    const d = (c.x - p.x) ** 2 + (c.z - p.z) ** 2
    if (d < bestD) { bestD = d; best = i }
  }
  return best
}

function clear(a: Point, b: Point): boolean {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1)
  for (let i = 0; i <= steps; i++) {
    const t = steps ? i / steps : 0
    if (blocked(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, RADIUS)) return false
  }
  return true
}

function push(heap: [number, number][], item: [number, number]) {
  let i = heap.push(item) - 1
  while (i > 0) {
    const up = (i - 1) >> 1
    if (heap[up][0] <= heap[i][0]) break
    ;[heap[up], heap[i]] = [heap[i], heap[up]]
    i = up
  }
}

function pop(heap: [number, number][]): number {
  const top = heap[0][1]
  const last = heap.pop()!
  if (heap.length) {
    heap[0] = last
    for (let i = 0; ;) {
      const l = i * 2 + 1
      let m = i
      if (l < heap.length && heap[l][0] < heap[m][0]) m = l
      if (l + 1 < heap.length && heap[l + 1][0] < heap[m][0]) m = l + 1
      if (m === i) break
      ;[heap[m], heap[i]] = [heap[i], heap[m]]
      i = m
    }
  }
  return top
}

/** A* over a coarse grid, then straightened. Returns null when no route exists. */
export function findPath(from: Point, to: Point): Point[] | null {
  const start = nearestFree(from)
  const goal = nearestFree(to)
  const g = new Float32Array(FREE.length).fill(Infinity)
  const came = new Int32Array(FREE.length).fill(-1)
  const heap: [number, number][] = [[0, start]]
  const closed = new Uint8Array(FREE.length)
  const goalC = centre(goal)
  const h = (i: number) => { const c = centre(i); return Math.hypot(c.x - goalC.x, c.z - goalC.z) / CELL }
  g[start] = 0
  while (heap.length) {
    const cur = pop(heap)
    if (cur === goal) break
    if (closed[cur]) continue
    closed[cur] = 1
    const cx = cur % COLS
    const cz = Math.floor(cur / COLS)
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue
      const nx = cx + dx
      const nz = cz + dz
      if (nx < 0 || nz < 0 || nx >= COLS || nz >= ROWS) continue
      const n = nz * COLS + nx
      if (!FREE[n] || (dx && dz && (!FREE[cz * COLS + nx] || !FREE[nz * COLS + cx]))) continue
      const cost = g[cur] + (dx && dz ? Math.SQRT2 : 1)
      if (cost < g[n]) { g[n] = cost; came[n] = cur; push(heap, [cost + h(n), n]) }
    }
  }
  if (g[goal] === Infinity) return null
  const cells: Point[] = []
  for (let i = goal; i !== -1; i = came[i]) cells.unshift(centre(i))
  const path: Point[] = []
  let anchor = from
  for (let i = 0; i < cells.length - 1; i++) {
    if (!clear(anchor, cells[i + 1])) { path.push(cells[i]); anchor = cells[i] }
  }
  path.push({ x: to.x, z: to.z })
  return path
}
