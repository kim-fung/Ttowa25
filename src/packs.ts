import * as THREE from 'three'
import { FLAVOURS, TASTES, type Art, type Pack, type Product, type Variant } from './data'
import { hotFace, hotShape } from './hotfood'
import { canvasTexture, creases, lottery, shade, text, type Draw } from './paint'

export interface PackModel {
  geometry: THREE.BufferGeometry
  /** The same shape with fewer points, for the hundreds standing on shelves. */
  shelf: THREE.BufferGeometry
  material: THREE.MeshStandardMaterial
  /** Footprint used to space items on a shelf. */
  w: number
  h: number
  d: number
  /** Lean back so the top faces the shopper. */
  tilt: number
}

type G = CanvasRenderingContext2D

const V2 = (pts: number[][]) => pts.map(([x, y]) => new THREE.Vector2(x, y))

/* ---------- Pictures printed on the packs ---------- */

function noodles(g: G, x: number, y: number, r: number, v: Variant) {
  const rnd = lottery(31)
  const dark = v.en === 'Jjajang'
  g.save()
  g.translate(x, y)
  g.fillStyle = 'rgba(0,0,0,.28)'
  g.beginPath(); g.ellipse(0, r * 0.62, r * 1.02, r * 0.3, 0, 0, 7); g.fill()
  const bowl = g.createLinearGradient(-r, 0, r, 0)
  bowl.addColorStop(0, '#1c1a1a'); bowl.addColorStop(0.35, '#4a4542'); bowl.addColorStop(1, '#141212')
  g.fillStyle = bowl
  g.beginPath(); g.moveTo(-r, 0); g.bezierCurveTo(-r * 0.92, r * 0.8, r * 0.92, r * 0.8, r, 0); g.fill()
  g.beginPath(); g.ellipse(0, 0, r, r * 0.42, 0, 0, 7); g.fillStyle = '#5b5450'; g.fill()
  const soup = g.createRadialGradient(-r * 0.2, -r * 0.1, r * 0.1, 0, 0, r)
  soup.addColorStop(0, dark ? '#5a3a22' : '#f08a35'); soup.addColorStop(1, dark ? '#1f120b' : v.en === 'Mild' || v.en === 'Udon cup' ? '#c98638' : '#a92612')
  g.beginPath(); g.ellipse(0, 0, r * 0.92, r * 0.37, 0, 0, 7); g.fillStyle = soup; g.fill()
  g.save(); g.clip()
  for (let i = 0; i < 46; i++) {
    const cx = (rnd() - 0.5) * r * 1.5, cy = (rnd() - 0.5) * r * 0.5, a = r * (0.16 + rnd() * 0.3)
    g.strokeStyle = dark ? '#6b4526' : ['#ffdf94', '#f6c96a', '#ffe9b4'][i % 3]
    g.lineWidth = r * 0.034
    g.beginPath(); g.ellipse(cx, cy, a, a * 0.36, rnd() * 3, rnd() * 3, 3 + rnd() * 3); g.stroke()
  }
  g.restore()
  g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(r * 0.3, -r * 0.08, r * 0.27, r * 0.16, 0.2, 0, 7); g.fill()
  const yolk = g.createRadialGradient(r * 0.28, -r * 0.13, 1, r * 0.31, -r * 0.09, r * 0.13)
  yolk.addColorStop(0, '#ffd257'); yolk.addColorStop(1, '#ee8a14')
  g.fillStyle = yolk; g.beginPath(); g.ellipse(r * 0.31, -r * 0.09, r * 0.13, r * 0.09, 0, 0, 7); g.fill()
  for (let i = 0; i < 12; i++) {
    g.strokeStyle = i % 2 ? '#4f9a3c' : '#7cc05a'; g.lineWidth = r * 0.03
    const ox = -r * 0.34 + rnd() * r * 0.36, oy = -r * 0.1 + rnd() * r * 0.2
    g.beginPath(); g.ellipse(ox, oy, r * 0.055, r * 0.035, rnd() * 3, 0, 7); g.stroke()
  }
  g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = r * 0.05; g.lineCap = 'round'
  for (const s of [-0.35, 0.02, 0.36]) { g.beginPath(); g.moveTo(r * s, -r * 0.45); g.bezierCurveTo(r * (s + 0.16), -r * 0.62, r * (s - 0.14), -r * 0.78, r * (s + 0.05), -r * 0.98); g.stroke() }
  g.restore()
}

