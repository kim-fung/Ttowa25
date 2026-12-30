import * as THREE from 'three'
import { Builder } from './build'
import { KEEPSAKES, type KeepsakeId } from './extras'
import type { Materials } from './materials'
import { BRAND, PEN, text, type Draw } from './paint'

/** On the wall above the coffee machine, facing the shop floor. */
export const BOARD = { x: 5.968, y: 1.87, z: 0.47, w: 0.86, h: 0.56 }
const INK = '#33405c'

const face = (g: CanvasRenderingContext2D, x: number, y: number, r: number, skin: string, hair: string, top: string) => {
  const oval = (c: string, dy: number, rx: number, ry: number) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y + dy, rx, ry, 0, 0, 7); g.fill() }
  oval(top, r * 1.5, r * 1.05, r * 0.85)
  oval(hair, -r * 0.18, r * 1.08, r * 1.02)
  oval(skin, r * 0.16, r * 0.88, r * 0.78)
  g.fillStyle = '#2b1c18'
  for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * r * 0.36, y + r * 0.1, r * 0.1, 0, 7); g.fill() }
  g.strokeStyle = '#2b1c18'
  g.lineWidth = r * 0.09
  g.beginPath(); g.arc(x, y + r * 0.26, r * 0.24, 0.25, Math.PI - 0.25); g.stroke()
}
const sheet = (g: CanvasRenderingContext2D, w: number, h: number, color: string) => { g.fillStyle = color; g.fillRect(0, 0, w, h) }
const pen = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, max: number, color = INK) => text(g, s, x, y, size, color, { font: PEN, max })
const photo = (g: CanvasRenderingContext2D, w: number, h: number, back: string, label: string) => {
  sheet(g, w, h, '#fdfbf4')
  g.fillStyle = back
  g.fillRect(w * 0.08, h * 0.07, w * 0.84, h * 0.66)
  pen(g, label, w / 2, h * 0.86, h * 0.17, w * 0.88)
}

