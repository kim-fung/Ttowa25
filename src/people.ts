import * as THREE from 'three'
import { Builder, ignoreShopLight } from './build'
import type { Model } from './data'
import { BRAND, canvasTexture, shade } from './paint'

export type Motion = 'walk' | 'skip' | 'wave' | 'cheer' | 'idle' | 'look' | 'sit' | 'talk' | 'drunk' | 'phone' | 'take' | 'rest' | 'sleep' | 'cry'
type Face = 'calm' | 'blink' | 'happy' | 'worried' | 'cross' | 'sleepy' | 'talk' | 'chew' | 'cry' | 'cat' | 'joy'
type Part = 'head' | 'torso' | 'armL' | 'armR' | 'legL' | 'legR' | 'sticks' | 'phone' | 'bag'
type Shapes = Record<Part, THREE.BufferGeometry>

// Metres, before each person's own scale. Clothes are cut on a taller figure and then squashed into a short, round one.
const SQUASH = { torso: [1.09, 0.84], arm: [1.16, 0.86], leg: [1.16, 0.8] } as const
const HIP = 0.5 * SQUASH.leg[1]
const NECK = 0.565 * SQUASH.torso[1]
const SHOULDER = 0.462 * SQUASH.torso[1]
const HEAD = 0.235
const R = 0.255
/** How big heads are drawn. About two and a half of them make a person. */
const BIG = 1.13
/** Shorter legs still have to reach the same stools. */
const SEAT_LIFT = 0.5 - HIP

/** Chubby cheeks: everything on a head is fuller just below the middle. */
function cheeks(g: THREE.BufferGeometry, centre: number): THREE.BufferGeometry {
  const { position: p } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const low = Math.exp(-(((p.getY(i) - centre) / R + 0.4) ** 2) / 0.2)
    p.setX(i, p.getX(i) * (1 + 0.06 * low))
    p.setZ(i, p.getZ(i) * (1 + 0.035 * low))
  }
  return g
}

/* ---------- Faces ---------- */

const FACES: Face[] = ['calm', 'blink', 'happy', 'worried', 'cross', 'sleepy', 'talk', 'chew', 'cry', 'cat', 'joy']
const FACE_ROWS = 3

/** Eyes sit low and wide apart with the rest of the face close by, the way small animals and children look. */
function drawFace(g: CanvasRenderingContext2D, face: Face, lashes: boolean) {
  const ink = '#2b1a16'
  const [EYE, WIDE] = [122, 50]
  g.lineCap = g.lineJoin = 'round'
  const line = (width: number, draw: () => void) => { g.lineWidth = width; g.beginPath(); draw(); g.stroke() }
  const dot = (color: string, x: number, y: number, rx: number, ry = rx, turn = 0) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, 7); g.fill() }
  const warm = ['happy', 'joy', 'sleepy', 'cry', 'cat'].includes(face)
  for (const s of [-1, 1]) {
    const x = 128 + s * WIDE
    const blush = g.createRadialGradient(0, 0, 3, 0, 0, 22)
    blush.addColorStop(0, `rgba(247,112,118,${warm ? 0.68 : 0.5})`)
    blush.addColorStop(0.55, `rgba(247,112,118,${warm ? 0.42 : 0.28})`)
    blush.addColorStop(1, 'rgba(247,112,118,0)')
    g.save(); g.translate(128 + s * 78, 150); g.scale(1.1, 0.72); g.fillStyle = blush; g.fillRect(-23, -23, 46, 46); g.restore()
    g.strokeStyle = ink
    if (face === 'happy' || face === 'joy') line(7.5, () => g.arc(x, 131, 17, Math.PI * 1.14, Math.PI * 1.86))
    else if (face === 'blink') line(7, () => g.arc(x, 114, 16, Math.PI * 0.16, Math.PI * 0.84))
    else if (face === 'cry') {
      line(7, () => g.arc(x, 114, 16, Math.PI * 0.16, Math.PI * 0.84))
      dot('#8fd0f5', x + s * 9, 146, 6.5, 14)
      dot('#e3f5ff', x + s * 9 - 2, 150, 2, 4)
    } else {
      const low = face === 'sleepy'
      g.save()
      if (low) { g.beginPath(); g.rect(0, EYE, 256, 60); g.clip() }
      // Dark at the top and warm brown at the bottom, like light coming through
      const iris = g.createLinearGradient(0, EYE - 23, 0, EYE + 23)
      iris.addColorStop(0, '#1e110e'); iris.addColorStop(0.5, '#33201a'); iris.addColorStop(1, '#8a5536')
      g.beginPath(); g.ellipse(x, EYE, 17.5, 22.5, 0, 0, 7); g.fillStyle = iris; g.fill()
      dot('rgba(255,214,170,.4)', x, EYE + 14, 10, 5)
      dot('#fff', x + 5.5, low ? EYE + 6 : EYE - 9, 6.8, 7.8)
      dot('#fff', x - 6.5, EYE + 8, 3.5)
      g.restore()
      if (low) line(7, () => { g.moveTo(x - 18, EYE); g.quadraticCurveTo(x, EYE + 3, x + 18, EYE) })
      g.strokeStyle = ink
      if (lashes && !low) for (const [dx, dy, ex, ey] of [[14, -14, 23, -20], [17, -6, 26, -9]]) line(4.2, () => { g.moveTo(x + s * dx, EYE + dy); g.lineTo(x + s * ex, EYE + ey) })
    }
    const [inner, outer] = face === 'worried' || face === 'cry' ? [82, 91] : face === 'cross' ? [94, 85] : warm ? [83, 84] : [87, 87]
    g.globalAlpha = 0.62
    line(5.5, () => { g.moveTo(x - s * 9, inner); g.quadraticCurveTo(x, Math.min(inner, outer) - 3, x + s * 9, outer) })
    g.globalAlpha = 1
  }
  dot('rgba(196,98,72,.5)', 128, 141, 4.6, 3.2)
  const mouth = '#8a3a34'
  g.strokeStyle = mouth
  const open = (rx: number, ry: number) => { dot(mouth, 128, 159, rx, ry); g.save(); g.beginPath(); g.ellipse(128, 159, rx, ry, 0, 0, 7); g.clip(); dot('#f08c86', 128, 159 + ry * 0.75, rx * 0.8, ry * 0.6); g.restore() }
  if (face === 'talk') open(8, 8.5)
  else if (face === 'cry') open(10, 7.5)
  else if (face === 'happy' || face === 'joy') {
    const r = face === 'joy' ? 17 : 13
    g.fillStyle = mouth; g.beginPath(); g.arc(128, 151, r, 0, Math.PI); g.closePath(); g.fill(); line(3, () => { g.arc(128, 151, r, 0, Math.PI); g.closePath() })
    g.save(); g.clip(); dot('#f08c86', 128, 151 + r * 0.95, r * 0.72, r * 0.5); g.restore()
  } else if (face === 'worried' || face === 'cross') line(5, () => g.arc(128, 164, 8.5, Math.PI * 1.18, Math.PI * 1.82))
  else if (face === 'chew') line(5, () => { g.moveTo(119, 157); g.quadraticCurveTo(123.5, 152, 128, 157); g.quadraticCurveTo(132.5, 162, 137, 157) })
  else if (face === 'sleepy') line(4.5, () => { g.moveTo(123, 157); g.lineTo(133, 157) })
  else if (face === 'cat') line(4.8, () => { g.arc(121.5, 153, 6.5, Math.PI * 0.08, Math.PI * 0.92); g.moveTo(134.5 + 6.3, 154.6); g.arc(134.5, 153, 6.5, Math.PI * 0.08, Math.PI * 0.92) })
  else line(5, () => g.arc(128, 149, 10, Math.PI * 0.2, Math.PI * 0.8))
}

/** Every expression sits in one picture, and a person changes face by swapping which part of it they show. */
function faceKit() {
  const cell = 320
  const map = canvasTexture(cell * 4, cell * FACE_ROWS * 2, (g) => {
    for (const lashes of [0, 1]) FACES.forEach((face, i) => {
      g.save()
      g.translate((i % 4) * cell, (Math.floor(i / 4) + lashes * FACE_ROWS) * cell)
      g.beginPath(); g.rect(1, 1, cell - 2, cell - 2); g.clip()
      g.scale(cell / 256, (cell / 256) * 1.2)
      drawFace(g, face, !!lashes)
      g.restore()
    })
  })
  const patches = [0, 1].map((lashes) => Object.fromEntries(FACES.map((face, i) => {
    const geo = new THREE.SphereGeometry(R * 1.004, 20, 16, Math.PI / 2 - 0.9, 1.8, Math.PI / 2 - 0.75, 1.5).scale(1.06, 0.98, 1)
    cheeks(geo, 0)
    const uv = geo.attributes.uv
    for (let k = 0; k < uv.count; k++) uv.setXY(k, ((i % 4) + uv.getX(k)) / 4, 1 - (Math.floor(i / 4) + lashes * FACE_ROWS + 1 - uv.getY(k)) / (FACE_ROWS * 2))
    return [face, geo]
  })) as unknown as Record<Face, THREE.BufferGeometry>)
  return { map, patches }
}

/* ---------- Bodies and clothes ---------- */

const BODY = [[0, -0.075], [0.12, -0.07], [0.178, -0.03], [0.196, 0.03], [0.198, 0.12], [0.188, 0.26], [0.172, 0.38], [0.145, 0.47], [0.1, 0.535], [0.06, 0.575], [0, 0.58]]
const DEPTH = 0.84