function pile(g: G, x: number, y: number, r: number, kind: 'chips' | 'corn' | 'gummy', v: Variant) {
  const rnd = lottery(kind === 'corn' ? 91 : 57)
  g.save()
  g.translate(x, y)
  const n = kind === 'gummy' ? 11 : 26
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, q = Math.sqrt(rnd()) * r * 0.82
    g.save()
    g.translate(Math.cos(a) * q, Math.sin(a) * q * 0.62)
    g.rotate(rnd() * 3.1)
    g.shadowColor = 'rgba(60,20,0,.45)'; g.shadowBlur = r * 0.07; g.shadowOffsetY = r * 0.045
    if (kind === 'chips') {
      const c = g.createLinearGradient(0, -r * 0.12, 0, r * 0.12)
      c.addColorStop(0, '#ffd9ab'); c.addColorStop(1, '#df8f4e'); g.fillStyle = c
      g.beginPath(); g.roundRect(-r * 0.3, -r * 0.075, r * 0.6, r * 0.15, r * 0.07); g.fill()
      g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(170,84,30,.5)'; g.lineWidth = r * 0.014
      for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(k * r * 0.06, -r * 0.07); g.lineTo(k * r * 0.06, r * 0.07); g.stroke() }
    } else if (kind === 'corn') {
      const c = g.createLinearGradient(0, -r * 0.16, 0, r * 0.16)
      c.addColorStop(0, '#ffe58a'); c.addColorStop(1, '#de9016'); g.fillStyle = c
      g.beginPath(); g.moveTo(-r * 0.25, -r * 0.12); g.quadraticCurveTo(r * 0.04, -r * 0.2, r * 0.27, 0); g.quadraticCurveTo(r * 0.04, r * 0.2, -r * 0.25, r * 0.12); g.closePath(); g.fill()
      g.shadowColor = 'transparent'; g.fillStyle = 'rgba(130,62,4,.6)'; g.beginPath(); g.ellipse(-r * 0.24, 0, r * 0.045, r * 0.11, 0, 0, 7); g.fill()
    } else {
      const c = g.createRadialGradient(-r * 0.07, -r * 0.08, r * 0.02, 0, 0, r * 0.25)
      c.addColorStop(0, '#fff'); c.addColorStop(0.25, shade(v.color, 0.35)); c.addColorStop(1, shade(v.color, -0.2)); g.fillStyle = c
      g.beginPath(); g.arc(0, 0, r * 0.24, 0, 7); g.fill()
    }
    g.restore()
  }
  g.restore()
}

function picture(g: G, art: Art, x: number, y: number, r: number, v: Variant) {
  g.save()
  if (art === 'noodles') noodles(g, x, y, r, v)
  else if (art === 'chips' || art === 'corn' || art === 'gummy') pile(g, x, y, r, art, v)
  else if (art === 'bread') {
    for (const [dx, dy, s] of [[0, 0, 1], [r * 0.62, r * 0.25, 0.62]]) {
      const c = g.createRadialGradient(x + dx - r * 0.25, y + dy - r * 0.3, r * 0.05, x + dx, y + dy, r * s)
      c.addColorStop(0, '#f8d08f'); c.addColorStop(0.55, '#d98d3f'); c.addColorStop(1, '#8c4a18')
      g.fillStyle = c; g.beginPath(); g.ellipse(x + dx, y + dy, r * 0.8 * s, r * 0.55 * s, 0, 0, 7); g.fill()
    }
    g.fillStyle = v.en === 'Red bean' ? '#4a1a1e' : '#fff8e6'; g.beginPath(); g.ellipse(x + r * 0.62, y + r * 0.28, r * 0.3, r * 0.12, 0.1, 0, 7); g.fill()
  } else if (art === 'cake') {
    for (let i = 0; i < 3; i++) {
      const yy = y - r * 0.32 + i * r * 0.24
      g.fillStyle = i === 1 ? '#fffaf0' : v.en === 'Matcha cake' ? '#4f7a35' : '#4a2413'
      g.beginPath(); g.ellipse(x, yy + r * 0.12, r * 0.86, r * 0.28, 0, 0, 7); g.fill(); g.fillRect(x - r * 0.86, yy, r * 1.72, r * 0.12)
    }
    const c = g.createRadialGradient(x - r * 0.3, y - r * 0.5, 2, x, y - r * 0.32, r)
    c.addColorStop(0, v.en === 'Matcha cake' ? '#a8cc7c' : '#a4623c'); c.addColorStop(1, v.en === 'Matcha cake' ? '#4d7a33' : '#3a1b0d')
    g.fillStyle = c; g.beginPath(); g.ellipse(x, y - r * 0.32, r * 0.86, r * 0.3, 0, 0, 7); g.fill()
  } else if (art === 'seaweed') {
    for (let i = 0; i < 5; i++) {
      g.save(); g.translate(x + (i - 2) * r * 0.32, y + (i % 2) * r * 0.08); g.rotate((i - 2) * 0.13)
      const c = g.createLinearGradient(-r * 0.3, -r * 0.4, r * 0.3, r * 0.4); c.addColorStop(0, '#2f5a3a'); c.addColorStop(0.5, '#0f2417'); c.addColorStop(1, '#274a31')
      g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = r * 0.1; g.fillStyle = c; g.fillRect(-r * 0.27, -r * 0.42, r * 0.54, r * 0.84); g.restore()
    }
  } else if (art === 'coffee') {
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9
      g.save(); g.translate(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.42); g.rotate(a * 1.7)
      g.fillStyle = '#5a3019'; g.beginPath(); g.ellipse(0, 0, r * 0.26, r * 0.17, 0, 0, 7); g.fill()
      g.strokeStyle = '#24100a'; g.lineWidth = r * 0.04; g.beginPath(); g.moveTo(-r * 0.22, 0); g.quadraticCurveTo(0, r * 0.1, r * 0.22, 0); g.stroke(); g.restore()
    }
  } else if (art === 'citrus') {
    for (const [s, c] of [[0.86, '#f08a1c'], [0.76, '#fff0cf'], [0.7, '#fbb034']] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r * s, 0, 7); g.fill() }
    g.strokeStyle = '#fff0cf'; g.lineWidth = r * 0.07
    for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos((i * Math.PI) / 4) * r * 0.7, y + Math.sin((i * Math.PI) / 4) * r * 0.7); g.stroke() }
  } else if (art === 'root') {
    g.strokeStyle = '#b5763a'; g.lineCap = 'round'
    for (const [dx, dy, bend, width] of [[0, 0.85, 0, 0.34], [-0.5, 0.75, -0.1, 0.2], [0.5, 0.72, 0.12, 0.2], [-0.72, 0.1, 0.1, 0.13], [0.7, 0.05, -0.1, 0.13]]) {
      g.lineWidth = r * width; g.beginPath(); g.moveTo(x, y - r * 0.42); g.quadraticCurveTo(x + r * (dx * 0.4 + bend), y + r * dy * 0.4, x + r * dx, y + r * dy); g.stroke()
    }
    g.strokeStyle = '#8a5222'; g.lineWidth = r * 0.03
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x - r * 0.13, y - r * (0.32 - i * 0.16)); g.lineTo(x + r * 0.1, y - r * (0.3 - i * 0.16)); g.stroke() }
    g.fillStyle = '#3f8f3a'
    for (const a of [-0.7, 0, 0.7]) { g.save(); g.translate(x, y - r * 0.55); g.rotate(a); g.beginPath(); g.ellipse(0, -r * 0.24, r * 0.12, r * 0.26, 0, 0, 7); g.fill(); g.restore() }
  } else if (art === 'candy') {
    for (const [dx, dy, a] of [[-0.3, -0.3, 0.4], [0.36, 0, -0.5], [-0.25, 0.42, -0.1]]) {
      g.save(); g.translate(x + dx * r, y + dy * r); g.rotate(a)
      g.fillStyle = shade(v.color, -0.1)
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * 0.24, 0); g.lineTo(s * r * 0.52, -r * 0.2); g.lineTo(s * r * 0.52, r * 0.2); g.fill() }
      g.fillStyle = shade(v.color, 0.12); g.beginPath(); g.arc(0, 0, r * 0.29, 0, 7); g.fill()
      g.strokeStyle = '#ffffff'; g.lineWidth = r * 0.07
      for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, r * 0.17, i * 2.1, i * 2.1 + 1.1); g.stroke() }
      g.restore()
    }
  } else if (art === 'barley' || art === 'hops') {
    g.fillStyle = art === 'hops' ? v.accent : '#d79a34'
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
      g.save(); g.translate(x + s * r * (0.32 + i * 0.03), y + r * 0.6 - i * r * 0.22); g.rotate(s * 0.55)
      g.beginPath(); g.ellipse(0, 0, r * 0.075, r * 0.17, 0, 0, 7); g.fill(); g.restore()
    }
  }
  g.restore()
}

