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
/** On their own bit of floor between the ice cream and the door, clear of the way to and from the till. */
export const BASKETS = rect(0.4, 0.72, 3.98, 4.43)
export const WATER_STACK = rect(4.3, 5.3, 3.95, 4.5)
export const COUNTER = rect(3.2, 4, -0.4, 4.5)
export const BACKBAR = rect(5.6, 6, 0, 4)
/** Stands on the counter by the door. */
export const STEAMER = rect(3.44, 3.84, 3.87, 4.23)
/** The warm glass case beside it, lengthways along the counter so people see it as they come in. */
export const HOT_CASE = rect(3.21, 3.65, 3.06, 3.82)
export const CARD_READER: Point = { x: 3.6, z: 0.6 }
export const STATION = rect(-6, -5.3, -1.4, 1.6)
export const BINS = rect(-6, -5.5, 2.1, 3.1)
export const WINDOW_BAR = rect(-5.4, -1.2, 4.05, 4.5)
export const FREEZER = rect(-1.05, 0.05, 3.8, 4.5)
/** Beside the window seats, where the giant bear goes. */
export const CORNER = rect(-6, -5.42, 3.3, 4.5)
export const RACK = rect(-5.7, -0.4, -8, -7.35)
/** Width given to each box in the storeroom. */
export const CRATE = 0.66
export const CRATE_TIERS = [0.1, 0.655, 1.21, 1.765]

export const crateSpot = (i: number) => {
  // The first products sit where they are easiest to see
  const row = [2, 1, 3, 0][Math.floor(i / 8)]
  const n = i % 8
  return { x: (RACK.x0 + RACK.x1) / 2 + (n - 3.5) * CRATE, y: CRATE_TIERS[row] + 0.251, z: -7.66 }
}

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
  hot: { rect: HOT_CASE, widths: [0.38, 0.38], from: 0, turn: FACE.left },
  hotLow: { rect: HOT_CASE, widths: [0.38, 0.38], from: 0, turn: FACE.left },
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

/** The line keeps to the counter, so people can still get past it, and leaves a gap for anyone crossing to the fridges. */
export const QUEUE: Spot[] = [
  { x: 2.82, z: 1.6, face: FACE.till },
  { x: 2.82, z: 0.78, face: FACE.street },
  { x: 2.82, z: -0.04, face: FACE.street },
  { x: 2.82, z: -1.6, face: FACE.street },
  { x: 2.82, z: -2.42, face: FACE.street },
  { x: 3.6, z: -1.85, face: FACE.left },
  { x: 4.4, z: -1.85, face: FACE.left },
]
/** Where people look around while the line is full. */
export const BROWSE: Spot = { x: -2.2, z: 2.85, face: FACE.back }

export const BURNERS: Spot[] = [
  { x: -4.8, z: -0.8, face: FACE.left },
  { x: -4.8, z: 1, face: FACE.left },
]
export const COOK_WAIT: Spot = { x: -4, z: 0.2, face: FACE.left }

