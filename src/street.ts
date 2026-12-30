import * as THREE from 'three'
import { Builder } from './build'
import { PALLET, POLE, SEATS, TABLES } from './layout'
import type { Materials } from './materials'
import { pavementShadow } from './materials'
import { BRAND, canvasTexture, lottery, shade, text, type Draw } from './paint'

const FAR = 19.5
const CURB = 10.2

const moon = (g: CanvasRenderingContext2D, x: number, y: number, r: number, bg: string) => {
  g.fillStyle = '#ffc95e'
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill()
  g.fillStyle = bg
  g.beginPath(); g.arc(x + r * 0.45, y - r * 0.25, r * 0.84, 0, 7); g.fill()
}

/** Backlit lightbox sign: striped side panels around a cream centre. */
const fascia: Draw = (g, w, h) => {
  g.fillStyle = '#fff4df'
  g.fillRect(0, 0, w, h)
  const stripes = (x: number, pw: number) => {
    const c = g.createLinearGradient(0, 0, 0, h)
    c.addColorStop(0, shade(BRAND.main, 0.14)); c.addColorStop(0.5, BRAND.main); c.addColorStop(1, shade(BRAND.main, -0.12))
    g.fillStyle = c
    g.fillRect(x, h * 0.1, pw, h * 0.5)
    g.fillStyle = shade(BRAND.stripe, 0.08); g.fillRect(x, h * 0.64, pw, h * 0.1)
    g.fillStyle = BRAND.dark; g.fillRect(x, h * 0.8, pw, h * 0.1)
  }
  const [a, b] = [w * 0.33, w * 0.67]
  stripes(0, a)
  stripes(b, w - b)
  text(g, '밤새 열려 있어요', a * 0.5, h * 0.36, h * 0.32, '#fff4df', { max: a * 0.86 })
  text(g, 'Open all night', b + (w - b) * 0.5, h * 0.36, h * 0.32, '#fff4df', { max: a * 0.86 })
  moon(g, w * 0.365, h * 0.46, h * 0.27, '#fff4df')
  text(g, '또와', w * 0.435, h * 0.47, h * 0.7, BRAND.dark)
  text(g, '25', w * 0.502, h * 0.47, h * 0.78, BRAND.main)
  text(g, 'TTOWA25', w * 0.6, h * 0.49, h * 0.36, BRAND.dark, { max: w * 0.1 })
  g.fillStyle = 'rgba(80,50,30,.35)'
  for (const x of [0, a * 0.5, a, w * 0.5, b, b + a * 0.5, w - 3]) g.fillRect(x, 0, 2, h)
  const edge = g.createLinearGradient(0, 0, 0, h)
  edge.addColorStop(0, 'rgba(60,20,0,.35)'); edge.addColorStop(0.16, 'rgba(0,0,0,0)'); edge.addColorStop(0.86, 'rgba(0,0,0,0)'); edge.addColorStop(1, 'rgba(60,20,0,.35)')
  g.fillStyle = edge
  g.fillRect(0, 0, w, h)
}

const shopSign = (ko: string, en: string, bg: string, ink: string): Draw => (g, w, h) => {
  g.fillStyle = bg
  g.fillRect(0, 0, w, h)
  text(g, ko, w * 0.5, h * 0.4, h * 0.56, ink, { max: w * 0.9 })
  text(g, en, w * 0.5, h * 0.81, h * 0.24, ink, { max: w * 0.86 })
}

const upright = (ko: string, en: string, bg: string, ink: string): Draw => (g, w, h) => {
  g.fillStyle = bg
  g.fillRect(0, 0, w, h)
  ;[...ko].forEach((c, i) => text(g, c, w / 2, (h * 0.86 * (i + 0.5)) / ko.length + h * 0.01, Math.min(w * 0.78, (h * 0.8) / ko.length), ink))
  text(g, en, w / 2, h * 0.93, w * 0.2, ink, { max: w * 0.88 })
}

/** What you glimpse through the windows across the road: lamps, counters, tables and a few people. */
const interior = (seed: number, tint: string): Draw => (g, w, h) => {
  const rnd = lottery(seed * 131)
  g.filter = 'blur(2px)'
  const wall = g.createLinearGradient(0, 0, 0, h)
  wall.addColorStop(0, '#c9a878'); wall.addColorStop(0.7, '#8a6a48'); wall.addColorStop(1, '#4a382a')
  g.fillStyle = wall
  g.fillRect(0, 0, w, h)
  g.fillStyle = shade(tint, -0.2)
  g.globalAlpha = 0.45
  g.fillRect(0, h * 0.3, w, h * 0.2)
  g.globalAlpha = 1
  for (let i = 0; i < 5; i++) { g.fillStyle = ['#efe3c8', '#d9b56a', '#a8c4b8', '#d98a70'][Math.floor(rnd() * 4)]; g.fillRect(w * (0.05 + i * 0.19), h * (0.18 + rnd() * 0.06), w * 0.12, h * (0.12 + rnd() * 0.1)) }
  for (let i = 0; i < 4; i++) {
    const lx = w * (0.14 + i * 0.24)
    const lamp = g.createRadialGradient(lx, h * 0.1, 1, lx, h * 0.1, h * 0.34)
    lamp.addColorStop(0, 'rgba(255,244,214,1)'); lamp.addColorStop(0.16, 'rgba(255,226,170,.65)'); lamp.addColorStop(1, 'rgba(255,210,140,0)')
    g.fillStyle = lamp
    g.fillRect(lx - h * 0.4, 0, h * 0.8, h * 0.5)
  }
  for (let i = 0; i < 6; i++) {
    const [px, s] = [w * (0.08 + i * 0.16 + rnd() * 0.05), h * (0.075 + rnd() * 0.015)]
    if (rnd() < 0.62) {
      g.fillStyle = ['#2b2a33', '#4a2f2a', '#28394a', '#5a5148'][Math.floor(rnd() * 4)]
      g.beginPath(); g.ellipse(px, h * 0.68, s * 1.5, s * 2.3, 0, 0, 7); g.fill()
      g.fillStyle = '#b98a68'
      g.beginPath(); g.arc(px, h * 0.44, s * 0.8, 0, 7); g.fill()
      g.fillStyle = '#1b1614'
      g.beginPath(); g.arc(px, h * 0.415, s * 0.85, Math.PI, 0); g.fill()
    }
    g.fillStyle = '#5b3f28'
    g.fillRect(px - s * 1.3, h * 0.74, s * 4.6, h * 0.035)
    g.fillStyle = '#2a1d14'
    g.fillRect(px + s, h * 0.77, s * 0.3, h * 0.23)
  }
  g.fillStyle = 'rgba(10,8,6,.35)'
  g.fillRect(0, h * 0.9, w, h * 0.1)
}