/* ---------- Print details shared by every pack ---------- */

function smallPrint(g: G, x: number, y: number, w: number, lines: number, color: string) {
  const rnd = lottery(12)
  g.fillStyle = color
  for (let i = 0; i < lines; i++) for (let cx = x; cx < x + w * (i === lines - 1 ? 0.6 : 0.96);) { const l = 3 + rnd() * 11; g.fillRect(cx, y + i * 6, Math.min(l, x + w - cx), 2.6); cx += l + 2.5 }
}

function barcode(g: G, x: number, y: number, w: number, h: number) {
  const rnd = lottery(77)
  g.fillStyle = '#fff'; g.fillRect(x, y, w, h)
  g.fillStyle = '#111'
  for (let cx = x + 4; cx < x + w - 5;) { const l = 1 + Math.floor(rnd() * 3); g.fillRect(cx, y + 3, l, h - 9); cx += l + 1 + Math.floor(rnd() * 3) }
}

function sheen(g: G, w: number, h: number, power = 0.3) {
  const s = g.createLinearGradient(0, 0, w, 0)
  s.addColorStop(0, 'rgba(0,0,0,.24)'); s.addColorStop(0.1, 'rgba(0,0,0,0)'); s.addColorStop(0.24, `rgba(255,255,255,${power})`); s.addColorStop(0.36, 'rgba(255,255,255,0)')
  s.addColorStop(0.72, 'rgba(255,255,255,0)'); s.addColorStop(0.83, `rgba(255,255,255,${power * 0.45})`); s.addColorStop(1, 'rgba(0,0,0,.26)')
  g.fillStyle = s; g.fillRect(0, 0, w, h)
}

const badge = (g: G, x: number, y: number, r: number, s: string, bg: string, ink: string) => {
  g.fillStyle = bg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill()
  text(g, s, x, y, r * 0.86, ink, { max: r * 1.7 })
}

/** The stamp on a pouch. On ramyeon it has to agree with the shelf label. */
function stamp(p: Product, v: Variant): string {
  const f = p.art === 'noodles' && FLAVOURS.find((f) => f.name.ko === v.ko)
  if (f) return f.spice > 2 ? '매운맛' : f.tastes.length ? TASTES[f.tastes[0]].ko : '순한맛'
  return p.art === 'gummy' ? '쫀득' : '바삭'
}

/* ---------- Pack faces ---------- */

