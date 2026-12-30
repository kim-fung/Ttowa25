import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Variant } from './data'
import { lottery, shade, text, type Draw } from './paint'

/** Fried chicken and everything else in the hot case. Each is one shape and one picture: printed paper above, food below. */
export type HotPack = 'bucket' | 'bites' | 'skewer' | 'corndog'

type Area = [u0: number, v0: number, u1: number, v1: number]
const PAPER: Area = [0, 0.5, 1, 1]
/** The middle of the printed paper, for low trays that would squash all of it. */
const LABEL: Area = [0, 0.6, 0.5, 0.9]
const FOOD: Area = [0.01, 0.01, 0.49, 0.49]
const BONE: Area = [0.53, 0.05, 0.63, 0.45]
const WOOD: Area = [0.7, 0.05, 0.8, 0.45]
const LEEK: Area = [0.87, 0.05, 0.97, 0.45]

/** Points a shape at its part of the picture. */
function paint(geo: THREE.BufferGeometry, [u0, v0, u1, v1]: Area) {
  const { uv } = geo.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0))
  return geo
}

/** Spun round its middle, with the picture spaced by height so print keeps its shape. */
function turned(points: number[][], segments: number) {
  const geo = new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments)
  const { position, uv } = geo.attributes
  const ys = points.map((p) => p[1])
  const [low, high] = [Math.min(...ys), Math.max(...ys)]
  for (let i = 0; i < uv.count; i++) uv.setY(i, (position.getY(i) - low) / (high - low))
  return geo.rotateY(Math.PI / 2)
}

/** Pushes the surface in and out, the way batter fries. Points in the same place move together, so nothing splits. */
function crunch(geo: THREE.BufferGeometry, amount: number) {
  const { position: p, normal: n } = geo.attributes
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const bump = amount * Math.sin(x * 310 + y * 90) * Math.sin(y * 270 + 1) * Math.sin(z * 290 + 2)
    p.setXYZ(i, x + n.getX(i) * bump, y + n.getY(i) * bump, z + n.getZ(i) * bump)
  }
  geo.computeVertexNormals()
  return geo
}

const ball = (r: number, few: boolean) => crunch(new THREE.SphereGeometry(r, few ? 6 : 12, few ? 4 : 9), r * 0.16)

/** A folded paper tray, narrower at the bottom. */
function tray(w: number, h: number, d: number) {
  const geo = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0)
  const { position: p } = geo.attributes
  for (let i = 0; i < p.count; i++) if (p.getY(i) < h / 2) p.setXYZ(i, p.getX(i) * 0.84, 0, p.getZ(i) * 0.8)
  geo.computeVertexNormals()
  return paint(geo, LABEL)
}

/** `few` is for the copies on the shelf. */
export function hotShape(pack: HotPack, few: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  if (pack === 'bucket') {
    parts.push(paint(turned([[0.033, 0], [0.047, 0.082], [0.049, 0.085], [0.044, 0.086], [0, 0.078]], few ? 10 : 24), PAPER))
    // Three drumsticks, bones up
    for (let i = 0; i < 3; i++) {
      const [a, n] = [0.5 + i * 2.1, few ? 7 : 14]
      const leg = [
        paint(crunch(turned([[0, -0.034], [0.019, -0.027], [0.027, -0.008], [0.023, 0.012], [0.012, 0.03], [0, 0.034]], n), 0.0035), FOOD),
        paint(new THREE.CylinderGeometry(0.0055, 0.006, 0.034, few ? 5 : 8, 1, true).translate(0, 0.044, 0), BONE),
        paint(new THREE.SphereGeometry(0.0095, few ? 5 : 9, few ? 3 : 6).scale(1.25, 0.8, 1).translate(0, 0.062, 0), BONE),
      ]
      for (const g of leg) parts.push(g.rotateZ(-0.34).rotateY(a).translate(Math.cos(a) * 0.02, 0.097, -Math.sin(a) * 0.02))
    }
  } else if (pack === 'bites') {
    parts.push(tray(0.13, 0.036, 0.095))
    const rnd = lottery(5)
    for (const [y, xs, zs] of [[0.04, [-0.042, -0.002, 0.04], [-0.024, 0.024]], [0.064, [-0.022, 0.02], [0]]] as const) for (const x of xs) for (const z of zs) {
      parts.push(paint(ball(0.0225 + rnd() * 0.003, few), FOOD).rotateY(rnd() * 6).translate(x + (rnd() - 0.5) * 0.008, y, z + (rnd() - 0.5) * 0.008))
    }
  } else if (pack === 'skewer') {
    parts.push(paint(turned([[0.015, 0], [0.022, 0.04], [0, 0.037]], few ? 7 : 16), PAPER))
    parts.push(paint(new THREE.CylinderGeometry(0.0026, 0.0026, 0.05, 5).translate(0, 0.14, 0), WOOD))
    for (let i = 0; i < 3; i++) {
      parts.push(paint(ball(0.02, few), FOOD).scale(1, 0.8, 0.9).rotateY(i * 2).translate(0, 0.053 + i * 0.037, 0))
      if (i < 2) parts.push(paint(new THREE.CylinderGeometry(0.0135, 0.0135, 0.011, few ? 7 : 12).translate(0, 0.0715 + i * 0.037, 0), LEEK))
    }
  } else {
    parts.push(tray(0.125, 0.026, 0.06))
    const r = 0.0225
    const end = (s: number) => [0.35, 0.75, 1].map((k) => [r * Math.sin(k * Math.PI * 0.5), s * (0.058 - 0.02 * (1 - Math.cos(k * Math.PI * 0.5)))])
    const dog = turned([[0, -0.058], ...end(-1), ...end(1).reverse(), [0, 0.058]], few ? 8 : 16)
    parts.push(paint(crunch(dog, 0.0016), FOOD).rotateZ(-Math.PI / 2).translate(-0.004, 0.035, 0))
    parts.push(paint(new THREE.CylinderGeometry(0.0034, 0.0034, 0.045, 5).rotateZ(Math.PI / 2).translate(0.07, 0.035, 0), WOOD))
  }
  return mergeGeometries(parts)
}

