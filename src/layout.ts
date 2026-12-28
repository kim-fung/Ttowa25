import { PRODUCTS, type ProductId } from './data'

// Metres. +z is the street, -z is the storeroom, +x is the till.
export interface Rect { x0: number; x1: number; z0: number; z1: number }
export interface Spot { x: number; z: number; face: number }
export interface Point { x: number; z: number }

const rect = (x0: number, x1: number, z0: number, z1: number): Rect => ({ x0, x1, z0, z1 })

export const BOUNDS = rect(-8, 8, -8, 10)

export const COOLER = rect(-3.2, 3.2, -4.5, -3.8)
export const GONDOLA = rect(-3.4, 1.8, -1.3, -0.7)
export const COUNTER = rect(3.2, 4, -0.4, 4.5)
export const BACKBAR = rect(5.6, 6, 0, 4)
export const STATION = rect(-6, -5.3, -1.4, 1.6)
export const WINDOW_BAR = rect(-5.4, -0.4, 4.05, 4.5)
export const RACK = rect(-5.9, -0.6, -8, -7.3)
export const TABLE = rect(-3.9, -3.1, 6.2, 7)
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
  COOLER, GONDOLA, COUNTER, BACKBAR, STATION, WINDOW_BAR, RACK, TABLE,
  rect(-8, -6.2, -8, 4.6),
  rect(6.2, 8, -8, 4.6),
  rect(0.2, 6.2, -8, -4.7),
]

export const SECTION_WIDTH = { cooler: 1.6, gondola: 1.3 }

const FACE = { street: 0, till: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 }

export const SHELVES = Object.fromEntries(
  (['cooler', 'gondola'] as const).flatMap((fixture) =>
    PRODUCTS.filter((p) => p.fixture === fixture).map((p, i) => {
      const base = fixture === 'cooler' ? COOLER : GONDOLA
      const w = SECTION_WIDTH[fixture]
      const x = base.x0 + w * (i + 0.5)
      return [p.id, { fixture, x, front: base.z1, stand: { x, z: base.z1 + 0.6, face: FACE.back } }]
    }),
  ),
) as Record<ProductId, { fixture: 'cooler' | 'gondola'; x: number; front: number; stand: Spot }>

export const QUEUE: Spot[] = [
  { x: 2.5, z: 1.6, face: FACE.till },
  { x: 2.5, z: 0.7, face: FACE.street },
  { x: 2.5, z: -0.2, face: FACE.street },
  { x: 1.6, z: 0.3, face: FACE.till },
  { x: 0.7, z: 0.3, face: FACE.till },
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
]
export const SEAT_WAIT: Spot = { x: -2.2, z: 1.8, face: FACE.street }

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

/** A* over a coarse grid, then straightened. Returns null when no route exists. */
export function findPath(from: Point, to: Point): Point[] | null {
  const start = nearestFree(from)
  const goal = nearestFree(to)
  const g = new Float32Array(FREE.length).fill(Infinity)
  const came = new Int32Array(FREE.length).fill(-1)
  const open = new Set([start])
  const goalC = centre(goal)
  const h = (i: number) => { const c = centre(i); return Math.hypot(c.x - goalC.x, c.z - goalC.z) / CELL }
  g[start] = 0
  while (open.size) {
    let cur = -1
    let best = Infinity
    for (const i of open) { const f = g[i] + h(i); if (f < best) { best = f; cur = i } }
    if (cur === goal) break
    open.delete(cur)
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
      if (cost < g[n]) { g[n] = cost; came[n] = cur; open.add(n) }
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