const pouchFace = (p: Product, v: Variant): Draw => (g, w, h) => {
  const bg = g.createLinearGradient(0, 0, w * 0.3, h)
  bg.addColorStop(0, shade(v.color, 0.16)); bg.addColorStop(0.5, v.color); bg.addColorStop(1, shade(v.color, -0.3))
  g.fillStyle = bg; g.fillRect(0, 0, w, h)
  g.save(); g.globalAlpha = 0.16; g.fillStyle = shade(v.color, 0.6)
  for (let i = 0; i < 18; i++) { g.beginPath(); g.moveTo(w / 2, h * 0.66); g.arc(w / 2, h * 0.66, h, (i / 18) * 6.283, ((i + 0.5) / 18) * 6.283); g.fill() }
  g.restore()
  const glowing = g.createRadialGradient(w / 2, h * 0.66, 10, w / 2, h * 0.66, w * 0.55)
  glowing.addColorStop(0, shade(v.accent, 0.25)); glowing.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = glowing; g.globalAlpha = 0.75; g.fillRect(0, h * 0.36, w, h * 0.6); g.globalAlpha = 1
  picture(g, p.art, w / 2, h * 0.68, w * 0.36, v)
  text(g, v.ko, w / 2, h * 0.235, w * 0.25, v.accent, { max: w * 0.86, stroke: shade(v.color, -0.55), strokeWidth: w * 0.045, shadow: 'rgba(0,0,0,.45)' })
  text(g, p.name.startsWith(v.en) ? p.name : `${v.en} ${p.name.toLowerCase()}`, w / 2, h * 0.36, w * 0.078, '#fff', { max: w * 0.8, shadow: 'rgba(0,0,0,.5)' })
  text(g, '또와 TTOWA', w * 0.09, h * 0.1, w * 0.062, '#fff', { align: 'left' })
  badge(g, w * 0.85, h * 0.45, w * 0.085, stamp(p, v), v.accent, shade(v.color, -0.4))
  text(g, p.art === 'noodles' ? '120 g · 505 kcal' : '90 g · 455 kcal', w * 0.92, h * 0.9, w * 0.05, '#fff', { align: 'right' })
  smallPrint(g, w * 0.07, h * 0.89, w * 0.32, 3, 'rgba(255,255,255,.65)')
  for (const y of [0, h * 0.955]) {
    g.fillStyle = shade(v.color, -0.18); g.fillRect(0, y, w, h * 0.045)
    g.fillStyle = 'rgba(255,255,255,.28)'
    for (let x = 0; x < w; x += 7) g.fillRect(x, y, 2.5, h * 0.045)
  }
  sheen(g, w, h)
}

const wrap = (p: Product, v: Variant, o: { band?: boolean; metal?: boolean } = {}): Draw => (g, w, h) => {
  const bg = g.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, shade(v.color, 0.12)); bg.addColorStop(1, shade(v.color, -0.2))
  g.fillStyle = bg; g.fillRect(0, 0, w, h)
  for (const cx of [w * 0.25, w * 0.75]) {
    if (o.band) { g.fillStyle = v.accent; g.fillRect(cx - w * 0.25, h * 0.12, w * 0.5, h * 0.035); g.fillRect(cx - w * 0.25, h * 0.86, w * 0.5, h * 0.035) }
    picture(g, p.art, cx, h * 0.66, h * 0.17, v)
    text(g, v.ko, cx, h * 0.33, h * 0.18, v.accent, { max: w * 0.27, stroke: shade(v.color, v.color < '#8' ? -0.5 : -0.35), strokeWidth: h * 0.02 })
    text(g, v.en, cx, h * 0.47, h * 0.075, v.accent, { max: w * 0.25 })
  }
  smallPrint(g, w * 0.44, h * 0.3, w * 0.1, 14, 'rgba(255,255,255,.5)')
  barcode(g, w * 0.945, h * 0.4, w * 0.05, h * 0.3)
  if (o.metal) { g.fillStyle = '#c4c9cd'; g.fillRect(0, 0, w, h * 0.03); g.fillRect(0, h * 0.97, w, h * 0.03) }
}

/* ---------- Geometry ---------- */

/** Box whose faces share one canvas: front 0–70% wide, sides 70–100%, top along the upper strip. */
function atlasBox(w: number, h: number, d: number, seg = 1): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d, seg, seg, 1)
  const { uv, normal } = geo.attributes
  for (let i = 0; i < uv.count; i++) {
    const [u, q] = [uv.getX(i), uv.getY(i)]
    if (Math.abs(normal.getZ(i)) > 0.5) uv.setXY(i, u * 0.7, q * 0.6)
    else if (Math.abs(normal.getY(i)) > 0.5) uv.setXY(i, u * 0.7, 0.6 + q * 0.4)
    else uv.setXY(i, 0.7 + u * 0.3, q * 0.6)
  }
  geo.translate(0, h / 2, 0)
  return geo
}

const boxAtlas = (front: Draw, side: Draw, top: Draw): Draw => (g, w, h) => {
  const part = (x: number, y: number, pw: number, ph: number, draw: Draw) => { g.save(); g.beginPath(); g.rect(x, y, pw, ph); g.clip(); g.translate(x, y); draw(g, pw, ph); g.restore() }
  part(0, 0, w * 0.7, h * 0.4, top)
  part(0, h * 0.4, w * 0.7, h * 0.6, front)
  part(w * 0.7, h * 0.4, w * 0.3, h * 0.6, side)
}