export const SEATS: (Spot & { outside: boolean })[] = [
  { x: -4.7, z: 3.65, face: FACE.street, outside: false },
  { x: -3.4, z: 3.65, face: FACE.street, outside: false },
  { x: -2.1, z: 3.65, face: FACE.street, outside: false },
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

/** Open floor where someone can step back to when an aisle is jammed. */
export const OPEN: Point[] = [{ x: 1.1, z: 2.6 }, { x: -2.2, z: 2.75 }, { x: -4.5, z: 2.6 }, { x: -4.6, z: -3.1 }, { x: 4.1, z: -2.6 }, { x: 1.9, z: 5.8 }]

/** How close two people can come before they would be inside each other: about the width of a head. */
export const NEAR = 0.62
/** How far apart people stand, and how wide a berth they plan to give each other. */
const APART = 0.72
const BERTH = 0.66

const CELL = 0.25
const RADIUS = 0.2
export const BRUSH = 0.16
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

/** The floor with everyone in `people` standing on it. */
function floor(people: readonly Point[]): readonly boolean[] {
  if (!people.length) return FREE
  const open = [...FREE]
  const reach = Math.ceil(BERTH / CELL)
  for (const p of people) {
    const [cx, cz] = [Math.floor((p.x - BOUNDS.x0) / CELL), Math.floor((p.z - BOUNDS.z0) / CELL)]
    for (let z = Math.max(0, cz - reach); z <= Math.min(ROWS - 1, cz + reach); z++) for (let x = Math.max(0, cx - reach); x <= Math.min(COLS - 1, cx + reach); x++) {
      const c = centre(z * COLS + x)
      if (Math.hypot(c.x - p.x, c.z - p.z) < BERTH) open[z * COLS + x] = false
    }
  }
  return open
}

function nearestFree(p: Point, open: readonly boolean[]): number {
  let best = -1
  let bestD = Infinity
  for (let i = 0; i < open.length; i++) {
    if (!open[i]) continue
    const c = centre(i)
    const d = (c.x - p.x) ** 2 + (c.z - p.z) ** 2
    if (d < bestD) { bestD = d; best = i }
  }
  return best
}

/** Whether someone can walk straight from one place to another. Brushing against a shelf on the way is fine with a smaller `r`. */
export function clear(a: Point, b: Point, people: readonly Point[] = [], r = RADIUS): boolean {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1)
  for (let i = 0; i <= steps; i++) {
    const t = steps ? i / steps : 0
    const [x, z] = [a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t]
    if (blocked(x, z, r) || people.some((p) => Math.hypot(p.x - x, p.z - z) < BERTH)) return false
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

/** Whether someone already standing close to others can walk straight to `to` without getting any closer than they may. */
function canLeave(from: Point, to: Point, people: readonly Point[]): boolean {
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.04)
  const last = people.map((p) => Math.hypot(p.x - from.x, p.z - from.z))
  for (let i = 1; i <= steps; i++) {
    const [x, z] = [from.x + ((to.x - from.x) * i) / steps, from.z + ((to.z - from.z) * i) / steps]
    for (const [k, p] of people.entries()) {
      const d = Math.hypot(p.x - x, p.z - z)
      if (d < NEAR + 0.005 && d < last[k]) return false
      last[k] = d
    }
  }
  return true
}

/** The first square to walk to: the closest one that can be reached without squeezing past anybody. */
function firstStep(from: Point, open: readonly boolean[], people: readonly Point[]): number {
  if (!people.length) return nearestFree(from, open)
  const near = people.filter((p) => Math.hypot(p.x - from.x, p.z - from.z) < 1.8)
  const [cx, cz] = [Math.floor((from.x - BOUNDS.x0) / CELL), Math.floor((from.z - BOUNDS.z0) / CELL)]
  const around: [number, number][] = []
  for (let z = Math.max(0, cz - 4); z <= Math.min(ROWS - 1, cz + 4); z++) for (let x = Math.max(0, cx - 4); x <= Math.min(COLS - 1, cx + 4); x++) {
    const i = z * COLS + x
    const c = centre(i)
    if (open[i]) around.push([Math.hypot(c.x - from.x, c.z - from.z), i])
  }
  const [, first] = around.sort((a, b) => a[0] - b[0]).find(([, i]) => clear(from, centre(i), [], BRUSH) && canLeave(from, centre(i), near)) ?? []
  return first ?? -1
}

/** The closest place to `spot` with room to stand, given where everyone else is or is heading. Null when there is none in sight. */
export function placeNear(spot: Spot, taken: readonly Point[], apart = APART): Spot | null {
  const room = (p: Point) => taken.every((o) => Math.hypot(o.x - p.x, o.z - p.z) >= apart)
  if (room(spot)) return spot
  for (const r of [0.4, 0.75, 1.1, 1.45, 1.8, 2.3]) for (let i = 0; i < 16; i++) {
    // Beside comes first, then a step back
    const a = spot.face + Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 8)
    const p = { x: spot.x + Math.sin(a) * r, z: spot.z + Math.cos(a) * r }
    if (!blocked(p.x, p.z, RADIUS + 0.02) && room(p) && clear(spot, p)) return { ...p, face: spot.face }
  }
  return null
}

/**
 * A* over a coarse grid, then straightened, keeping clear of `people`. Returns null when no route exists.
 * It goes a fair way round anyone in `busy` too, but past them if there is no other way, as they may have moved by then.
 */
export function findPath(from: Point, to: Point, people: readonly Point[] = [], busy: readonly Point[] = []): Point[] | null {
  const open = floor(people)
  const quiet = floor(busy)
  const start = firstStep(from, open, people)
  const goal = nearestFree(to, open)
  if (start < 0 || goal < 0) return null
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
      if (!open[n] || (dx && dz && (!open[cz * COLS + nx] || !open[nz * COLS + cx]))) continue
      const cost = g[cur] + (dx && dz ? Math.SQRT2 : 1) + (quiet[n] ? 0 : 6)
      if (cost < g[n]) { g[n] = cost; came[n] = cur; push(heap, [cost + h(n), n]) }
    }
  }
  if (g[goal] === Infinity) return null
  const cells: Point[] = []
  for (let i = goal; i !== -1; i = came[i]) cells.unshift(centre(i))
  const path: Point[] = []
  let anchor = from
  const all = busy.length ? [...people, ...busy] : people
  for (let i = 0; i < cells.length - 1; i++) {
    if (!clear(anchor, cells[i + 1], all)) { path.push(cells[i]); anchor = cells[i] }
  }
  path.push({ x: to.x, z: to.z })
  return path
}
