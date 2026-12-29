import * as THREE from 'three'
import { Builder } from './build'
import { BORN_BY, PRODUCTS, RULES, type Fixture, type Product } from './data'
import {
  BINS, BREAKER, BURNERS, COOLER, COUNTER, DOOR, DROPOFF, FIXTURES, FREEZER, FRIDGE, GONDOLA_A, GONDOLA_B, RACK, SEATS, STATION, WALLS, WINDOW_BAR,
} from './layout'
import { CEILING, type Materials } from './materials'
import { PALETTE, lottery, shade, text, type Draw } from './paint'
import { TIERS } from './stock'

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
  const b = new Builder()
  const { matte, gloss, steel, oak, glow, lit, print, signs } = m.inside
  const sign = (mat: THREE.Material, w: number, h: number, px: number, draw: Draw, x: number, y: number, z: number, ry = 0, rx = 0) => b.add(mat, '#fff', signs.sign(w, h, px, draw), x, y, z, { ry, rx })
  const grounded = (h: number, dark = 0.72) => ({ shade: (_: number, y: number) => dark + (1 - dark) * Math.min(1, (y + h / 2) / h) })

  /* Room */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 9.1).rotateX(-Math.PI / 2), m.inside.floor)
  floor.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(floor.geometry.attributes.position.count * 3).fill(1), 3))
  floor.position.set(0, 0.004, 0)
  scene.add(floor)
  b.box(matte, '#8f8c86', 6, 0.02, 3.5, -3, -0.006, -6.25)
  for (const w of WALLS) if (w.z0 !== 4.5) b.block(matte, WHITE, w, 0, CEILING, grounded(CEILING, 0.8))
  b.box(matte, '#a9a59d', 6.2, CEILING, 0.2, -3, CEILING / 2, -8.1)
  b.box(matte, WHITE, 1.2, CEILING - 2.15, 0.2, -4.8, 2.15 + (CEILING - 2.15) / 2, -4.6)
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
  sign(lit, ...banner('라면 코너', 'Ramyeon corner', 2.1), -5.855, 2.55, 0.1, Math.PI / 2)
  sign(lit, ...banner('또와25', 'Come again', 1.7), 5.855, 2.55, 2, -Math.PI / 2)

  /* Ceiling: panels, long bare tubes, air conditioning and a camera */
  b.box(glow, '#b7b6b1', 12.4, 0.12, 9.3, 0, CEILING + 0.06, 0)
  b.box(matte, '#b9b6af', 6.2, 0.12, 3.6, -3, CEILING + 0.06, -6.4)
  for (let x = -5.4; x <= 5.5; x += 0.6) b.box(glow, '#96958f', 0.012, 0.006, 9, x, CEILING - 0.002, 0)
  for (let z = -4.2; z <= 4.5; z += 0.6) b.box(glow, '#96958f', 12, 0.006, 0.012, 0, CEILING - 0.002, z)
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

  /* Open chiller */
  const { x0, x1, z0, z1 } = COOLER
  b.block(gloss, '#f4f6f6', { x0, x1, z0, z1: z0 + 0.1 }, 0, 2.2, { shade: () => 0.5 })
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
  const rail = (xa: number, xb: number, y: number, z: number, dir: 1 | -1) => {
    b.box(gloss, '#f7f5ef', xb - xa, 0.038, 0.012, (xa + xb) / 2, y - 0.018, z + dir * 0.006)
    for (let x = xa + 0.1; x < xb - 0.05; x += 0.15 + rnd() * 0.07) {
      const deal = rnd() < 0.16
      b.box(matte, deal ? '#f5c518' : '#ffffff', 0.058, 0.034, 0.002, x, y - 0.018, z + dir * 0.0135)
      b.box(matte, deal ? '#c0281c' : '#3b3f46', 0.034, 0.009, 0.001, x + 0.004, y - 0.014, z + dir * 0.0152)
    }
  }
  const shelf = (fixture: Fixture, xa: number, xb: number, za: number, zb: number, color: string) => {
    for (const y of TIERS[fixture]) {
      b.box(gloss, color, xb - xa, 0.022, zb - za, (xa + xb) / 2, y - 0.011, (za + zb) / 2, { shade: (_x, y, z) => (y < 0 ? 0.35 : 1) * (0.35 + 0.65 * (z / (zb - za) + 0.5)) })
      if (fixture !== 'fridge') rail(xa, xb, y, zb, 1)
    }
  }
  shelf('cooler', x0, x1, z0 + 0.08, z1, '#d3d6d7')
  shelf('fridge', FRIDGE.x0, FRIDGE.x1, FRIDGE.z0 + 0.06, FRIDGE.z1 - 0.08, '#dfe5e8')
  for (const y of TIERS.cooler) b.box(glow, '#eef9ff', x1 - x0 - 0.1, 0.008, 0.016, 0, y - 0.026, z1 - 0.035)
  for (const [fixture, r] of [['gondolaA', GONDOLA_A], ['gondolaB', GONDOLA_B]] as const) {
    const mid = (r.z0 + r.z1) / 2
    b.block(gloss, '#e9e8e4', { ...r, z0: mid - 0.015, z1: mid + 0.015 }, 0.1, 1.55, { shade: () => 0.42 })
    b.block(gloss, '#50555c', { ...r, z0: r.z0 + 0.03, z1: r.z1 - 0.03 }, 0, 0.105, grounded(0.1, 0.5))
    shelf(fixture, r.x0, r.x1, mid, r.z1, '#cfcdc8')
    b.at((r.x0 + r.x1) / 2, 0, mid, Math.PI, () => {
      const half = (r.x1 - r.x0) / 2
      shelf(fixture, -half, half, 0, (r.z1 - r.z0) / 2, '#cfcdc8')
    })
    for (const x of [r.x0, r.x1]) {
      b.round(gloss, WHITE, 0.03, 1.56, 0.76, x, 0.78, mid, 0.01)
      b.box(gloss, PALETTE.persimmon, 0.034, 0.06, 0.77, x, 1.5, mid)
    }
    b.box(gloss, WHITE, r.x1 - r.x0, 0.03, 0.06, (r.x0 + r.x1) / 2, 1.55, mid)
  }

  /* End-of-aisle posters */
  const endPoster = (title: string, sub: string, en: string, color: string): Draw => (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, shade(color, 0.12))
    bg.addColorStop(1, shade(color, -0.25))
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
    text(g, title, w / 2, h * 0.28, w * 0.36, '#ffe45c', { max: w * 0.86, stroke: shade(color, -0.55), strokeWidth: w * 0.05 })
    text(g, sub, w / 2, h * 0.55, w * 0.15, '#fff', { max: w * 0.86 })
    text(g, en, w / 2, h * 0.68, w * 0.1, '#fff', { max: w * 0.84 })
    g.fillStyle = '#fff'
    g.fillRect(w * 0.1, h * 0.8, w * 0.8, h * 0.1)
    text(g, '또와25 멤버십 적립', w / 2, h * 0.85, h * 0.055, shade(color, -0.3), { max: w * 0.7 })
  }
  sign(print, 0.6, 0.95, 300, endPoster('1+1', '이달의 행사', 'Buy one, get one', '#c22a1f'), GONDOLA_A.x1 + 0.017, 0.98, -1.05, Math.PI / 2)
  sign(print, 0.6, 0.95, 300, endPoster('신상', '새로 나왔어요', 'New this week', '#23598f'), GONDOLA_B.x1 + 0.017, 0.98, 1.5, Math.PI / 2)
  sign(print, 0.6, 0.95, 300, endPoster('야식', '밤에는 라면이지', 'Late-night bites', '#2f7d4a'), GONDOLA_A.x0 - 0.017, 0.98, -1.05, -Math.PI / 2)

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
  b.round(gloss, WHITE, 0.26, 0.03, 3, -5.87, 1.66, sc)
  for (let i = 0; i < 21; i++) b.lathe(gloss, ['#d23a26', '#e9e2cf', '#191513', '#c8322b', '#f0b64a'][Math.floor(i / 4) % 5], [[0, 0], [0.038, 0], [0.051, 0.088], [0.054, 0.09], [0.054, 0.096], [0, 0.098]], -5.85, 1.677, -1.28 + i * 0.138, 14)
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
  }, -5.985, 2.02, 0.1, Math.PI / 2)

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
  frame(0.62, 0.86, notice('갓 내린 원두커피', 'Freshly brewed', '커피 1,200', '#5a3826', '#c08a52'), -5.99, 1.62, -2.25, Math.PI / 2)
  frame(0.62, 0.86, notice('겨울엔 역시 핫초코', 'Hot chocolate season', '핫초코', '#a3202b', '#f3c06a'), -5.99, 1.62, -3.05, Math.PI / 2)
  frame(0.62, 0.86, notice('두 잔 사면 한 잔 더', 'Buy two, get one', '2+1', '#1f5f52', '#f0d9a8'), 5.99, 1.62, -0.75, -Math.PI / 2)
  frame(0.62, 0.86, notice('밤샘엔 따뜻하게', 'Warm up tonight', '유자차', '#c77a16', '#ffe9a8'), 5.99, 1.62, -1.6, -Math.PI / 2)
  frame(0.62, 0.86, notice('택배 24시간 접수', 'Send it any time', '택배', '#23598f', '#bcd8ef'), 5.99, 1.62, -2.45, -Math.PI / 2)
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

  b.flush(scene)
}

export const crateSpot = (i: number) => {
  const row = i < 6 ? 1 : i < 11 ? 0 : 2
  const n = row === 1 ? i : row === 0 ? i - 6 : i - 11
  const count = row === 1 ? 6 : 5
  return { x: (RACK.x0 + RACK.x1) / 2 + (n - (count - 1) / 2) * 0.87, y: [0.15, 0.86, 1.57][row] + 0.251, z: -7.66 }
}

export const sectionWidth = (p: Product) => FIXTURES[p.fixture].width