const girth = (y: number) => {
  const i = Math.max(1, BODY.findIndex(([, h]) => h >= y))
  const [[r0, h0], [r1, h1]] = [BODY[i - 1], BODY[i]]
  return r0 + (r1 - r0) * THREE.MathUtils.clamp((y - h0) / (h1 - h0 || 1), 0, 1)
}

class Tailor {
  b = new Builder()
  private cloth: THREE.Material
  constructor(cloth: THREE.Material) { this.cloth = cloth }

  ball(c: string, r: number, x: number, y: number, z: number, [sx, sy, sz] = [1, 1, 1], o = {}, detail = 14) {
    this.b.add(this.cloth, c, new THREE.SphereGeometry(r, detail, Math.round(detail * 0.7)).scale(sx, sy, sz), x, y, z, o)
  }

  box(c: string, w: number, h: number, d: number, x: number, y: number, z: number, r = 0.01, o = {}) { this.b.round(this.cloth, c, w, h, d, x, y, z, r, o) }
  geo(c: string, g: THREE.BufferGeometry, x = 0, y = 0, z = 0, o = {}) { this.b.add(this.cloth, c, g, x, y, z, o) }

  /** A layer of cloth that follows the body. `facing` is its middle (0 is the chest) and `wide` its angle. */
  layer(c: string, y0: number, y1: number, grow = 0.004, facing = 0, wide = Math.PI * 2, flare = 0) {
    const n = Math.max(2, Math.ceil((y1 - y0) / 0.05))
    const points = Array.from({ length: n + 1 }, (_, i) => {
      const y = y0 + ((y1 - y0) * i) / n
      return new THREE.Vector2(girth(Math.max(y, -0.02)) + grow + flare * (1 - i / n), y)
    })
    this.geo(c, new THREE.LatheGeometry(points, Math.max(3, Math.ceil(wide * 4.5)), facing - wide / 2, wide).scale(1, 1, DEPTH))
  }

  limb(c: string, top: number, bottom: number, length: number, from = 0) {
    this.geo(c, new THREE.LatheGeometry([[0, 0], [top * 0.72, -0.012], [top, -top * 0.7], [bottom, -length], [bottom * 0.8, -length - 0.012], [0, -length - 0.014]].reverse().map(([r, y]) => new THREE.Vector2(r, y - from)), 14))
  }

  done([wide, tall]: readonly [number, number] = [1, 1]): THREE.BufferGeometry {
    const g = new THREE.Group()
    this.b.flush(g)
    return (g.children[0] as THREE.Mesh).geometry.scale(wide, tall, wide)
  }
}

interface Style {
  skin: string[]
  hair: string[]
  /** Each list is one colour per version of the outfit. */
  top: string[]
  legs: string
  shoes: string
  sleeve?: string[]
  lashes?: boolean
  tall?: number
  /** Trousers and sleeves in the same cloth as the top. */
  matching?: boolean
  puffy?: number
  /** Trouser legs end in a hem unless there are bare ankles or a long coat. */
  hem?: boolean
  gloves?: string
  /** Quiet people nod where others would hop. */
  quiet?: boolean
  /** The regulars always smile the same way. */
  smile?: Face
  /** Wears one of the small extras now and then. */
  plain?: boolean
  /** Something carried in the left arm, and something on the feet. */
  hold?: (t: Tailor) => void
  foot?: (t: Tailor) => void
  /** Head size compared with everyone else's. */
  headSize?: number
  torso: (t: Tailor, top: string) => void
  head: (t: Tailor, hair: string, top: string) => void
}

const SKIN = ['#f3cbaa', '#efc09b', '#e3ac82', '#f8d6bb']
const DARK = ['#2a1e1a', '#3b2820', '#1f1a1c']

const shadeOf = (c: string, i: number) => shade(c, [0.08, -0.06, 0][i % 3])

/** The classic short perm. */
function perm(t: Tailor, hair: string) {
  for (let i = 0; i < 44; i++) {
    const up = 1 - (i / 44) * 1.25
    const a = i * 2.4
    const ring = Math.sqrt(Math.max(0, 1 - up * up))
    const [x, z] = [Math.sin(a) * ring, Math.cos(a) * ring]
    if (z > 0.55 && up < 0.62) continue
    t.ball(shadeOf(hair, i), 0.066, x * R * 1.07, HEAD + up * R * 1.02 + 0.012, z * R * 1.03 - 0.008, [1, 0.9, 1], {}, 9)
  }
}

/** A point on the face, by angle from the middle and from eye level. */
const on = (across: number, up: number, out = 1) => [Math.sin(across) * Math.cos(up) * R * 1.06 * out, HEAD + Math.sin(up) * R * 0.98 * out, Math.cos(across) * Math.cos(up) * R * out] as const

/** Little things some people wear, so two of a kind are rarely the same. */
const EXTRAS: ((t: Tailor, hair: string) => void)[] = [
  () => {},
  (t) => {
    for (const s of [-1, 1]) t.geo('#3a2c26', new THREE.TorusGeometry(0.06, 0.006, 7, 24), s * 0.099, HEAD - 0.027, 0.254, { ry: s * 0.36 })
    t.box('#3a2c26', 0.084, 0.008, 0.008, 0, HEAD - 0.022, 0.273, 0.003)
  },
  (t) => { for (const [x, y] of [[0.19, -0.33], [0.26, -0.39], [0.33, -0.35]]) for (const s of [-1, 1]) { const [px, py, pz] = on(s * x, y, 1.002); t.ball('#a9663f', 0.005, px, py, pz, [1, 1, 0.4], { ry: s * x }, 7) } },
  () => {},
  (t) => { const [x, y, z] = on(0.62, -0.42, 1.0); t.box('#f7e3c0', 0.062, 0.024, 0.008, x, y, z, 0.004, { ry: 0.62, rz: 0.45 }); t.box('#fff7e6', 0.02, 0.024, 0.01, x, y, z, 0.003, { ry: 0.62, rz: 0.45 }) },
  (t) => { const [x, y, z] = on(-0.42, -0.36, 1.004); t.ball('#5a3226', 0.0075, x, y, z, [1, 1, 1], {}, 7) },
]

interface Cut { front: number; side: number; back: number; grow?: number; tips?: number; count?: number; sweep?: number; part?: number }

/**
 * One smooth shell of hair. `front`, `side` and `back` say how far down it reaches, in degrees from the crown.
 * `tips` cuts points into the fringe, `sweep` lowers one side and `part` lifts the middle.
 */
