import * as THREE from 'three'
import { Builder, ignoreShopLight, type Place } from './build'
import type { DecorId } from './data'
import { FREEZER, SEATS, WINDOW_BAR } from './layout'
import { CEILING, type Materials } from './materials'
import { BRAND, PEN, canvasTexture, lottery, shade, text, type Draw } from './paint'
import type { SeasonId } from './story'

/** Where the cat sleeps once it moves in. */
export const CAT_HOME = { x: FREEZER.x1 - 0.25, y: 0.836, z: 4.12 }
/** The fish tank, at the end of the window bar. */
const TANK = { x: WINDOW_BAR.x1 - 0.27, y: 1.03, z: 4.25 }

/** Decorations the player buys, and the looks each season brings. All are built once and shown when needed. */
export class Decor {
  private decor = {} as Record<DecorId, THREE.Group>
  private seasons = {} as Record<SeasonId, THREE.Group>
  /** Snow on the ground and window, shared by both winter nights. */
  private winter = new THREE.Group()
  private fish: { body: THREE.Group; phase: number }[] = []
  private blades = new THREE.Group()
  private neon!: THREE.MeshBasicMaterial
  private moon!: THREE.Sprite
  private m: Materials
  private shown = ''

  constructor(scene: THREE.Scene, m: Materials) {
    this.m = m
    const group = (build: (b: Builder, g: THREE.Group) => void) => {
      const [g, b] = [new THREE.Group(), new Builder()]
      build(b, g)
      b.flush(g, true)
      g.visible = false
      scene.add(g)
      return g
    }
    this.decor = {
      plants: group((b) => this.plants(b)), lights: group((b) => this.lights(b)), lanterns: group((b) => this.lanterns(b)), neon: group((_, g) => this.sign(g)),
      bear: group((b) => this.bear(b)), fish: group((b, g) => this.tank(b, g)), photos: group((b) => this.photos(b)), catbed: group((b) => this.cushion(b)),
    }
    this.seasons = {
      spring: group((b) => this.spring(b)), heat: group((b, g) => this.heat(b, g)), chuseok: group((b, g) => this.chuseok(b, g)),
      exam: group((b) => this.exam(b)), snow: group(() => {}), christmas: group((b) => this.christmas(b)),
    }
    this.winter = group((b, g) => this.snowfall(b, g))
  }

  /** Returns true when something appeared or went away. */
  show(shown: readonly DecorId[], season?: SeasonId): boolean {
    const key = `${shown.join()}|${season}`
    if (key === this.shown) return false
    this.shown = key
    for (const id of Object.keys(this.decor) as DecorId[]) this.decor[id].visible = shown.includes(id)
    for (const id of Object.keys(this.seasons) as SeasonId[]) this.seasons[id].visible = id === season
    this.winter.visible = season === 'snow' || season === 'christmas'
    return true
  }

  has(id: DecorId) { return this.decor[id].visible }

  update(t: number, dt: number, level: number) {
    this.neon.color.setScalar(level * (Math.sin(t * 1.7) > -0.985 ? 1 : 0.55))
    this.blades.rotation.x += dt * 16 * level
    if (this.decor.fish.visible) for (const { body, phase } of this.fish) {
      const a = t * 0.55 + phase
      body.position.set(TANK.x + Math.cos(a) * 0.13, 1.17 + Math.sin(a * 1.7) * 0.03, 4.25 + Math.sin(a) * 0.05)
      body.rotation.y = -a - Math.PI / 2 + Math.sin(t * 7 + phase) * 0.12
    }
  }

  /** Bends lights, garlands and branches between two points, sagging in the middle. */
  private hang(x0: number, x1: number, y: number, sag: number, n: number, each: (x: number, y: number, i: number) => void) {
    for (let i = 0; i <= n; i++) { const k = i / n; each(x0 + (x1 - x0) * k, y - sag * 4 * k * (1 - k), i) }
  }

  private pot(b: Builder, x: number, y: number, z: number, size: number, seed: number, color = '#c96a3c', leaf = '#3f8a4a') {
    const { matte, gloss } = this.m.inside
    const rnd = lottery(seed)
    b.lathe(gloss, color, [[0, 0], [0.09, 0], [0.12, 0.15], [0.132, 0.15], [0.132, 0.17], [0.115, 0.17], [0, 0.15]].map(([r, h]) => [r * size, h * size]), x, y, z, 18)
    for (let i = 0; i < 17; i++) {
      const [a, up] = [i * 2.4, 0.35 + rnd() * 0.75]
      const l = (0.17 + rnd() * 0.15) * size
      b.at(x, y + 0.15 * size, z, a, () => b.add(matte, shade(leaf, (rnd() - 0.5) * 0.34), new THREE.SphereGeometry(1, 8, 6).scale(0.036 * size, l / 2, 0.009 * size).translate(0, l / 2, 0), 0, 0, 0.015 * size, { rx: 1.35 - up }))
    }
  }