/** Paper posters taped to the inside of the glass. */
const poster = (big: string, ko: string, en: string, a: string, c: string): Draw => (g, w, h) => {
  const bg = g.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, a); bg.addColorStop(1, shade(a, -0.3))
  g.fillStyle = bg
  g.fillRect(0, 0, w, h)
  g.fillStyle = c
  g.beginPath(); g.ellipse(w * 0.5, h * 0.36, w * 0.4, h * 0.21, -0.12, 0, 7); g.fill()
  text(g, big, w * 0.5, h * 0.37, w * 0.36, a, { max: w * 0.72 })
  text(g, ko, w * 0.5, h * 0.7, w * 0.15, '#fff', { max: w * 0.88 })
  text(g, en, w * 0.5, h * 0.82, w * 0.1, '#fff', { max: w * 0.88 })
}

export function buildCar(b: Builder, m: Materials, color: string, taxi: boolean) {
  const { gloss, matte, steel, glow, lit, signs } = m.outside
  const profile = (pts: number[][]) => new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(40)
  const body = new THREE.Shape(profile([[-2.2, 0.34], [-2.27, 0.6], [-2.2, 0.84], [-1.6, 0.94], [-0.5, 0.97], [0.8, 0.94], [1.6, 0.87], [2.12, 0.74], [2.26, 0.55], [2.22, 0.34], [1.6, 0.27], [0, 0.25], [-1.6, 0.27], [-2.2, 0.34]]))
  const cabin = new THREE.Shape(profile([[-1.75, 0.9], [-1.45, 1.13], [-0.95, 1.36], [-0.2, 1.44], [0.42, 1.38], [0.95, 1.12], [1.22, 0.92], [0, 0.88], [-1.75, 0.9]]))
  const slab = (s: THREE.Shape, depth: number, bevel: number) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 12 }).translate(0, 0, -depth / 2)
  b.add(gloss, color, slab(body, 1.52, 0.11), 0, 0, 0)
  b.add(gloss, '#0a0d11', slab(cabin, 1.24, 0.1), 0, 0, 0)
  b.round(gloss, color, 1.25, 0.05, 1.28, -0.28, 1.475, 0, 0.025)
  for (const z of [-0.74, 0.74]) {
    b.box(gloss, color, 0.07, 0.5, 0.03, -0.35, 1.18, z)
    b.box(matte, '#101214', 3.1, 0.07, 0.02, 0, 0.34, z * 1.2)
    b.round(gloss, color, 0.16, 0.1, 0.14, 0.82, 1, z * 1.28, 0.03)
    for (const x of [-0.75, 0.25]) b.round(steel, '#c9ced3', 0.16, 0.025, 0.02, x, 0.8, z * 1.19, 0.008)
  }
  for (const x of [-1.38, 1.42]) for (const z of [-0.8, 0.8]) {
    b.tube(matte, '#0b0c0e', 0.35, 0.35, 0.2, x, 0.33, z, { rx: Math.PI / 2 }, 24)
    b.tube(steel, '#5f656b', 0.22, 0.22, 0.21, x, 0.33, z, { rx: Math.PI / 2 }, 20)
    for (let i = 0; i < 5; i++) b.box(matte, '#23272b', 0.03, 0.17, 0.215, x + Math.sin(i * 1.257) * 0.12, 0.33 + Math.cos(i * 1.257) * 0.12, z, { rz: -i * 1.257 })
  }
  for (const z of [-0.62, 0.62]) {
    b.round(glow, taxi ? '#fff2d2' : '#cfd8df', 0.08, 0.1, 0.3, 2.23, 0.66, z, 0.03)
    b.round(glow, taxi ? '#ff2a1c' : '#7a1712', 0.06, 0.11, 0.32, -2.28, 0.76, z, 0.03)
  }
  for (const x of [2.36, -2.36]) b.add(lit, '#fff', signs.sign(0.5, 0.13, 128, (g, w, h) => { g.fillStyle = taxi ? '#c9a032' : '#b9bdbf'; g.fillRect(0, 0, w, h); text(g, taxi ? '31바 2525' : '25가 1004', w / 2, h * 0.54, h * 0.8, '#16181b', { max: w * 0.9 }) }), x, 0.46, 0, { ry: Math.sign(x) * (Math.PI / 2) })
  if (!taxi) return
  b.round(glow, '#ffd98a', 0.16, 0.13, 0.42, -0.1, 1.56, 0, 0.03)
  for (const s of [1, -1]) b.add(lit, '#fff', signs.sign(0.4, 0.12, 128, (g, w, h) => { g.fillStyle = '#ffd98a'; g.fillRect(0, 0, w, h); text(g, '택시 TAXI', w / 2, h * 0.54, h * 0.74, '#3a2400', { max: w * 0.92 }) }), -0.1 + s * 0.085, 1.56, 0, { ry: s * (Math.PI / 2) })
}