function pillow(w: number, h: number, d: number, nx: number, ny: number): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d, nx, ny, 1)
  const { position: p, normal, uv } = geo.attributes
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i) / (w / 2), p.getY(i) / (h / 2)]
    const bulge = Math.sqrt(Math.max(0, 1 - Math.abs(x) ** 3.2)) * Math.max(0, 1 - Math.abs(y) ** 4.5) ** 0.6
    p.setZ(i, Math.sign(p.getZ(i)) * (0.003 + (d / 2) * bulge))
    p.setX(i, p.getX(i) * (1 - 0.05 * bulge * (1 - Math.abs(y))))
    if (Math.abs(normal.getZ(i)) < 0.5) uv.setXY(i, x > 0 ? 0.99 : 0.01, (y + 1) / 2)
  }
  geo.computeVertexNormals()
  geo.translate(0, h / 2, 0)
  return geo
}

/** Lathes space their texture by point index. Spacing it by height keeps labels undistorted. */
function lathe(points: number[][], segments = 18): THREE.BufferGeometry {
  const geo = new THREE.LatheGeometry(V2(points), segments)
  const { position, uv } = geo.attributes
  const top = Math.max(...points.map((p) => p[1]))
  for (let i = 0; i < uv.count; i++) uv.setY(i, position.getY(i) / top)
  geo.rotateY(Math.PI / 2)
  return geo
}

const film = creases()

const SIZE: Record<Pack, [number, number, number, number]> = {
  onigiri: [0.115, 0.105, 0.05, 0.12], tray: [0.24, 0.055, 0.17, 0.5], wedge: [0.125, 0.125, 0.07, 0], milk: [0.078, 0.112, 0.078, 0],
  can: [0.06, 0.125, 0.06, 0], tallcan: [0.068, 0.168, 0.068, 0], pet: [0.066, 0.225, 0.066, 0], soju: [0.068, 0.215, 0.068, 0],
  pouch: [0.165, 0.2, 0.06, 0.1], cup: [0.108, 0.098, 0.108, 0], carton: [0.17, 0.12, 0.075, 0], bun: [0.15, 0.11, 0.075, 0.2], flat: [0.15, 0.12, 0.05, 0.12], steamed: [0.1, 0.062, 0.1, 0],
  bucket: [0.1, 0.162, 0.1, 0], bites: [0.132, 0.088, 0.097, 0], skewer: [0.046, 0.165, 0.046, 0], corndog: [0.155, 0.058, 0.062, 0],
}

function geometry(pack: Pack, shelf: boolean): THREE.BufferGeometry {
  const [w, h, d] = SIZE[pack]
  switch (pack) {
    case 'pouch': case 'bun': return shelf ? pillow(w, h, d, 4, 4) : pillow(w, h, d, 6, 8)
    case 'carton': case 'flat': case 'tray': return atlasBox(w, h, d)
    case 'onigiri': case 'wedge': {
      const shape = pack === 'onigiri'
        ? new THREE.Shape(V2([[-w / 2, 0], [w / 2, 0], [w * 0.06, h * 0.96], [-w * 0.06, h * 0.96]]))
        : new THREE.Shape(V2([[-w / 2, 0], [w / 2, 0], [w / 2, h]]))
      const geo = new THREE.ExtrudeGeometry(shape, { depth: d - 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: shelf ? 1 : 2 })
      geo.translate(0, 0.006, -(d - 0.012) / 2)
      const { position, uv, normal } = geo.attributes
      for (let i = 0; i < uv.count; i++) {
        const side = Math.abs(normal.getZ(i)) < 0.5
        uv.setXY(i, side ? 0.02 + (position.getZ(i) / d + 0.5) * 0.1 : 0.15 + (position.getX(i) / (w + 0.012) + 0.5) * 0.85, position.getY(i) / (h + 0.012))
      }
      return geo
    }
    case 'milk': return shelf ? lathe([[0.028, 0], [0.038, 0.054], [0.036, 0.06], [0.024, 0.1], [0.026, 0.11], [0, 0.112]], 11) : lathe([[0, 0], [0.026, 0], [0.028, 0.003], [0.036, 0.052], [0.039, 0.054], [0.039, 0.058], [0.036, 0.06], [0.024, 0.1], [0.024, 0.102], [0.026, 0.103], [0.026, 0.11], [0, 0.112]], 24)
    case 'can': case 'tallcan': { const r = w / 2; return shelf ? lathe([[r, 0], [r, h - 0.012], [r * 0.84, h], [0, h - 0.003]], 11) : lathe([[0, 0.004], [r * 0.8, 0], [r, 0.008], [r, h - 0.012], [r * 0.84, h - 0.002], [r * 0.84, h], [r * 0.76, h - 0.004], [0, h - 0.004]], 20) }
    case 'pet': return shelf ? lathe([[0.031, 0], [0.031, 0.15], [0.014, 0.196], [0.016, 0.222], [0, 0.225]], 9) : lathe([[0, 0], [0.028, 0], [0.032, 0.006], [0.032, 0.06], [0.03, 0.064], [0.03, 0.135], [0.032, 0.14], [0.03, 0.165], [0.014, 0.195], [0.0135, 0.2], [0.016, 0.201], [0.016, 0.222], [0, 0.225]], 18)
    case 'soju': return shelf ? lathe([[0.033, 0], [0.032, 0.13], [0.013, 0.17], [0.0145, 0.214], [0, 0.215]], 9) : lathe([[0, 0], [0.031, 0], [0.033, 0.004], [0.033, 0.12], [0.03, 0.138], [0.014, 0.168], [0.012, 0.2], [0.0145, 0.201], [0.0145, 0.214], [0, 0.215]], 18)
    case 'steamed': return shelf ? lathe([[0.044, 0], [0.05, 0.018], [0.04, 0.045], [0, 0.062]], 11) : lathe([[0, 0], [0.044, 0], [0.049, 0.008], [0.05, 0.02], [0.047, 0.034], [0.038, 0.048], [0.024, 0.057], [0.009, 0.061], [0, 0.062]], 24)
    case 'bucket': case 'bites': case 'skewer': case 'corndog': return hotShape(pack, shelf)
    case 'cup': return shelf ? lathe([[0.039, 0], [0.051, 0.088], [0.054, 0.095], [0, 0.098]], 12) : lathe([[0, 0], [0.038, 0], [0.04, 0.003], [0.051, 0.088], [0.054, 0.09], [0.054, 0.096], [0, 0.098]], 24)
  }
}

