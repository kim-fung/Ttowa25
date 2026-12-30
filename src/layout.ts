import { PRODUCTS, type Fixture, type Noodle, type ProductId } from './data'

// Metres. +z is the street, -z is the storeroom, +x is the till.
export interface Rect { x0: number; x1: number; z0: number; z1: number }
export interface Spot { x: number; z: number; face: number }
export interface Point { x: number; z: number }

const rect = (x0: number, x1: number, z0: number, z1: number): Rect => ({ x0, x1, z0, z1 })

export const BOUNDS = rect(-8, 8, -8, 10)

export const COOLER = rect(-3.2, 3.2, -4.5, -3.8)
export const FRIDGE = rect(3.4, 6, -4.5, -3.8)
/** The ramyeon wall faces the aisles from the left side of the store. */
export const LIBRARY = rect(-6, -5.64, -4.42, -1.5)
export const GONDOLA_A = rect(-3.4, 1.5, -2.7, -2)
export const GONDOLA_B = rect(-3.4, 1.5, -0.95, -0.25)
export const GONDOLA_C = rect(-3.4, 1.5, 0.8, 1.5)
/** Promotional shelves on the till end of each aisle. */
export const ENDS = [GONDOLA_A, GONDOLA_B, GONDOLA_C].map((g) => rect(1.5, 1.86, g.z0 + 0.02, g.z1 - 0.02))
export const WALL_RACK = rect(5.66, 6, -2.7, -0.7)
export const CUP_TABLE = rect(-4.02, -3.44, -0.89, -0.31)
/** Just inside the door, clear of the way to and from the till. */
export const BASKETS = rect(0.82, 1.14, 3.98, 4.43)
export const WATER_STACK = rect(4.3, 5.3, 3.95, 4.5)
export const COUNTER = rect(3.2, 4, -0.4, 4.5)
export const BACKBAR = rect(5.6, 6, 0, 4)
/** Stands on the counter by the door. */
export const STEAMER = rect(3.44, 3.84, 3.87, 4.23)
export const STATION = rect(-6, -5.3, -1.4, 1.6)
export const BINS = rect(-6, -5.5, 2.1, 3.1)
export const WINDOW_BAR = rect(-5.4, -0.5, 4.05, 4.5)
export const FREEZER = rect(-0.3, 0.8, 3.8, 4.5)
/** Beside the window seats, where the giant bear goes. */
export const CORNER = rect(-6, -5.42, 3.3, 4.5)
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
  COOLER, FRIDGE, LIBRARY, GONDOLA_A, GONDOLA_B, GONDOLA_C, ...ENDS, WALL_RACK, CUP_TABLE, BASKETS, WATER_STACK,
  COUNTER, BACKBAR, STATION, BINS, WINDOW_BAR, FREEZER, CORNER, RACK, PALLET, POLE, ...TABLES,
  rect(-8, -6.2, -8, 4.6),
  rect(6.2, 8, -8, 4.6),
  rect(0.2, 6.2, -8, -4.7),
]

const FACE = { street: 0, till: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 }

/** `from` is where the first product starts, measured from the shopper's left, and `turn` is the way the shelf faces. The rest of a unit holds everyday goods. */
export const FIXTURES: Record<Fixture, { rect: Rect; widths: number[]; from: number; turn: number }> = {
  cooler: { rect: COOLER, widths: [1.6, 1.6, 1.6, 1.6], from: 0, turn: FACE.street },
  fridge: { rect: FRIDGE, widths: [0.65, 0.65, 0.65, 0.65], from: 0, turn: FACE.street },
  library: { rect: LIBRARY, widths: [1.752, 1.168], from: 0, turn: FACE.till },
  gondolaA: { rect: GONDOLA_A, widths: [1.22, 1.22], from: 2.46, turn: FACE.street },
  gondolaB: { rect: GONDOLA_B, widths: [1.225, 1.225, 1.225, 1.225], from: 0, turn: FACE.street },
  gondolaC: { rect: GONDOLA_C, widths: [1.225, 1.225, 1.225, 1.225], from: 0, turn: FACE.street },
  aisle: { rect: GONDOLA_C, widths: [1.225, 1.225, 1.225], from: 0, turn: FACE.back },
  rack: { rect: WALL_RACK, widths: [0.5, 0.5, 0.5, 0.5], from: 0, turn: FACE.left },
  steamer: { rect: STEAMER, widths: [0.36], from: 0, turn: FACE.left },
}

/** `x` and `z` mark the middle of a section's front edge, and `turn` is the way it faces. */
export interface Section { fixture: Fixture; x: number; z: number; turn: number; width: number; stand: Spot }