export type Weather = 'clear' | 'rain' | 'snow' | 'petals'

export interface Street {
  taxi: THREE.Group
  update(dt: number, weather: Weather, dawn: number, level: number, sunrise: number): void
}

export function buildStreet(scene: THREE.Scene, m: Materials, calm: boolean): Street {
  const b = new Builder()
  const { matte, gloss, steel, brick, pavement, asphalt, glow, lit, own, print, signs } = m.outside
  const rnd = lottery(77)
  const sign = (mat: THREE.Material, w: number, h: number, px: number, draw: Draw, x: number, y: number, z: number, ry = 0) => b.add(mat, '#fff', signs.sign(w, h, px, draw), x, y, z, { ry })
  const flat = { rx: -Math.PI / 2 }

  /* Ground */
  b.sheet(pavement, 150, CURB - 4.6, 0, 0, (CURB + 4.6) / 2, 1.6, flat)
  b.sheet(asphalt, 150, FAR - 2 - CURB, 0, -0.12, (CURB + FAR - 2) / 2, 3.2, flat)
  b.sheet(pavement, 150, 2, 0, 0, FAR - 1, 1.6, flat)
  b.sheet(asphalt, 15, 11, -13.6, -0.01, -0.9, 3.2, flat)
  for (const z of [CURB + 0.08, FAR - 2.08]) for (const x of [-52.5, 52.5]) b.box(matte, '#8d8f90', 45, 0.16, 0.17, x, -0.06, z)
  for (const z of [CURB + 0.08, FAR - 2.08]) for (let x = -30; x < 30; x++) b.round(matte, '#8d8f90', 0.985, 0.16, 0.17, x + 0.5, -0.06, z, 0.02)
  for (let x = -71; x < 71; x += 3.6) b.box(matte, '#b8b39a', 1.9, 0.004, 0.11, x, -0.116, 13.9)
  for (const z of [CURB + 0.42, FAR - 2.42]) b.box(matte, '#b08d2c', 150, 0.004, 0.1, 0, -0.116, z)
  for (let i = 0; i < 9; i++) b.box(matte, '#b9b9b4', 0.45, 0.004, 6.4, 9.6 + i * 0.9, -0.115, 13.85)
  b.tube(steel, '#5a5e62', 0.34, 0.34, 0.012, -2.6, -0.115, 12.4, undefined, 26)
  for (let i = 0; i < 9; i++) b.box(matte, '#17191b', 0.4, 0.006, 0.025, 3.2, -0.116, CURB + 0.3 + i * 0.05)
  // Raised yellow guide tiles along the pavement
  for (let x = -20; x < 20; x += 0.31) b.round(matte, '#a98a2b', 0.3, 0.012, 0.3, x, 0.004, 9.35, 0.004)
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(16, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pavementShadow(), blending: THREE.MultiplyBlending, transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: false }))
  shadow.position.set(0, 0.012, 7.6)
  scene.add(shadow)

  /* The store's own building */
  b.sheet(brick, 12.4, 6.6, 0, 7.2, 4.6, 2.6, undefined, '#8f99ab')
  b.box(matte, '#474b50', 12.6, 0.16, 0.3, 0, 3.98, 4.72)
  b.box(matte, '#53575c', 12.7, 0.25, 0.5, 0, 10.6, 4.7)
  for (const x of [-6.1, 6.1]) b.sheet(brick, 0.3, 3.9, x, 1.95, 4.68, 2.6, undefined, '#8f99ab')
  for (const x of [-6.1, 6.1]) b.box(matte, '#3b2c26', 0.3, 3.9, 0.12, x, 1.95, 4.61)
  const window = (x: number, y: number, z: number, w: number, h: number, on: string | null, ry = 0) => b.at(x, y, z, ry, () => {
    b.box(gloss, on ?? '#0a0f17', w, h, 0.02, 0, 0, 0.0)
    if (on) b.box(glow, on, w - 0.04, h - 0.04, 0.01, 0, 0, 0.012, { shade: (_x, yy) => 0.35 + 0.65 * (yy / h + 0.5) })
    if (on && rnd() < 0.7) b.box(glow, shade(on, -0.45), w * 0.34, h - 0.05, 0.006, w * (rnd() < 0.5 ? -0.3 : 0.3), 0, 0.02)
    for (const [fw, fh, fx, fy] of [[w + 0.1, 0.06, 0, h / 2], [w + 0.1, 0.06, 0, -h / 2], [0.05, h, -w / 2, 0], [0.05, h, w / 2, 0], [0.045, h, 0, 0]]) b.box(matte, '#b9bcbd', fw, fh, 0.08, fx, fy, 0.03)
    b.box(matte, '#77797b', w + 0.2, 0.05, 0.16, 0, -h / 2 - 0.05, 0.06)
  })
  const LIGHTS = ['#ffd9a0', '#ffe9c4', '#dfe9ee', '#ffcf8a']
  for (const y of [5.5, 8.3]) for (const x of [-4.4, -1.5, 1.4, 4.3]) window(x, y, 4.62, 1.35, 1.25, rnd() < 0.35 ? LIGHTS[Math.floor(rnd() * 4)] : null)
  const airCon = (x: number, y: number, z: number, ry = 0) => b.at(x, y, z, ry, () => {
    b.round(matte, '#d3d4d1', 0.82, 0.58, 0.3, 0, 0, 0.32, 0.02)
    b.tube(matte, '#2f3235', 0.22, 0.22, 0.01, -0.12, 0, 0.475, { rx: Math.PI / 2 }, 22)
    for (let i = 0; i < 5; i++) b.box(matte, '#a9aba8', 0.46, 0.008, 0.006, -0.12, -0.16 + i * 0.08, 0.482)
    b.box(steel, '#8d9296', 0.86, 0.03, 0.42, 0, -0.31, 0.24)
    b.tube(matte, '#c9c6bd', 0.02, 0.02, 1.2, 0.46, 0.4, 0.1)
  })
  airCon(-2.95, 4.75, 4.62)
  airCon(2.85, 4.75, 4.62)
  airCon(-0.05, 7.6, 4.62)

  /* Lightbox, awning and side sign */
  b.round(matte, '#2f343b', 12.5, 1.02, 0.26, 0, 3.44, 4.74, 0.02)
  sign(own, 12.36, 0.94, 2040, fascia, 0, 3.44, 4.878)
  b.box(matte, '#2f343b', 12, 0.42, 0.02, 0, 2.74, 4.615)
  b.box(matte, '@awning', 12.4, 0.025, 1.05, 0, 2.82, 5.22, { rx: 0.17 })
  b.box(matte, '@awning', 12.4, 0.2, 0.02, 0, 2.63, 5.735, { shade: () => 0.6 })
  for (let x = -6; x <= 6; x += 2) b.box(steel, '#5b6066', 0.025, 0.025, 1.02, x, 2.79, 5.22, { rx: 0.17 })
  b.round(matte, '#2f343b', 0.2, 1.7, 0.72, 6.35, 4.6, 5.2, 0.02)
  for (const s of [1, -1]) sign(own, 0.66, 1.62, 190, (g, w, h) => {
    g.fillStyle = '#fff4df'; g.fillRect(0, 0, w, h)
    g.fillStyle = BRAND.main; g.fillRect(0, 0, w, h * 0.13); g.fillStyle = BRAND.dark; g.fillRect(0, h * 0.92, w, h * 0.08)
    moon(g, w / 2, h * 0.27, w * 0.17, '#fff4df')
    text(g, '또와', w / 2, h * 0.49, w * 0.42, BRAND.dark); text(g, '25', w / 2, h * 0.69, w * 0.56, BRAND.main); text(g, '24H', w / 2, h * 0.855, w * 0.2, BRAND.dark)
  }, 6.35 + s * 0.103, 4.6, 5.2, s * (Math.PI / 2))

  /* Posters on the glass */
  const POSTERS: [string, string, string, string, string][] = [
    ['1+1', '오늘의 행사', "Today's deals", '#c22a1f', '#ffe45c'], ['라면', '끓여 드세요', 'Cook it here', '#b8471a', '#fff1cf'], ['택배', '24시간 접수', 'Parcels, 24 h', '#23598f', '#ffffff'], ['찐빵', '따끈따끈', 'Hot steamed buns', '#7a3e1c', '#ffe9c4'],
  ]
  ;[4.95, 5.55, 3.3, -5.65].forEach((x, i) => sign(print, 0.52, 0.72, 230, poster(...POSTERS[i]), x, i === 3 ? 1.8 : 1.55, 4.625))
  sign(print, 2.4, 0.32, 620, (g, w, h) => { g.fillStyle = BRAND.main; g.fillRect(0, 0, w, h); text(g, '야간 근무자 있음 · Night staff on duty', w / 2, h * 0.53, h * 0.5, '#fff', { max: w * 0.94 }) }, -2.9, 0.68, 4.625)
  sign(print, 0.5, 0.14, 200, (g, w, h) => { g.fillStyle = BRAND.dark; g.fillRect(0, 0, w, h); text(g, '자동문 Automatic', w / 2, h * 0.54, h * 0.52, '#fff', { max: w * 0.92 }) }, 1.9, 2.48, 4.635)

  /* Outside the door: water packs, crates, cone, tables */
  for (let i = 0; i < 5; i++) b.box(matte, '#2f5fa8', 0.13, 0.03, 0.72, PALLET.x0 + 0.1 + i * 0.2, 0.09, 5.12)
  b.box(matte, '#24508f', 1, 0.05, 0.72, 5.5, 0.045, 5.12)
  for (let k = 0; k < 9; k++) {
    const [cx, cy, cz] = [5.18 + (k % 3) * 0.32, 0.11 + Math.floor(k / 6) * 0.3, 4.95 + (Math.floor(k / 3) % 2) * 0.32]
    b.round(gloss, '#bfe0ee', 0.29, 0.21, 0.3, cx, cy + 0.11, cz, 0.05)
    b.box(gloss, '#2b7fc0', 0.295, 0.06, 0.305, cx, cy + 0.12, cz)
    for (const dx of [-0.08, 0.02, 0.11]) for (const dz of [-0.08, 0.08]) b.tube(gloss, '#2b67a8', 0.016, 0.016, 0.03, cx + dx, cy + 0.25, cz + dz, undefined, 8)
  }
  const basket = (x: number, y: number, z: number, c: string) => {
    b.round(gloss, c, 0.52, 0.2, 0.4, x, y + 0.1, z, 0.015)
    b.box(matte, shade(c, -0.55), 0.46, 0.01, 0.34, x, y + 0.2, z)
    for (let i = 0; i < 8; i++) b.box(matte, shade(c, -0.5), 0.034, 0.1, 0.004, x - 0.21 + i * 0.06, y + 0.1, z + 0.2)
  }
  for (let i = 0; i < 4; i++) basket(-5.7, i * 0.205, 5, '#2459a8')
  for (let i = 0; i < 2; i++) basket(-5.15, i * 0.205, 5.02, '#2f7d4a')
  b.lathe(gloss, '#e2551f', [[0.02, 0.62], [0.045, 0.6], [0.15, 0.05]], 6.6, 0, 9.4)
  b.box(gloss, '#c8451a', 0.36, 0.04, 0.36, 6.6, 0.02, 9.4)
  b.lathe(glow, '#d9d4c6', [[0.082, 0.42], [0.106, 0.3]], 6.6, 0, 9.4)

  const second = new Builder()
  TABLES.forEach((r, n) => {
    const w = n ? second : b
    const [x, z] = [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2]
    const canopy = n ? '@dark' : '@main'
    w.lathe(gloss, '#eeece6', [[0, 0.735], [0.48, 0.735], [0.5, 0.75], [0.5, 0.765], [0, 0.77]], x, 0, z, 36)
    for (let i = 0; i < 4; i++) w.round(gloss, '#e4e2dc', 0.05, 0.74, 0.05, x + Math.cos(i * 1.571 + 0.78) * 0.3, 0.37, z + Math.sin(i * 1.571 + 0.78) * 0.3, 0.015, { rx: Math.sin(i * 1.571 + 0.78) * -0.16, rz: Math.cos(i * 1.571 + 0.78) * 0.16 })
    w.tube(steel, '#d5d7d8', 0.02, 0.02, 2.45, x, 1.225, z)
    w.lathe(matte, '#6d7073', [[0, 0.1], [0.2, 0.09], [0.24, 0], [0, 0]], x, 0, z)
    const ribs = 8
    const cloth = new THREE.ConeGeometry(1.45, 0.46, ribs, 4, true)
    const p = cloth.attributes.position
    for (let i = 0; i < p.count; i++) {
      const f = 0.5 - p.getY(i) / 0.46
      p.setY(i, p.getY(i) + Math.sin(f * Math.PI) * 0.05)
    }
    cloth.computeVertexNormals()
    for (const flip of [1, -1]) {
      const side = cloth.clone()
      if (flip < 0) { const idx = side.index!.array as Uint16Array; for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; side.computeVertexNormals() }
      w.add(matte, canopy, side, x, 2.36, z, { shade: () => (flip > 0 ? 1 : 0.42) })
    }
    for (let i = 0; i < ribs; i++) {
      const a = (i + 0.5) * (Math.PI / 4)
      w.box(matte, '#fff4df', 1.1, 0.13, 0.012, x + Math.sin(a) * 1.33, 2.08, z + Math.cos(a) * 1.33, { ry: a })
    }
  })
  SEATS.forEach((s, i) => {
    if (!s.outside) return
    const w = i >= 5 ? second : b
    w.at(s.x, 0, s.z, s.face, () => {
      const c = '#e9e8e3'
      w.round(gloss, c, 0.44, 0.035, 0.42, 0, 0.43, 0, 0.016)
      w.round(gloss, c, 0.42, 0.3, 0.025, 0, 0.71, -0.215, 0.012, { rx: -0.14 })
      for (let k = -2; k <= 2; k++) w.box(matte, '#c6c4bd', 0.022, 0.2, 0.028, k * 0.075, 0.71, -0.214, { rx: -0.14 })
      for (const dx of [-0.21, 0.21]) {
        w.round(gloss, c, 0.045, 0.025, 0.4, dx, 0.64, -0.01, 0.01)
        for (const dz of [-0.18, 0.18]) w.round(gloss, c, 0.04, dz > 0 ? 0.64 : 0.44, 0.04, dx, dz > 0 ? 0.32 : 0.22, dz, 0.012)
      }
    })
  })

  /* Neighbours on this side */
  const shutter = (x: number, w: number, z: number, ry: number, name: string, en: string, color: string) => b.at(x, 0, z, ry, () => {
    for (let y = 0.05; y < 2.5; y += 0.1) b.box(steel, '#8f9499', w, 0.092, 0.03, 0, y, 0.02, { rx: 0.16 })
    b.round(matte, '#3a3e43', w + 0.2, 0.7, 0.2, 0, 2.95, 0.1, 0.02)
    b.add(print, '#fff', signs.sign(w, 0.56, 420, shopSign(name, en, color, '#f4efe2')), 0, 2.95, 0.205)
  })
  b.sheet(brick, 9, 9, 10.9, 4.5, 4.5, 2.6, undefined, '#b9a79a')
  shutter(9.3, 4.6, 4.52, 0, '꽃마을화원', 'Flowers', '#1f5a4d')
  for (const x of [8.2, 10.6, 13]) window(x, 5.6, 4.52, 1.5, 1.2, rnd() < 0.5 ? LIGHTS[1] : null)
  airCon(9.4, 4.7, 4.52)
  b.sheet(brick, 12.8, 10.6, -6.21, 5.3, -1.8, 2.6, { ry: -Math.PI / 2 }, '#8f99ab')
  b.sheet(brick, 12, 9, -26, 4.5, 4.5, 2.6, undefined, '#9d9a98')
  shutter(-23, 4.6, 4.52, 0, '한솔부동산', 'Real estate', '#7a2f22')
  b.sheet(brick, 8, 8, -20, 4, 0.4, 2.6, { ry: Math.PI / 2 }, '#8d8a88')
  b.sheet(brick, 14, 7, -14, 3.5, -5.2, 2.6, undefined, '#6f6d6c')

  /* Across the road */
  const SHOPS: { ko: string; en: string; bg: string; ink: string; open: boolean }[] = [
    { ko: '별빛노래방', en: 'Karaoke', bg: '#3a1460', ink: '#ff8fd0', open: true }, { ko: '우리동네치킨', en: 'Fried chicken', bg: '#a3201a', ink: '#ffe27a', open: true },
    { ko: '24시 약국', en: 'Pharmacy', bg: '#f4f7f4', ink: '#1c8a53', open: true }, { ko: '24시 옥자빨래방', en: 'Laundry', bg: '#e4f1f5', ink: '#1f5f8a', open: true },
    { ko: '할매국밥', en: 'Rice soup', bg: '#f2e3bd', ink: '#8a1f12', open: true }, { ko: '미소미용실', en: 'Hair salon', bg: '#30323a', ink: '#f7c7d4', open: false }, { ko: '스타PC방', en: 'PC room', bg: '#0f2344', ink: '#6fe0ff', open: true },
  ]
  const across = new THREE.Vector3()
  let x = -27
  SHOPS.forEach((s, i) => {
    const w = 6.6 + rnd() * 1.8
    const floors = 3 + Math.floor(rnd() * 3)
    const h = 3.6 + floors * 2.9
    const tint = ['#8d94a2', '#8090a6', '#a9a9ac', '#747b8a'][i % 4]
    across.set(x + w / 2, 0, FAR)
    b.at(across.x, 0, FAR, Math.PI, () => {
      b.sheet(brick, w, h - 3.4, 0, 3.4 + (h - 3.4) / 2, 0, 2.6, undefined, tint)
      b.box(matte, '#2a2d31', w, 3.4, 0.1, 0, 1.7, -0.06)
      b.box(matte, '#55585c', w + 0.1, 0.3, 0.3, 0, h, 0)
      b.round(matte, '#22262b', w - 0.3, 0.86, 0.22, 0, 3.15, 0.1, 0.02)
      b.add(s.open ? lit : print, '#fff', signs.sign(w - 0.44, 0.76, 500, shopSign(s.ko, s.en, s.bg, s.ink)), 0, 3.15, 0.215)
      if (s.open) {
        b.add(lit, '#fff', signs.sign(w - 0.8, 2.25, 400, interior(i + 3, s.bg)), 0, 1.45, 0.02)
        for (let k = 0; k <= 4; k++) b.box(matte, '#2a2d31', 0.07, 2.3, 0.08, -(w - 0.8) / 2 + (k * (w - 0.8)) / 4, 1.45, 0.04)
        b.box(matte, '#2a2d31', w - 0.8, 0.45, 0.08, 0, 0.22, 0.04)
      } else for (let y = 0.05; y < 2.6; y += 0.1) b.box(steel, '#7d8286', w - 0.8, 0.092, 0.03, 0, y, 0.03, { rx: 0.16 })
    })
    const n = Math.floor(w / 1.9)
    for (let f = 0; f < floors; f++) for (let k = 0; k < n; k++) window(across.x + (k - (n - 1) / 2) * 1.9, 4.9 + f * 2.9, FAR - 0.02, 1.2, 1.3, rnd() < 0.3 ? LIGHTS[Math.floor(rnd() * 4)] : null, Math.PI)
    if (i % 2) airCon(across.x + 0.95, 4.2, FAR - 0.02, Math.PI)
    x += w + 0.35
  })
  // Plainer blocks carry the street off into the haze at both ends
  for (const [from, to, z, ry] of [[15.6, 70, 4.5, 0], [-70, -32.2, 4.5, 0], [x, 70, FAR, Math.PI], [-70, -27.4, FAR, Math.PI]] as const) {
    for (let bx = from; bx < to - 4;) {
      const w = 7 + rnd() * 3
      const floors = 2 + Math.floor(rnd() * 3)
      const h = 3.4 + floors * 2.9
      b.at(bx + w / 2, 0, z, ry, () => {
        b.sheet(brick, w, h, 0, h / 2, 0, 2.6, undefined, ['#8d94a2', '#8090a6', '#a9a9ac', '#747b8a'][Math.floor(rnd() * 4)])
        for (const s of [-1, 1]) b.sheet(brick, 9, h, (s * w) / 2, h / 2, -4.5, 2.6, { ry: (s * Math.PI) / 2 }, '#6f7685')
        b.box(matte, '#55585c', w + 0.1, 0.3, 9, 0, h, -4.4)
        b.box(matte, '#3a3e43', w - 1, 2.5, 0.05, 0, 1.25, 0.02)
        for (let f = 0; f < floors; f++) for (const wx of [-0.3, 0, 0.3]) {
          const on = rnd() < 0.3
          b.box(on ? glow : gloss, on ? LIGHTS[Math.floor(rnd() * 4)] : '#0a0f17', 1.25, 1.25, 0.05, wx * w, 4.9 + f * 2.9, 0.02)
        }
      })
      bx += w + 0.3
    }
  }
  const blade = (ko: string, en: string, bg: string, ink: string, bx: number, y: number, h: number) => {
    b.round(matte, '#1d2024', 0.16, h + 0.08, 0.78, bx, y, FAR - 0.55, 0.02)
    for (const s of [1, -1]) sign(lit, 0.7, h, 130, upright(ko, en, bg, ink), bx + s * 0.083, y, FAR - 0.55, s * (Math.PI / 2))
  }
  blade('노래방', '3F', '#ff3d8b', '#fff', -20.3, 5.6, 2.2)
  blade('치킨', 'Chicken', '#ffcf3a', '#a3201a', -12.2, 5.1, 1.5)
  blade('약국', 'Pharmacy', '#1fa463', '#fff', -4.6, 5.2, 1.5)
  blade('국밥', '24h', '#c43a1d', '#fff', 11.6, 5.1, 1.5)
  blade('PC방', '2F', '#1d6fe0', '#fff', 19.4, 5.7, 2)
  // Distant towers with a scatter of lit flats
  for (let i = 0; i < 11; i++) {
    const [tx, tw, th] = [-46 + i * 9 + rnd() * 3, 6 + rnd() * 3, 20 + rnd() * 16]
    b.box(matte, '#1a2130', tw, th, 6, tx, th / 2, 46 + rnd() * 10)
    for (let k = 0; k < 40; k++) if (rnd() < 0.5) b.box(glow, shade(LIGHTS[k % 4], -0.42), 0.5, 0.55, 0.02, tx - tw / 2 + 0.7 + Math.floor(rnd() * 6) * ((tw - 1.4) / 5), 6 + Math.floor(rnd() * 9) * 1.8, 42.9, { ry: Math.PI })
  }

  /* Poles, wires, street lamp and parked cars */
  const pole = (px: number, pz: number) => {
    b.tube(matte, '#83827d', 0.1, 0.15, 8.4, px, 4.2, pz)
    b.box(steel, '#62666a', 1.5, 0.07, 0.07, px, 7.7, pz)
    b.box(steel, '#62666a', 1.1, 0.07, 0.07, px, 7.1, pz)
    for (const dx of [-0.6, 0, 0.6]) b.tube(gloss, '#a9866a', 0.03, 0.045, 0.16, px + dx, 7.81, pz)
    for (let y = 0; y < 5; y++) b.box(matte, y % 2 ? '#d8b325' : '#17181a', 0.29, 0.2, 0.29, px, 0.6 + y * 0.2, pz)
  }
  pole((POLE.x0 + POLE.x1) / 2, (POLE.z0 + POLE.z1) / 2)
  pole(-13, 9.6)
  b.tube(steel, '#6b7075', 0.27, 0.27, 0.8, 7.25, 6.5, 8.9)
  b.box(steel, '#5b6066', 1.5, 0.05, 0.05, 6.6, 5.3, 9.25)
  b.round(matte, '#4b5056', 0.6, 0.08, 0.22, 5.85, 5.28, 9.25, 0.03)
  b.box(glow, '#ffd9a0', 0.5, 0.012, 0.17, 5.85, 5.235, 9.25)
  const wire = (from: THREE.Vector3, to: THREE.Vector3, sag: number) => {
    const mid = from.clone().lerp(to, 0.5).setY((from.y + to.y) / 2 - sag * 2)
    b.add(matte, '#08090b', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, mid, to), 16, 0.012, 4), 0, 0, 0)
  }
  for (const dx of [-0.6, 0, 0.6]) {
    wire(new THREE.Vector3(7.25 + dx, 7.85, 9.25), new THREE.Vector3(-13 + dx, 7.85, 9.6), 0.5)
    wire(new THREE.Vector3(7.25 + dx, 7.85, 9.25), new THREE.Vector3(30, 8.1, 9.4 + dx), 0.4)
    wire(new THREE.Vector3(-13 + dx, 7.85, 9.6), new THREE.Vector3(-34, 8, 9.4 + dx), 0.4)
  }
  wire(new THREE.Vector3(7.25, 7.1, 9.25), new THREE.Vector3(4.2, 6.9, 4.65), 0.15)
  wire(new THREE.Vector3(7.25, 7.05, 9.25), new THREE.Vector3(1.6, 6.8, FAR), 0.4)
  wire(new THREE.Vector3(7.25, 6.9, 9.25), new THREE.Vector3(12, 6.6, FAR), 0.35)
  wire(new THREE.Vector3(-13, 7, 9.6), new THREE.Vector3(-8, 6.4, FAR), 0.35)
  b.at(-8.6, -0.12, 16.3, 0, () => buildCar(b, m, '#1b1e23', false))
  b.at(5.4, -0.12, 16.35, Math.PI, () => buildCar(b, m, '#c9ccd0', false))
  b.at(-13.6, 0, 1.2, Math.PI / 2, () => buildCar(b, m, '#2c5a8f', false))
  b.flush(scene)

  const extra = new THREE.Group()
  extra.name = 'second-table'
  second.flush(extra)
  scene.add(extra)

  /* One taxi, used by passing traffic and by Mr. Park */
  const taxi = new THREE.Group()
  const cab = new Builder()
  buildCar(cab, m, '#e0701f', true)
  cab.flush(taxi)
  taxi.position.set(-60, -0.12, 11.9)
  scene.add(taxi)

  /* Glass between the shop and the street */
  const front = new THREE.PlaneGeometry(12, 2.5)
  const outer = new THREE.Mesh(front, m.glassOut)
  outer.position.set(0, 1.28, 4.6)
  const inner = new THREE.Mesh(front, m.glassIn)
  inner.position.set(0, 1.28, 4.5)
  inner.rotation.y = Math.PI
  scene.add(outer, inner)

  /* Halo around the bright signs, standing in for camera bloom */
  const halo = canvasTexture(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, 'rgba(255,255,255,.5)'); r.addColorStop(0.3, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r; g.fillRect(0, 0, 128, 128)
  })
  const halos: THREE.Sprite[] = []
  for (const [hx, hy, hz, sx, sy, c, o] of [[0, 3.4, 5.1, 19, 4, '#ff9a5e', 0.3], [5.85, 5.2, 9.25, 2.6, 2.6, '#ffc98a', 0.7], [-20.3, 5.6, 18.6, 4, 5, '#ff4f9b', 0.35], [19.4, 5.7, 18.6, 4, 5, '#3f8cff', 0.35], [-12.2, 5.1, 18.6, 3.5, 4, '#ffcf5a', 0.3]] as const) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: c, opacity: o, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))
    s.position.set(hx, hy, hz)
    s.scale.set(sx, sy, 1)
    scene.add(s)
    halos.push(s)
  }

  /* Sky */
  const night = [new THREE.Color('#070b16'), new THREE.Color('#1d2439')]
  const morning = [new THREE.Color('#2b4270'), new THREE.Color('#d79a86')]
  const day = [new THREE.Color('#5c86c9'), new THREE.Color('#ffc48f')]
  const sky = new THREE.Mesh(new THREE.SphereGeometry(75, 24, 12, 0, 7, 0, 1.75), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: night[0].clone() }, low: { value: night[1].clone() } },
    vertexShader: 'varying float h; void main() { h = normalize( position ).y; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 low; varying float h; void main() { gl_FragColor = vec4( mix( low, top, smoothstep( -0.02, 0.6, h ) ), 1.0 );\n#include <colorspace_fragment>\n}',
  }))
  scene.add(sky)
  const fog = new THREE.Fog(night[1].clone().multiplyScalar(0.7), 22, 78)
  scene.fog = fog

  /* Rain */
  const DROPS = 900
  const drops = new Float32Array(DROPS * 6)
  for (let i = 0; i < drops.length; i += 6) {
    const [rx, ry, rz] = [(Math.random() - 0.5) * 34, Math.random() * 9, 5.85 + Math.random() * 13]
    drops.set([rx, ry, rz, rx + 0.03, ry + 0.34, rz], i)
  }
  const rainGeo = new THREE.BufferGeometry()
  rainGeo.setAttribute('position', new THREE.BufferAttribute(drops, 3).setUsage(THREE.DynamicDrawUsage))
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#b9c9de', transparent: true, opacity: 0.26, depthWrite: false }))
  rain.frustumCulled = false
  scene.add(rain)
  const rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.8, 1, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#9fb2cc', transparent: true, opacity: 0.22, depthWrite: false }), 90)
  rings.frustumCulled = false
  scene.add(rings)
  const spots = Array.from({ length: 90 }, () => ({ x: 0, z: 0, age: Math.random() }))
  const m4 = new THREE.Matrix4()

  /* Snow and petals share one set of drifting flecks */
  const FLECKS = 620
  const drift = new Float32Array(FLECKS * 3)
  for (let i = 0; i < drift.length; i += 3) drift.set([(Math.random() - 0.5) * 34, Math.random() * 8, 4.95 + Math.random() * 13], i)
  const driftGeo = new THREE.BufferGeometry()
  driftGeo.setAttribute('position', new THREE.BufferAttribute(drift, 3).setUsage(THREE.DynamicDrawUsage))
  const fleck = canvasTexture(32, 32, (g) => {
    const r = g.createRadialGradient(16, 16, 2, 16, 16, 15)
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.55, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r; g.fillRect(0, 0, 32, 32)
  })
  const flecks = new THREE.Points(driftGeo, new THREE.PointsMaterial({ map: fleck, size: 0.075, transparent: true, depthWrite: false }))
  flecks.frustumCulled = false
  scene.add(flecks)
  let age = 0

  let last: Weather | null = null
  const GROUND = {
    clear: ['#aab1bd', '#b4bccb', 0.85, 0.95, 1], petals: ['#aab1bd', '#b9bccb', 0.85, 0.95, 1],
    rain: ['#838b98', '#929bab', 0.34, 0.42, 0.5], snow: ['#b9c2d0', '#eef3fb', 0.7, 0.9, 0.7],
  } as const
  return {
    taxi,
    update(dt, weather, dawn, level, sunrise) {
      const uniforms = (sky.material as THREE.ShaderMaterial).uniforms
      uniforms.top.value.lerpColors(night[0], morning[0], dawn).lerp(day[0], sunrise)
      uniforms.low.value.lerpColors(night[1], morning[1], dawn).lerp(day[1], sunrise)
      fog.color.copy(uniforms.low.value).multiplyScalar(0.7)
      halos[0].material.opacity = 0.3 * level
      if (last !== weather) {
        last = weather
        const [road, path, roadRough, pathRough, relief] = GROUND[weather]
        asphalt.roughness = roadRough
        pavement.roughness = pathRough
        asphalt.color.set(road)
        pavement.color.set(path)
        asphalt.normalScale.setScalar(relief)
        pavement.normalScale.setScalar(relief)
        flecks.material.color.set(weather === 'petals' ? '#ffc3d6' : '#f4f8ff')
        flecks.material.size = weather === 'petals' ? 0.085 : 0.07
      }
      rain.visible = rings.visible = weather === 'rain' && !sunrise
      flecks.visible = weather === 'snow' || weather === 'petals'
      if (!dt) return
      const slow = calm ? 0.35 : 1
      if (flecks.visible) {
        age += dt * slow
        const fall = weather === 'snow' ? 0.95 : 0.6
        for (let i = 0; i < drift.length; i += 3) {
          drift[i] += Math.sin(age * 0.9 + i) * dt * 0.35 * slow + dt * (weather === 'petals' ? 0.5 : 0.12) * slow
          if (drift[i] > 17) drift[i] -= 34
          drift[i + 1] -= dt * fall * slow * (0.7 + (i % 7) * 0.09)
          if (drift[i + 1] < -0.05) drift[i + 1] += 8
        }
        driftGeo.attributes.position.needsUpdate = true
      }
      if (weather !== 'rain') return
      for (let i = 1; i < drops.length; i += 6) {
        let y = drops[i] - dt * 10.5 * slow
        if (y < -0.1) y += 9
        drops[i] = y
        drops[i + 3] = y + 0.34
      }
      rainGeo.attributes.position.needsUpdate = true
      spots.forEach((s, i) => {
        if ((s.age += dt * 2.6) > 1) { s.age = 0; s.x = (Math.random() - 0.5) * 22; s.z = 5.9 + Math.random() * 11 }
        const r = 0.012 + s.age * 0.05
        rings.setMatrixAt(i, m4.makeScale(r, 1, r).setPosition(s.x, s.z < CURB ? 0.016 : -0.105, s.z))
      })
      rings.instanceMatrix.needsUpdate = true
    },
  }
}