/** How each flavour comes out of the fryer: the batter, its darker edges and what is scattered on it. */
const COOKED: Record<string, { base: string; bits?: string; top?: 'ketchup' | 'cubes' }> = {
  Crispy: { base: '#d58a34' }, 'Spicy glazed': { base: '#b23a1c', bits: '#fff0c4' },
  Salted: { base: '#c08248' }, 'Hot sauce': { base: '#a5301a', bits: '#fff0c4' },
  Sweet: { base: '#c4552a', bits: '#fff0c4' }, 'Soy garlic': { base: '#7d4a22', bits: '#f2dcae' },
  Mozzarella: { base: '#d8943c', top: 'ketchup' }, Potato: { base: '#cf8c36', top: 'cubes' },
}

export const hotFace = (v: Variant): Draw => (g, w, h) => {
  const { base, bits, top } = COOKED[v.en]
  const rnd = lottery(23)
  const half = h / 2
  // Paper, printed twice so there is always a front
  g.fillStyle = v.color
  g.fillRect(0, 0, w, half)
  g.fillStyle = v.accent
  g.fillRect(0, half * 0.05, w, half * 0.06)
  g.fillRect(0, half * 0.89, w, half * 0.06)
  for (const x of [w * 0.25, w * 0.75]) {
    text(g, v.ko, x, half * 0.43, half * 0.36, v.accent, { max: w * 0.4 })
    text(g, v.en, x, half * 0.7, half * 0.18, v.accent, { max: w * 0.34 })
  }
  // Batter, with darker hollows and lighter ridges
  g.save()
  g.beginPath()
  g.rect(0, half, w / 2, half)
  g.clip()
  g.fillStyle = base
  g.fillRect(0, half, w / 2, half)
  for (let i = 0; i < 260; i++) {
    g.globalAlpha = 0.28
    g.fillStyle = shade(base, i % 2 ? 0.3 : -0.35)
    g.beginPath()
    g.ellipse(rnd() * w * 0.5, half + rnd() * half, 2 + rnd() * 7, 1.5 + rnd() * 4, rnd() * 3, 0, 7)
    g.fill()
  }
  g.globalAlpha = 1
  if (bits) for (let i = 0; i < 46; i++) {
    g.fillStyle = bits
    g.beginPath()
    g.ellipse(rnd() * w * 0.5, half + rnd() * half, 2.6, 1.5, rnd() * 3, 0, 7)
    g.fill()
  }
  if (top === 'cubes') for (let i = 0; i < 44; i++) {
    const [x, y, s] = [rnd() * w * 0.5, half + rnd() * half, 9 + rnd() * 6]
    g.fillStyle = '#a8621f'
    g.fillRect(x - 1, y + 1, s + 2, s * 0.65 + 2)
    g.fillStyle = i % 3 ? '#f0c877' : '#e3ad55'
    g.fillRect(x, y, s, s * 0.65)
  }
  if (top === 'ketchup') for (const x of [0.0625, 0.1875, 0.3125, 0.4375]) {
    g.strokeStyle = '#c4231a'
    g.lineWidth = w * 0.017
    g.lineJoin = g.lineCap = 'round'
    g.beginPath()
    for (let i = 0; i <= 9; i++) g.lineTo(w * (x + (i % 2 ? 0.036 : -0.036)), half * (1.2 + i * 0.068))
    g.stroke()
  }
  g.restore()
  // Bone, wood and leek
  ;['#f3e8d0', '#d8b27c', '#a5cc74'].forEach((c, i) => { g.fillStyle = c; g.fillRect(w * (0.5 + i / 6), half, w / 6 + 1, half) })
}