export const SHELVES = Object.fromEntries(
  (Object.keys(FIXTURES) as Fixture[]).flatMap((fixture) =>
    PRODUCTS.filter((p) => p.fixture === fixture).map((p, i): [string, Section] => {
      const { rect: r, widths, from, turn } = FIXTURES[fixture]
      const along = from + widths.slice(0, i).reduce((a, b) => a + b, 0) + widths[i] / 2
      const part = (x: number, z: number, stand: Spot): [string, Section] => [p.id, { fixture, x, z, turn, width: widths[i], stand }]
      // On the counter, so people stop on the shop side of it
      if (fixture === 'steamer') return part(r.x0, (r.z0 + r.z1) / 2, { x: COUNTER.x0 - 0.5, z: 3.8, face: FACE.till })
      if (turn === FACE.till) return part(r.x1, r.z1 - along, { x: r.x1 + 0.6, z: r.z1 - along, face: FACE.left })
      if (turn === FACE.left) return part(r.x0, r.z0 + along, { x: r.x0 - 0.55, z: r.z0 + along, face: FACE.till })
      if (turn === FACE.back) return part(r.x1 - along, r.z0, { x: r.x1 - along, z: r.z0 - 0.55, face: FACE.street })
      return part(r.x0 + along, r.z1, { x: Math.min(r.x0 + along, 5.4), z: r.z1 + 0.55, face: FACE.back })
    }),
  ),
) as Record<ProductId, Section>

/** Things nobody can see or reach through: shelf backs, the displays at their ends and the storeroom walls. */
export const SOLID: (Rect & { top: number })[] = [
  ...[GONDOLA_A, GONDOLA_B, GONDOLA_C].map((g) => ({ ...g, z0: (g.z0 + g.z1) / 2 - 0.02, z1: (g.z0 + g.z1) / 2 + 0.02, top: 1.54 })),
  ...ENDS.map((r) => ({ ...r, top: 1.46 })),
  ...WALLS.filter((w) => w.z1 <= -4.5).map((w) => ({ ...w, top: 3 })),
]

/** One lit box in the ramyeon library, holding one flavour. */
export interface Cubby { pid: Noodle; v: number; x: number; y: number; z: number }
export const CUBBY = { w: 0.584, h: 0.29, base: 0.13 }
export const CUBBIES: Cubby[] = (() => {
  const box = (pid: Noodle, v: number, column: number, row: number, z1: number): Cubby => ({ pid, v, x: LIBRARY.x1, y: CUBBY.base + CUBBY.h * row, z: z1 - (column + 0.5) * CUBBY.w })
  const list: Cubby[] = []
  // Stepping by five visits all twelve flavours and never puts the same one twice in a row
  let n = 0
  for (let c = 0; c < 3; c++) for (let r = 0; r < 7; r++) list.push(box('ramyeon', (n++ * 5) % 12, c, r, LIBRARY.z1))
  for (let c = 0; c < 2; c++) for (let r = 0; r < 7; r++) list.push(box('cup', (c * 2 + r) % 6, c + 3, r, LIBRARY.z1))
  return list
})()

export const QUEUE: Spot[] = [
  { x: 2.5, z: 1.6, face: FACE.till },
  { x: 2.5, z: 0.7, face: FACE.street },
  { x: 2.5, z: -0.2, face: FACE.street },
  { x: 2.5, z: -1.1, face: FACE.street },
  { x: 2.5, z: -2, face: FACE.street },
]

export const BURNERS: Spot[] = [
  { x: -4.8, z: -0.8, face: FACE.left },
  { x: -4.8, z: 1, face: FACE.left },
]
export const COOK_WAIT: Spot = { x: -4, z: 0.2, face: FACE.left }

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

/** Seats close enough for two people who came together. */
export const SEAT_PAIRS = [[0, 1], [1, 2], [3, 4], [5, 6]]
/** Where someone waits for a ramyeon suggestion: beside the library, so they never stand in front of the answer. */
export const TASTE_SPOT: Spot = { x: -4.45, z: -1.5, face: FACE.till }
/** Where someone stops to ask for directions. */
export const ASK_SPOT: Spot = { x: 1.1, z: 2.5, face: FACE.till }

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

/** Moves along whichever way is open, so walking into a shelf at an angle slides past it. Only the store itself can stop anyone. */
export function slide(p: Point, dx: number, dz: number, r: number) {
  if (!blocked(p.x + dx, p.z, r)) p.x += dx
  if (!blocked(p.x, p.z + dz, r)) p.z += dz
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

/** Somewhere to stand next to a person at `spot`: behind them if there is room, otherwise beside them. */
export function beside(spot: Spot): Spot {
  const [s, c] = [Math.sin(spot.face), Math.cos(spot.face)]
  const free = [[-s, -c], [c, -s], [-c, s], [s, c]].map(([x, z]) => ({ x: spot.x + x * 0.62, z: spot.z + z * 0.62 })).find((p) => !blocked(p.x, p.z, RADIUS + 0.02))
  const at = free ?? spot
  return { ...at, face: free ? Math.atan2(spot.x - at.x, spot.z - at.z) : spot.face }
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