  private plants(b: Builder) {
    const { matte, steel, gloss } = this.m.inside
    this.pot(b, -5.2, 1.03, 4.3, 0.75, 5)
    this.pot(b, 5.72, 0, 4.28, 1.7, 9, '#f2efe6', '#2f7a48')
    this.pot(b, 2.9, 0, 4.86, 1.15, 13, '#8a5a3c', '#4d9a45')
    for (const [x, z, seed] of [[TANK.x, 3.95, 21], [CAT_HOME.x + 0.07, 3.9, 23]]) {
      b.tube(steel, '#8d9297', 0.003, 0.003, CEILING - 2.38, x, (CEILING + 2.38) / 2, z, undefined, 6)
      b.lathe(gloss, '#f2efe6', [[0, 0], [0.08, 0.02], [0.11, 0.1], [0.1, 0.12], [0, 0.1]], x, 2.26, z, 16)
      const rnd = lottery(seed)
      for (let i = 0; i < 11; i++) {
        const [a, l] = [i * 0.57, 0.12 + rnd() * 0.26]
        for (let k = 0; k * 0.045 < l; k++) b.add(matte, shade('#4f9a4c', (rnd() - 0.5) * 0.3), new THREE.SphereGeometry(0.021, 7, 5).scale(1, 0.55, 0.85), x + Math.cos(a) * (0.1 + k * 0.006), 2.36 - k * 0.045, z + Math.sin(a) * (0.1 + k * 0.006), { rx: rnd(), rz: rnd() })
      }
    }
  }

  private lights(b: Builder) {
    const { matte, glow } = this.m.inside
    for (const [x0, x1] of [[-5.9, -3.6], [-3.6, -1.3], [-1.3, 1], [2.8, 5.9]]) {
      let last: [number, number] | null = null
      this.hang(x0, x1, 2.4, 0.16, 10, (x, y, i) => {
        if (last) b.box(matte, '#2f3b30', Math.hypot(x - last[0], y - last[1]), 0.006, 0.006, (x + last[0]) / 2, (y + last[1]) / 2, 4.42, { rz: Math.atan2(y - last[1], x - last[0]) })
        last = [x, y]
        if (i === 10) return
        b.tube(matte, '#2f3b30', 0.008, 0.008, 0.02, x, y - 0.01, 4.42, undefined, 6)
        b.add(glow, ['#ffcf7a', '#ffdf9c', '#ffbe5c'][i % 3], new THREE.SphereGeometry(0.021, 8, 7).scale(1, 1.25, 1), x, y - 0.042, 4.42)
      })
    }
  }

  private lanterns(b: Builder) {
    const { matte, glow, steel } = this.m.inside
    ;[[SEATS[0].x, '#ffe6bd', 0.17], [SEATS[1].x, '#ffd2b0', 0.2], [SEATS[2].x, '#ffe6bd', 0.17]].forEach(([x, c, r]) => {
      const [px, pr] = [x as number, r as number]
      const y = 2.36
      b.tube(steel, '#6d7278', 0.003, 0.003, CEILING - y, px, (CEILING + y) / 2, 3.72, undefined, 6)
      b.add(glow, c as string, new THREE.SphereGeometry(pr, 20, 14).scale(1, 0.86, 1), px, y, 3.72, { shade: (_x, py) => 0.86 + 0.14 * (1 - Math.abs(py) / pr) })
      for (let i = -3; i <= 3; i++) b.add(matte, '#d9b98a', new THREE.TorusGeometry(Math.sqrt(Math.max(0.001, 1 - (i / 4) ** 2)) * pr * 1.004, 0.0022, 5, 26).rotateX(Math.PI / 2), px, y + (i / 4) * pr * 0.86, 3.72)
      for (const s of [-1, 1]) b.tube(matte, '#7a4a2c', pr * 0.36, pr * 0.36, 0.018, px, y + s * pr * 0.85, 3.72)
      b.box(matte, '#c9382b', 0.012, 0.11, 0.004, px, y - pr * 0.86 - 0.06, 3.72)
    })
  }