function hairShell(t: Tailor, c: string, o: Cut) {
  const [around, rows] = [54, 9]
  const { grow = 1.09, tips = 0, count = 5, sweep = 0, part = 0 } = o
  const position: number[] = []
  const index: number[] = []
  const ease = THREE.MathUtils.smoothstep
  for (let i = 0; i < around; i++) {
    const a = (i / around) * Math.PI * 2 - Math.PI
    const off = Math.abs(a)
    const brow = 1 - ease(off, 0.85, 1.35)
    const down = THREE.MathUtils.lerp(o.front, THREE.MathUtils.lerp(o.side, o.back, ease(off, 1.7, 2.5)), ease(off, 0.8, 1.35))
      + brow * (tips * Math.abs(Math.cos((a * count) / 2)) + sweep * Math.sin(a * 1.2) - part * (1 - ease(off, 0, 0.6)))
    for (let k = 0; k <= rows + 1; k++) {
      const v = Math.min(1, k / rows)
      const theta = THREE.MathUtils.degToRad(down * v) + (k > rows ? 0.015 : 0)
      const lock = 1 + 0.014 * Math.cos(a * count * 2) * v * v
      const r = k > rows ? R * 0.985 : R * (1 + (grow - 1) * (1 - 0.35 * v ** 4)) * lock
      position.push(Math.sin(theta) * Math.sin(a) * r * 1.06, HEAD + Math.cos(theta) * r * (theta < 1.57 ? 1.02 : 0.98), Math.sin(theta) * Math.cos(a) * r * 1.01)
      const [here, next] = [i * (rows + 2) + k, ((i + 1) % around) * (rows + 2) + k]
      if (k <= rows) index.push(here, here + 1, next, next, here + 1, next + 1)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((position.length / 3) * 2), 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  // The points at the crown share one place, so they need one shared normal
  for (let i = 0; i < around; i++) geo.attributes.normal.setXYZ(i * (rows + 2), 0, 1, 0)
  t.geo(c, geo)
}

const STYLES: Record<Model, Style> = {
  minjae: {
    skin: [SKIN[0]], hair: ['#2a1e1a'], top: ['#7f9a78'], legs: '#4a505c', shoes: '#eeeae0',
    torso: (t, top) => {
      t.layer(top, -0.06, 0.1, 0.014)
      t.box('#6b8766', 0.17, 0.085, 0.03, 0, 0.115, 0.158, 0.014)
      t.geo('#6b8766', new THREE.TorusGeometry(0.105, 0.042, 9, 20).scale(1.08, 1, 1), 0, 0.53, -0.022, { rx: 1.3 })
      for (const s of [-1, 1]) { t.box('#f3efe4', 0.009, 0.11, 0.009, s * 0.032, 0.4, 0.15, 0.003, { rx: -0.12 }); t.layer('#34425e', 0.08, 0.5, 0.012, s * 0.72, 0.24) }
      t.box('#34425e', 0.29, 0.35, 0.15, 0, 0.29, -0.22, 0.05)
      t.box('#2a364e', 0.2, 0.15, 0.05, 0, 0.21, -0.3, 0.022)
      t.ball('#f6d24a', 0.022, 0.07, 0.31, -0.3, [1, 1, 0.5])
    },
    head: (t, hair) => {
      hairShell(t, hair, { front: 60, side: 90, back: 118, grow: 1.13, tips: 13, count: 6 })
      for (const [x, y, z, r] of [[-0.1, 0.455, 0.05, 0.085], [0.09, 0.462, 0.01, 0.09], [-0.02, 0.462, -0.09, 0.09]]) t.ball(hair, r, x, y, z, [1.25, 0.6, 1.1], {}, 14)
      for (const s of [-1, 1]) t.geo('#23262c', new THREE.TorusGeometry(0.062, 0.0068, 7, 24), s * 0.099, HEAD - 0.034, 0.254, { ry: s * 0.36 })
      t.box('#23262c', 0.084, 0.009, 0.009, 0, HEAD - 0.02, 0.273, 0.003)
    },
  },
  park: {
    skin: ['#dfa77e'], hair: ['#a9a6a2'], top: ['#f4f1e8'], legs: '#4b4237', shoes: '#2a2320', tall: 0.98, quiet: true,
    torso: (t) => {
      t.layer('#b98f4f', -0.03, 0.47, 0.014, Math.PI, Math.PI * 2 - 0.62)
      for (const s of [-1, 1]) { t.box('#a37b40', 0.085, 0.07, 0.022, s * 0.105, 0.13, 0.15, 0.01, { ry: s * 0.6 }); t.box('#f4f1e8', 0.07, 0.022, 0.05, s * 0.05, 0.545, 0.075, 0.009, { rz: s * -0.5, ry: s * 0.35 }) }
      t.layer('#2b3a55', 0.1, 0.5, 0.008, 0, 0.17)
      for (const y of [0.12, 0.22, 0.32]) t.ball('#6e5228', 0.009, 0.062, y, 0.182)
    },
    head: (t, hair) => {
      hairShell(t, hair, { front: 50, side: 88, back: 112, grow: 1.04 })
      for (const s of [-1, 1]) t.ball(hair, 0.06, s * 0.245, HEAD - 0.02, -0.01, [0.45, 1.2, 0.9])
      t.geo('#2b3a55', new THREE.LatheGeometry([[0, 0.135], [0.17, 0.125], [0.275, 0.085], [0.29, 0.05], [0.27, 0.005], [0.262, 0]].reverse().map(([r, y]) => new THREE.Vector2(r, y)), 28), 0, HEAD + 0.115, -0.015, { rx: -0.1 })
      t.geo('#1d2636', new THREE.CylinderGeometry(0.272, 0.272, 0.036, 28), 0, HEAD + 0.128, -0.013, { rx: -0.1 })
      t.geo('#161d2a', new THREE.SphereGeometry(0.19, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.02, 0.16, 0.75), 0, HEAD + 0.105, 0.2, { rx: 0.16 })
      t.ball('#f2c14a', 0.026, 0, HEAD + 0.18, 0.252, [1, 1, 0.4])
      for (const s of [-1, 1]) t.ball('#cfccc6', 0.034, s * 0.034, HEAD - 0.083, 0.247, [1.25, 0.5, 0.5], { rz: s * -0.22 }, 12)
    },
  },
  sora: {
    skin: [SKIN[0]], hair: ['#4a2d22'], top: ['#f1ece2'], sleeve: ['#8c9cc0'], legs: '#3c4358', shoes: '#22242c', lashes: true, smile: 'cat',
    torso: (t) => {
      t.layer('#8c9cc0', -0.05, 0.5, 0.013, Math.PI, Math.PI * 2 - 0.72)
      for (const s of [-1, 1]) { t.layer('#a3b2d2', 0.2, 0.5, 0.019, s * 0.46, 0.2); t.layer('#3b6fb0', 0.27, 0.5, 0.009, s * 0.17, 0.045) }
      t.box('#ffffff', 0.075, 0.095, 0.007, 0, 0.215, 0.181, 0.004)
      t.box('#e8552b', 0.075, 0.025, 0.009, 0, 0.25, 0.181, 0.003)
    },
    head: (t, hair) => {
      hairShell(t, hair, { front: 70, side: 122, back: 130, grow: 1.12, tips: 4, count: 9 })
      for (const s of [-1, 1]) t.ball(hair, 0.12, s * 0.2, HEAD - 0.12, -0.03, [0.6, 1.05, 1.15])
      t.ball(hair, 0.22, 0, HEAD - 0.09, -0.09, [1.12, 0.9, 0.85])
      t.box('#f2b632', 0.055, 0.016, 0.016, 0.215, HEAD + 0.09, 0.15, 0.007, { ry: 1, rz: 0.4 })
    },
  },
  okja: {
    skin: ['#e6b48e'], hair: ['#bdb7b1'], top: ['#7b4f74'], legs: '#5d5468', shoes: '#8a4a3c', tall: 0.9, quiet: true,
    torso: (t) => {
      // A quilted flower-print vest over a jumper
      t.layer('#c9566e', -0.05, 0.49, 0.018, Math.PI, Math.PI * 2 - 0.5)
      for (let i = 0; i < 26; i++) {
        const [a, y] = [0.4 + (i % 13) * 0.44, 0.03 + (i % 5) * 0.092 + (i > 12 ? 0.04 : 0)]
        const r = girth(y) + 0.02
        t.ball(['#ffe3c0', '#f7b7c4', '#fff6e6'][i % 3], 0.017, Math.sin(a) * r, y, Math.cos(a) * r * DEPTH, [1, 1, 1], {}, 7)
      }
      t.geo('#7b4f74', new THREE.TorusGeometry(0.092, 0.022, 8, 20).scale(1.08, 1, 1), 0, 0.525, 0.002, { rx: 1.4 })
      for (const y of [0.14, 0.25, 0.36]) t.ball('#f2dfa0', 0.012, 0, y, girth(y) * DEPTH + 0.012)
    },
    head: (t, hair) => {
      hairShell(t, hair, { front: 48, side: 100, back: 122, grow: 1.05 })
      perm(t, hair)
      for (const s of [-1, 1]) t.geo('#b98f3a', new THREE.TorusGeometry(0.058, 0.0052, 7, 22), s * 0.099, HEAD - 0.036, 0.254, { ry: s * 0.36 })
      t.box('#b98f3a', 0.09, 0.007, 0.007, 0, HEAD - 0.024, 0.273, 0.002)
    },
  },
  child: {
    skin: ['#f6d0b0'], hair: ['#2f211c'], top: ['#f4c62f'], legs: '#5b83b8', shoes: '#e8552b', lashes: true, tall: 0.64, headSize: 1.12, smile: 'cat',
    torso: (t, top) => {
      // Yellow raincoat with the hood down
      t.layer(top, -0.2, 0.52, 0.02, 0, Math.PI * 2, 0.07)
      t.layer('#e0ae1c', -0.2, -0.17, 0.024, 0, Math.PI * 2, 0.07)
      t.geo('#e0ae1c', new THREE.TorusGeometry(0.115, 0.045, 9, 20).scale(1.08, 1, 1), 0, 0.52, -0.028, { rx: 1.25 })
      for (const y of [0.08, 0.22, 0.36]) t.ball('#ffffff', 0.016, 0, y, girth(y) * DEPTH + 0.014, [1, 1, 0.5])
      t.box('#e0ae1c', 0.09, 0.07, 0.02, 0.1, 0.02, 0.185, 0.01, { ry: 0.5 })
    },
    head: (t, hair) => {
      hairShell(t, hair, { front: 63, side: 96, back: 118, grow: 1.07, tips: 5, count: 7 })
      for (const s of [-1, 1]) {
        t.ball(hair, 0.085, s * 0.2, HEAD + 0.2, -0.03, [1, 0.95, 1])
        t.geo('#e8552b', new THREE.TorusGeometry(0.05, 0.016, 8, 16), s * 0.165, HEAD + 0.165, -0.02, { rx: Math.PI / 2, rz: s * -0.7 })
      }
    },
  },
  suit: {
    skin: SKIN, hair: [...DARK, '#8d8680'], top: ['#3c4c72', '#55575f', '#4a5b52', '#7a6248'], legs: '#2c3240', shoes: '#241d1a', quiet: true, plain: true,
    torso: (t, top) => {
      t.layer('#f6f3ea', 0.2, 0.53, 0.006, 0, 0.66)
      for (const s of [-1, 1]) { t.layer(top, -0.045, 0.5, 0.013, s * (Math.PI / 2 + 0.16), Math.PI - 0.4); t.box('#f6f3ea', 0.075, 0.024, 0.05, s * 0.052, 0.55, 0.07, 0.009, { rz: s * -0.5, ry: s * 0.35 }) }
      t.layer(top, -0.045, 0.2, 0.012, 0, 0.8)
      const tie = top === '#3c4c72' ? '#c8432f' : top === '#55575f' ? '#e0a63a' : top === '#7a6248' ? '#3f6f7a' : '#7c3f5e'
      t.box(tie, 0.044, 0.04, 0.028, 0.006, 0.468, 0.142, 0.014)
      t.box(tie, 0.056, 0.23, 0.014, 0.012, 0.345, 0.17, 0.006, { rz: 0.05, rx: -0.1 })
      for (const y of [0.06, 0.14]) t.ball('#1c1f28', 0.011, 0, y, 0.182)
    },
    head: (t, hair) => {
      hairShell(t, hair, { front: 52, side: 84, back: 114, grow: 1.08, sweep: 11, tips: 4, count: 4 })
      t.ball(hair, 0.13, 0.035, HEAD + 0.2, 0.085, [1.35, 0.55, 0.95], { rz: -0.16 })
    },
  },
  blazer: {
    skin: SKIN, hair: ['#3b2820', '#2a1e1a', '#6b4028'], top: ['#fbf6ec', '#33363f', '#f3d9d2', '#f6efdf'], sleeve: ['#d9b98c', '#e8a08e', '#7f8fa3', '#9c6b72'], legs: '#3a3f4c', shoes: '#5a3a2c', lashes: true, plain: true,
    torso: (t, top) => {
      const coat = top === '#fbf6ec' ? '#d9b98c' : top === '#33363f' ? '#e8a08e' : top === '#f6efdf' ? '#9c6b72' : '#7f8fa3'
      t.layer(coat, -0.14, 0.5, 0.016, Math.PI, Math.PI * 2 - 0.62, 0.03)
      for (const s of [-1, 1]) t.layer(coat, 0.24, 0.51, 0.026, s * 0.44, 0.24)
      for (const s of [-1, 1]) t.box(coat, 0.075, 0.016, 0.02, s * 0.115, 0.11, 0.16, 0.006, { ry: s * 0.62 })
    },
    head: (t, hair) => {
      hairShell(t, hair, { front: 66, side: 92, back: 112, grow: 1.07, part: 22 })
      t.ball(hair, 0.1, 0, HEAD + 0.27, -0.1, [1, 0.92, 1])
      t.geo('#e8552b', new THREE.TorusGeometry(0.058, 0.019, 8, 18), 0, HEAD + 0.205, -0.075, { rx: Math.PI / 2 - 0.4 })
      for (const s of [-1, 1]) t.ball('#f6e3b0', 0.015, s * 0.265, HEAD - 0.085, 0.03)
    },
  },
  dress: {
    skin: SKIN, hair: ['#57342a', '#2a1e1a', '#8a4e30'], top: ['#e5a23c', '#7ba6a0', '#d9727a', '#8f86c4'], legs: '#f3e9dc', shoes: '#7a4630', lashes: true, tall: 0.97, hem: false, plain: true,
    torso: (t, top) => {
      t.layer(top, -0.24, 0.16, 0.012, 0, Math.PI * 2, 0.11)
      t.layer('#fff6e6', 0.16, 0.2, 0.012)
      t.geo('#fff6e6', new THREE.TorusGeometry(0.095, 0.022, 8, 22).scale(1.1, 1, 1), 0, 0.525, 0.004, { rx: 1.42 })
      for (const y of [0.27, 0.36]) t.ball('#fff6e6', 0.012, 0, y, girth(y) * DEPTH + 0.002)
    },
    head: (t, hair) => {
      hairShell(t, hair, { front: 64, side: 124, back: 134, grow: 1.1, sweep: -7, tips: 6, count: 5 })
      t.ball(hair, 0.24, 0, HEAD - 0.12, -0.115, [1.05, 1.3, 0.68])
      for (const s of [-1, 1]) t.ball(hair, 0.1, s * 0.195, HEAD - 0.18, -0.02, [0.6, 1.5, 0.9])
      t.geo('#fff6e6', new THREE.TorusGeometry(R * 1.09, 0.014, 7, 30, Math.PI), 0, HEAD + 0.03, 0.0, { rx: -0.28 })
    },
  },
  knit: {
    skin: SKIN, hair: DARK, top: ['#c9563c', '#5b86a8', '#e9d9b8', '#6f9a63'], legs: '#5b6472', shoes: '#efe9dc', puffy: 1.22, plain: true,
    torso: (t, top) => {
      // A padded winter jacket, stitched into soft rings
      for (let i = 0; i < 6; i++) t.geo(top, new THREE.TorusGeometry(girth(0.02 + i * 0.085) - 0.016, 0.05, 9, 28).scale(1, DEPTH, 1), 0, -0.005 + i * 0.085, 0, { rx: Math.PI / 2 })
      t.box('#f3efe4', 0.013, 0.46, 0.012, 0, 0.2, 0.192, 0.004)
      t.geo('#fbf4e2', new THREE.TorusGeometry(0.11, 0.05, 9, 22).scale(1.06, 1, 1), 0, 0.525, -0.004, { rx: 1.4 })
    },
    head: (t, hair, top) => {
      hairShell(t, hair, { front: 66, side: 106, back: 118, grow: 1.05, tips: 8, count: 6 })
      for (const s of [-1, 1]) t.ball(hair, 0.085, s * 0.232, HEAD - 0.03, 0.005, [0.5, 1.25, 1])
      const hat = top === '#e9d9b8' ? '#a8503f' : '#f0e3c6'
      t.geo(hat, new THREE.SphereGeometry(R * 1.09, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.45).scale(1.05, 0.99, 1.02), 0, HEAD + 0.055, -0.02, { rx: -0.26 })
      t.geo(hat, new THREE.TorusGeometry(R * 1.075, 0.027, 9, 30).scale(1.05, 1.02, 1.5), 0, HEAD + 0.085, -0.025, { rx: Math.PI / 2 - 0.26 })
      t.ball('#ffffff', 0.062, 0, HEAD + 0.332, -0.095)
    },
  },
  tee: {
    skin: SKIN, hair: ['#2a1e1a', '#6a432a', '#2b2b33'], top: ['#2d4470', '#8a2f38', '#2f6148', '#4a3a68'], sleeve: ['#f4ecd8'], legs: '#56657e', shoes: '#f4f1ea', plain: true,
    torso: (t, top) => {
      // University varsity jacket
      t.layer('#ffffff', 0.12, 0.54, 0.006, 0, 0.36)
      t.layer(top, -0.03, 0.51, 0.015, Math.PI, Math.PI * 2 - 0.34)
      t.layer('#f4ecd8', -0.065, -0.015, 0.018)
      t.layer(top, -0.05, -0.032, 0.0205)
      t.geo('#f4ecd8', new THREE.TorusGeometry(0.1, 0.02, 8, 22).scale(1.08, 1, 1), 0, 0.515, 0.002, { rx: 1.38 })
      t.box('#f4ecd8', 0.062, 0.072, 0.012, 0.098, 0.345, 0.15, 0.016, { ry: 0.6, rx: -0.12 })
      t.box(top, 0.03, 0.04, 0.012, 0.0995, 0.345, 0.1535, 0.008, { ry: 0.6, rx: -0.12 })
    },
    head: (t, hair) => {
      hairShell(t, hair, { front: 60, side: 88, back: 116, grow: 1.13, sweep: 9, tips: 11, count: 5 })
      t.ball(hair, 0.03, 0.02, HEAD + 0.29, -0.02, [0.7, 1.7, 0.7], { rz: -0.5 }, 10)
      t.ball(hair, 0.026, -0.02, HEAD + 0.28, -0.05, [0.7, 1.6, 0.7], { rz: 0.45 }, 10)
    },
  },
  nurse: {
    skin: SKIN, hair: ['#2a1e1a', '#4a2d22', '#6b4028'], top: ['#8fcfc0', '#f0a9b8', '#8db7e0'], sleeve: ['#33446a', '#8b8f9c', '#f3ead8'], matching: true, legs: '', shoes: '#ffffff', lashes: true, plain: true,
    torso: (t, top) => {
      // A cardigan over scrubs, with everything in the pockets
      const knit = top === '#8fcfc0' ? '#33446a' : top === '#f0a9b8' ? '#8b8f9c' : '#f3ead8'
      t.layer(top, -0.1, 0.1, 0.01)
      t.layer(knit, -0.02, 0.5, 0.016, Math.PI, Math.PI * 2 - 1.05)
      for (const s of [-1, 1]) t.layer(shade(knit, 0.14), -0.02, 0.5, 0.02, s * 0.56, 0.1)
      for (const s of [-1, 1]) t.box('#ffffff', 0.016, 0.13, 0.008, s * 0.035, 0.475, 0.125, 0.004, { rz: s * -0.5, rx: -0.3 })
      t.box('#ffffff', 0.06, 0.08, 0.008, 0.055, 0.3, 0.158, 0.006, { ry: 0.25, rx: -0.1 })
      t.ball('#f3cbaa', 0.014, 0.052, 0.317, 0.163, [1, 1, 0.4], {}, 8)
      t.box('#e8552b', 0.044, 0.012, 0.01, 0.056, 0.278, 0.162, 0.002, { ry: 0.25, rx: -0.1 })
      t.geo('#3c4048', new THREE.TorusGeometry(0.108, 0.011, 7, 22).scale(1.08, 1, 1), 0, 0.5, 0.012, { rx: 1.2 })
      t.ball('#c9ced3', 0.022, -0.075, 0.3, 0.166, [1, 1, 0.4], {}, 10)
    },
    head: (t, hair) => {
      hairShell(t, hair, { front: 62, side: 96, back: 116, grow: 1.07, sweep: 9, tips: 3, count: 4 })
      t.ball(hair, 0.105, 0, HEAD + 0.05, -0.29, [1.1, 0.95, 0.85])
      t.geo('#ffffff', new THREE.TorusGeometry(0.075, 0.02, 7, 18), 0, HEAD + 0.05, -0.235)
      for (const s of [-1, 1]) t.box('#f4c62f', 0.05, 0.014, 0.014, s * 0.2, HEAD + 0.12, 0.13, 0.006, { ry: s * 1, rz: s * 0.5 })
    },
  },
  rider: {
    skin: SKIN, hair: DARK, top: ['#2fae9f', '#f08a2a', '#4c7fd0'], legs: '#2c3038', shoes: '#33373f', gloves: '#2f333b', puffy: 1.1,
    torso: (t, top) => {
      t.layer(top, -0.06, 0.52, 0.014)
      t.layer('#e9edf0', 0.2, 0.245, 0.018)
      t.layer('#e9edf0', 0.05, 0.08, 0.018)
      t.geo(shade(top, -0.3), new THREE.TorusGeometry(0.1, 0.028, 8, 20).scale(1.08, 1, 1), 0, 0.515, 0, { rx: 1.4 })
      t.box('#f3efe4', 0.012, 0.42, 0.01, 0, 0.27, 0.178, 0.004, { rx: -0.1 })
      // Keeps the food warm
      t.box(shade(top, -0.12), 0.38, 0.36, 0.24, 0, 0.3, -0.29, 0.03)
      t.box('#e9edf0', 0.385, 0.03, 0.245, 0, 0.36, -0.29, 0.008)
      t.ball('#ffd98a', 0.055, 0, 0.24, -0.408, [1, 1, 0.15])
      for (const s of [-1, 1]) t.layer('#2c3038', 0.1, 0.5, 0.019, s * 0.72, 0.16)
    },
    head: (t, hair, top) => {
      hairShell(t, hair, { front: 62, side: 92, back: 112, grow: 1.03, tips: 9, count: 7 })
      const r = R * 1.17
      t.geo(top, new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.33).scale(1.06, 1, 1.02), 0, HEAD + 0.005, -0.01)
      t.geo(top, new THREE.SphereGeometry(r * 0.997, 24, 10, Math.PI / 2 + 0.98, Math.PI * 2 - 1.96, Math.PI * 0.31, Math.PI * 0.33).scale(1.06, 1, 1.02), 0, HEAD + 0.005, -0.01)
      t.geo('#ffffff', new THREE.SphereGeometry(r * 1.008, 6, 10, Math.PI / 2 - 0.13, 0.26, 0, Math.PI * 0.33).scale(1.06, 1, 1.02), 0, HEAD + 0.005, -0.01)
      // The visor is up, because it is rude to keep it down indoors
      t.geo('#27303c', new THREE.SphereGeometry(r * 1.05, 24, 6, Math.PI / 2 - 0.95, 1.9, Math.PI * 0.2, Math.PI * 0.14).scale(1.06, 1, 1.02), 0, HEAD + 0.005, -0.01)
      for (const s of [-1, 1]) t.ball('#e9edf0', 0.034, s * r * 1.03, HEAD + 0.05, 0.02, [0.5, 1, 1], {}, 12)
    },
  },
  hiker: {
    skin: ['#e6b48e', '#dfa77e', '#efc09b'], hair: ['#3b2820', '#1f1a1c', '#5a2c2c'], top: ['#d23f86', '#7b4fb0', '#1f9a8a', '#e2582c'], legs: '#33363f', shoes: '#c98a3a', tall: 0.92, gloves: '#5a5f6a',
    torso: (t, top) => {
      const trim = top === '#d23f86' ? '#3f2a56' : top === '#7b4fb0' ? '#f2b632' : top === '#1f9a8a' ? '#f0578a' : '#27406e'
      t.layer(top, -0.06, 0.4, 0.014)
      t.layer(trim, 0.38, 0.53, 0.017)
      for (const s of [-1, 1]) t.layer(trim, -0.06, 0.4, 0.016, s * 1.5, 0.36)
      t.box('#f3efe4', 0.012, 0.52, 0.01, 0, 0.24, 0.186, 0.004, { rx: -0.05 })
      t.geo('#f7d1e0', new THREE.TorusGeometry(0.1, 0.034, 8, 20).scale(1.08, 1, 1), 0, 0.525, 0, { rx: 1.4 })
      // A rucksack with a tin cup, and enough food for everyone
      t.box('#3d6f9a', 0.3, 0.36, 0.17, 0, 0.29, -0.23, 0.05)
      t.box('#2f587c', 0.21, 0.14, 0.05, 0, 0.21, -0.325, 0.022)
      t.box('#2f587c', 0.31, 0.08, 0.18, 0, 0.45, -0.23, 0.035)
      t.geo('#d6dade', new THREE.CylinderGeometry(0.042, 0.036, 0.07, 14), 0.175, 0.16, -0.25)
      for (const s of [-1, 1]) t.layer('#2f587c', 0.08, 0.5, 0.02, s * 0.74, 0.17)
    },
    head: (t, hair) => {
      hairShell(t, hair, { front: 48, side: 100, back: 122, grow: 1.05 })
      perm(t, hair)
      // A sun visor, before the sun
      t.geo('#4b2f63', new THREE.TorusGeometry(R * 1.17, 0.024, 8, 32).scale(1.06, 1.02, 1.5), 0, HEAD + 0.125, -0.01, { rx: Math.PI / 2 - 0.26 })
      t.geo('#3a2350', new THREE.SphereGeometry(0.24, 24, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.12, 0.2, 0.72), 0, HEAD + 0.18, 0.2, { rx: -0.24 })
    },
  },
  idol: {
    skin: [SKIN[3], SKIN[0]], hair: ['#f3a6c0', '#b9a4e6', '#93cfe0', '#ecd9a2'], top: ['#2d2d36', '#f4efe6', '#cfe3c4'], legs: '#3a3b45', shoes: '#ffffff', lashes: true, puffy: 1.18, smile: 'cat',
    torso: (t, top) => {
      // Somebody else's hoodie, two sizes up
      const trim = top === '#2d2d36' ? '#f4efe6' : '#4a4c58'
      t.layer(top, -0.13, 0.5, 0.026)
      t.layer(shade(top, -0.12), -0.15, -0.11, 0.022)
      t.box(shade(top, -0.1), 0.2, 0.1, 0.03, 0, 0.09, 0.178, 0.02)
      t.geo(top, new THREE.TorusGeometry(0.12, 0.052, 9, 22).scale(1.1, 1, 1), 0, 0.525, -0.03, { rx: 1.25 })
      for (const s of [-1, 1]) t.box(trim, 0.01, 0.13, 0.01, s * 0.036, 0.39, 0.176, 0.004, { rx: -0.14 })
      const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => new THREE.Vector2(0, i % 2 ? 0.024 : 0.055).rotateAround(new THREE.Vector2(), (i / 10) * Math.PI * 2)))
      t.geo('#f3a6c0', new THREE.ExtrudeGeometry(star, { depth: 0.006, bevelEnabled: false }), 0, 0.26, 0.2, { rx: -0.05 })
    },
    head: (t, hair, top) => {
      hairShell(t, hair, { front: 68, side: 118, back: 128, grow: 1.1, tips: 7, count: 8 })
      for (const s of [-1, 1]) t.ball(hair, 0.1, s * 0.215, HEAD - 0.13, -0.02, [0.6, 1.2, 1])
      t.ball(hair, 0.2, 0, HEAD - 0.1, -0.1, [1.15, 0.85, 0.8])
      const hat = top === '#f4efe6' ? '#2d2d36' : '#f7f1e4'
      t.geo(hat, new THREE.LatheGeometry([[0, 0.225], [0.2, 0.215], [0.255, 0.19], [0.297, 0.07], [0.315, 0.04], [0.395, -0.03], [0.39, -0.045], [0.3, 0.022], [0.285, 0.022]].reverse().map(([r, y]) => new THREE.Vector2(r, y)), 32), 0, HEAD + 0.105, -0.02, { rx: -0.16 })
      for (const s of [-1, 1]) t.geo('#e9edf0', new THREE.TorusGeometry(0.022, 0.005, 6, 14), s * 0.29, HEAD - 0.1, 0.03, { ry: 1.2 })
    },
  },
  pyjama: {
    skin: SKIN, hair: ['#4a2d22', '#2a1e1a', '#7a4a2c'], top: ['#a9c4e8', '#f6d97a', '#f2b8c6'], matching: true, legs: '', shoes: '#f7b7c4', puffy: 1.08, plain: true,
    torso: (t, top) => {
      t.layer(top, -0.09, 0.5, 0.016)
      const dot = top === '#f6d97a' ? '#ffffff' : top === '#a9c4e8' ? '#fff3c4' : '#ffffff'
      for (let i = 0; i < 34; i++) {
        const [a, y] = [(i % 11) * 0.571 + (i % 2) * 0.28, -0.05 + Math.floor(i / 11) * 0.15 + (i % 2) * 0.07]
        if (Math.cos(a) > 0.95) continue
        const r = girth(Math.max(0, y)) + 0.007
        t.ball(dot, 0.016, Math.sin(a) * r, y, Math.cos(a) * r * DEPTH, [1, 1, 1], {}, 7)
      }
      for (const s of [-1, 1]) t.box('#ffffff', 0.085, 0.026, 0.05, s * 0.056, 0.535, 0.075, 0.011, { rz: s * -0.55, ry: s * 0.35 })
      for (const y of [0.1, 0.22, 0.34]) t.ball('#ffffff', 0.013, 0, y, girth(y) * DEPTH + 0.018, [1, 1, 0.6], {}, 9)
    },
    head: (t, hair) => {
      hairShell(t, hair, { front: 58, side: 92, back: 118, grow: 1.13, tips: 15, count: 7 })
      // Slept on it
      for (const [x, y, z, rz, rx] of [[0.13, 0.26, -0.03, -0.7, 0.1], [0.06, 0.3, -0.06, -0.25, -0.3], [-0.15, 0.24, -0.08, 0.8, -0.2], [0.2, 0.17, -0.12, -1.1, 0]]) t.ball(hair, 0.036, x, HEAD + y, z, [0.75, 1.9, 0.75], { rz, rx }, 10)
      // The sleep mask is still up there
      t.geo('#5b4a8a', new THREE.TorusGeometry(R * 1.13, 0.012, 6, 32).scale(1.06, 1.02, 1.6), 0, HEAD + 0.12, -0.005, { rx: Math.PI / 2 - 0.12 })
      for (const s of [-1, 1]) {
        const [x, y, z] = on(s * 0.3, 0.56, 1.19)
        t.ball('#6c5aa0', 0.082, x, y, z, [1.05, 0.72, 0.3], { ry: s * 0.3, rx: -0.52 }, 16)
        t.geo('#f6e3b0', new THREE.TorusGeometry(0.03, 0.005, 6, 12, Math.PI).rotateZ(Math.PI), x * 1.09, y + 0.016, z + 0.021, { ry: s * 0.3, rx: -0.52 })
      }
    },
    foot: (t) => { for (const s of [-1, 1]) t.ball('#ffd9e0', 0.026, s * 0.028, -0.385, 0.075, [0.6, 1.7, 0.6], { rx: -0.3, rz: s * -0.15 }, 9); t.ball('#ffffff', 0.02, 0, -0.43, 0.135, [1, 0.8, 0.6], {}, 9) },
    hold: (t) => {
      // Nobody goes out alone at this hour
      const fur = '#b9814f'
      t.ball(fur, 0.075, 0.03, -0.36, 0.1, [1, 1.05, 0.85], {}, 14)
      t.ball(fur, 0.066, 0.03, -0.25, 0.11, [1.08, 0.95, 0.95], {}, 14)
      t.ball('#f0d9b4', 0.03, 0.03, -0.262, 0.165, [1.1, 0.85, 0.7], {}, 10)
      for (const s of [-1, 1]) {
        t.ball(fur, 0.027, 0.03 + s * 0.052, -0.198, 0.105, [1, 1, 0.6], {}, 10)
        t.ball('#2b1a16', 0.0085, 0.03 + s * 0.03, -0.238, 0.167, [1, 1.2, 0.6], {}, 7)
        t.ball(fur, 0.03, 0.03 + s * 0.052, -0.42, 0.135, [1, 1, 1.4], {}, 10)
      }
      t.ball('#2b1a16', 0.009, 0.03, -0.253, 0.185, [1.3, 0.9, 0.7], {}, 7)
    },
  },
  busker: {
    skin: [SKIN[0], SKIN[2], '#c08a60'], hair: ['#3b2820', '#8a4e30', '#2b2b33'], top: ['#a8763e', '#5e7a5a', '#7d4a55'], legs: '#4d5a78', shoes: '#8a5a34', plain: true,
    torso: (t, top) => {
      t.layer('#f6efdf', 0.1, 0.54, 0.006, 0, 0.7)
      t.layer(top, -0.07, 0.5, 0.017, Math.PI, Math.PI * 2 - 0.62)
      for (const s of [-1, 1]) t.layer(shade(top, 0.12), -0.07, 0.5, 0.022, s * 0.35, 0.1)
      for (const y of [0.03, 0.13, 0.23]) t.ball('#4a2e1c', 0.013, 0.055, y, girth(y) * DEPTH + 0.02, [1, 1, 0.5], {}, 8)
      const scarf = top === '#a8763e' ? '#c9433a' : top === '#5e7a5a' ? '#e8b23a' : '#7fa6c9'
      t.geo(scarf, new THREE.TorusGeometry(0.108, 0.043, 9, 22).scale(1.08, 1, 1), 0, 0.525, 0, { rx: 1.42 })
      t.box(scarf, 0.075, 0.2, 0.03, -0.07, 0.41, 0.155, 0.013, { rz: -0.12, rx: -0.12 })
      // The guitar goes everywhere
      t.b.at(0, 0, 0, 0, () => {
        const tilt = { rz: -0.22 }
        t.ball('#4a3226', 0.17, -0.03, 0.12, -0.25, [1.1, 1, 0.4], tilt, 20)
        t.ball('#4a3226', 0.13, 0.03, 0.33, -0.25, [1.1, 1.05, 0.46], tilt, 18)
        t.box('#4a3226', 0.085, 0.46, 0.08, 0.12, 0.7, -0.255, 0.03, tilt)
        t.box('#5d4030', 0.12, 0.13, 0.085, 0.165, 0.92, -0.255, 0.035, tilt)
        t.ball('#f2b632', 0.026, -0.08, 0.1, -0.315, [1, 1, 0.3], {}, 10)
        t.ball('#e4788e', 0.022, 0.0, 0.17, -0.318, [1, 1, 0.3], {}, 10)
      })
      t.layer('#3a281e', 0.02, 0.5, 0.024, 0.5, 0.13)
    },
    head: (t, hair, top) => {
      hairShell(t, hair, { front: 63, side: 112, back: 126, grow: 1.09, tips: 9, count: 7, sweep: -8 })
      for (const s of [-1, 1]) t.ball(hair, 0.085, s * 0.232, HEAD - 0.06, -0.02, [0.55, 1.3, 1])
      const hat = shade(top, -0.18)
      t.geo(hat, new THREE.SphereGeometry(R * 1.11, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.46).scale(1.06, 1.14, 1.03), 0, HEAD + 0.05, -0.035, { rx: -0.34 })
      t.geo(shade(hat, 0.1), new THREE.TorusGeometry(R * 1.1, 0.03, 9, 30).scale(1.06, 1.03, 1.7), 0, HEAD + 0.075, -0.035, { rx: Math.PI / 2 - 0.34 })
    },
  },
  parka: {
    skin: SKIN, hair: ['#2a1e1a', '#3b2820', '#2b2b33'], top: ['#2a2c34', '#f3efe6', '#33466e', '#8a3a44'], legs: '#5c6474', shoes: '#f4f1ea', puffy: 1.3, hem: false, plain: true,
    torso: (t, top) => {
      // A padded coat down to the shins. Mostly coat, with a person somewhere inside
      for (let i = 0; i < 9; i++) t.geo(top, new THREE.TorusGeometry(girth(Math.max(0.03, -0.27 + i * 0.09)) - 0.008 + Math.max(0, 4 - i) * 0.007, 0.056, 9, 28).scale(1, DEPTH + 0.04, 1), 0, -0.27 + i * 0.09, 0, { rx: Math.PI / 2 })
      t.box(top === '#f3efe6' ? '#c9c2b2' : '#e9edf0', 0.013, 0.74, 0.012, 0, 0.12, 0.236, 0.004, { rx: -0.05 })
      t.geo('#d9c3a0', new THREE.TorusGeometry(0.135, 0.056, 9, 24).scale(1.08, 1, 1), 0, 0.53, -0.03, { rx: 1.2 })
      t.ball(top, 0.15, 0, 0.46, -0.16, [1.15, 0.75, 0.7])
    },
    head: (t, hair, top) => {
      hairShell(t, hair, { front: 64, side: 110, back: 122, grow: 1.09, tips: 6, count: 7 })
      for (const s of [-1, 1]) {
        t.ball(hair, 0.09, s * 0.222, HEAD - 0.08, -0.03, [0.55, 1.2, 1])
        // Fluffy earmuffs
        t.ball(top === '#f3efe6' ? '#e58fa0' : '#f7f1e4', 0.078, s * 0.295, HEAD - 0.01, 0, [0.6, 1, 1], {}, 14)
      }
      t.geo('#5a5f6a', new THREE.TorusGeometry(R * 1.13, 0.011, 6, 30, Math.PI).scale(1.06, 1, 1), 0, HEAD, 0)
    },
  },
  visitor: {
    skin: ['#f8dcc6', '#8d5a3c', '#c58c62', '#6d4430'], hair: ['#d9a85a', '#241a18', '#8f4526', '#1c1618'], top: ['#e8604c', '#3f8f8a', '#f0c24a'], sleeve: ['#e8604c', '#3f8f8a', '#f0c24a'], legs: '#b7a583', shoes: '#5b86a8', lashes: true, plain: true,
    torso: (t, top) => {
      t.layer(top, -0.05, 0.5, 0.012)
      for (const y of [0.08, 0.2, 0.32]) t.layer('#fff8ea', y, y + 0.04, 0.015)
      t.geo('#fff8ea', new THREE.TorusGeometry(0.095, 0.02, 8, 20).scale(1.08, 1, 1), 0, 0.52, 0, { rx: 1.42 })
      // A camera, a rucksack and a map that is mostly folded wrong
      t.geo('#4a3226', new THREE.TorusGeometry(0.15, 0.008, 6, 26).scale(0.95, 1.25, 1), 0, 0.36, 0.035, { rx: -0.32 })
      t.box('#33363f', 0.12, 0.08, 0.05, 0, 0.17, 0.205, 0.012)
      t.geo('#6b7079', new THREE.CylinderGeometry(0.03, 0.03, 0.04, 16).rotateX(Math.PI / 2), 0, 0.168, 0.24)
      t.geo('#a9d4ff', new THREE.CylinderGeometry(0.02, 0.02, 0.042, 14).rotateX(Math.PI / 2), 0, 0.168, 0.241)
      t.box('#6a7f4a', 0.3, 0.4, 0.17, 0, 0.3, -0.225, 0.055)
      t.box('#57693c', 0.2, 0.15, 0.05, 0, 0.22, -0.32, 0.024)
      t.geo('#e4c08a', new THREE.CylinderGeometry(0.052, 0.052, 0.34, 14).rotateZ(Math.PI / 2), 0, 0.53, -0.23)
      for (const s of [-1, 1]) t.layer('#57693c', 0.08, 0.5, 0.019, s * 0.76, 0.17)
    },
    head: (t, hair) => {
      hairShell(t, hair, { front: 58, side: 94, back: 116, grow: 1.09, sweep: 8, tips: 5, count: 5 })
      // Curls held back by a band
      for (let i = 0; i < 16; i++) { const a = i * 2.4; t.ball(shadeOf(hair, i), 0.07, Math.sin(a) * 0.1, HEAD + 0.2 + (i % 4) * 0.035, -0.14 + Math.cos(a) * 0.09, [1, 1, 1], {}, 9) }
      t.geo('#e4788e', new THREE.TorusGeometry(R * 1.1, 0.02, 7, 32, Math.PI).scale(1.06, 1.0, 1.4), 0, HEAD + 0.02, 0.01, { rx: -0.42 })
    },
  },
}

