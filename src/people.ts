import * as THREE from 'three'
import { Builder, ignoreShopLight } from './build'
import type { Model } from './data'
import { canvasTexture, shade } from './paint'

export type Motion = 'walk' | 'idle' | 'look' | 'sit' | 'talk' | 'drunk' | 'phone' | 'take' | 'rest' | 'sleep' | 'cry'
type Face = 'calm' | 'blink' | 'happy' | 'worried' | 'cross' | 'sleepy' | 'talk' | 'chew' | 'cry'
type Part = 'head' | 'torso' | 'armL' | 'armR' | 'legL' | 'legR' | 'sticks' | 'phone' | 'bag'
type Shapes = Record<Part, THREE.BufferGeometry>

// Metres, before each person's own scale.
const HIP = 0.5
const NECK = 0.565
const SHOULDER = 0.47
const HEAD = 0.235
const R = 0.255

/* ---------- Faces ---------- */

const FACES: Face[] = ['calm', 'blink', 'happy', 'worried', 'cross', 'sleepy', 'talk', 'chew', 'cry']
const FACE_ROWS = 3

function drawFace(g: CanvasRenderingContext2D, face: Face, lashes: boolean) {
  const ink = '#2b1c18'
  g.lineCap = 'round'
  g.strokeStyle = g.fillStyle = ink
  const line = (width: number, draw: () => void) => { g.lineWidth = width; g.beginPath(); draw(); g.stroke() }
  for (const s of [-1, 1]) {
    const x = 128 + s * 43
    const blush = g.createRadialGradient(128 + s * 68, 139, 1, 128 + s * 68, 139, 20)
    const warm = face === 'happy' || face === 'sleepy' || face === 'cry' ? 0.62 : 0.4
    blush.addColorStop(0, `rgba(238,104,92,${warm})`)
    blush.addColorStop(1, 'rgba(238,104,92,0)')
    g.fillStyle = blush
    g.fillRect(128 + s * 68 - 22, 117, 44, 44)
    g.fillStyle = ink
    if (face === 'happy') line(6.5, () => g.arc(x, 121, 14, Math.PI * 1.12, Math.PI * 1.88))
    else if (face === 'cry') {
      line(6.5, () => g.arc(x, 105, 14, Math.PI * 0.15, Math.PI * 0.85))
      g.fillStyle = '#8fd0f5'
      g.beginPath(); g.ellipse(x + s * 9, 136, 5.5, 13, 0, 0, 7); g.fill()
      g.fillStyle = ink
    } else if (face === 'blink') line(6, () => g.arc(x, 105, 14, Math.PI * 0.15, Math.PI * 0.85))
    else {
      const low = face === 'sleepy'
      g.save()
      if (low) { g.beginPath(); g.rect(0, 113, 256, 60); g.clip() }
      g.beginPath(); g.ellipse(x, 113, 13.5, 18.5, 0, 0, 7); g.fill()
      g.fillStyle = '#fff'
      g.beginPath(); g.ellipse(x + 4, low ? 118 : 105.5, 5.2, 6, 0, 0, 7); g.fill()
      g.beginPath(); g.arc(x - 4.5, 121, 2.7, 0, 7); g.fill()
      g.restore()
      if (low) line(6, () => { g.moveTo(x - 14, 113); g.lineTo(x + 14, 113) })
    }
    if (lashes) line(4, () => { g.moveTo(x + s * 12, 103); g.lineTo(x + s * 21, 97) })
    const [inner, outer] = face === 'worried' || face === 'cry' ? [77, 85] : face === 'cross' ? [88, 79] : face === 'happy' ? [77, 78] : [81, 81]
    g.globalAlpha = 0.8
    line(5, () => { g.moveTo(x - s * 11, inner); g.quadraticCurveTo(x, Math.min(inner, outer) - 3, x + s * 11, outer) })
    g.globalAlpha = 1
  }
  const mouth = '#7c2f2a'
  g.strokeStyle = g.fillStyle = mouth
  if (face === 'talk') { g.beginPath(); g.ellipse(128, 145, 9, 10, 0, 0, 7); g.fill(); g.fillStyle = '#e8837b'; g.beginPath(); g.ellipse(128, 151, 6, 4, 0, 0, 7); g.fill() }
  else if (face === 'happy') { g.beginPath(); g.arc(128, 137, 15, 0, Math.PI); g.closePath(); g.fill(); g.fillStyle = '#e8837b'; g.beginPath(); g.ellipse(128, 148, 8, 4, 0, 0, 7); g.fill() }
  else if (face === 'cry') { g.beginPath(); g.ellipse(128, 148, 10, 8, 0, 0, 7); g.fill() }
  else if (face === 'worried' || face === 'cross') line(5, () => g.arc(128, 153, 10, Math.PI * 1.15, Math.PI * 1.85))
  else if (face === 'chew') { line(5, () => { g.moveTo(120, 145); g.quadraticCurveTo(124, 141, 128, 145); g.quadraticCurveTo(132, 149, 136, 145) }) }
  else if (face === 'sleepy') line(4.5, () => { g.moveTo(121, 145); g.lineTo(135, 145) })
  else line(5, () => g.arc(128, 136, 12, Math.PI * 0.2, Math.PI * 0.8))
}