const ART: Record<KeepsakeId, Draw> = {
  first: (g, w, h) => {
    sheet(g, w, h, '#fdfcf7')
    text(g, '또와25', w / 2, h * 0.13, h * 0.13, '#1d1f24')
    g.fillStyle = '#8b8e95'
    for (let i = 0; i < 4; i++) { g.fillRect(w * 0.1, h * (0.27 + i * 0.09), w * (0.34 + (i % 2) * 0.12), h * 0.03); g.fillRect(w * 0.74, h * (0.27 + i * 0.09), w * 0.16, h * 0.03) }
    pen(g, '첫날!', w / 2, h * 0.77, h * 0.26, w * 0.8, '#b93c17')
  },
  bowl: (g, w, h) => {
    photo(g, w, h, '#f3c06a', '첫 추천')
    g.fillStyle = '#d9542b'
    g.beginPath(); g.ellipse(w / 2, h * 0.42, w * 0.32, h * 0.1, 0, 0, 7); g.fill()
    g.fillStyle = '#fff'
    g.beginPath(); g.ellipse(w / 2, h * 0.43, w * 0.32, h * 0.23, 0, 0, Math.PI); g.fill()
    g.strokeStyle = '#ffe08a'
    g.lineWidth = w * 0.025
    for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w * (0.34 + i * 0.11), h * 0.42, w * 0.06, Math.PI, 0); g.stroke() }
    g.strokeStyle = 'rgba(255,255,255,.85)'
    for (const x of [0.38, 0.5, 0.62]) { g.beginPath(); g.moveTo(w * x, h * 0.3); g.quadraticCurveTo(w * (x + 0.05), h * 0.22, w * x, h * 0.13); g.stroke() }
  },
  paw: (g, w, h) => {
    sheet(g, w, h, '#ffe98a')
    g.fillStyle = '#4a3527'
    g.beginPath(); g.ellipse(w / 2, h * 0.47, w * 0.19, h * 0.13, 0, 0, 7); g.fill()
    for (const [x, y] of [[0.24, 0.32], [0.41, 0.2], [0.59, 0.2], [0.76, 0.32]]) { g.beginPath(); g.ellipse(w * x, h * y, w * 0.075, h * 0.075, 0, 0, 7); g.fill() }
    pen(g, '출근 완료', w / 2, h * 0.8, h * 0.2, w * 0.86)
  },
  drawing: (g, w, h) => {
    sheet(g, w, h, '#fbf8ef')
    g.lineCap = 'round'
    const stick = (x: number, top: number, color: string, hair: string) => {
      g.strokeStyle = color
      g.lineWidth = w * 0.028
      const [r, foot] = [w * 0.075, h * 0.76]
      const line = (a: number, b: number, c: number, d: number) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke() }
      line(x, top + r, x, foot - h * 0.13); line(x, foot - h * 0.13, x - w * 0.05, foot); line(x, foot - h * 0.13, x + w * 0.05, foot); line(x - w * 0.09, top + h * 0.2, x + w * 0.09, top + h * 0.2)
      g.fillStyle = '#ffe3c2'; g.beginPath(); g.arc(x, top, r, 0, 7); g.fill(); g.stroke()
      g.fillStyle = hair; g.beginPath(); g.arc(x, top - r * 0.25, r, Math.PI, 0); g.fill()
      g.fillStyle = '#2b1c18'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * r * 0.35, top + r * 0.15, r * 0.13, 0, 7); g.fill() }
    }
    g.fillStyle = '#ffc93d'; g.beginPath(); g.arc(w * 0.87, h * 0.12, w * 0.08, 0, 7); g.fill()
    stick(w * 0.22, h * 0.36, '#8a5fb0', '#b9b4ae'); stick(w * 0.48, h * 0.47, '#e8552b', '#2b1f1b'); stick(w * 0.76, h * 0.26, '#2f7d4a', '#3a2a24')
    pen(g, '할머니 나 점장님', w / 2, h * 0.89, h * 0.16, w * 0.94, '#c9356e')
  },
  minjae: (g, w, h) => {
    sheet(g, w, h, '#ffffff')
    text(g, '합격자 명단', w / 2, h * 0.12, h * 0.12, '#1d2b4a', { max: w * 0.86 })
    g.fillStyle = '#a5a9b2'
    for (let i = 0; i < 6; i++) if (i !== 3) for (const x of [0.12, 0.56]) g.fillRect(w * x, h * (0.27 + i * 0.12), w * 0.3, h * 0.035)
    pen(g, '민재', w * 0.3, h * 0.65, h * 0.19, w * 0.4)
    g.strokeStyle = '#d3321f'
    g.lineWidth = w * 0.028
    g.beginPath(); g.ellipse(w * 0.3, h * 0.645, w * 0.24, h * 0.12, -0.08, 0, 7); g.stroke()
  },
  park: (g, w, h) => {
    sheet(g, w, h, '#d2a873')
    g.fillStyle = 'rgba(90,55,20,.16)'
    g.fillRect(0, 0, w * 0.1, h); g.fillRect(w * 0.9, 0, w * 0.1, h)
    g.fillStyle = '#9c5a24'
    g.beginPath(); g.ellipse(w / 2, h * 0.33, w * 0.3, h * 0.15, -0.09, 0, 7); g.fill()
    g.strokeStyle = '#f0cf9d'
    g.lineWidth = w * 0.03
    for (const x of [0.38, 0.5, 0.62]) { g.beginPath(); g.moveTo(w * (x - 0.03), h * 0.39); g.lineTo(w * (x + 0.04), h * 0.26); g.stroke() }
    pen(g, '이번엔', w / 2, h * 0.64, h * 0.17, w * 0.8, '#3b2414')
    pen(g, '기왓장 아님', w / 2, h * 0.83, h * 0.19, w * 0.88, '#3b2414')
  },
  sora: (g, w, h) => {
    sheet(g, w, h, '#fbfaf6')
    ;['이 자리는', '안', '그만둬요'].forEach((s, i) => pen(g, s, w / 2, h * (0.2 + i * 0.23), h * 0.22, w * 0.86, '#7d3448'))
    pen(g, '- 소라', w * 0.68, h * 0.88, h * 0.15, w * 0.5, '#7d3448')
  },
  badge: (g, w, h) => {
    sheet(g, w, h, '#ffffff')
    g.fillStyle = BRAND.main
    g.fillRect(0, 0, w, h * 0.2)
    text(g, '또와25', w / 2, h * 0.105, h * 0.12, '#fff')
    g.fillStyle = BRAND.fur
    g.beginPath(); g.arc(w / 2, h * 0.46, w * 0.19, 0, 7); g.fill()
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w * (0.5 + s * 0.18), h * 0.42); g.lineTo(w * (0.5 + s * 0.17), h * 0.25); g.lineTo(w * (0.5 + s * 0.04), h * 0.33); g.fill() }
    g.fillStyle = BRAND.fur < '#5' ? '#fff3dc' : '#2b1c18'
    for (const s of [-1, 1]) { g.beginPath(); g.arc(w * (0.5 + s * 0.07), h * 0.45, w * 0.022, 0, 7); g.fill() }
    pen(g, '점장님', w / 2, h * 0.82, h * 0.25, w * 0.86, '#2b67a8')
  },
  book: (g, w, h) => {
    sheet(g, w, h, '#fff6dc')
    g.strokeStyle = '#c79a3a'
    g.lineWidth = w * 0.035
    g.strokeRect(w * 0.06, h * 0.05, w * 0.88, h * 0.9)
    text(g, '상장', w / 2, h * 0.2, h * 0.16, '#8a6414')
    pen(g, '라면 박사', w / 2, h * 0.47, h * 0.23, w * 0.78)
    g.fillStyle = '#d3321f'
    g.beginPath(); g.arc(w / 2, h * 0.76, w * 0.12, 0, 7); g.fill()
    text(g, '18', w / 2, h * 0.765, h * 0.11, '#fff')
  },
  everyone: (g, w, h) => {
    photo(g, w, h, '#24304f', '다 같이')
    g.save()
    g.beginPath(); g.rect(w * 0.08, h * 0.07, w * 0.84, h * 0.66); g.clip()
    face(g, w * 0.26, h * 0.3, w * 0.11, '#f3c6a2', '#2b1f1b', '#4d6b4a')
    face(g, w * 0.5, h * 0.25, w * 0.11, '#e6b48e', '#8d8a86', '#3f4a63')
    face(g, w * 0.75, h * 0.3, w * 0.11, '#f6d0b0', '#3a2a24', '#7d3448')
    face(g, w * 0.36, h * 0.54, w * 0.11, '#e6b48e', '#d5d0ca', '#8a5fb0')
    face(g, w * 0.63, h * 0.56, w * 0.09, '#f6d0b0', '#2b1f1b', '#e8552b')
    g.restore()
  },
}