const shadow = {
  geometry: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  material: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: '#000' }),
}
const hitGeometry = new THREE.BoxGeometry(0.62, 1.75, 0.62)
const hitMaterial = new THREE.MeshBasicMaterial()

const blob = () => canvasTexture(64, 64, (g) => {
  const r = g.createRadialGradient(32, 32, 2, 32, 32, 32)
  r.addColorStop(0, 'rgba(0,0,0,.6)')
  r.addColorStop(0.45, 'rgba(0,0,0,.3)')
  r.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
})

/** Which version of each thing someone wears. Skin, hair, clothes and extras all vary on their own. */
export const wears = (look: number) => ({ skin: look % 13, hair: Math.floor(look / 3), top: Math.floor(look / 7), extra: Math.floor(look / 5) })

/** Everyone who visits. Matching shapes are shared, and the ones nobody is wearing are dropped once there are many. */
export class Cast {
  private wardrobe = new Map<string, { shape: THREE.BufferGeometry; worn: number }>()
  private light = { level: 1 }
  private cloth: THREE.MeshStandardMaterial
  private skin: THREE.MeshStandardMaterial
  private kit = faceKit()

  constructor(env: THREE.Texture) {
    shadow.material.map = blob()
    this.cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, envMap: env })
    this.skin = new THREE.MeshStandardMaterial({ map: this.kit.map, roughness: 0.72, envMap: env, transparent: true, depthWrite: false })
  }

  /** Dims everyone during a power cut. */
  setLight(level: number) { this.light.level = level }

  private shapes(model: Model, look: number): { shapes: Shapes; keys: string[] } {
    const s = STYLES[model]
    const v = wears(look)
    const pick = (list: string[], i: number) => list[i % list.length]
    const [skin, hair, top] = [pick(s.skin, v.skin), pick(s.hair, v.hair), pick(s.top, v.top)]
    const sleeve = s.sleeve ? pick(s.sleeve, v.top) : top
    const legs = s.matching ? top : s.legs
    const extra = s.plain ? v.extra % EXTRAS.length : 0
    const puffy = s.puffy ?? 1
    const keys: string[] = []
    const piece = (key: string, fit: readonly [number, number] | undefined, build: (t: Tailor) => void, head = false) => {
      let made = this.wardrobe.get(key)
      if (!made) {
        const t = new Tailor(this.cloth)
        build(t)
        this.wardrobe.set(key, made = { shape: head ? cheeks(t.done(fit), HEAD) : t.done(fit), worn: 0 })
      }
      made.worn++
      keys.push(key)
      return made.shape
    }
    const arm = (t: Tailor) => {
      t.limb(sleeve, 0.068 * puffy, 0.058 * puffy, 0.27)
      t.geo(model === 'tee' ? top : sleeve, new THREE.TorusGeometry(0.046 * puffy, 0.014, 7, 16), 0, -0.272, 0, { rx: Math.PI / 2 })
      t.ball(s.gloves ?? skin, 0.06, 0, -0.312, 0, [0.95, 1.05, 1.02], {}, 14)
    }
    const armR = piece(`arm ${model} ${top} ${skin}`, SQUASH.arm, arm)
    const leg = piece(`leg ${model} ${legs}`, SQUASH.leg, (t) => {
      t.limb(legs, 0.088, 0.075, 0.41)
      if (s.hem ?? true) t.geo(legs, new THREE.TorusGeometry(0.068, 0.013, 7, 16), 0, -0.405, 0, { rx: Math.PI / 2 })
      t.ball(s.shoes, 0.088, 0, -0.45, 0.026, [0.9, 0.68, 1.22], {}, 16)
      t.geo('#d8d2c6', new THREE.CylinderGeometry(0.077, 0.079, 0.022, 18).scale(0.93, 1, 1.28), 0, -0.488, 0.026)
      s.foot?.(t)
    })
    const shapes: Shapes = {
      torso: piece(`torso ${model} ${top} ${skin}`, SQUASH.torso, (t) => {
        t.geo(model === 'knit' ? '#8f8578' : top, new THREE.LatheGeometry(BODY.map(([r, y]) => new THREE.Vector2(r, y)), 26).scale(1, 1, DEPTH))
        t.geo(skin, new THREE.CylinderGeometry(0.068, 0.078, 0.1, 14), 0, 0.565, 0)
        s.torso(t, top)
      }),
      head: piece(`head ${model} ${hair} ${skin} ${top} ${extra}`, undefined, (t) => {
        t.ball(skin, R, 0, HEAD, 0, [1.06, 0.98, 1], {}, 26)
        for (const e of [-1, 1]) t.ball(skin, 0.05, e * 0.262, HEAD - 0.03, -0.005, [0.5, 1, 0.8], {}, 12)
        s.head(t, hair, top)
        EXTRAS[extra](t, hair)
      }, true),
      armL: s.hold ? piece(`hold ${model} ${top} ${skin}`, SQUASH.arm, (t) => { arm(t); s.hold!(t) }) : armR,
      armR, legL: leg, legR: leg,
      sticks: piece('sticks', SQUASH.arm, (t) => { for (const x of [-0.009, 0.009]) t.box('#c99a5e', 0.007, 0.007, 0.24, x, -0.345, 0.1, 0.002, { ry: x * 5, rx: 0.5 }) }),
      phone: piece('phone', SQUASH.arm, (t) => { t.box('#1d2026', 0.075, 0.012, 0.14, 0, -0.372, 0.035, 0.005, { rx: 0.5 }); t.box('#a9d4ff', 0.064, 0.003, 0.124, 0, -0.3655, 0.0385, 0.001, { rx: 0.5 }) }),
      bag: piece(`bag ${BRAND.main}`, SQUASH.arm, (t) => {
        t.geo('#fbfaf5', new THREE.CylinderGeometry(0.075, 0.1, 0.2, 14).scale(1, 1, 0.6), 0.01, -0.5, 0)
        t.geo(BRAND.main, new THREE.CylinderGeometry(0.0855, 0.093, 0.055, 14).scale(1.01, 1, 0.62), 0.01, -0.5, 0)
        for (const z of [-0.02, 0.02]) t.geo('#fbfaf5', new THREE.TorusGeometry(0.05, 0.007, 6, 12, Math.PI), 0.01, -0.4, z)
      }),
    }
    return { shapes, keys }
  }

  private putAway(keys: string[]) {
    for (const key of keys) this.wardrobe.get(key)!.worn--
    for (const [key, { shape, worn }] of this.wardrobe) {
      if (this.wardrobe.size <= 90) break
      if (worn) continue
      shape.dispose()
      this.wardrobe.delete(key)
    }
  }

  make(model: Model, look: number): Person {
    const s = STYLES[model]
    const scale = 1.1 * (s.tall ?? 1) * (0.965 + (look % 6) * 0.014)
    const [cloth, skin] = [this.cloth.clone(), this.skin.clone()]
    ignoreShopLight(cloth, skin)
    const { shapes, keys } = this.shapes(model, look)
    return new Person(shapes, this.kit.patches[s.lashes ? 1 : 0], cloth, skin, look, scale, s.headSize ?? 1, this.light, !!s.quiet, s.smile ?? (s.plain && !s.quiet && look % 5 < 2 ? 'cat' : 'calm'), () => this.putAway(keys))
  }
}

