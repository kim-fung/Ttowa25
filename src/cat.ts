import * as THREE from 'three'
import { Builder } from './build'
import type { Fur, OutfitId } from './looks'
import type { Materials } from './materials'
import { BRAND } from './paint'

/** The cat, sitting down, in the fur and outfit it was given. The tail is separate so it can sway. */
export function buildCat({ inside: { matte, gloss } }: Materials, fur: Fur, outfit: OutfitId): { body: THREE.Group; tail: THREE.Group } {
  const { base, light, stripes, points = base, patches, eyes = '#9ad04a' } = fur
  const make = (build: (b: Builder) => void) => { const [g, b] = [new THREE.Group(), new Builder()]; build(b); b.flush(g); return g }
  const striped = stripes ? { shade: (_x: number, y: number, z: number) => (Math.sin(y * 95 + z * 40) > 0.45 ? 0.62 : 1) } : {}
  const body = make((b) => {
    const ball = (c: string, r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, o = {}, m: THREE.Material = matte) => b.add(m, c, new THREE.SphereGeometry(r, 18, 14).scale(sx, sy, sz), x, y, z, o)
    ball(base, 0.1, 0.95, 1.05, 1.15, 0, 0.1, -0.05, striped)
    ball(base, 0.085, 0.86, 1.3, 0.85, 0, 0.18, 0.03, { ...striped, rx: 0.2 })
    ball(light, 0.05, 0.9, 1.4, 0.7, 0, 0.17, 0.075)
    ball(base, 0.068, 1.08, 0.95, 0.98, 0, 0.315, 0.06, stripes ? { shade: (x: number, y: number) => (y > 0.03 && Math.sin(x * 160) > 0.3 ? 0.62 : 1) } : {})
    ball(fur.points ?? light, 0.03, 1.2, 0.8, 0.9, 0, 0.297, 0.112)
    ball('#d9707a', 0.007, 1.3, 0.8, 1, 0, 0.308, 0.138)
    if (patches) {
      const [warm, dark] = patches
      ball(warm, 0.052, 1, 0.8, 1, 0.03, 0.335, 0.052)
      ball(dark, 0.044, 0.9, 0.85, 1, -0.036, 0.338, 0.038)
      ball(warm, 0.07, 0.8, 1, 1.1, -0.045, 0.125, -0.07)
      ball(dark, 0.06, 0.9, 1, 1, 0.045, 0.19, -0.02)
      ball(dark, 0.05, 1, 0.7, 1, 0.02, 0.15, -0.125)
    }
    for (const s of [-1, 1]) {
      b.add(matte, patches ? patches[s > 0 ? 0 : 1] : points, new THREE.ConeGeometry(0.028, 0.055, 4), s * 0.042, 0.385, 0.05, { rz: -s * 0.22, ry: 0.78 })
      b.add(matte, '#e8b0a0', new THREE.ConeGeometry(0.016, 0.036, 4), s * 0.041, 0.38, 0.06, { rz: -s * 0.22, ry: 0.78 })
      ball(eyes, 0.0125, 1, 1, 0.6, s * 0.027, 0.325, 0.117, {}, gloss)
      ball('#111', 0.0075, 0.6, 1.2, 0.6, s * 0.027, 0.325, 0.1225, {}, gloss)
      ball(fur.points ?? light, 0.026, 0.95, 0.7, 1.4, s * 0.035, 0.018, 0.1)
      b.add(matte, points, new THREE.CapsuleGeometry(0.0235, 0.105, 5, 14), s * 0.035, 0.08, 0.083)
      ball(base, 0.05, 0.75, 0.9, 1.3, s * 0.075, 0.048, -0.02, striped)
    }
    OUTFIT[outfit]?.(b, matte, gloss)
  })
  const tail = make((b) => {
    const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0.09, -0.005, -0.03], [0.17, -0.005, 0.03], [0.19, 0, 0.12], [0.16, 0.01, 0.18]].map(([x, y, z]) => new THREE.Vector3(x, y, z)))
    b.ball(matte, patches?.[1] ?? points, 0.0182, 0.16, 0.01, 0.18, 12)
    b.add(matte, patches?.[1] ?? points, new THREE.TubeGeometry(curve, 24, 0.018, 10), 0, 0, 0, stripes ? { shade: (x, _y, z) => (Math.sin((x + z) * 110) > 0.3 ? 0.62 : 1) } : {})
  })
  tail.position.set(0.03, 0.03, -0.14)
  return { body, tail }
}

type Wear = (b: Builder, matte: THREE.Material, gloss: THREE.Material) => void
/** A ring round the neck, tipped forwards a little. */
const ring = (b: Builder, m: THREE.Material, c: string, r: number, thick: number, y = 0.256) => b.add(m, c, new THREE.TorusGeometry(r, thick, 10, 30).rotateX(Math.PI / 2), 0, y, 0.05, { rx: 0.24 })
/** Part of the chest, a little bigger than the cat and open at the front by `gap` either way. */
const wrap = (grow: number, gap: number, from: number, to: number) => new THREE.SphereGeometry(0.085 * grow, 30, 12, Math.PI / 2 + gap, Math.PI * 2 - gap * 2, from, to - from).scale(0.9, 1.3, 0.92)