function face(p: Product, v: Variant): { draw: Draw; w: number; h: number } {
  switch (p.pack) {
    case 'pouch': return { draw: pouchFace(p, v), w: 384, h: 466 }
    case 'bun': return { w: 384, h: 290, draw: (g, w, h) => {
      g.fillStyle = v.color; g.fillRect(0, 0, w, h)
      picture(g, 'bread', w * 0.42, h * 0.6, w * 0.27, v)
      text(g, v.ko, w / 2, h * 0.2, h * 0.24, v.accent, { max: w * 0.8, stroke: '#fff8ea', strokeWidth: 9 })
      text(g, v.en, w * 0.8, h * 0.86, h * 0.09, v.accent, { max: w * 0.3 })
      for (const y of [0, h * 0.93]) { g.fillStyle = v.accent; g.globalAlpha = 0.75; for (let x = 0; x < w; x += 8) g.fillRect(x, y, 4, h * 0.07); g.globalAlpha = 1 }
      sheen(g, w, h, 0.5)
    } }
    case 'cup': return { w: 768, h: 256, draw: (g, w, h) => {
      wrap(p, v, { band: true })(g, w, h)
      const lid = g.createLinearGradient(0, 0, w, 0); lid.addColorStop(0, '#f4efe4'); lid.addColorStop(0.5, '#fff'); lid.addColorStop(1, '#e6e0d4')
      g.fillStyle = lid; g.fillRect(0, 0, w, h * 0.09)
    } }
    // A soft white bun on a square of paper, with a dab of colour for the filling
    case 'steamed': return { w: 128, h: 128, draw: (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, shade(v.color, 0.2)); bg.addColorStop(0.75, v.color); bg.addColorStop(1, shade(v.color, -0.16))
      g.fillStyle = bg; g.fillRect(0, 0, w, h)
      g.fillStyle = v.accent; g.globalAlpha = 0.85; g.fillRect(0, 0, w, h * 0.05); g.globalAlpha = 1
      g.fillStyle = '#e6d3a8'; g.fillRect(0, h * 0.93, w, h * 0.07)
    } }
    case 'bucket': case 'bites': case 'skewer': case 'corndog': return { w: 512, h: 256, draw: hotFace(v) }
    case 'can': return { w: 512, h: 300, draw: wrap(p, v, { metal: true, band: true }) }
    case 'tallcan': return { w: 512, h: 384, draw: wrap(p, v, { metal: true, band: true }) }
    case 'milk': return { w: 512, h: 256, draw: (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, shade(v.color, 0.35)); bg.addColorStop(1, v.color)
      g.fillStyle = bg; g.fillRect(0, 0, w, h)
      g.fillStyle = v.accent; g.fillRect(0, 0, w, h * 0.09)
      for (const cx of [w * 0.25, w * 0.75]) { text(g, v.ko, cx, h * 0.31, h * 0.14, v.accent, { max: w * 0.26 }); text(g, v.en, cx, h * 0.42, h * 0.07, v.accent, { max: w * 0.22 }) }
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, h * 0.46, w, h * 0.05); g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, h * 0.515, w, h * 0.012)
      text(g, '26.11.08 까지', w * 0.25, h * 0.62, h * 0.055, '#6b6250', { max: w * 0.2 })
    } }
    case 'pet': return { w: 512, h: 512, draw: (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, w, 0)
      for (let i = 0; i <= 8; i++) bg.addColorStop(i / 8, shade(v.color, i % 2 ? 0.12 : -0.22))
      g.fillStyle = bg; g.fillRect(0, 0, w, h)
      g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, w, h * 0.11)
      g.save(); g.translate(0, h * 0.39); g.beginPath(); g.rect(0, 0, w, h * 0.34); g.clip()
      wrap(p, { ...v, color: v.accent, accent: shade(v.color, -0.25) })(g, w, h * 0.34); g.restore()
    } }
    case 'soju': return { w: 512, h: 512, draw: (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, w, 0)
      for (let i = 0; i <= 8; i++) bg.addColorStop(i / 8, i % 2 ? '#3f9a5c' : '#135227')
      g.fillStyle = bg; g.fillRect(0, 0, w, h)
      g.fillStyle = '#d8dcd8'; g.fillRect(0, 0, w, h * 0.065)
      for (const cx of [w * 0.25, w * 0.75]) {
        g.fillStyle = v.accent; g.beginPath(); g.roundRect(cx - w * 0.16, h * 0.5, w * 0.32, h * 0.36, 14); g.fill()
        text(g, v.ko, cx, h * 0.62, h * 0.095, '#1f6b3a', { max: w * 0.28 }); text(g, 'DAWN DEW · 16%', cx, h * 0.72, h * 0.035, '#1f6b3a', { max: w * 0.26 })
        text(g, '19세 미만 판매금지', cx, h * 0.81, h * 0.03, '#b3261e', { max: w * 0.26 })
      }
    } }
    case 'onigiri': return { w: 320, h: 280, draw: (g, w, h) => {
      const nori = g.createLinearGradient(0, 0, w, h); nori.addColorStop(0, '#22372a'); nori.addColorStop(0.5, '#0d1a12'); nori.addColorStop(1, '#1d3024')
      g.fillStyle = nori; g.fillRect(0, 0, w, h)
      const rnd = lottery(8); g.fillStyle = 'rgba(120,160,120,.12)'
      for (let i = 0; i < 260; i++) g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 1.5)
      const cx = w * 0.575
      g.fillStyle = v.color; g.fillRect(cx - w * 0.17, 0, w * 0.34, h)
      g.fillStyle = '#fff'; g.fillRect(cx - w * 0.17, h * 0.4, w * 0.34, h * 0.36)
      text(g, v.ko, cx, h * 0.53, h * 0.13, shade(v.color, -0.25), { max: w * 0.31 }); text(g, v.en, cx, h * 0.66, h * 0.07, '#333', { max: w * 0.28 })
      text(g, '1', cx, h * 0.17, h * 0.1, v.accent); barcode(g, cx - w * 0.11, h * 0.81, w * 0.22, h * 0.14)
      g.fillStyle = v.color; g.fillRect(0, 0, w * 0.14, h); g.fillStyle = '#152219'; g.fillRect(0, h * 0.25, w * 0.14, h * 0.45)
      sheen(g, w, h, 0.38)
    } }
    case 'wedge': return { w: 320, h: 300, draw: (g, w, h) => {
      g.fillStyle = '#f3dfb7'; g.fillRect(0, 0, w, h)
      const sweet = v.en === 'Strawberry'
      const layers = sweet ? ['#f6e3bd', '#fffdf7', '#e2384a', '#fffdf7', '#f6e3bd'] : ['#f1d9a8', '#7fb24a', '#ef9a9a', '#ffd76a', '#f8f4e6', '#f1d9a8']
      g.save(); g.translate(w * 0.575, h * 0.5); g.rotate(-Math.PI / 4)
      layers.forEach((c, i) => { g.fillStyle = c; const t = (h * 0.62) / layers.length; g.fillRect(-w, -h * 0.3 + i * t, w * 2, t - 2) })
      g.restore()
      g.fillStyle = v.color; g.fillRect(0, 0, w * 0.14, h); g.fillRect(w * 0.15, h * 0.8, w * 0.85, h * 0.2)
      text(g, `${v.ko} 샌드위치`, w * 0.6, h * 0.9, h * 0.1, v.accent, { max: w * 0.7 })
      sheen(g, w, h, 0.42)
    } }
    case 'tray': return { w: 512, h: 512, draw: boxAtlas(
      (g, w, h) => { g.fillStyle = '#1c1918'; g.fillRect(0, 0, w, h); g.fillStyle = v.color; g.fillRect(w * 0.3, 0, w * 0.4, h); text(g, v.ko, w / 2, h * 0.5, h * 0.3, v.accent, { max: w * 0.36 }) },
      (g, w, h) => { g.fillStyle = '#1c1918'; g.fillRect(0, 0, w, h) },
      (g, w, h) => {
        const rnd = lottery(19)
        g.fillStyle = '#161312'; g.fillRect(0, 0, w, h)
        const cell = (x: number, y: number, cw: number, ch: number, c: string) => { g.fillStyle = c; g.beginPath(); g.roundRect(x * w, y * h, cw * w, ch * h, 8); g.fill() }
        cell(0.03, 0.08, 0.36, 0.84, '#fbf9f2')
        g.fillStyle = '#e4dfd0'; for (let i = 0; i < 240; i++) g.fillRect(w * (0.04 + rnd() * 0.33), h * (0.1 + rnd() * 0.78), 5, 2)
        g.fillStyle = '#1b1512'; for (let i = 0; i < 22; i++) g.fillRect(w * (0.15 + rnd() * 0.12), h * (0.4 + rnd() * 0.2), 4, 3)
        cell(0.42, 0.08, 0.27, 0.4, '#8f2413'); g.fillStyle = '#c8482a'; for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse(w * (0.45 + rnd() * 0.2), h * (0.14 + rnd() * 0.28), 15, 8, rnd() * 3, 0, 7); g.fill() }
        cell(0.72, 0.08, 0.25, 0.4, '#3a2416'); for (let i = 0; i < 4; i++) { g.fillStyle = '#f7c948'; g.fillRect(w * (0.735 + i * 0.056), h * 0.13, w * 0.047, h * 0.3); g.fillStyle = '#e09a2c'; g.fillRect(w * (0.735 + i * 0.056), h * 0.27, w * 0.047, 3) }
        cell(0.42, 0.54, 0.17, 0.38, '#b3341d'); g.fillStyle = '#f0dcb4'; for (let i = 0; i < 9; i++) g.fillRect(w * (0.43 + rnd() * 0.12), h * (0.58 + rnd() * 0.28), 17, 7)
        cell(0.62, 0.54, 0.17, 0.38, '#2f5a26'); g.fillStyle = '#5f9a44'; for (let i = 0; i < 18; i++) g.fillRect(w * (0.63 + rnd() * 0.13), h * (0.57 + rnd() * 0.3), 13, 4)
        cell(0.82, 0.54, 0.15, 0.38, '#7a3a1b'); g.fillStyle = '#e0705a'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(w * 0.895, h * (0.62 + i * 0.11), 22, 9, 0.2, 0, 7); g.fill() }
        g.fillStyle = v.color; g.fillRect(w * 0.385, 0, w * 0.045, h)
        const shine = g.createLinearGradient(0, 0, w, h); shine.addColorStop(0.2, 'rgba(255,255,255,0)'); shine.addColorStop(0.32, 'rgba(255,255,255,.32)'); shine.addColorStop(0.42, 'rgba(255,255,255,0)'); g.fillStyle = shine; g.fillRect(0, 0, w, h)
      }) }
    case 'carton': case 'flat': return { w: 512, h: 512, draw: boxAtlas(
      (g, w, h) => {
        const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, shade(v.color, 0.14)); bg.addColorStop(1, shade(v.color, -0.22)); g.fillStyle = bg; g.fillRect(0, 0, w, h)
        g.fillStyle = v.accent
        if (p.art === 'none') for (const [y, t] of [[0.6, 0.03], [0.66, 0.2], [0.89, 0.03]]) g.fillRect(w * 0.42, h * y, w * 0.58, h * t)
        else { g.beginPath(); g.ellipse(w * 0.72, h * 0.72, w * 0.36, h * 0.38, 0, 0, 7); g.fill() }
        picture(g, p.art, w * 0.72, h * 0.72, w * (p.art === 'citrus' || p.art === 'root' || p.art === 'candy' ? 0.17 : 0.21), v)
        text(g, v.ko, w * 0.06, h * 0.24, h * 0.27, v.accent, { align: 'left', max: w * 0.86, stroke: shade(v.color, -0.5), strokeWidth: 8 })
        text(g, v.en, w * 0.07, h * 0.47, h * 0.1, '#fff', { align: 'left', max: w * 0.4 })
        text(g, p.art === 'seaweed' ? '전장 5매' : p.pack === 'carton' ? '6개입' : '1개입', w * 0.07, h * 0.8, h * 0.11, v.accent, { align: 'left', max: w * 0.3 })
      },
      (g, w, h) => { g.fillStyle = shade(v.color, -0.1); g.fillRect(0, 0, w, h); smallPrint(g, w * 0.1, h * 0.12, w * 0.8, 16, 'rgba(255,255,255,.55)'); barcode(g, w * 0.14, h * 0.66, w * 0.72, h * 0.24) },
      (g, w, h) => { g.fillStyle = shade(v.color, 0.08); g.fillRect(0, 0, w, h); text(g, v.ko, w / 2, h / 2, h * 0.4, v.accent, { max: w * 0.8 }) }) }
  }
}