const POSE = { squash: 0, legL: 0, legR: 0, armL: 0, armR: 0, outL: 0, outR: 0, lean: 0, sway: 0, nod: 0, tilt: 0, bob: 0 }
type Pose = typeof POSE

/** A jointed figure posed by a few angles, which ease from one motion into the next. */
export class Person {
  group = new THREE.Group()
  hit = new THREE.Mesh(hitGeometry, hitMaterial)
  private body = new THREE.Group()
  private joints: Record<'torso' | 'head' | 'armL' | 'armR' | 'legL' | 'legR', THREE.Group>
  /** Height of the top of the head in metres. */
  readonly top: number
  private props: Record<'sticks' | 'phone' | 'bag', THREE.Mesh>
  private face: THREE.Mesh
  private faces: Record<Face, THREE.BufferGeometry>
  private materials: THREE.MeshStandardMaterial[]
  private light: { level: number }
  private motion: Motion = 'idle'
  private speed = 1
  private pose: Pose = { ...POSE }
  private time: number
  private turn = 0
  private feeling = { mood: 80, speaking: false }
  /** Some people have a cat's smile. */
  private smile: Face
  private quiet: boolean
  private away: () => void

  constructor(shapes: Shapes, faces: Record<Face, THREE.BufferGeometry>, cloth: THREE.MeshStandardMaterial, skin: THREE.MeshStandardMaterial, look: number, scale: number, head: number, light: { level: number }, quiet: boolean, smile: Face, away: () => void) {
    this.top = scale * (HIP + NECK + HEAD * 2 * BIG * head)
    this.light = light
    this.quiet = quiet
    this.away = away
    this.faces = faces
    this.materials = [cloth, skin]
    this.time = (look % 97) * 0.37
    this.smile = smile
    const joint = (part: Part, parent: THREE.Object3D, x: number, y: number) => {
      const g = new THREE.Group()
      g.position.set(x, y, 0)
      g.add(new THREE.Mesh(shapes[part], cloth))
      parent.add(g)
      return g
    }
    const torso = joint('torso', this.body, 0, HIP)
    this.joints = {
      torso, head: joint('head', torso, 0, NECK), armL: joint('armL', torso, 0.196, SHOULDER), armR: joint('armR', torso, -0.196, SHOULDER),
      legL: joint('legL', this.body, 0.096, HIP), legR: joint('legR', this.body, -0.096, HIP),
    }
    for (const j of Object.values(this.joints)) j.rotation.order = 'YXZ'
    this.joints.head.scale.setScalar(BIG * head)
    this.face = new THREE.Mesh(faces.calm, skin)
    this.face.position.y = HEAD
    this.joints.head.add(this.face)
    this.props = { sticks: new THREE.Mesh(shapes.sticks, cloth), phone: new THREE.Mesh(shapes.phone, cloth), bag: new THREE.Mesh(shapes.bag, cloth) }
    this.joints.armR.add(this.props.sticks, this.props.phone)
    this.joints.armL.add(this.props.bag)
    this.props.bag.visible = false
    this.group.scale.setScalar(scale)
    const s = new THREE.Mesh(shadow.geometry, shadow.material)
    s.position.y = 0.014
    this.hit.position.y = 0.87
    this.hit.visible = false
    this.group.add(this.body, s, this.hit)
  }

