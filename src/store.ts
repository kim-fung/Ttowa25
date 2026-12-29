import * as THREE from 'three'
import { Builder } from './build'
import { BORN_BY, PRODUCTS, RULES, type Product } from './data'
import {
  BASKETS, BINS, BREAKER, BURNERS, COOLER, COUNTER, CUP_TABLE, DOOR, DROPOFF, ENDS, FREEZER, FRIDGE, GONDOLA_A, GONDOLA_B, GONDOLA_C, LIBRARY, RACK, SEATS, STATION, WALLS,
  WALL_RACK, WATER_STACK, WINDOW_BAR,
} from './layout'
import { CEILING, type Materials } from './materials'
import { PALETTE, lottery, shade, text, type Draw } from './paint'
import { CUBBY, TIERS, UPPER } from './stock'

const WHITE = '#e2e1dd'
const DARK = '#2c3036'

const crate: Draw = (g, w, h) => {
  g.fillStyle = '#c39a6b'
  g.fillRect(0, 0, w, h)
  const rnd = lottery(3)
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '90,60,30' : '230,200,160'},.09)`; g.fillRect(rnd() * w, rnd() * h, 14, 1.4) }
}

/** Printed shipping carton, used in the storeroom and in the player's hands. */
export const cartonFace = (p: Product): Draw => (g, w, h) => {
  crate(g, w, h)
  g.fillStyle = 'rgba(226,205,160,.85)'
  g.fillRect(0, h * 0.02, w, h * 0.1)
  const [first] = p.variants
  const ink = shade(first.color, first.color > '#c' ? -0.45 : -0.1)
  g.fillStyle = ink
  g.fillRect(w * 0.06, h * 0.2, w * 0.88, h * 0.5)
  text(g, p.ko, w / 2, h * 0.39, h * 0.27, '#fff', { max: w * 0.8 })
  text(g, p.name, w / 2, h * 0.59, h * 0.13, '#fff', { max: w * 0.8 })
  g.strokeStyle = '#5a3d20'
  g.lineWidth = 2
  for (const x of [0.08, 0.17]) { g.strokeRect(w * x, h * 0.77, w * 0.07, h * 0.15) }
  text(g, '↑↑', w * 0.16, h * 0.845, h * 0.1, '#5a3d20')
  text(g, '또와25 물류', w * 0.92, h * 0.85, h * 0.1, '#5a3d20', { align: 'right' })
}

/** Everything inside the store that never moves. */
export function buildStore(scene: THREE.Scene, m: Materials) {
  // The shell lets ceiling light through, while everything standing in the room casts a shadow.
  const shell = new Builder()
  let b = shell
  const { matte, gloss, steel, oak, glow, lit, print, signs } = m.inside
  const sign = (mat: THREE.Material, w: number, h: number, px: number, draw: Draw, x: number, y: number, z: number, ry = 0, rx = 0) => b.add(mat, '#fff', signs.sign(w, h, px, draw), x, y, z, { ry, rx })
  const grounded = (h: number, dark = 0.72) => ({ shade: (_: number, y: number) => dark + (1 - dark) * Math.min(1, (y + h / 2) / h) })

  /* Room */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 9.1).rotateX(-Math.PI / 2), m.inside.floor)
  floor.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(floor.geometry.attributes.position.count * 3).fill(1), 3))
  floor.position.set(0, 0.004, 0)
  floor.receiveShadow = true
  scene.add(floor)
  b.box(matte, '#8f8c86', 6, 0.02, 3.5, -3, -0.006, -6.25)
  for (const w of WALLS) if (w.z0 !== 4.5) b.block(matte, '#f6f3ec', w, 0, CEILING, grounded(CEILING, 0.86))
  b.box(matte, '#a9a59d', 6.2, CEILING, 0.2, -3, CEILING / 2, -8.1)
  b.box(matte, '#f6f3ec', 1.2, CEILING - 2.15, 0.2, -4.8, 2.15 + (CEILING - 2.15) / 2, -4.6)
  b.box(steel, '#9aa0a6', 0.06, 2.15, 0.22, -5.4, 1.075, -4.6)
  b.box(steel, '#9aa0a6', 0.06, 2.15, 0.22, -4.2, 1.075, -4.6)
  for (const x of [-5.99, 5.99]) b.box(gloss, '#6d6a66', 0.02, 0.1, 9, x, 0.05, 0)

  /* Lit band above the wall units, like the striped canopies in older Korean stores */
  const band = (w: number, x: number, z: number, ry: number) => b.at(x, 2.55, z, ry, () => {
    b.round(gloss, WHITE, w, 0.42, 0.12, 0, 0, 0.06, 0.02)
    b.box(glow, '#fff6e6', w - 0.04, 0.36, 0.01, 0, 0, 0.125)
    b.box(glow, PALETTE.persimmon, w - 0.04, 0.13, 0.012, 0, 0.09, 0.126)
    b.box(glow, '#f4a259', w - 0.04, 0.035, 0.012, 0, 0, 0.126)
    b.box(glow, '#27406e', w - 0.04, 0.05, 0.012, 0, -0.1, 0.126)
  })
  band(9.8, 0.98, -4.49, 0)
  band(8.9, 5.99, 0, -Math.PI / 2)
  band(8.9, -5.99, 0, Math.PI / 2)
  const banner = (ko: string, en: string, w: number): [number, number, number, Draw] => [w, 0.36, w * 330, (g, pw, ph) => {
    g.fillStyle = '#fff6e6'
    g.fillRect(0, 0, pw, ph)
    text(g, ko, pw * 0.03, ph * 0.52, ph * 0.62, PALETTE.deep, { align: 'left', max: pw * 0.5 })
    text(g, en, pw * 0.97, ph * 0.56, ph * 0.38, '#27406e', { align: 'right', max: pw * 0.44 })
  }]
  sign(lit, ...banner('신선식품', 'Fresh food', 1.9), 0, 2.55, -4.355)
  sign(lit, ...banner('음료 · 주류', 'Drinks', 1.7), 4.6, 2.55, -4.355)
  sign(lit, ...banner('라면 도서관', 'Ramyeon Library', 3), -5.855, 2.55, -1.4, Math.PI / 2)
  sign(lit, ...banner('또와25', 'Come again', 1.7), 5.855, 2.55, 2, -Math.PI / 2)

  /* Ceiling: panels, long bare tubes, air conditioning and a camera */
  b.box(glow, '#d3d2cc', 12.4, 0.12, 9.3, 0, CEILING + 0.06, 0)
  b.box(matte, '#b9b6af', 6.2, 0.12, 3.6, -3, CEILING + 0.06, -6.4)
  for (let x = -5.4; x <= 5.5; x += 0.6) b.box(glow, '#b4b3ac', 0.012, 0.006, 9, x, CEILING - 0.002, 0)
  for (let z = -4.2; z <= 4.5; z += 0.6) b.box(glow, '#b4b3ac', 12, 0.006, 0.012, 0, CEILING - 0.002, z)
  for (const x of [-4.35, -1.5, 1.35, 4.5]) for (const z of [-2.75, 0, 2.75]) {
    b.round(gloss, '#fbfbf8', 0.16, 0.05, 2.62, x, CEILING - 0.03, z, 0.015)
    for (const dx of [-0.04, 0.04]) b.tube(glow, '#fffdf6', 0.017, 0.017, 2.54, x + dx, CEILING - 0.068, z, { rx: Math.PI / 2 }, 8)
  }
  b.tube(glow, '#ffeccb', 0.017, 0.017, 1.2, -3, CEILING - 0.05, -6.2, { rz: Math.PI / 2 }, 8)
  b.round(gloss, '#f2f1ec', 0.95, 0.05, 0.95, -0.05, CEILING - 0.03, 0.3, 0.02)
  b.box(matte, '#a7a9aa', 0.5, 0.01, 0.5, -0.05, CEILING - 0.058, 0.3)
  for (const [dx, dz, w, d] of [[0, 0.36, 0.62, 0.07], [0, -0.36, 0.62, 0.07], [0.36, 0, 0.07, 0.62], [-0.36, 0, 0.07, 0.62]]) b.box(matte, '#4a4d50', w, 0.01, d, -0.05 + dx, CEILING - 0.058, 0.3 + dz)
  for (const [x, z] of [[2.6, -2.9], [2.7, 3.7]]) {
    b.tube(gloss, '#f2f1ec', 0.07, 0.07, 0.03, x, CEILING - 0.015, z)
    b.add(gloss, '#0d0e10', new THREE.SphereGeometry(0.055, 14, 8, 0, 7, Math.PI / 2, Math.PI / 2), x, CEILING - 0.03, z)
  }

  b = new Builder()

  /* Open chiller */
  const { x0, x1, z0, z1 } = COOLER
  b.block(gloss, '#f4f6f6', { x0, x1, z0, z1: z0 + 0.1 }, 0, 2.2, { shade: () => 0.9 })
  b.block(gloss, '#e4e7e8', { x0, x1, z0, z1 }, 0, 0.3, grounded(0.3, 0.5))
  b.box(matte, DARK, x1 - x0, 0.14, 0.01, 0, 0.1, z1 + 0.003)
  for (let x = x0 + 0.2; x < x1; x += 0.05) b.box(matte, '#0d0f11', 0.02, 0.09, 0.004, x, 0.1, z1 + 0.009)
  b.block(gloss, '#f4f6f6', { x0, x1, z0, z1: z1 - 0.05 }, 2.02, 2.24)
  b.box(glow, '#f3fbff', x1 - x0 - 0.1, 0.02, 0.05, 0, 2.005, z1 - 0.12)
  for (const x of [x0, 0, x1]) b.round(gloss, WHITE, 0.05, 2.22, 0.7, x, 1.11, (z0 + z1) / 2, 0.015)

  /* Glass-door fridges */
  b.block(gloss, '#e9eef0', { ...FRIDGE, z1: FRIDGE.z0 + 0.08 }, 0, 2.2, { shade: () => 0.4 })
  b.block(gloss, DARK, FRIDGE, 0, 0.24, grounded(0.24, 0.5))
  b.block(gloss, DARK, { ...FRIDGE, z1: FRIDGE.z1 - 0.02 }, 2.04, 2.24)
  for (let i = 0; i <= 4; i++) {
    const x = FRIDGE.x0 + i * 0.65
    b.box(gloss, DARK, 0.045, 1.84, 0.68, Math.min(5.97, x), 1.13, -4.15)
    b.box(glow, '#e9f6ff', 0.012, 1.7, 0.02, Math.min(5.94, x + (i === 4 ? -0.03 : 0.03)), 1.13, FRIDGE.z1 - 0.07)
    if (i === 4) continue
    b.box(gloss, DARK, 0.62, 0.05, 0.03, x + 0.325, 2.01, FRIDGE.z1)
    b.box(gloss, DARK, 0.62, 0.05, 0.03, x + 0.325, 0.27, FRIDGE.z1)
    b.box(gloss, DARK, 0.03, 1.74, 0.03, x + 0.03, 1.14, FRIDGE.z1)
    b.box(gloss, DARK, 0.03, 1.74, 0.03, x + 0.62, 1.14, FRIDGE.z1)
    b.round(steel, '#d5d9dc', 0.02, 0.5, 0.03, x + 0.58, 1.15, FRIDGE.z1 + 0.035)
  }
  const doors = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.74), m.glassIn)
  doors.position.set(4.7, 1.14, FRIDGE.z1 + 0.004)
  scene.add(doors)

  /* Shelves, price rails and little price tickets */
  const rnd = lottery(21)
  const flat = new THREE.PlaneGeometry(1, 1)
  const ticket = (c: string, w: number, h: number, x: number, y: number, z: number, rz = 0) => b.add(matte, c, flat.clone().scale(w, h, 1), x, y, z, { rz })
  const rail = (xa: number, xb: number, y: number, z: number) => {
    b.box(gloss, '#f7f5ef', xb - xa, 0.038, 0.012, (xa + xb) / 2, y - 0.018, z + 0.006)
    for (let x = xa + 0.1; x < xb - 0.05; x += 0.15 + rnd() * 0.07) {
      const deal = rnd() < 0.16
      ticket(deal ? '#f5c518' : '#ffffff', 0.058, 0.034, x, y - 0.018, z + 0.0135)
      ticket(deal ? '#c0281c' : '#3b3f46', 0.034, 0.009, x + 0.004, y - 0.014, z + 0.0152)
    }
  }
  const shelf = (tiers: number[], xa: number, xb: number, za: number, zb: number, color: string, rails = true) => {
    for (const y of tiers) {
      b.box(gloss, color, xb - xa, 0.022, zb - za, (xa + xb) / 2, y - 0.011, (za + zb) / 2, { shade: (_x, y, z) => (y < 0 ? 0.5 : 1) * (0.5 + 0.5 * (z / (zb - za) + 0.5)) })
      if (rails) rail(xa, xb, y, zb)
    }
  }
  shelf(TIERS.cooler, x0, x1, z0 + 0.08, z1, '#e2e5e6')
  shelf(TIERS.fridge, FRIDGE.x0, FRIDGE.x1, FRIDGE.z0 + 0.06, FRIDGE.z1 - 0.08, '#dfe5e8', false)
  for (const y of TIERS.cooler) b.box(glow, '#eef9ff', x1 - x0 - 0.1, 0.008, 0.016, 0, y - 0.026, z1 - 0.035)
  for (const r of [GONDOLA_A, GONDOLA_B, GONDOLA_C]) {
    const mid = (r.z0 + r.z1) / 2
    const deep = r.z1 - r.z0
    b.block(gloss, '#efeeea', { ...r, z0: mid - 0.012, z1: mid + 0.012 }, 0.1, 1.52)
    b.block(gloss, '#50555c', { ...r, z0: r.z0 + 0.03, z1: r.z1 - 0.03 }, 0, 0.105, grounded(0.1, 0.5))
    for (const turn of [0, Math.PI]) b.at((r.x0 + r.x1) / 2, 0, mid, turn, () => {
      const half = (r.x1 - r.x0) / 2
      shelf(TIERS.gondolaA, -half, half, 0, deep / 2, '#e4e2dd')
      for (let x = -half + 1.225; x < half - 0.5; x += 1.225) b.box(steel, '#b9bdc1', 0.022, 1.42, 0.02, x, 0.81, 0.02)
    })
    for (const x of [r.x0, r.x1]) {
      b.round(gloss, WHITE, 0.03, 1.53, deep - 0.03, x, 0.765, mid, 0.01)
      b.box(gloss, PALETTE.persimmon, 0.034, 0.05, deep - 0.02, x, 1.49, mid)
    }
    b.box(gloss, WHITE, r.x1 - r.x0, 0.03, 0.06, (r.x0 + r.x1) / 2, 1.525, mid)
  }

  /* Displays on the till end of each aisle */
  ENDS.forEach((r, i) => b.at(r.x1, 0, (r.z0 + r.z1) / 2, Math.PI / 2, () => {
    b.box(gloss, '#50555c', 0.64, 0.1, 0.34, 0, 0.05, -0.18)
    shelf(TIERS.end, -0.33, 0.33, -0.36, 0, '#e4e2dd')
    for (const s of [-1, 1]) b.round(gloss, WHITE, 0.024, 1.46, 0.36, s * 0.334, 0.73, -0.18, 0.008)
    const [ko, en, c] = ([['겨울 준비', 'Winter picks', '#b3261e'], ['오늘의 간식', 'Snack of the day', '#2f7d4a'], ['신상 과자', 'Just arrived', '#23598f']] as const)[i]
    b.add(print, '#fff', signs.sign(0.66, 0.24, 300, (g, w, h) => {
      g.fillStyle = c
      g.fillRect(0, 0, w, h)
      text(g, ko, w / 2, h * 0.38, h * 0.46, '#ffe45c', { max: w * 0.9 })
      text(g, en, w / 2, h * 0.78, h * 0.24, '#fff', { max: w * 0.9 })
    }), 0, 1.58, -0.02)
    b.box(gloss, c, 0.67, 0.25, 0.012, 0, 1.58, -0.028)
    const poster = signs.sign(0.3, 1, 170, (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, 0, h)
      bg.addColorStop(0, shade(c, 0.1)); bg.addColorStop(1, shade(c, -0.3))
      g.fillStyle = bg
      g.fillRect(0, 0, w, h)
      ;[...['따뜻하게', '밤에는간식', '새로나와요'][i]].forEach((letter, k, all) => text(g, letter, w / 2, h * (0.1 + (0.62 * (k + 0.5)) / all.length), Math.min(w * 0.56, (h * 0.58) / all.length), '#fff'))
      g.fillStyle = '#ffe45c'
      g.beginPath(); g.arc(w / 2, h * 0.86, w * 0.34, 0, 7); g.fill()
      text(g, 'PICK', w / 2, h * 0.863, w * 0.26, shade(c, -0.2))
    })
    for (const s of [-1, 1]) b.add(print, '#fff', poster, s * 0.3475, 0.8, -0.18, { ry: (s * Math.PI) / 2 })
  }))

  /* Ramyeon library: one flavour in every lit cubby */
  const library = (columns: number, tiers: number[], centre: number, foot: number) => b.at(LIBRARY.x1, 0, centre, Math.PI / 2, () => {
    const half = (columns * CUBBY.w) / 2
    const top = tiers[tiers.length - 1] + CUBBY.h - 0.022
    const cream = '#f6f2e9'
    b.box(gloss, '#fbf3e2', half * 2, top - foot, 0.02, 0, (top + foot) / 2, -0.35)
    if (foot === 0) b.box(oak, '#ffffff', half * 2, tiers[0] - 0.02, 0.34, 0, (tiers[0] - 0.02) / 2, -0.18)
    for (const y of [...tiers, top + 0.022]) {
      b.box(gloss, cream, half * 2, 0.022, 0.36, 0, y - 0.011, -0.18)
      b.box(glow, '#fff0d2', half * 2 - 0.04, 0.007, 0.014, 0, y - 0.0255, -0.02)
      b.box(gloss, '#ffffff', half * 2, 0.036, 0.01, 0, y - 0.017, 0.004)
    }
    for (let c = 0; c <= columns; c++) b.box(gloss, cream, 0.022, top - foot, 0.36, -half + c * CUBBY.w, (top + foot) / 2, -0.178)
    for (let c = 0; c < columns; c++) for (const y of tiers) {
      const x = -half + c * CUBBY.w
      ticket('#ffffff', 0.12, 0.03, x + 0.1, y - 0.017, 0.0105)
      ticket('#2f343b', 0.05, 0.01, x + 0.075, y - 0.017, 0.012)
      const heat = Math.floor(rnd() * 5)
      for (let i = 0; i < heat; i++) ticket('#d1321f', 0.013, 0.013, x + 0.2 + i * 0.021, y - 0.017, 0.0102, 0.785)
    }
  })
  library(5, TIERS.library, (LIBRARY.z0 + LIBRARY.z1) / 2, 0)
  library(UPPER.columns, UPPER.rows, UPPER.z0 + (UPPER.columns * CUBBY.w) / 2, UPPER.rows[0] - 0.022)
  const best = (n: number, column: number, row: number) => {
    const from = signs.sign(0.13, 0.13, 110, (g, w, h) => {
      g.fillStyle = '#ffd22e'
      g.fillRect(0, 0, w, h)
      text(g, `${n}위`, w / 2, h * 0.42, h * 0.4, '#c0281c')
      text(g, `No. ${n}`, w / 2, h * 0.72, h * 0.2, '#c0281c')
    }).attributes.uv
    // Cut to a starburst, keeping the matching part of the picture
    const star = new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 24 }, (_, i) => new THREE.Vector2(0, i % 2 ? 0.068 : 0.057).rotateAround(new THREE.Vector2(), (i / 24) * Math.PI * 2))))
    const { position, uv } = star.attributes
    for (let i = 0; i < uv.count; i++) uv.setXY(i, THREE.MathUtils.lerp(from.getX(0), from.getX(1), position.getX(i) / 0.14 + 0.5), THREE.MathUtils.lerp(from.getY(2), from.getY(0), position.getY(i) / 0.14 + 0.5))
    b.add(print, '#fff', star, LIBRARY.x1 + 0.02, TIERS.library[row] + 0.235, LIBRARY.z1 - column * CUBBY.w - 0.03, { ry: Math.PI / 2 })
  }
  best(1, 0, 4); best(2, 1, 5); best(3, 2, 3)
  // A ladder on a rail, as in any good library
  const lz = LIBRARY.z1 - 5 * CUBBY.w + 0.03
  b.tube(steel, '#c9a24e', 0.012, 0.012, LIBRARY.z1 - LIBRARY.z0, LIBRARY.x1 + 0.035, 2.185, (LIBRARY.z0 + LIBRARY.z1) / 2, { rx: Math.PI / 2 }, 10)
  b.at(LIBRARY.x1 + 0.12, 0, lz, 0, () => {
    for (const dz of [-0.03, 0.27]) b.box(oak, '#e9c79a', 0.026, 2.22, 0.045, 0, 1.1, dz, { rz: 0.055 })
    for (let i = 1; i < 8; i++) b.box(oak, '#e9c79a', 0.05, 0.022, 0.3, 0.06 - i * 0.0152, i * 0.27, 0.12)
  })

  /* A table shaped like a giant cup of noodles */
  const [tx, tz] = [(CUP_TABLE.x0 + CUP_TABLE.x1) / 2, (CUP_TABLE.z0 + CUP_TABLE.z1) / 2]
  b.lathe(gloss, '#d8331f', [[0.2, 0], [0.205, 0.01], [0.283, 0.9]], tx, 0, tz, 40)
  b.lathe(gloss, '#fff3d6', [[0.226, 0.26], [0.2655, 0.7]].map(([r, y]) => [r + 0.003, y]), tx, 0, tz, 40)
  for (const y of [0.24, 0.72]) b.lathe(gloss, '#ffc93c', [[0.203 + y * 0.089, y - 0.02], [0.2065 + y * 0.089, y + 0.02]], tx, 0, tz, 40)
  b.lathe(gloss, '#fdfaf1', [[0.284, 0.895], [0.304, 0.9], [0.304, 0.925], [0.29, 0.94], [0, 0.94]], tx, 0, tz, 40)
  const cupLabel = signs.sign(0.36, 0.34, 330, (g, w, h) => {
    g.fillStyle = '#fff3d6'
    g.fillRect(0, 0, w, h)
    text(g, '또와라면', w / 2, h * 0.32, h * 0.3, '#c0281c', { max: w * 0.94 })
    text(g, 'TTOWA RAMYEON', w / 2, h * 0.55, h * 0.12, '#27406e', { max: w * 0.9 })
    text(g, '매운맛', w / 2, h * 0.78, h * 0.2, '#e8552b')
  })
  for (const ry of [Math.PI / 2, -0.5, Math.PI + 0.4]) {
    // Bends the flat label around the cup
    const bent = new THREE.PlaneGeometry(0.36, 0.34, 14, 1)
    const [at, uv, from] = [bent.attributes.position, bent.attributes.uv, cupLabel.attributes.uv]
    for (let i = 0; i < at.count; i++) {
      const y = 0.48 + at.getY(i)
      const r = 0.2045 + y * 0.0882 + 0.004
      const a = at.getX(i) / 0.25
      at.setXYZ(i, Math.sin(a) * r, y, Math.cos(a) * r)
      uv.setXY(i, THREE.MathUtils.lerp(from.getX(0), from.getX(1), uv.getX(i)), THREE.MathUtils.lerp(from.getY(2), from.getY(0), uv.getY(i)))
    }
    bent.computeVertexNormals()
    b.add(print, '#fff', bent, tx, 0, tz, { ry })
  }
  b.round(gloss, '#8b8f94', 0.11, 0.09, 0.09, tx - 0.08, 0.985, tz + 0.05, 0.01, { ry: 0.5 })
  b.round(gloss, '#b3261e', 0.07, 0.11, 0.07, tx + 0.1, 0.995, tz - 0.04)
  for (let i = 0; i < 7; i++) b.box(matte, '#d9b37c', 0.006, 0.15, 0.006, tx + 0.085 + (i % 3) * 0.014, 1.07, tz - 0.055 + Math.floor(i / 3) * 0.014, { rz: 0.05 * ((i % 3) - 1) })

  /* Shelving on the wall by the fridges */
  b.at(WALL_RACK.x0, 0, (WALL_RACK.z0 + WALL_RACK.z1) / 2, -Math.PI / 2, () => {
    const half = (WALL_RACK.z1 - WALL_RACK.z0) / 2
    b.box(gloss, '#efeeea', half * 2, 2.16, 0.02, 0, 1.08, -0.32)
    b.box(gloss, '#50555c', half * 2, 0.13, 0.3, 0, 0.065, -0.17)
    shelf(TIERS.wall, -half, half, -0.32, 0, '#e4e2dd')
    for (const x of [-half, 0, half]) b.box(gloss, WHITE, 0.022, 2.18, 0.33, x, 1.09, -0.165)
    b.box(gloss, WHITE, half * 2, 0.03, 0.33, 0, 2.18, -0.165)
  })

  /* Boards hanging over the aisles, readable from both ends */
  const aisle = (z: number, ko: string, en: string, c: string) => {
    const board = signs.sign(0.84, 0.23, 380, (g, w, h) => {
      g.fillStyle = c
      g.fillRect(0, 0, w, h)
      g.fillStyle = 'rgba(255,255,255,.9)'
      g.fillRect(0, h * 0.93, w, h * 0.07)
      text(g, ko, w / 2, h * 0.36, h * 0.46, '#fff', { max: w * 0.9 })
      text(g, en, w / 2, h * 0.75, h * 0.24, '#fff', { max: w * 0.9 })
    })
    for (const side of [-1, 1]) b.add(print, '#fff', board, 0.75 + side * 0.013, 2.33, z, { ry: (side * Math.PI) / 2 })
    b.box(gloss, WHITE, 0.022, 0.25, 0.86, 0.75, 2.33, z)
    for (const dz of [-0.36, 0.36]) b.box(steel, '#8d9297', 0.004, CEILING - 2.45, 0.004, 0.75, (CEILING + 2.45) / 2, z + dz)
  }
  aisle(-1.47, '생활용품 · 빵', 'Household and bakery', '#2b67a8')
  aisle(0.27, '과자 · 김', 'Snacks and seaweed', '#e8552b')
  aisle(2.05, '간식 · 젤리', 'Treats', '#2f7d4a')

  /* Shopping baskets and bottled water */
  b.at((BASKETS.x0 + BASKETS.x1) / 2, 0, (BASKETS.z0 + BASKETS.z1) / 2, 0, () => {
    for (let i = 0; i < 7; i++) {
      const y = 0.1 + i * 0.055
      b.round(gloss, i % 3 === 2 ? '#d8481f' : PALETTE.persimmon, 0.45, 0.045, 0.32, 0, y, 0, 0.02)
    }
    b.box(matte, '#6b210c', 0.4, 0.01, 0.27, 0, 0.454, 0)
    for (const dz of [-0.12, 0.12]) b.box(gloss, '#2f343b', 0.34, 0.016, 0.02, 0, 0.47, dz)
  })
  b.box(matte, '#2459a8', 1, 0.09, 0.5, (WATER_STACK.x0 + WATER_STACK.x1) / 2, 0.05, (WATER_STACK.z0 + WATER_STACK.z1) / 2)
  for (let layer = 0; layer < 3; layer++) for (let i = 0; i < (layer === 2 ? 5 : 9); i++) for (let k = 0; k < 4; k++) {
    const [wx, wz, wy] = [WATER_STACK.x0 + 0.07 + i * 0.107, WATER_STACK.z0 + 0.09 + k * 0.107, 0.1 + layer * 0.31]
    b.lathe(gloss, '#bfe0ee', [[0, 0], [0.046, 0.004], [0.046, 0.2], [0.02, 0.255], [0.02, 0.27]], wx, wy, wz, 7)
    b.tube(gloss, '#2b67a8', 0.047, 0.047, 0.075, wx, wy + 0.12, wz, undefined, 7)
    b.tube(gloss, '#eef4f7', 0.018, 0.018, 0.028, wx, wy + 0.283, wz, undefined, 5)
  }

  /* Till */
  const cz = (COUNTER.z0 + 4.4) / 2
  const cl = 4.4 - COUNTER.z0
  b.round(gloss, '#dfddd7', 0.78, 0.93, cl, 3.6, 0.465, cz, 0.02, grounded(0.93, 0.7))
  b.round(gloss, '#b4b2ac', 0.92, 0.045, cl + 0.08, 3.6, 0.95, cz, 0.018)
  b.round(oak, '#ffffff', 0.05, 0.05, cl + 0.08, 3.135, 0.95, cz, 0.012)
  for (const [y, h, c] of [[0.62, 0.14, PALETTE.persimmon], [0.5, 0.05, '#f4a259'], [0.42, 0.05, '#27406e']] as const) b.box(gloss, c, 0.01, h, cl, 3.208, y, cz)
  b.box(matte, '#3a3d42', 0.7, 0.08, cl, 3.62, 0.04, cz)
  b.round(gloss, '#1d2024', 0.3, 0.02, 0.36, 3.42, 0.982, 1.6, 0.008)
  b.round(gloss, DARK, 0.24, 0.06, 0.3, 3.74, 1, 2.75, 0.02)
  b.round(gloss, DARK, 0.04, 0.22, 0.06, 3.76, 1.1, 2.75)
  b.round(gloss, DARK, 0.03, 0.32, 0.48, 3.72, 1.28, 2.75, 0.012, { rz: 0.12 })
  b.round(steel, '#3f444b', 0.42, 0.13, 0.42, 3.76, 0.86, 2.75, 0.01)
  b.round(gloss, '#22262b', 0.07, 0.17, 0.09, 3.78, 1.06, 2.28, 0.025, { rz: 0.3 })
  b.box(glow, '#ff3b2a', 0.01, 0.02, 0.05, 3.745, 1.11, 2.28)
  // Card terminal
  b.round(gloss, '#24282e', 0.17, 0.04, 0.1, 3.55, 1.005, 0.55, 0.014, { rz: -0.3 })
  b.box(glow, '#9fe0c4', 0.06, 0.004, 0.075, 3.51, 1.014, 0.55, { rz: -0.3 })
  for (let i = 0; i < 9; i++) b.round(gloss, i === 8 ? '#3aa35c' : '#dfe2e4', 0.012, 0.006, 0.016, 3.56 + Math.floor(i / 3) * 0.018, 1.03 + Math.floor(i / 3) * 0.0056, 0.525 + (i % 3) * 0.025, 0.002, { rz: 0.3 })
  // Gum, mints and candy in a small rack
  const sweets = ['#2f9e6b', '#d63b4f', '#3b7dd8', '#f2b632', '#8b4fc0', '#f0793a', '#25b3b3']
  for (let t = 0; t < 3; t++) {
    b.box(steel, '#c8ccd0', 0.16, 0.012, 0.62, 3.3 + t * 0.05, 1 + t * 0.075, 3.45)
    for (let i = 0; i < 13; i++) b.round(gloss, sweets[(i * 3 + t * 2) % 7], 0.075, 0.05, 0.036, 3.31 + t * 0.05, 1.032 + t * 0.075, 3.17 + i * 0.0465, 0.006)
  }
  // Lollipops, chocolate, a charity box and a scale for parcels
  b.tube(gloss, '#f2b632', 0.035, 0.05, 0.12, 3.36, 1.035, 2.98)
  for (let i = 0; i < 22; i++) {
    const [a, y] = [i * 2.4, 1.12 + (i % 5) * 0.045]
    b.ball(gloss, sweets[i % 7], 0.018, 3.36 + Math.cos(a) * 0.062, y, 2.98 + Math.sin(a) * 0.062)
    b.box(matte, '#ffffff', 0.004, 0.07, 0.004, 3.36 + Math.cos(a) * 0.042, y - 0.035, 2.98 + Math.sin(a) * 0.042)
  }
  for (let i = 0; i < 4; i++) {
    b.round(matte, ['#6b2430', '#f0b64a', '#2f7d4a', '#d9727a'][i], 0.13, 0.075, 0.17, 3.3, 1.01, 2.02 + i * 0.19, 0.006)
    for (let k = 0; k < 5; k++) b.round(gloss, ['#8a3a2a', '#ffe08a', '#b7dba0', '#f7c3c8'][i], 0.1, 0.05, 0.022, 3.3, 1.06, 1.96 + i * 0.19 + k * 0.03, 0.005, { rx: 0.12 })
  }
  b.round(steel, '#c9ced3', 0.34, 0.05, 0.34, 3.58, 1, 0.06, 0.012)
  b.box(steel, '#e3e6e8', 0.3, 0.008, 0.3, 3.58, 1.03, 0.06)
  b.box(glow, '#9fe0c4', 0.004, 0.022, 0.08, 3.752, 1, 0.06)
  b.round(gloss, '#e4788e', 0.11, 0.14, 0.11, 3.36, 1.045, -0.24, 0.02)
  // Steamer for filled buns
  b.round(steel, '#d9dcde', 0.4, 0.08, 0.36, 3.64, 1.01, 4.05, 0.02)
  b.round(gloss, PALETTE.persimmon, 0.4, 0.07, 0.36, 3.64, 1.5, 4.05, 0.02)
  for (const y of [1.06, 1.21, 1.36]) {
    b.box(steel, '#b9bec2', 0.36, 0.006, 0.32, 3.64, y, 4.05)
    for (let i = 0; i < 6; i++) b.add(matte, ['#fbf6ea', '#f3e2c0', '#f6d9cf'][Math.round(y * 6) % 3], new THREE.SphereGeometry(0.05, 12, 6, 0, 7, 0, Math.PI / 2), 3.53 + (i % 3) * 0.11, y + 0.004, 3.98 + Math.floor(i / 3) * 0.14)
  }
  b.box(glow, '#ffd9a0', 0.3, 0.008, 0.26, 3.64, 1.462, 4.05)
  sign(print, 0.34, 0.06, 256, (g, w, h) => { g.fillStyle = PALETTE.persimmon; g.fillRect(0, 0, w, h); text(g, '호빵 Hoppang', w / 2, h / 2, h * 0.76, '#fff', { max: w * 0.9 }) }, 3.434, 1.5, 4.05, -Math.PI / 2)
  const steamer = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.34), m.glassIn)
  steamer.position.set(3.64, 1.26, 4.05)
  scene.add(steamer)

  /* Lit menu hanging over the till */
  b.round(gloss, '#2f343b', 0.07, 0.36, 3.24, 3.62, 2.52, 2.2, 0.012)
  for (const z of [0.8, 3.6]) b.box(steel, '#8d9297', 0.008, CEILING - 2.68, 0.008, 3.62, (CEILING + 2.68) / 2, z)
  ;([['갓 내린 커피', 'Fresh coffee', '1,200', '#5a3826', '#c08a52'], ['따끈한 호빵', 'Steamed bun', '1,300', '#b3261e', '#ffe3bd'], ['바삭한 치킨', 'Fried chicken', '2,500', '#c77a16', '#ffd98a'], ['택배 접수', 'Parcels', '3,500', '#23598f', '#bcd8ef']] as const).forEach(([ko, en, price, c, art], i) => {
    const board = signs.sign(0.79, 0.32, 300, (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, w, h)
      bg.addColorStop(0, shade(c, 0.1)); bg.addColorStop(1, shade(c, -0.25))
      g.fillStyle = bg
      g.fillRect(0, 0, w, h)
      g.fillStyle = art
      g.beginPath(); g.arc(w * 0.86, h * 0.58, h * 0.44, 0, 7); g.fill()
      text(g, ko, w * 0.06, h * 0.27, h * 0.27, '#fff', { align: 'left', max: w * 0.66 })
      text(g, en, w * 0.06, h * 0.5, h * 0.15, '#fff', { align: 'left', max: w * 0.6 })
      text(g, `₩${price}`, w * 0.06, h * 0.78, h * 0.27, '#ffe45c', { align: 'left' })
    })
    for (const side of [-1, 1]) b.add(lit, '#fff', board, 3.62 + side * 0.037, 2.52, 1 + i * 0.8, { ry: (side * Math.PI) / 2 })
  })

  /* Behind the till */
  b.round(gloss, '#eceae5', 0.42, 0.92, 4, 5.79, 0.46, 2, 0.015, grounded(0.92, 0.7))
  b.round(oak, '#ffffff', 0.46, 0.04, 4.06, 5.77, 0.94, 2, 0.01)
  for (let z = 0.5; z < 4; z += 1) { b.box(gloss, '#c9c6bf', 0.005, 0.8, 0.008, 5.578, 0.48, z); b.round(steel, '#a6abb0', 0.02, 0.015, 0.16, 5.565, 0.8, z + 0.5) }
  b.box(gloss, '#e2e0da', 0.03, 1.1, 3.05, 5.97, 1.82, 2.5, { shade: () => 0.75 })
  for (const y of [1.42, 1.72, 2.02]) b.box(gloss, '#f7f6f2', 0.22, 0.02, 3.05, 5.87, y - 0.01, 2.5)
  for (const z of [0.98, 2.5, 4.02]) b.box(gloss, '#f7f6f2', 0.22, 0.95, 0.02, 5.87, 1.8, z)
  // Coffee machine
  b.round(gloss, '#1f2226', 0.36, 0.5, 0.42, 5.77, 1.21, 0.45, 0.025)
  b.box(glow, '#2b5d7c', 0.005, 0.12, 0.2, 5.586, 1.36, 0.45)
  b.box(steel, '#8f959b', 0.1, 0.02, 0.26, 5.6, 0.985, 0.45)
  b.tube(steel, '#c5cacf', 0.012, 0.012, 0.07, 5.6, 1.2, 0.45)
  for (let i = 0; i < 4; i++) b.tube(matte, '#f6f1e4', 0.038, 0.03, 0.1, 5.78, 1.01 + i * 0.02, 0.82, undefined, 14)
  b.tube(gloss, '#2f7d4a', 0.042, 0.038, 0.095, 5.7, 1.008, 1.6)
  sign(print, 0.5, 0.34, 340, (g, w, h) => {
    g.fillStyle = '#fff'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#b3261e'
    g.fillRect(0, 0, w, h * 0.34)
    text(g, '19', w * 0.14, h * 0.17, h * 0.26, '#fff')
    text(g, '신분증을 확인합니다', w * 0.6, h * 0.17, h * 0.16, '#fff', { max: w * 0.74 })
    text(g, `${BORN_BY}년생까지 주류 구매 가능`, w / 2, h * 0.52, h * 0.14, '#222', { max: w * 0.92 })
    text(g, `Born ${BORN_BY} or earlier: OK`, w / 2, h * 0.7, h * 0.12, '#222', { max: w * 0.92 })
    text(g, String(RULES.gameYear), w / 2, h * 0.87, h * 0.12, '#b3261e')
  }, 5.985, 1.24, 1.5, -Math.PI / 2)

  /* Ramyeon counter */
  const sc = (STATION.z0 + STATION.z1) / 2
  b.round(gloss, '#eceae5', 0.68, 0.88, 3, -5.65, 0.44, sc, 0.015, grounded(0.88, 0.7))
  b.round(steel, '#dfe3e6', 0.75, 0.045, 3.1, -5.625, 0.905, sc, 0.012)
  b.box(steel, '#cfd4d8', 0.02, 0.5, 3.05, -5.985, 1.17, sc)
  for (let z = -1; z < 1.6; z += 0.75) b.box(gloss, '#c9c6bf', 0.005, 0.78, 0.008, -5.307, 0.46, z)
  BURNERS.forEach(({ z }) => {
    b.round(gloss, '#17191c', 0.46, 0.09, 0.5, -5.62, 0.972, z, 0.02)
    b.tube(gloss, '#2a2d31', 0.165, 0.165, 0.004, -5.62, 1.019, z, undefined, 28)
    b.tube(glow, '#7a2416', 0.15, 0.15, 0.002, -5.62, 1.0215, z, undefined, 28)
    b.round(gloss, '#23272c', 0.1, 0.5, 0.42, -5.92, 1.25, z, 0.015)
    b.box(glow, '#ffb14a', 0.004, 0.045, 0.13, -5.868, 1.38, z - 0.05)
    b.tube(steel, '#c5cacf', 0.012, 0.012, 0.16, -5.8, 1.43, z, { rz: Math.PI / 2 })
    b.tube(steel, '#c5cacf', 0.012, 0.012, 0.09, -5.73, 1.39, z)
  })
  b.round(gloss, '#f4f6f6', 0.34, 0.62, 0.4, -5.74, 1.24, 0.1, 0.03)
  b.box(gloss, DARK, 0.012, 0.48, 0.1, -5.567, 1.26, 0.1)
  b.box(steel, '#c5cacf', 0.05, 0.03, 0.03, -5.55, 0.98, 0.1)
  // Bowls, chopsticks, kimchi and tissues for anyone cooking
  for (let i = 0; i < 7; i++) b.lathe(steel, '#e6e2d8', [[0, 0], [0.075, 0], [0.11, 0.055], [0.114, 0.056]], -5.7, 0.93 + i * 0.014, 1.42, 20)
  b.round(gloss, '#b3261e', 0.1, 0.13, 0.1, -5.6, 0.99, -0.28)
  for (let i = 0; i < 12; i++) b.box(matte, '#d9b37c', 0.007, 0.16, 0.007, -5.63 + (i % 4) * 0.02, 1.08, -0.31 + Math.floor(i / 4) * 0.025, { rz: 0.05 * ((i % 3) - 1), rx: 0.06 * ((i % 2) - 0.5) })
  b.round(gloss, '#7fb6d6', 0.12, 0.08, 0.22, -5.62, 0.97, -1.22)
  b.round(matte, '#fff', 0.03, 0.05, 0.09, -5.62, 1.03, -1.22, 0.012)
  sign(print, 0.62, 0.46, 420, (g, w, h) => {
    g.fillStyle = '#fff8e8'
    g.fillRect(0, 0, w, h)
    g.fillStyle = PALETTE.deep
    g.fillRect(0, 0, w, h * 0.22)
    text(g, '라면 맛있게 끓이는 법', w / 2, h * 0.12, h * 0.13, '#fff', { max: w * 0.9 })
    ;[['1', '면과 수프를 넣고', 'Noodles and soup in'], ['2', '버튼을 누르고', 'Press the button'], ['3', '조금만 기다려요', 'Wait a little']].forEach(([n, ko, en], i) => {
      const y = h * (0.36 + i * 0.22)
      g.fillStyle = PALETTE.persimmon
      g.beginPath(); g.arc(w * 0.1, y, h * 0.075, 0, 7); g.fill()
      text(g, n, w * 0.1, y, h * 0.1, '#fff')
      text(g, ko, w * 0.2, y - h * 0.035, h * 0.1, '#2b2118', { align: 'left', max: w * 0.75 })
      text(g, en, w * 0.2, y + h * 0.06, h * 0.07, '#7a6a55', { align: 'left', max: w * 0.75 })
    })
  }, -5.985, 1.72, 2.6, Math.PI / 2)

  /* Recycling */
  ;([['일반', 'Trash', '#50555c'], ['캔·병', 'Cans', '#2f7d4a'], ['플라스틱', 'Plastic', '#2b67a8']] as const).forEach(([ko, en, c], i) => {
    const z = BINS.z0 + 0.17 + i * 0.33
    b.round(gloss, '#d9dbdb', 0.46, 0.92, 0.32, -5.74, 0.46, z, 0.02, grounded(0.92, 0.7))
    b.box(gloss, c, 0.01, 0.2, 0.3, -5.508, 0.78, z)
    b.tube(matte, '#08090a', 0.075, 0.075, 0.012, -5.506, 0.55, z, { rz: Math.PI / 2 })
    sign(print, 0.27, 0.17, 160, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); text(g, ko, w / 2, h * 0.36, h * 0.42, '#fff', { max: w * 0.88 }); text(g, en, w / 2, h * 0.76, h * 0.26, '#fff', { max: w * 0.88 }) }, -5.501, 0.78, z, Math.PI / 2)
  })

  /* Window bar and stools */
  b.round(oak, '#ffffff', WINDOW_BAR.x1 - WINDOW_BAR.x0, 0.045, 0.42, -2.95, 1.005, 4.26, 0.012)
  for (const x of [-5.3, -2.95, -0.6]) b.box(steel, '#4a4f56', 0.05, 0.98, 0.3, x, 0.49, 4.3)
  for (const s of SEATS) if (!s.outside) {
    b.lathe(matte, PALETTE.persimmon, [[0, 0.655], [0.15, 0.655], [0.178, 0.64], [0.18, 0.615], [0.16, 0.6], [0, 0.6]], s.x, 0, s.z, 28)
    b.tube(steel, '#c9ced3', 0.024, 0.024, 0.6, s.x, 0.3, s.z)
    b.lathe(steel, '#c9ced3', [[0, 0.03], [0.1, 0.024], [0.185, 0.008], [0.185, 0]], s.x, 0.004, s.z, 28)
    b.add(steel, '#c9ced3', new THREE.TorusGeometry(0.13, 0.009, 6, 24), s.x, 0.24, s.z, { rx: Math.PI / 2 })
  }
  for (const x of [-3.8, -2.2]) {
    b.round(gloss, '#8b8f94', 0.13, 0.1, 0.1, x, 1.08, 4.36, 0.01)
    b.round(matte, '#ffffff', 0.09, 0.03, 0.02, x, 1.13, 4.35, 0.005)
  }

  /* Ice cream freezer */
  const fx = (FREEZER.x0 + FREEZER.x1) / 2
  b.round(gloss, '#f6f7f7', 1.08, 0.68, 0.66, fx, 0.36, 4.15, 0.03, grounded(0.68, 0.7))
  b.box(gloss, '#2b67a8', 1.085, 0.2, 0.665, fx, 0.5, 4.15)
  b.box(matte, '#cfe4ee', 0.96, 0.02, 0.54, fx, 0.7, 4.15)
  for (let i = 0; i < 32; i++) b.round(gloss, ['#f0a7b5', '#8fc7ea', '#7a4a2c', '#f6e08a', '#9ed08a', '#fff'][Math.floor(rnd() * 6)], 0.15, 0.035, 0.055, fx - 0.4 + (i % 8) * 0.115, 0.735 + rnd() * 0.02, 3.96 + Math.floor(i / 8) * 0.12, 0.012, { ry: (rnd() - 0.5) * 0.9 })
  for (const dz of [-0.31, 0.31]) b.box(gloss, '#dfe2e4', 1.08, 0.15, 0.035, fx, 0.76, 4.15 + dz)
  for (const dx of [-0.522, 0.522]) b.box(gloss, '#dfe2e4', 0.035, 0.15, 0.62, fx + dx, 0.76, 4.15)
  b.box(steel, '#c5cacf', 0.03, 0.02, 0.62, fx, 0.83, 4.15)
  const lid = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.6).rotateX(-Math.PI / 2), m.glassIn)
  lid.position.set(fx, 0.835, 4.15)
  scene.add(lid)
  sign(print, 0.9, 0.18, 420, (g, w, h) => { g.fillStyle = '#2b67a8'; g.fillRect(0, 0, w, h); text(g, '아이스크림', w * 0.34, h / 2, h * 0.66, '#fff', { max: w * 0.55 }); text(g, 'Ice cream', w * 0.8, h * 0.54, h * 0.36, '#fff', { max: w * 0.34 }) }, fx, 0.5, 3.815, Math.PI)

  b.round(matte, '#46494c', 1.7, 0.015, 0.95, 1.9, 0.012, 3.95, 0.005)
  sign(print, 1.1, 0.4, 330, (g, w, h) => { g.fillStyle = '#46494c'; g.fillRect(0, 0, w, h); text(g, '또와25', w / 2, h * 0.52, h * 0.7, '#8d9194') }, 1.9, 0.0215, 3.95, 0, -Math.PI / 2)

  /* Bits and pieces on the walls */
  const notice = (ko: string, en: string, big: string, color: string, art: string): Draw => (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w * 0.4, h)
    bg.addColorStop(0, shade(color, 0.2)); bg.addColorStop(1, shade(color, -0.3))
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
    g.fillStyle = art
    g.beginPath(); g.arc(w * 0.68, h * 0.62, w * 0.44, 0, 7); g.fill()
    text(g, big, w * 0.08, h * 0.2, h * 0.17, '#fff', { align: 'left', max: w * 0.84 })
    text(g, ko, w * 0.08, h * 0.36, h * 0.085, '#fff', { align: 'left', max: w * 0.84 })
    text(g, en, w * 0.08, h * 0.45, h * 0.06, '#fff', { align: 'left', max: w * 0.84 })
    const cup = g.createLinearGradient(w * 0.5, 0, w * 0.86, 0)
    cup.addColorStop(0, '#fff'); cup.addColorStop(1, '#cfc7b8')
    g.fillStyle = cup
    g.beginPath(); g.moveTo(w * 0.48, h * 0.56); g.lineTo(w * 0.88, h * 0.56); g.lineTo(w * 0.81, h * 0.9); g.lineTo(w * 0.55, h * 0.9); g.fill()
    g.fillStyle = shade(color, -0.25)
    g.fillRect(w * 0.52, h * 0.67, w * 0.32, h * 0.12)
    text(g, '또와', w * 0.68, h * 0.73, h * 0.08, '#fff')
    g.fillStyle = '#3a2013'
    g.beginPath(); g.ellipse(w * 0.68, h * 0.56, w * 0.2, h * 0.025, 0, 0, 7); g.fill()
  }
  const frame = (w: number, h: number, draw: Draw, x: number, y: number, z: number, ry: number) => b.at(x, y, z, ry, () => {
    b.round(gloss, '#2f343b', w + 0.05, h + 0.05, 0.025, 0, 0, 0.012, 0.006)
    b.add(print, '#fff', signs.sign(w, h, 300, draw), 0, 0, 0.027)
  })
  frame(0.62, 0.86, notice('겨울엔 역시 핫초코', 'Hot chocolate season', '핫초코', '#a3202b', '#f3c06a'), -5.99, 1.62, 3.55, Math.PI / 2)
  frame(0.4, 0.56, notice('택배 24시간 접수', 'Send it any time', '택배', '#23598f', '#bcd8ef'), 5.99, 1.72, -0.35, -Math.PI / 2)
  b.tube(gloss, '#2f343b', 0.17, 0.17, 0.03, -3.55, 2.02, -4.48, { rx: Math.PI / 2 }, 32)
  b.tube(matte, '#ffffff', 0.15, 0.15, 0.034, -3.55, 2.02, -4.479, { rx: Math.PI / 2 }, 32)
  b.box(matte, '#1b1d20', 0.014, 0.09, 0.004, -3.57, 2.055, -4.459, { rz: 0.5 })
  b.box(matte, '#1b1d20', 0.01, 0.125, 0.004, -3.55, 2.075, -4.458)
  b.lathe(gloss, '#c0281c', [[0, 0], [0.075, 0], [0.08, 0.02], [0.08, 0.38], [0.05, 0.45], [0.025, 0.47], [0.025, 0.5], [0, 0.5]], 5.82, 0.01, -3.45)
  b.box(gloss, '#15171a', 0.1, 0.03, 0.035, 5.8, 0.53, -3.45, { rz: 0.2 })
  b.tube(matte, '#15171a', 0.01, 0.01, 0.3, 5.73, 0.36, -3.45, { rz: 0.12 }, 8)
  // Folded umbrellas by the door
  b.round(gloss, '#d9dbdb', 0.3, 0.5, 0.26, 2.92, 0.26, 4.2, 0.02)
  for (let i = 0; i < 7; i++) {
    const [ux, uz] = [2.84 + (i % 3) * 0.08, 4.12 + Math.floor(i / 3) * 0.08]
    b.lathe(gloss, ['#22365c', '#1d1f23', '#c9dfe8', '#b3261e'][i % 4], [[0.004, 0.3], [0.028, 0.5], [0.022, 0.8], [0.008, 0.84]], ux, 0, uz, 8, { rz: (i % 3 - 1) * 0.05 })
    b.add(matte, '#2a2017', new THREE.TorusGeometry(0.026, 0.007, 6, 12, Math.PI), ux, 0.87, uz, { ry: i })
  }

  /* Storeroom */
  const tiers = [0.15, 0.86, 1.57]
  for (const y of tiers) b.block(steel, '#8b9299', RACK, y - 0.035, y)
  for (const x of [RACK.x0, RACK.x1]) for (const z of [RACK.z0 + 0.03, RACK.z1 - 0.03]) b.box(steel, '#6d747b', 0.045, 2.2, 0.045, x, 1.1, z)
  PRODUCTS.forEach((p, i) => {
    const s = crateSpot(i)
    b.round(matte, '#c39a6b', 0.78, 0.5, 0.52, s.x, s.y, s.z, 0.008, { shade: (_x, y) => 0.78 + 0.22 * (y / 0.5 + 0.5) })
    sign(print, 0.77, 0.49, 256, cartonFace(p), s.x, s.y, s.z + 0.262)
  })
  sign(print, 1.1, 0.26, 330, (g, w, h) => { g.fillStyle = '#27406e'; g.fillRect(0, 0, w, h); text(g, '창고', w * 0.24, h * 0.52, h * 0.66, '#fff'); text(g, 'Storeroom', w * 0.68, h * 0.54, h * 0.42, '#fff', { max: w * 0.55 }) }, -4.8, 2.3, -4.49)
  b.round(steel, '#a9afb4', 0.07, 0.42, 0.32, BREAKER.x + 0.03, 1.45, BREAKER.z, 0.01)
  sign(print, 0.26, 0.12, 200, (g, w, h) => { g.fillStyle = '#f5c518'; g.fillRect(0, 0, w, h); text(g, '차단기 Breaker', w / 2, h * 0.52, h * 0.44, '#1b1b1b', { max: w * 0.9 }) }, BREAKER.x + 0.068, 1.56, BREAKER.z, Math.PI / 2)
  // Pallet where deliveries are stacked
  for (let i = 0; i < 5; i++) b.box(matte, '#a9814f', 0.09, 0.02, 0.8, DROPOFF.x - 0.34 + i * 0.17, 0.11, DROPOFF.z)
  for (const dz of [-0.33, 0, 0.33]) b.box(matte, '#8f6b3f', 0.8, 0.08, 0.08, DROPOFF.x, 0.05, DROPOFF.z + dz)
  // Mop, bucket and a folding ladder make it feel used
  b.lathe(gloss, '#2b67a8', [[0, 0], [0.13, 0], [0.16, 0.28], [0.17, 0.28]], -5.6, 0.01, -6.35, 20)
  b.tube(oak, '#ffffff', 0.012, 0.012, 1.4, -5.66, 0.85, -6.42, { rz: -0.13, rx: 0.1 })
  for (const dz of [-0.2, 0.2]) b.box(steel, '#b8bec4', 0.03, 1.7, 0.05, -0.16, 0.85, -6.7 + dz, { rz: 0.06 })
  for (let i = 1; i < 6; i++) b.box(steel, '#b8bec4', 0.05, 0.02, 0.4, -0.17 - i * 0.004, i * 0.28, -6.7)

  /* Shop front frames, seen from both sides */
  for (const [a, c] of [[-6, DOOR.x0], [DOOR.x1, 6]]) {
    const w = c - a
    const x = (a + c) / 2
    b.box(matte, '#3a3f46', w, 0.4, 0.12, x, 0.2, 4.55)
    b.box(matte, '#3a3f46', w, 0.1, 0.12, x, 2.5, 4.55)
    const n = Math.round(w / 1.8)
    for (let i = 0; i <= n; i++) b.box(matte, '#3a3f46', 0.06, 2.5, 0.13, a + (w * i) / n, 1.25, 4.55)
  }
  b.box(matte, '#3a3f46', DOOR.x1 - DOOR.x0, 0.14, 0.16, 1.9, 2.48, 4.55)
  b.box(matte, WHITE, 12, CEILING - 2.55, 0.1, 0, (CEILING + 2.55) / 2, 4.53)

  shell.flush(scene)
  b.flush(scene, true)
}

export const crateSpot = (i: number) => {
  const row = i < 6 ? 1 : i < 11 ? 0 : 2
  const n = row === 1 ? i : row === 0 ? i - 6 : i - 11
  const count = row === 1 ? 6 : 5
  return { x: (RACK.x0 + RACK.x1) / 2 + (n - (count - 1) / 2) * 0.87, y: [0.15, 0.86, 1.57][row] + 0.251, z: -7.66 }
}