const FINISH: Record<Pack, [roughness: number, metalness: number, creased: number]> = {
  onigiri: [0.22, 0, 0.35], tray: [0.2, 0, 0], wedge: [0.2, 0, 0.25], milk: [0.38, 0, 0], can: [0.28, 0.45, 0], tallcan: [0.26, 0.5, 0], pet: [0.14, 0, 0], soju: [0.08, 0, 0],
  pouch: [0.36, 0, 0.8], cup: [0.5, 0, 0], carton: [0.42, 0, 0], bun: [0.2, 0, 0.7], flat: [0.36, 0.05, 0.15], steamed: [0.62, 0, 0],
  bucket: [0.5, 0, 0], bites: [0.34, 0, 0], skewer: [0.4, 0, 0], corndog: [0.48, 0, 0],
}

/** Real packs look small from a standing eye height, so everything is drawn a touch oversized. */
const SCALE: Partial<Record<Pack, number>> = { onigiri: 1.32, wedge: 1.35, milk: 1.35, tray: 1.12, can: 1.12, tallcan: 1.08, pouch: 1.2, cup: 1.28, carton: 1.2, bun: 1.3, flat: 1.3, steamed: 1.1, bucket: 1.08, bites: 1.16, skewer: 1.08, corndog: 1.1 }

const shapes = new Map<Pack, [full: THREE.BufferGeometry, shelf: THREE.BufferGeometry]>()

export function packModel(p: Product, v: Variant, env: THREE.Texture): PackModel {
  const k = SCALE[p.pack] ?? 1
  if (!shapes.has(p.pack)) shapes.set(p.pack, [geometry(p.pack, false).scale(k, k, k), geometry(p.pack, true).scale(k, k, k)])
  const f = face(p, v)
  const [roughness, metalness, creased] = FINISH[p.pack]
  const [w, h, d, tilt] = SIZE[p.pack]
  const material = new THREE.MeshStandardMaterial({ map: canvasTexture(f.w, f.h, f.draw), roughness, metalness, envMap: env, side: p.pack === 'milk' ? THREE.DoubleSide : THREE.FrontSide })
  if (creased) { material.normalMap = film; material.normalScale.setScalar(creased) }
  const [full, shelf] = shapes.get(p.pack)!
  return { geometry: full, shelf, material, w: w * k, h: h * k, d: d * k, tilt }
}