/** A cork board that fills up with what people leave behind. */
export class Board {
  private items = new Map<KeepsakeId, THREE.Group>()
  private shown = ''

  constructor(scene: THREE.Scene, m: Materials, target: (id: KeepsakeId | 'board', w: number, h: number, x: number, y: number, z: number) => void) {
    const { matte, oak, paper, notes } = m.inside
    const { x, y, z, w, h } = BOARD
    const b = new Builder()
    b.box(matte, '#c79a63', 0.012, h, w, x, y, z)
    for (const s of [-1, 1]) { b.round(oak, '#ffffff', 0.028, 0.03, w + 0.04, x - 0.004, y + (s * h) / 2, z, 0.005); b.round(oak, '#ffffff', 0.028, h, 0.03, x - 0.004, y, z + (s * w) / 2, 0.005) }
    b.flush(scene)
    target('board', w, h, x, y, z)
    KEEPSAKES.forEach(({ id }, i) => {
      const g = new THREE.Group()
      const item = new Builder()
      const [col, row] = [i % 5, Math.floor(i / 5)]
      const [iy, iz] = [y + 0.125 - row * 0.25 + ((i * 3) % 4 - 1.5) * 0.005, z - 0.324 + col * 0.162]
      item.add(paper, '#fff', notes.sign(0.142, 0.2, 200, ART[id]), x - 0.012 - col * 0.0006, iy, iz, { ry: -Math.PI / 2, rz: [0.05, -0.04, 0.03, -0.06, 0.04][(i * 2 + row) % 5] })
      item.ball(matte, ['#e8552b', '#2b67a8', '#2f7d4a', '#e0a92e'][i % 4], 0.009, x - 0.018, iy + 0.09, iz, 8)
      item.flush(g)
      g.visible = false
      target(id, 0.15, 0.21, x - 0.03, iy, iz)
      scene.add(g)
      this.items.set(id, g)
    })
  }

  show(ids: readonly KeepsakeId[]) {
    if (ids.join() === this.shown) return
    this.shown = ids.join()
    for (const [id, g] of this.items) g.visible = ids.includes(id)
  }
}