/** Every expression sits in one picture, and a person changes face by swapping which part of it they show. */
function faceKit() {
  const cell = 256
  const map = canvasTexture(cell * 4, cell * FACE_ROWS * 2, (g) => {
    for (const lashes of [0, 1]) FACES.forEach((face, i) => {
      g.save()
      g.translate((i % 4) * cell, (Math.floor(i / 4) + lashes * FACE_ROWS) * cell)
      g.beginPath(); g.rect(1, 1, cell - 2, cell - 2); g.clip()
      g.scale(1, 1.2)
      drawFace(g, face, !!lashes)
      g.restore()
    })
  })
  const patches = [0, 1].map((lashes) => Object.fromEntries(FACES.map((face, i) => {
    const geo = new THREE.SphereGeometry(R * 1.004, 20, 16, Math.PI / 2 - 0.9, 1.8, Math.PI / 2 - 0.75, 1.5).scale(1.06, 0.98, 1)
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

  done(): THREE.BufferGeometry {
    const g = new THREE.Group()
    this.b.flush(g)
    return (g.children[0] as THREE.Mesh).geometry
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
  /** Head size compared with everyone else's. */
  headSize?: number
  torso: (t: Tailor, top: string) => void
  head: (t: Tailor, hair: string, top: string) => void
}

const SKIN = ['#f3cbaa', '#efc09b', '#e3ac82']
const DARK = ['#2a1e1a', '#3b2820', '#1f1a1c']

const shadeOf = (c: string, i: number) => shade(c, [0.08, -0.06, 0][i % 3])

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
      for (const s of [-1, 1]) t.geo('#23262c', new THREE.TorusGeometry(0.052, 0.0065, 7, 22), s * 0.083, HEAD - 0.012, 0.262, { ry: s * 0.27 })
      t.box('#23262c', 0.05, 0.009, 0.009, 0, HEAD, 0.274, 0.003)
    },
  },
  park: {
    skin: ['#dfa77e'], hair: ['#a9a6a2'], top: ['#f4f1e8'], legs: '#4b4237', shoes: '#2a2320', tall: 0.98,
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
      for (const s of [-1, 1]) t.ball('#cfccc6', 0.034, s * 0.03, HEAD - 0.052, 0.256, [1.25, 0.5, 0.5], { rz: s * -0.22 }, 12)
    },
  },
  sora: {
    skin: [SKIN[0]], hair: ['#4a2d22'], top: ['#f1ece2'], sleeve: ['#8c9cc0'], legs: '#3c4358', shoes: '#22242c', lashes: true,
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
    skin: ['#e6b48e'], hair: ['#bdb7b1'], top: ['#7b4f74'], legs: '#5d5468', shoes: '#8a4a3c', tall: 0.9,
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
      // The classic short perm
      for (let i = 0; i < 44; i++) {
        const up = 1 - (i / 44) * 1.25
        const a = i * 2.4
        const ring = Math.sqrt(Math.max(0, 1 - up * up))
        const [x, z] = [Math.sin(a) * ring, Math.cos(a) * ring]
        if (z > 0.55 && up < 0.62) continue
        t.ball(shadeOf(hair, i), 0.066, x * R * 1.07, HEAD + up * R * 1.02 + 0.012, z * R * 1.03 - 0.008, [1, 0.9, 1], {}, 9)
      }
      for (const s of [-1, 1]) t.geo('#b98f3a', new THREE.TorusGeometry(0.046, 0.005, 7, 20), s * 0.082, HEAD - 0.02, 0.263, { ry: s * 0.27 })
      t.box('#b98f3a', 0.05, 0.007, 0.007, 0, HEAD - 0.008, 0.275, 0.002)
    },
  },
  child: {
    skin: ['#f6d0b0'], hair: ['#2f211c'], top: ['#f4c62f'], legs: '#5b83b8', shoes: '#e8552b', lashes: true, tall: 0.64, headSize: 1.12,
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
    skin: SKIN, hair: DARK, top: ['#3c4c72', '#55575f', '#4a5b52'], legs: '#2c3240', shoes: '#241d1a',
    torso: (t, top) => {
      t.layer('#f6f3ea', 0.2, 0.53, 0.006, 0, 0.66)
      for (const s of [-1, 1]) { t.layer(top, -0.045, 0.5, 0.013, s * (Math.PI / 2 + 0.16), Math.PI - 0.4); t.box('#f6f3ea', 0.075, 0.024, 0.05, s * 0.052, 0.55, 0.07, 0.009, { rz: s * -0.5, ry: s * 0.35 }) }
      t.layer(top, -0.045, 0.2, 0.012, 0, 0.8)
      const tie = top === '#3c4c72' ? '#c8432f' : top === '#55575f' ? '#e0a63a' : '#7c3f5e'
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
    skin: SKIN, hair: ['#3b2820', '#2a1e1a', '#6b4028'], top: ['#fbf6ec', '#33363f', '#f3d9d2'], sleeve: ['#d9b98c', '#e8a08e', '#7f8fa3'], legs: '#3a3f4c', shoes: '#5a3a2c', lashes: true,
    torso: (t, top) => {
      const coat = top === '#fbf6ec' ? '#d9b98c' : top === '#33363f' ? '#e8a08e' : '#7f8fa3'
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
    skin: SKIN, hair: ['#57342a', '#2a1e1a', '#3b2820'], top: ['#e5a23c', '#7ba6a0', '#d9727a'], legs: '#f3e9dc', shoes: '#7a4630', lashes: true, tall: 0.97,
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
    skin: SKIN, hair: DARK, top: ['#c9563c', '#5b86a8', '#e9d9b8'], legs: '#5b6472', shoes: '#efe9dc',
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
      t.geo(hat, new THREE.SphereGeometry(R * 1.12, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.47).scale(1.06, 1.06, 1.03), 0, HEAD + 0.05, -0.015, { rx: -0.22 })
      t.geo(hat, new THREE.TorusGeometry(R * 1.12, 0.032, 9, 30).scale(1.06, 1.03, 1.35), 0, HEAD + 0.075, -0.02, { rx: Math.PI / 2 - 0.22 })
      t.ball('#ffffff', 0.062, 0, HEAD + 0.345, -0.08)
    },
  },
  tee: {
    skin: SKIN, hair: ['#2a1e1a', '#6a432a', '#2b2b33'], top: ['#2d4470', '#8a2f38', '#2f6148'], sleeve: ['#f4ecd8', '#f4ecd8', '#f4ecd8'], legs: '#56657e', shoes: '#f4f1ea',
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

/** Everyone who visits. Shapes are made once per outfit and shared. */
export class Cast {
  private wardrobe = new Map<string, Shapes>()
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

  private shapes(model: Model, version: number): Shapes {
    const key = `${model}${version}`
    const ready = this.wardrobe.get(key)
    if (ready) return ready
    const s = STYLES[model]
    const pick = (list: string[]) => list[version % list.length]
    const [skin, hair, top] = [pick(s.skin), pick(s.hair), pick(s.top)]
    const sleeve = s.sleeve ? pick(s.sleeve) : top
    const cut = (build: (t: Tailor) => void) => { const t = new Tailor(this.cloth); build(t); return t.done() }
    const arm = () => cut((t) => {
      const puffy = model === 'knit' ? 1.22 : 1
      t.limb(sleeve, 0.066 * puffy, 0.056 * puffy, 0.27)
      t.geo(model === 'tee' ? top : sleeve, new THREE.TorusGeometry(0.046 * puffy, 0.013, 7, 16), 0, -0.272, 0, { rx: Math.PI / 2 })
      t.ball(skin, 0.056, 0, -0.315, 0, [0.9, 1.05, 1], {}, 14)
    })
    const leg = () => cut((t) => {
      t.limb(s.legs, 0.088, 0.072, 0.41)
      if (model !== 'dress') t.geo(s.legs, new THREE.TorusGeometry(0.066, 0.012, 7, 16), 0, -0.405, 0, { rx: Math.PI / 2 })
      t.ball(s.shoes, 0.086, 0, -0.452, 0.028, [0.86, 0.6, 1.28], {}, 16)
      t.geo('#d8d2c6', new THREE.CylinderGeometry(0.076, 0.078, 0.02, 18).scale(0.9, 1, 1.32), 0, -0.489, 0.028)
    })
    const made: Shapes = {
      torso: cut((t) => {
        t.geo(model === 'knit' ? '#8f8578' : top, new THREE.LatheGeometry(BODY.map(([r, y]) => new THREE.Vector2(r, y)), 26).scale(1, 1, DEPTH))
        t.geo(skin, new THREE.CylinderGeometry(0.068, 0.078, 0.1, 14), 0, 0.565, 0)
        s.torso(t, top)
      }),
      head: cut((t) => {
        t.ball(skin, R, 0, HEAD, 0, [1.06, 0.98, 1], {}, 26)
        for (const e of [-1, 1]) t.ball(skin, 0.05, e * 0.262, HEAD - 0.02, -0.005, [0.5, 1, 0.8], {}, 12)
        s.head(t, hair, top)
      }),
      armL: arm(), armR: arm(), legL: leg(), legR: leg(),
      sticks: cut((t) => { for (const x of [-0.009, 0.009]) t.box('#c99a5e', 0.007, 0.007, 0.24, x, -0.345, 0.1, 0.002, { ry: x * 5, rx: 0.5 }) }),
      phone: cut((t) => { t.box('#1d2026', 0.075, 0.012, 0.14, 0, -0.372, 0.035, 0.005, { rx: 0.5 }); t.box('#a9d4ff', 0.064, 0.003, 0.124, 0, -0.3655, 0.0385, 0.001, { rx: 0.5 }) }),
      bag: cut((t) => {
        t.geo('#fbfaf5', new THREE.CylinderGeometry(0.075, 0.1, 0.2, 14).scale(1, 1, 0.6), 0.01, -0.5, 0)
        t.geo('#e8552b', new THREE.CylinderGeometry(0.0855, 0.093, 0.055, 14).scale(1.01, 1, 0.62), 0.01, -0.5, 0)
        for (const z of [-0.02, 0.02]) t.geo('#fbfaf5', new THREE.TorusGeometry(0.05, 0.007, 6, 12, Math.PI), 0.01, -0.4, z)
      }),
    }
    this.wardrobe.set(key, made)
    return made
  }

  make(model: Model, look: number): Person {
    const s = STYLES[model]
    const scale = 1.07 * (s.tall ?? 1) * (0.975 + (look % 6) * 0.01)
    const [cloth, skin] = [this.cloth.clone(), this.skin.clone()]
    ignoreShopLight(cloth, skin)
    return new Person(this.shapes(model, look % 3), this.kit.patches[s.lashes ? 1 : 0], cloth, skin, look, scale, s.headSize ?? 1, this.light)
  }
}

const POSE = { legL: 0, legR: 0, armL: 0, armR: 0, outL: 0, outR: 0, lean: 0, sway: 0, nod: 0, tilt: 0, bob: 0 }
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

  constructor(shapes: Shapes, faces: Record<Face, THREE.BufferGeometry>, cloth: THREE.MeshStandardMaterial, skin: THREE.MeshStandardMaterial, look: number, scale: number, head: number, light: { level: number }) {
    this.top = scale * (HIP + NECK + HEAD * 2 * 0.87 * head)
    this.light = light
    this.faces = faces
    this.materials = [cloth, skin]
    this.time = (look % 97) * 0.37
    const joint = (part: Part, parent: THREE.Object3D, x: number, y: number) => {
      const g = new THREE.Group()
      g.position.set(x, y, 0)
      g.add(new THREE.Mesh(shapes[part], cloth))
      parent.add(g)
      return g
    }
    const torso = joint('torso', this.body, 0, HIP)
    this.joints = {
      torso, head: joint('head', torso, 0, NECK), armL: joint('armL', torso, 0.193, SHOULDER), armR: joint('armR', torso, -0.193, SHOULDER),
      legL: joint('legL', this.body, 0.088, HIP), legR: joint('legR', this.body, -0.088, HIP),
    }
    for (const j of Object.values(this.joints)) j.rotation.order = 'YXZ'
    this.joints.head.scale.setScalar(0.87 * head)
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
    const p = { ...POSE, outL: 0.13, outR: 0.13, sway: Math.sin(t * 0.9) * 0.018, bob: Math.sin(t * 2.1) * 0.004 }
    const swing = Math.sin(t * 9)
    switch (this.motion) {
      case 'walk': return { ...p, legL: swing * 0.62, legR: -swing * 0.62, armL: -swing * 0.55, armR: swing * 0.55, sway: Math.cos(t * 9) * 0.05, lean: 0.05, bob: Math.abs(Math.cos(t * 9)) * 0.03, tilt: -Math.cos(t * 9) * 0.035 }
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
    if (this.motion === 'cry') return speaking && t % 0.5 < 0.2 ? 'talk' : 'cry'
    if (this.motion === 'drunk' && !speaking) return t % 3.1 < 1.2 ? 'blink' : 'sleepy'
    if (speaking && t % 0.42 < 0.2) return 'talk'
    if (t % 3.7 < 0.13) return 'blink'
    if (this.motion === 'sit' && !speaking) return this.bite(t) > 0.8 ? 'talk' : t % 6 < 3 ? 'chew' : mood > 60 ? 'happy' : 'chew'
    if (mood < 30) return 'cross'
    if (mood < 55) return 'worried'
    return speaking || mood > 88 ? 'happy' : 'calm'
  }

  /** `face` is where to look, as an angle relative to the body. `glow` is how much shop light reaches them. */
  update(dt: number, seat: number, face: number, glow: number) {
    for (const m of this.materials) m.envMapIntensity = 1.02 * this.light.level * glow
    this.time += dt * (this.motion === 'walk' ? this.speed : 1)
    const goal = this.target(this.time)
    const k = this.motion === 'walk' ? Math.min(1, dt * 22) : Math.min(1, dt * 9)
    const p = this.pose
    for (const key of Object.keys(p) as (keyof Pose)[]) p[key] += (goal[key] - p[key]) * k
    this.turn += (THREE.MathUtils.clamp(face, -1.1, 1.1) - this.turn) * Math.min(1, dt * 5)
    const j = this.joints
    this.body.position.y = (seat + p.bob) / this.group.scale.y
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

  dispose() { for (const m of this.materials) m.dispose() }
}