const OUTFIT: Partial<Record<OutfitId, Wear>> = {
  collar: (b, matte, gloss) => {
    ring(b, matte, '#c8322b', 0.053, 0.0075)
    b.ball(gloss, '#f2c14a', 0.0135, 0, 0.236, 0.112, 14)
    b.box(matte, '#6d4a12', 0.016, 0.0025, 0.004, 0, 0.233, 0.1245)
  },
  bow: (b, matte) => {
    ring(b, matte, '#2b5488', 0.053, 0.005)
    for (const s of [-1, 1]) b.add(matte, '#3a6fb0', new THREE.ConeGeometry(0.021, 0.036, 12).scale(1, 1, 0.55), s * 0.02, 0.242, 0.116, { rz: s * Math.PI / 2 })
    b.ball(matte, '#28507f', 0.0095, 0, 0.242, 0.12, 12)
  },
  scarf: (b, matte) => {
    ring(b, matte, '#c9433a', 0.056, 0.019, 0.25)
    b.ball(matte, '#b83a32', 0.017, 0.026, 0.236, 0.108, 12)
    b.round(matte, '#c9433a', 0.036, 0.085, 0.015, 0.028, 0.197, 0.115, 0.006, { rz: 0.1, rx: -0.06 })
    for (const y of [0.186, 0.168]) b.round(matte, '#fff3dc', 0.037, 0.008, 0.0165, 0.0285 + (0.197 - y) * 0.1, y, 0.116, 0.003, { rz: 0.1, rx: -0.06 })
    for (let i = 0; i < 4; i++) b.box(matte, '#fff3dc', 0.004, 0.012, 0.004, 0.02 + i * 0.008, 0.15, 0.117)
  },
  cap: (b, matte) => {
    b.add(matte, BRAND.main, new THREE.SphereGeometry(0.052, 22, 10, 0, 7, 0, Math.PI / 2).scale(0.84, 0.9, 1.05), 0, 0.357, 0.054, { rx: 0.12 })
    b.tube(matte, BRAND.dark, 0.0445, 0.0445, 0.007, 0, 0.359, 0.056, { rx: 0.12 }, 24)
    b.add(matte, BRAND.dark, new THREE.CylinderGeometry(0.036, 0.036, 0.005, 22).scale(1, 1, 0.95), 0, 0.354, 0.104, { rx: 0.26 })
    b.round(matte, '#fff6e6', 0.03, 0.02, 0.004, 0, 0.381, 0.1015, 0.002, { rx: -0.45 })
    b.ball(matte, BRAND.stripe, 0.007, 0, 0.405, 0.05, 8)
  },
  vest: (b, matte, gloss) => {
    const at = [0, 0.18, 0.03] as const
    b.add(matte, BRAND.main, wrap(1.1, 0.42, 0.62, 2.1), ...at, { rx: 0.2 })
    b.add(matte, BRAND.stripe, wrap(1.12, 0.42, 1.42, 1.56), ...at, { rx: 0.2 })
    b.add(matte, BRAND.dark, wrap(1.12, 0.42, 1.95, 2.1), ...at, { rx: 0.2 })
    b.add(matte, BRAND.dark, wrap(1.125, 0.42, 0.6, 0.72), ...at, { rx: 0.2 })
    // A name badge, as the rest of the staff have
    b.round(gloss, '#fffaf0', 0.03, 0.018, 0.004, 0.044, 0.2, 0.108, 0.002, { ry: 0.55, rx: -0.1 })
    b.box(matte, BRAND.dark, 0.02, 0.003, 0.001, 0.0453, 0.2, 0.1105, { ry: 0.55, rx: -0.1 })
  },
  kimbap: (b, matte) => {
    // Rice on both sides and the seaweed round the bottom, with a face poking out of the top
    const slab = (w: number, h: number, d: number, r: number) => {
      const shape = new THREE.Shape()
      shape.moveTo(-w / 2 + r, 0)
      shape.lineTo(w / 2 - r, 0)
      shape.quadraticCurveTo(w / 2, 0, w / 2 - r * 0.5, r * 0.9)
      shape.lineTo(r * 0.55, h - r * 0.6)
      shape.quadraticCurveTo(0, h, -r * 0.55, h - r * 0.6)
      shape.lineTo(-w / 2 + r * 0.5, r * 0.9)
      shape.quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0)
      return new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -d / 2)
    }
    b.add(matte, '#fdfcf7', slab(0.29, 0.31, 0.235, 0.05), 0, 0.03, -0.018)
    b.round(matte, '#20261f', 0.13, 0.145, 0.264, 0, 0.09, -0.018, 0.008)
    for (let i = 0; i < 26; i++) {
      const [a, y] = [(i * 0.618) % 1, 0.05 + ((i * 0.377) % 1) * 0.15]
      const x = (a - 0.5) * 2 * (0.115 - y * 0.4)
      if (Math.abs(x) > 0.072 || y > 0.17) for (const s of [-1, 1]) b.ball(matte, '#eee9db', 0.006, x, y, -0.018 + s * 0.1285, 6)
    }
  },
}