  carry(bag: boolean) { this.props.bag.visible = bag }

  play(motion: Motion, speed = 1) { this.motion = motion; this.speed = speed }

  /** Mood is 0 to 100 and shows on the face. */
  feel(mood: number, speaking: boolean) { this.feeling = { mood, speaking } }

  private target(t: number): Pose {
    const p = { ...POSE, outL: 0.2, outR: 0.2, sway: Math.sin(t * 0.9) * 0.022, squash: Math.sin(t * 2.1) * 0.012 }
    const swing = Math.sin(t * 9)
    const step = Math.abs(Math.cos(t * 9))
    switch (this.motion) {
      case 'skip': case 'walk':
        if (this.motion === 'skip' && !this.quiet) return { ...p, legL: swing * 0.8, legR: -swing * 0.8, armL: -swing * 0.8, armR: swing * 0.8, outL: 0.5, outR: 0.5, sway: Math.cos(t * 9) * 0.09, lean: -0.02, bob: step * 0.09, squash: (step - 0.5) * 0.1, tilt: -Math.cos(t * 9) * 0.1 }
        // Short legs waddle, and land softly
        return { ...p, legL: swing * 0.7, legR: -swing * 0.7, armL: -swing * 0.5, armR: swing * 0.5, outL: 0.3, outR: 0.3, sway: Math.cos(t * 9) * 0.085, lean: 0.05, bob: step * 0.035, squash: (step - 0.6) * 0.05, tilt: -Math.cos(t * 9) * 0.06 }
      case 'wave':
        if (this.quiet) return { ...p, nod: 0.3, lean: 0.16 }
        return { ...p, armR: -0.55, outR: 1.95 + Math.sin(t * 11) * 0.3, outL: 0.25, tilt: 0.1 + Math.sin(t * 5.5) * 0.04, sway: 0.03, squash: Math.sin(t * 5.5) * 0.015 }
      case 'cheer': {
        if (this.quiet) return { ...p, nod: 0.2 + Math.sin(t * 6) * 0.16, tilt: 0.05 }
        const hop = Math.abs(Math.sin(t * 7))
        return { ...p, armL: -0.45, armR: -0.45, outL: 1.8 + hop * 0.3, outR: 1.8 + hop * 0.3, bob: hop * 0.07, squash: (hop - 0.4) * 0.1, legL: -hop * 0.2, legR: hop * 0.2, tilt: Math.sin(t * 7) * 0.05 }
      }
      case 'look': return { ...p, nod: 0.26 + Math.sin(t * 1.1) * 0.05, lean: 0.07, armL: -0.35, armR: -0.35, tilt: Math.sin(t * 0.7) * 0.08 }
      case 'take': return { ...p, armR: -1.55 + Math.sin(t * 3) * 0.12, outR: -0.05, lean: 0.12, nod: 0.05, tilt: 0.1 }
      case 'phone': return { ...p, armR: -1.12, outR: -0.32, armL: -0.12, nod: 0.3 + Math.sin(t * 0.8) * 0.04, tilt: Math.sin(t * 0.5) * 0.05 }
      case 'drunk': return { ...p, sway: Math.sin(t * 1.3) * 0.11, lean: Math.sin(t * 0.9) * 0.05, nod: 0.12 + Math.sin(t * 1.3 + 1) * 0.1, tilt: Math.sin(t * 1.3 + 0.6) * 0.16 }
      case 'talk': return { ...p, armR: -0.55 + Math.sin(t * 4.2) * 0.3, outR: 0.3, armL: -0.2, bob: Math.abs(Math.sin(t * 4.2)) * 0.012, tilt: Math.sin(t * 2.1) * 0.08, nod: Math.sin(t * 4.2) * 0.05 }
      case 'rest': return { ...p, legL: -1.42, legR: -1.42, armL: -0.95, outL: -0.1, armR: -0.95, outR: -0.1, lean: 0.08, nod: Math.sin(t * 0.7) * 0.05, tilt: Math.sin(t * 0.5) * 0.1 }
      case 'sleep': return { ...p, legL: -1.42, legR: -1.42, armL: -1.75, outL: -0.34, armR: -1.75, outR: -0.34, lean: 0.86, nod: 0.28, tilt: 0.34, bob: Math.sin(t * 1.4) * 0.008 }
      case 'cry': return { ...p, armL: -2.15, outL: -0.42, armR: -2.15, outR: -0.42, lean: 0.1, nod: 0.2 + Math.abs(Math.sin(t * 5)) * 0.06, bob: Math.abs(Math.sin(t * 5)) * 0.008 }
      case 'sit': {
        const bite = this.bite(t)
        return { ...p, legL: -1.42, legR: -1.42, armL: -0.92, outL: -0.12, armR: -0.95 - bite * 1.05, outR: -0.2 - bite * 0.28, lean: 0.06 + bite * 0.05, nod: 0.2 - bite * 0.08 }
      }
      default: return { ...p, tilt: Math.sin(t * 0.6) * 0.07, armL: Math.sin(t * 0.9) * 0.05, armR: -Math.sin(t * 0.9) * 0.05 }
    }
  }