  private sign(g: THREE.Group) {
    const map = canvasTexture(1024, 384, (c, w, h) => {
      // Smoked acrylic behind the tubes, so they stand out against a bright street
      c.fillStyle = 'rgba(22,12,26,.86)'
      c.beginPath(); c.roundRect(6, 6, w - 12, h - 12, 40); c.fill()
      c.strokeStyle = 'rgba(255,190,214,.35)'
      c.lineWidth = 3
      c.stroke()
      const tube = (s: string, y: number, size: number, color: string) => {
        for (const [blur, alpha, width] of [[46, 0.8, 9], [18, 1, 8]]) { c.save(); c.shadowColor = color; c.shadowBlur = blur; c.globalAlpha = alpha; c.strokeStyle = color; c.lineWidth = width; c.lineJoin = 'round'; c.font = `${size}px ${PEN}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText(s, w / 2, y); c.restore() }
        text(c, s, w / 2, y, size, '#fff4f7', { font: PEN })
      }
      tube('한 그릇 더', h * 0.4, 230, '#ff4f8f')
      tube('one more bowl', h * 0.82, 84, '#4fd0ff')
    })
    this.neon = new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false })
    for (const s of [1, -1]) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.64), this.neon)
      // In the middle of its window pane
      face.position.set(-3.34, 2, 4.46 + s * 0.006)
      face.rotation.y = s > 0 ? 0 : Math.PI
      g.add(face)
    }
  }

  private bear(b: Builder) {
    const { matte, gloss, oak } = this.m.inside
    const fur = '#a8733f'
    const ball = (c: string, r: number, x: number, y: number, z: number, s: number[] = [1, 1, 1], o: Place = {}) => b.add(matte, c, new THREE.SphereGeometry(r, 22, 16).scale(s[0], s[1], s[2]), x, y, z, o)
    b.round(oak, '#e9c79a', 0.44, 0.34, 0.44, -5.7, 0.17, 3.86, 0.03)
    b.at(-5.7, 0.34, 3.86, Math.PI / 2 + 0.42, () => {
      ball(fur, 0.24, 0, 0.24, 0, [1, 1.08, 0.86])
      ball('#e6c79a', 0.18, 0, 0.23, 0.075, [0.94, 1.02, 0.86])
      ball(fur, 0.215, 0, 0.62, 0.015, [1.08, 0.95, 0.95])
      ball('#e6c79a', 0.095, 0, 0.575, 0.18, [1.15, 0.82, 0.85])
      b.add(gloss, '#2a1a12', new THREE.SphereGeometry(0.03, 12, 9).scale(1.3, 0.9, 0.9), 0, 0.612, 0.257)
      for (const s of [-1, 1]) {
        ball(fur, 0.078, s * 0.17, 0.79, -0.005, [1, 1, 0.6])
        ball('#e6c79a', 0.05, s * 0.17, 0.79, 0.03, [1, 1, 0.5])
        b.add(gloss, '#2a1a12', new THREE.SphereGeometry(0.021, 12, 9), s * 0.08, 0.66, 0.194)
        ball('#e98f86', 0.03, s * 0.142, 0.592, 0.175, [1, 0.6, 0.4])
        ball(fur, 0.085, s * 0.245, 0.31, 0.07, [0.8, 1.7, 0.85], { rz: s * 0.55, rx: -0.4 })
        ball(fur, 0.105, s * 0.15, 0.06, 0.21, [0.92, 0.88, 1.35])
        ball('#e6c79a', 0.062, s * 0.15, 0.065, 0.335, [1, 1, 0.35])
      }
      b.add(matte, '#e8552b', new THREE.TorusGeometry(0.16, 0.036, 10, 26).rotateX(Math.PI / 2), 0, 0.447, 0.01)
      b.round(matte, '#e8552b', 0.075, 0.2, 0.026, 0.07, 0.35, 0.205, 0.01, { rz: 0.16, rx: -0.12 })
    })
  }

  private tank(b: Builder, g: THREE.Group) {
    const { matte, gloss, glow } = this.m.inside
    const { x, y, z } = TANK
    b.round(gloss, '#24282e', 0.44, 0.02, 0.24, x, y + 0.01, z, 0.006)
    b.round(gloss, '#24282e', 0.44, 0.028, 0.24, x, y + 0.29, z, 0.006)
    b.box(glow, '#dff6ff', 0.36, 0.006, 0.05, x, y + 0.273, z)
    const rnd = lottery(71)
    for (let i = 0; i < 90; i++) b.add(matte, ['#e8d9b8', '#c9b48c', '#f3efe2', '#9fb7c4'][i % 4], new THREE.IcosahedronGeometry(0.011, 0), x - 0.19 + rnd() * 0.38, y + 0.026, z - 0.09 + rnd() * 0.18)
    for (let i = 0; i < 9; i++) b.add(matte, shade('#3f9a5a', (rnd() - 0.5) * 0.3), new THREE.SphereGeometry(1, 6, 6).scale(0.008, 0.045 + rnd() * 0.045, 0.004), x - 0.15 + rnd() * 0.08, y + 0.08, z - 0.05 + rnd() * 0.08, { rz: (rnd() - 0.5) * 0.4 })
    b.round(matte, '#c96a3c', 0.07, 0.05, 0.06, x + 0.11, y + 0.05, z - 0.03, 0.02)
    b.tube(matte, '#1d1210', 0.016, 0.016, 0.002, x + 0.11, y + 0.045, z + 0.001, { rx: Math.PI / 2 })
    const water = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.23, 0.22), new THREE.MeshStandardMaterial({ color: '#8fd8ea', roughness: 0.05, transparent: true, opacity: 0.2, envMap: this.m.env.inside, depthWrite: false }))
    water.position.set(x, y + 0.135, z)
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.435, 0.26, 0.235), this.m.glassIn)
    pane.position.set(x, y + 0.15, z)
    g.add(water, pane)
    ;['#f0702a', '#f7a23a'].forEach((c, i) => {
      const [body, f] = [new THREE.Group(), new Builder()]
      f.add(gloss, c, new THREE.SphereGeometry(0.028, 14, 10).scale(1.4, 0.95, 0.62), 0, 0, 0)
      f.add(gloss, '#fff3dc', new THREE.SphereGeometry(0.02, 12, 8).scale(1.3, 0.7, 0.66), 0.004, -0.011, 0)
      f.add(matte, shade(c, 0.2), new THREE.SphereGeometry(0.022, 8, 6).scale(0.85, 1.15, 0.14), -0.048, 0.002, 0)
      f.add(matte, shade(c, 0.2), new THREE.SphereGeometry(0.014, 8, 6).scale(1, 0.9, 0.14), -0.004, 0.028, 0)
      for (const s of [-1, 1]) f.add(gloss, '#15171a', new THREE.SphereGeometry(0.0052, 8, 6), 0.026, 0.006, s * 0.0125)
      f.flush(body)
      g.add(body)
      this.fish.push({ body, phase: i * 3.3 })
    })
  }

  private photos(b: Builder) {
    const { matte, paper, notes } = this.m.inside
    const people: [string, string, string, string, string][] = [
      ['#bcd6e6', '#f3c6a2', '#2b1f1b', '#4d6b4a', '합격!'], ['#f2d5b2', '#e6b48e', '#8d8a86', '#3f4a63', '첫 빵'], ['#e6c6d2', '#f6d0b0', '#3a2a24', '#7d3448', '칼퇴'],
      ['#cfe6c9', '#e6b48e', '#bdb7b1', '#c9566e', '옥자♥다나'], ['#ffe6a8', '', '', '', '우리 고양이'], ['#c9c2e6', '#f3c6a2', '#1d1a19', '#e8552b', '첫 출근'],
    ]
    people.forEach(([bg, skin, hair, top, label], i) => {
      const cat = i === 4
      const geo = notes.sign(0.22, 0.25, 170, (g, w, h) => {
        g.fillStyle = '#fdfbf4'
        g.fillRect(0, 0, w, h)
        g.save()
        g.beginPath(); g.rect(w * 0.08, h * 0.07, w * 0.84, h * 0.68); g.clip()
        g.fillStyle = bg
        g.fillRect(0, 0, w, h)
        g.fillStyle = 'rgba(255,255,255,.5)'
        g.fillRect(w * 0.12, h * 0.1, w * 0.2, h * 0.3)
        g.fillStyle = cat ? BRAND.fur : top
        g.beginPath(); g.ellipse(w / 2, h * 0.8, w * 0.27, h * 0.2, 0, 0, 7); g.fill()
        g.fillStyle = cat ? BRAND.fur : hair
        if (cat) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w * (0.5 + s * 0.2), h * 0.36); g.lineTo(w * (0.5 + s * 0.2), h * 0.17); g.lineTo(w * (0.5 + s * 0.05), h * 0.28); g.fill() }
        else { g.beginPath(); g.arc(w / 2, h * 0.36, w * 0.235, 0, 7); g.fill() }
        g.fillStyle = cat ? BRAND.fur : skin
        g.beginPath(); g.ellipse(w / 2, h * 0.42, w * 0.2, h * 0.16, 0, 0, 7); g.fill()
        g.strokeStyle = g.fillStyle = cat && BRAND.fur < '#5' ? '#fff3dc' : '#2b1c18'
        g.lineWidth = 3
        for (const s of [-1, 1]) { g.beginPath(); if (i % 2) { g.arc(w * (0.5 + s * 0.08), h * 0.42, 6, Math.PI * 1.1, Math.PI * 1.9); g.stroke() } else { g.arc(w * (0.5 + s * 0.08), h * 0.41, 4.2, 0, 7); g.fill() } }
        g.beginPath(); g.arc(w / 2, h * 0.455, 7, 0.2, Math.PI - 0.2); g.stroke()
        g.restore()
        text(g, label, w / 2, h * 0.87, h * 0.17, '#33405c', { font: PEN, max: w * 0.86 })
      })
      const [x, y, tilt] = [-3.94 + (i % 3) * 0.27, 1.62 - Math.floor(i / 3) * 0.3, [0.06, -0.04, 0.05, -0.07, 0.03, -0.05][i]]
      b.add(paper, '#fff', geo, x, y, -4.484, { rz: tilt })
      b.ball(matte, ['#e8552b', '#2b67a8', '#2f7d4a'][i % 3], 0.012, x, y + 0.11, -4.475, 8)
    })
  }

  private cushion(b: Builder) {
    const { matte } = this.m.inside
    const { x, y, z } = CAT_HOME
    b.lathe(matte, '#f0b9a0', [[0, 0], [0.19, 0], [0.225, 0.03], [0.21, 0.066], [0.17, 0.07], [0.145, 0.045], [0, 0.038]], x, y, z, 26)
    for (let i = 0; i < 10; i++) b.ball(matte, '#fff3dc', 0.012, x + Math.cos(i * 0.628) * 0.222, y + 0.034, z + Math.sin(i * 0.628) * 0.222, 7)
  }

  private spring(b: Builder) {
    const { matte } = this.m.inside
    const out = this.m.outside.matte
    const rnd = lottery(301)
    const blossom = (m: THREE.Material, x: number, y: number, z: number, r: number) => b.add(m, ['#ffd3e0', '#ffbfd2', '#fff0f4', '#ffaac4'][Math.floor(rnd() * 4)], new THREE.IcosahedronGeometry(r, 1).scale(1, 0.72, 1), x, y, z, { rx: rnd() * 3, ry: rnd() * 3 })
    // Branches along the top of the window
    for (const [x0, x1] of [[-5.9, -3.2], [-0.4, -2.8], [5.9, 3]]) {
      let last: [number, number] = [x0, 2.42]
      for (let i = 1; i <= 9; i++) {
        const next: [number, number] = [x0 + ((x1 - x0) * i) / 9, 2.42 - Math.sin(i * 0.9) * 0.05 - i * 0.026]
        b.box(matte, '#5b4033', Math.hypot(next[0] - last[0], next[1] - last[1]) + 0.01, 0.02 - i * 0.0014, 0.014, (next[0] + last[0]) / 2, (next[1] + last[1]) / 2, 4.4, { rz: Math.atan2(next[1] - last[1], next[0] - last[0]) })
        for (let k = 0; k < 4; k++) blossom(matte, next[0] + (rnd() - 0.5) * 0.2, next[1] + (rnd() - 0.6) * 0.15, 4.39 + (rnd() - 0.5) * 0.05, 0.02 + rnd() * 0.016)
        last = next
      }
    }
    // A cherry tree on the corner outside
    b.add(out, '#4d382e', new THREE.CylinderGeometry(0.07, 0.13, 2.4, 10), 7.55, 1.2, 5.6, { rz: 0.08 })
    for (let i = 0; i < 5; i++) b.add(out, '#4d382e', new THREE.CylinderGeometry(0.02, 0.05, 1.3, 7).translate(0, 0.6, 0), 7.46, 2.1 + i * 0.06, 5.6, { ry: i * 1.3, rz: 0.9 - i * 0.12 })
    for (let i = 0; i < 110; i++) {
      const [a, r, h] = [rnd() * 6.28, Math.sqrt(rnd()) * 1.45, rnd()]
      blossom(out, 7.4 + Math.cos(a) * r, 2.75 + h * 1.1 - r * 0.22, 5.7 + Math.sin(a) * r * 0.8, 0.13 + rnd() * 0.14)
    }
    for (let i = 0; i < 46; i++) b.add(matte, ['#ffd3e0', '#ffbfd2'][i % 2], new THREE.CircleGeometry(0.014, 6).rotateX(-Math.PI / 2).scale(1, 1, 0.7), 1.1 + rnd() * 1.7, 0.0085, 1.9 + rnd() * 2.6, { ry: rnd() * 6 })
    for (let i = 0; i < 70; i++) b.add(out, ['#ffd3e0', '#ffbfd2'][i % 2], new THREE.CircleGeometry(0.02, 6).rotateX(-Math.PI / 2), 0 + rnd() * 7.6, 0.012, 4.8 + rnd() * 3.6, { ry: rnd() * 6 })
  }

  /** The same poster on both sides of the window. */
  private poster(b: Builder, w: number, h: number, px: number, draw: Draw, x: number, y: number) {
    const geo = this.m.inside.notes.sign(w, h, px, draw)
    b.add(this.m.inside.paper, '#fff', geo, x, y, 4.468, { ry: Math.PI })
    b.add(this.m.inside.paper, '#fff', geo, x, y, 4.472)
  }

  private heat(b: Builder, g: THREE.Group) {
    const { gloss, steel } = this.m.inside
    const [x, y, z] = [5.72, 0.96, 1.98]
    b.lathe(gloss, '#f2f4f5', [[0, 0], [0.11, 0], [0.1, 0.03], [0.03, 0.045], [0, 0.045]], x, y, z, 22)
    b.tube(gloss, '#f2f4f5', 0.016, 0.02, 0.2, x, y + 0.13, z)
    b.round(gloss, '#7fb6d6', 0.12, 0.1, 0.1, x + 0.05, y + 0.28, z, 0.03)
    for (const r of [0.06, 0.115, 0.17]) for (const dx of [-0.045, -0.105]) b.add(steel, '#d5dade', new THREE.TorusGeometry(r, 0.0035, 6, 28), x + dx, y + 0.28, z, { ry: Math.PI / 2 })
    for (let i = 0; i < 14; i++) b.box(steel, '#d5dade', 0.003, 0.34, 0.003, x - 0.108, y + 0.28, z, { rx: (i / 14) * Math.PI })
    const f = new Builder()
    for (let i = 0; i < 4; i++) f.add(gloss, '#a9d6ea', new THREE.SphereGeometry(0.075, 12, 8).scale(0.09, 1, 0.55).translate(0, 0.08, 0), 0, 0, 0, { rx: (i / 4) * Math.PI * 2, ry: 0.35 })
    f.flush(this.blades)
    this.blades.position.set(x - 0.075, y + 0.28, z)
    g.add(this.blades)
    const ice: Draw = (c, w, h) => {
      const bg = c.createLinearGradient(0, 0, w, h)
      bg.addColorStop(0, '#2f9fd6'); bg.addColorStop(1, '#125a99')
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      c.fillStyle = 'rgba(255,255,255,.24)'
      for (const [cx, cy, s, a] of [[0.76, 0.34, 0.24, 0.3], [0.86, 0.62, 0.2, -0.4], [0.68, 0.7, 0.17, 0.8]]) { c.save(); c.translate(w * cx, h * cy); c.rotate(a); c.fillRect((-s * w) / 2, (-s * w) / 2, s * w, s * w); c.restore() }
      text(c, '냉커피', w * 0.07, h * 0.3, h * 0.34, '#fff', { align: 'left', max: w * 0.62 })
      text(c, 'Iced coffee', w * 0.07, h * 0.56, h * 0.15, '#fff', { align: 'left', max: w * 0.6 })
      text(c, '얼음 가득!', w * 0.07, h * 0.8, h * 0.18, '#ffe45c', { align: 'left', max: w * 0.6 })
    }
    this.poster(b, 0.95, 0.56, 420, ice, 4.6, 1.72)
    this.poster(b, 0.95, 0.56, 420, ice, -4.3, 1.72)
  }

  private chuseok(b: Builder, g: THREE.Group) {
    const { gloss, matte, glow } = this.m.inside
    // The biggest moon of the year, with the rabbit pounding rice cakes
    const disc = canvasTexture(512, 512, (c, w) => {
      const halo = c.createRadialGradient(w / 2, w / 2, w * 0.26, w / 2, w / 2, w / 2)
      halo.addColorStop(0, 'rgba(255,226,150,.5)'); halo.addColorStop(1, 'rgba(255,226,150,0)')
      c.fillStyle = halo
      c.fillRect(0, 0, w, w)
      const face = c.createRadialGradient(w * 0.45, w * 0.44, 10, w / 2, w / 2, w * 0.3)
      face.addColorStop(0, '#fffbe6'); face.addColorStop(1, '#ffe39a')
      c.fillStyle = face
      c.beginPath(); c.arc(w / 2, w / 2, w * 0.29, 0, 7); c.fill()
      c.fillStyle = 'rgba(206,160,84,.42)'
      const blob = (x: number, y: number, rx: number, ry: number, a = 0) => { c.beginPath(); c.ellipse(w * x, w * y, w * rx, w * ry, a, 0, 7); c.fill() }
      blob(0.46, 0.52, 0.062, 0.08); blob(0.475, 0.425, 0.042, 0.038); blob(0.455, 0.35, 0.012, 0.045, -0.2); blob(0.495, 0.35, 0.012, 0.045, 0.2)
      blob(0.53, 0.49, 0.05, 0.012, -0.6); blob(0.6, 0.6, 0.046, 0.036); blob(0.6, 0.52, 0.01, 0.075); blob(0.6, 0.455, 0.035, 0.018)
    })
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: disc, transparent: true, depthWrite: false, fog: false, toneMapped: false }))
    this.moon.position.set(-54, 25, -14)
    this.moon.scale.setScalar(23)
    g.add(this.moon)
    // Wrapped gift sets
    ;([[4.55, 0.99, '#c9382b', 0.32], [5.02, 0.99, '#27406e', 0.32], [4.78, 1.17, '#2f7d4a', 0.3], [4.8, 1.33, '#8a3f7a', 0.22]] as const).forEach(([x, y, c, w], i) => {
      b.round(matte, c, w, 0.16, w * 0.8, x, y + 0.03, 4.2, 0.02, { ry: (i - 1.5) * 0.1 })
      b.box(gloss, '#e7c25a', w * 1.005, 0.163, 0.03, x, y + 0.03, 4.2, { ry: (i - 1.5) * 0.1 })
      for (const s of [-1, 1]) b.add(matte, shade(c, 0.12), new THREE.SphereGeometry(0.04, 10, 8).scale(1.3, 0.7, 0.8), x + s * 0.04, y + 0.125, 4.2, { rz: s * 0.4 })
    })
    for (const x of [0.9, 2.9]) {
      b.tube(matte, '#7a2a22', 0.05, 0.05, 0.014, x, 2.27, 4.3)
      b.add(glow, '#ffc46b', new THREE.CylinderGeometry(0.075, 0.075, 0.2, 18), x, 2.15, 4.3)
      for (const [y, c] of [[2.25, '#c9382b'], [2.05, '#27406e']] as const) b.tube(matte, c, 0.08, 0.08, 0.022, x, y, 4.3)
      b.box(matte, '#c9382b', 0.01, 0.1, 0.01, x, 1.98, 4.3)
      b.tube(matte, '#4a4f56', 0.002, 0.002, CEILING - 2.27, x, (CEILING + 2.27) / 2, 4.3, undefined, 5)
    }
    this.poster(b, 1.1, 0.5, 440, (c, w, h) => {
      c.fillStyle = '#7a2a22'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#e7c25a'
      c.lineWidth = 5
      c.strokeRect(9, 9, w - 18, h - 18)
      text(c, '풍성한 한가위', w / 2, h * 0.38, h * 0.36, '#ffe9b0', { max: w * 0.86 })
      text(c, 'Happy Chuseok', w / 2, h * 0.73, h * 0.18, '#ffe9b0', { max: w * 0.8 })
    }, 4.5, 1.8)
  }

  private exam(b: Builder) {
    this.poster(b, 2.3, 0.4, 900, (c, w, h) => {
      c.fillStyle = '#fff6da'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#c9382b'
      c.fillRect(0, 0, w, h * 0.09); c.fillRect(0, h * 0.91, w, h * 0.09)
      text(c, '수험생 여러분, 수능 대박!', w / 2, h * 0.4, h * 0.42, '#c9382b', { max: w * 0.94 })
      text(c, 'To everyone sitting the exam: good luck!', w / 2, h * 0.75, h * 0.2, '#27406e', { max: w * 0.9 })
    }, -4.2, 2.2)
    const wishes: [string, string, string][] = [
      ['찍은 거 다 맞기', 'May every guess be right', '#ffe98a'], ['졸지 말기!!', 'No falling asleep!!', '#ffc4cf'], ['엄마 사랑해', 'Love you, mum', '#cfe6f5'], ['옥자 할머니 힘!', 'Granny Okja power', '#d6efc9'],
      ['내일 비 오지 마', 'Rain, please stop', '#ffe98a'], ['끝나면 라면', 'Ramyeon when it is over', '#ffc4cf'], ['너는 이미 최고', 'You are already the best', '#d6efc9'], ['여기 알바님 최고', 'The clerk here is the best', '#cfe6f5'],
    ]
    wishes.forEach(([ko, en, c], i) => {
      const geo = this.m.inside.notes.sign(0.24, 0.2, 200, (g, w, h) => {
        g.fillStyle = c
        g.fillRect(0, 0, w, h)
        g.fillStyle = 'rgba(80,50,20,.1)'
        g.fillRect(0, 0, w, h * 0.14)
        text(g, ko, w / 2, h * 0.46, h * 0.3, '#27324d', { font: PEN, max: w * 0.9 })
        text(g, en, w / 2, h * 0.76, h * 0.17, '#27324d', { font: PEN, max: w * 0.9 })
      })
      b.add(this.m.inside.paper, '#fff', geo, 3.25 + (i % 4) * 0.29, 2.08 - Math.floor(i / 4) * 0.25, 4.468, { ry: Math.PI, rz: [0.05, -0.07, 0.03, 0.08, -0.04, 0.06, -0.08, 0.02][i] })
    })
  }

  private snowfall(b: Builder, g: THREE.Group) {
    const out = this.m.outside.matte
    const white = '#eef4fb'
    const rnd = lottery(511)
    const ball = (c: string, r: number, x: number, y: number, z: number, s = [1, 1, 1]) => b.add(out, c, new THREE.SphereGeometry(r, 20, 14).scale(s[0], s[1], s[2]), x, y, z)
    for (let i = 0; i < 30; i++) {
      const x = -6 + rnd() * 12
      if (x > 0.95 && x < 2.85) continue
      ball(white, 0.2 + rnd() * 0.16, x, 0, 4.72 + rnd() * 0.08, [1.7, 0.42, 0.6])
    }
    // A thin, uneven covering, trodden away in front of the door
    const cover = canvasTexture(1024, 256, (c, w, h) => {
      const r = lottery(29)
      c.fillStyle = '#fff'
      c.fillRect(0, 0, w, h)
      c.globalCompositeOperation = 'destination-out'
      c.filter = 'blur(7px)'
      for (let i = 0; i < 150; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.3})`; c.beginPath(); c.ellipse(r() * w, r() * h, 6 + r() * 46, 4 + r() * 16, 0, 0, 7); c.fill() }
      const door = w * 0.559
      c.fillStyle = 'rgba(0,0,0,.6)'
      c.beginPath(); c.moveTo(door - 24, 0); c.lineTo(door + 24, 0); c.lineTo(door + 130, h); c.lineTo(door - 130, h); c.fill()
      c.filter = 'blur(2px)'
      for (let i = 0; i < 46; i++) { c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(door + (r() - 0.5) * 190, r() * h, 3, 5, 0, 0, 7); c.fill() }
      c.filter = 'none'
    })
    const snow = new THREE.MeshStandardMaterial({ map: cover, color: '#e8f0fb', roughness: 0.9, envMap: this.m.env.outside, envMapIntensity: 1.6, transparent: true, depthWrite: false })
    ignoreShopLight(snow)
    for (const [z, d, y] of [[6.95, 4.6, 0.013], [18.5, 2, 0.013]]) {
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(32, d).rotateX(-Math.PI / 2), snow)
      ground.position.set(0, y, z)
      g.add(ground)
    }
    // Somebody small made this
    const [x, z] = [-1.15, 5.35]
    ball(white, 0.25, x, 0.2, z, [1, 0.9, 1]); ball(white, 0.18, x, 0.54, z)
    for (const s of [-1, 1]) {
      ball('#1d1f24', 0.017, x + s * 0.06, 0.58, z + 0.162)
      b.add(out, '#5b4033', new THREE.CylinderGeometry(0.008, 0.011, 0.26, 6), x + s * 0.3, 0.34, z, { rz: -s * 1.1 })
    }
    b.add(out, '#f07a2a', new THREE.ConeGeometry(0.017, 0.09, 8), x, 0.545, z + 0.21, { rx: Math.PI / 2 })
    b.add(out, '#e8552b', new THREE.TorusGeometry(0.135, 0.03, 9, 22).rotateX(Math.PI / 2), x, 0.4, z)
    b.box(out, '#e8552b', 0.055, 0.16, 0.024, x + 0.07, 0.31, z + 0.15, { rz: 0.15, rx: -0.2 })
    b.lathe(out, '#2b67a8', [[0, 0.09], [0.1, 0.085], [0.115, 0], [0.115, -0.01], [0, -0.01]], x, 0.69, z, 18)
    // Frost creeping up the corners of each pane
    const frost = canvasTexture(1024, 214, (c, w, h) => {
      const r = lottery(17)
      for (const px of [0, 170, 341, 512, 608, 830, 1024]) {
        const f = c.createRadialGradient(px, h, 4, px, h, h * 0.62)
        f.addColorStop(0, 'rgba(240,248,255,.85)'); f.addColorStop(0.5, 'rgba(240,248,255,.34)'); f.addColorStop(1, 'rgba(240,248,255,0)')
        c.fillStyle = f
        c.fillRect(0, 0, w, h)
        for (let i = 0; i < 26; i++) {
          const a = -Math.PI * r()
          const l = h * (0.2 + r() * 0.42)
          c.strokeStyle = 'rgba(255,255,255,.5)'
          c.lineWidth = 0.8
          c.beginPath(); c.moveTo(px, h); c.lineTo(px + Math.cos(a) * l, h + Math.sin(a) * l); c.stroke()
        }
      }
    })
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.5), new THREE.MeshBasicMaterial({ map: frost, transparent: true, depthWrite: false, opacity: 0.8, side: THREE.DoubleSide }))
    pane.position.set(0, 1.28, 4.56)
    pane.renderOrder = 1
    g.add(pane)
  }

  private christmas(b: Builder) {
    const { matte, gloss, glow } = this.m.inside
    const rnd = lottery(612)
    const [x, y, z] = [4.8, 0.99, 4.2]
    b.tube(matte, '#6b4630', 0.035, 0.035, 0.14, x, y + 0.02, z)
    for (let i = 0; i < 4; i++) b.add(matte, shade('#2c6b3f', i * 0.05), new THREE.ConeGeometry(0.3 - i * 0.062, 0.4, 14, 3), x, y + 0.26 + i * 0.2, z, { shade: (_x, py) => 0.66 + 0.34 * (0.5 - py / 0.4) })
    for (let i = 0; i < 40; i++) {
      const k = rnd()
      const [a, r] = [i * 2.4, 0.29 * (1 - k * 0.86)]
      const lit = i % 2
      b.add(lit ? glow : gloss, (lit ? ['#ffd86b', '#ff6b5a', '#7ad0ff'] : ['#c9382b', '#e7c25a', '#f3f1ea'])[i % 3], new THREE.SphereGeometry(lit ? 0.013 : 0.022, 8, 7), x + Math.cos(a) * r, y + 0.12 + k * 0.86, z + Math.sin(a) * r)
    }
    b.add(glow, '#ffe27a', new THREE.OctahedronGeometry(0.055), x, y + 1.13, z)
    for (const [x0, x1] of [[-5.9, -2.4], [-2.4, 1.05]]) this.hang(x0, x1, 2.46, 0.13, 46, (px, py, i) => {
      b.add(matte, shade('#2c6b3f', (rnd() - 0.4) * 0.3), new THREE.IcosahedronGeometry(0.05, 0), px, py, 4.36, { rx: i, ry: i * 2 })
      if (i % 5 === 2) b.ball(gloss, i % 2 ? '#c9382b' : '#e7c25a', 0.032, px, py - 0.045, 4.33, 10)
      if (i % 3 === 1) b.ball(glow, '#ffd86b', 0.012, px, py + 0.01, 4.305, 7)
    })
    this.poster(b, 0.8, 0.6, 360, (c, w, h) => {
      c.fillStyle = '#17452f'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#fff'
      for (let i = 0; i < 40; i++) { c.globalAlpha = 0.25 + rnd() * 0.6; c.beginPath(); c.arc(rnd() * w, rnd() * h, 1 + rnd() * 4, 0, 7); c.fill() }
      c.globalAlpha = 1
      text(c, '메리', w / 2, h * 0.26, h * 0.26, '#fff', { max: w * 0.86 })
      text(c, '크리스마스', w / 2, h * 0.52, h * 0.24, '#ffd86b', { max: w * 0.86 })
      text(c, 'Merry Christmas', w / 2, h * 0.79, h * 0.12, '#fff', { max: w * 0.8 })
    }, 3.4, 1.72)
  }
}