  /** 1 while the chopsticks are at the mouth. */
  private bite(t: number) { return THREE.MathUtils.smoothstep(Math.sin(t * 1.5), 0.25, 0.85) }

  private expression(t: number): Face {
    const { mood, speaking } = this.feeling
    if (this.motion === 'sleep') return 'blink'
    if (this.motion === 'cheer' || this.motion === 'skip') return this.quiet ? 'happy' : 'joy'
    if (this.motion === 'wave') return 'happy'
    if (this.motion === 'cry') return speaking && t % 0.5 < 0.2 ? 'talk' : 'cry'
    if (this.motion === 'drunk' && !speaking) return t % 3.1 < 1.2 ? 'blink' : 'sleepy'
    if (speaking && t % 0.42 < 0.2) return 'talk'
    if (t % 3.7 < 0.13) return 'blink'
    if (this.motion === 'sit' && !speaking) return this.bite(t) > 0.8 ? 'talk' : t % 6 < 3 ? 'chew' : mood > 60 ? 'happy' : 'chew'
    if (mood < 30) return 'cross'
    if (mood < 55) return 'worried'
    if (speaking || (mood > 88 && t % 9 < 6)) return 'happy'
    return this.smile
  }

  /** `face` is where to look, as an angle relative to the body. `glow` is how much shop light reaches them. */
  update(dt: number, seat: number, face: number, glow: number) {
    for (const m of this.materials) m.envMapIntensity = 1.02 * this.light.level * glow
    this.time += dt * (this.motion === 'walk' || this.motion === 'skip' ? this.speed : 1)
    const goal = this.target(this.time)
    const k = Math.min(1, dt * (this.motion === 'walk' || this.motion === 'skip' ? 22 : this.motion === 'cheer' || this.motion === 'wave' ? 16 : 9))
    const p = this.pose
    for (const key of Object.keys(p) as (keyof Pose)[]) p[key] += (goal[key] - p[key]) * k
    this.turn += (THREE.MathUtils.clamp(face, -1.1, 1.1) - this.turn) * Math.min(1, dt * 5)
    const j = this.joints
    this.body.position.y = (seat + p.bob) / this.group.scale.y + (seat ? SEAT_LIFT : 0)
    this.body.scale.set(1 - p.squash * 0.5, 1 + p.squash, 1 - p.squash * 0.5)
    j.torso.rotation.set(p.lean, this.turn * 0.18, p.sway)
    j.head.rotation.set(p.nod * (1 - Math.min(0.8, Math.abs(this.turn))), this.turn * 0.82, p.tilt)
    j.armL.rotation.set(p.armL, 0, p.outL)
    j.armR.rotation.set(p.armR, 0, -p.outR)
    j.legL.rotation.x = p.legL
    j.legR.rotation.x = p.legR
    this.props.sticks.visible = this.motion === 'sit'
    this.props.phone.visible = this.motion === 'phone'
    this.face.geometry = this.faces[this.expression(this.time)]
  }

  dispose() {
    for (const m of this.materials) m.dispose()
    this.away()
  }
}
