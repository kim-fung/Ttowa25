import * as THREE from 'three'
import { boxReflections, ignoreShopLight, SignSheet, softenLamps, wear } from './build'
import { PEN, environments, lottery, canvasTexture, text, wearNoise } from './paint'
import { COLLIDERS, CORNER, CUP_TABLE, WALLS, WINDOW_BAR } from './layout'

export const CEILING = 2.78

const manager = new THREE.LoadingManager()
const load = new THREE.TextureLoader(manager)
export const surfacesReady = new Promise<void>((done, fail) => { manager.onLoad = done; manager.onError = fail })
// World.load() reports this. Until it gets there, a failed download would count as unhandled.
surfacesReady.catch(() => {})

function surface(name: string, env: THREE.Texture, o: THREE.MeshStandardMaterialParameters = {}) {
  const map = (suffix: string, color = false) => {
    const t = load.load(`${import.meta.env.BASE_URL}assets/surfaces/${name}${suffix}.webp`)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 8
    if (color) t.colorSpace = THREE.SRGBColorSpace
    return t
  }
  return new THREE.MeshStandardMaterial({ map: map('', true), normalMap: map('-n'), roughnessMap: map('-r'), envMap: env, vertexColors: true, ...o })
}

/** Large pale tiles, scuffed a little, with soft shadows painted under everything that stands on them. */
function floorTexture() {
  return canvasTexture(2048, 1536, (g, w, h) => {
    const rnd = lottery(4)
    const [sx, sz] = [w / 12, h / 9]
    for (let i = 0; i < 24; i++) for (let j = 0; j < 18; j++) {
      const l = 90 + rnd() * 1.6
      g.fillStyle = `hsl(${38 + rnd() * 6} 14% ${l}%)`
      g.fillRect((i * w) / 24, (j * h) / 18, w / 24, h / 18)
    }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '120,112,100' : '255,255,255'},${rnd() * 0.12})`; g.fillRect(rnd() * w, rnd() * h, 2, 2) }
    g.strokeStyle = 'rgba(134,126,112,.42)'
    g.lineWidth = 1.3
    for (let i = 0; i <= 24; i++) { g.beginPath(); g.moveTo((i * w) / 24, 0); g.lineTo((i * w) / 24, h); g.stroke() }
    for (let j = 0; j <= 18; j++) { g.beginPath(); g.moveTo(0, (j * h) / 18); g.lineTo(w, (j * h) / 18); g.stroke() }
    g.strokeStyle = 'rgba(70,64,56,.035)'
    for (let i = 0; i < 70; i++) { const x = rnd() * w, y = rnd() * h; g.lineWidth = 1 + rnd() * 3; g.beginPath(); g.arc(x, y, 30 + rnd() * 160, rnd() * 6, rnd() * 6 + 0.5); g.stroke() }
    // Wear along the paths people actually walk
    g.filter = 'blur(26px)'
    g.fillStyle = 'rgba(112,98,78,.13)'
    for (const z of [-3.25, -1.47, 0.27, 2.3]) g.fillRect(2.4 * sx, (z + 4.5 - 0.3) * sz, 7 * sx, 0.6 * sz)
    g.fillRect(8.2 * sx, 0.8 * sz, 0.8 * sx, 7.6 * sz)
    g.filter = 'none'
    g.fillStyle = 'rgba(38,32,26,.5)'
    for (const [blur, grow, alpha] of [[26, 0.05, 0.4], [9, 0.01, 0.8]]) {
      g.filter = `blur(${blur}px)`
      g.globalAlpha = alpha
      for (const r of COLLIDERS) {
        if (WALLS.includes(r) || r === WINDOW_BAR || r === CUP_TABLE || r === CORNER || r.z1 > 4.6 || r.z1 < -4 || Math.abs(r.x0) > 6) continue
        g.fillRect((r.x0 - grow + 6) * sx, (r.z0 - grow + 4.5) * sz, (r.x1 - r.x0 + grow * 2) * sx, (r.z1 - r.z0 + grow * 2) * sz)
      }
      g.globalAlpha = alpha * 0.4
      g.fillRect((WINDOW_BAR.x0 + 6) * sx, (WINDOW_BAR.z0 + 4.5) * sz, (WINDOW_BAR.x1 - WINDOW_BAR.x0) * sx, 0.5 * sz)
      g.globalAlpha = alpha * 0.6
      g.fillRect(0, 0, 0.12 * sx, h)
      g.fillRect(w - 0.12 * sx, 0, 0.12 * sx, h)
    }
    g.filter = 'none'
    g.globalAlpha = 1
  })
}

/** Glazed wall tiles, laid by hand a while ago: a little uneven, with greying grout. */
function wallTiles() {
  const [cols, rows] = [6, 12]
  const paint = (px: number, draw: (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rnd: () => number) => void, back: string) => canvasTexture(px, px, (g) => {
    g.fillStyle = back
    g.fillRect(0, 0, px, px)
    const [w, h] = [px / cols, px / rows]
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) for (const wrap of [0, -px]) if (wrap === 0 || (r % 2 && c === cols - 1)) draw(g, c * w + (r % 2 ? w / 2 : 0) + wrap, r * h, w, h, lottery(7919 * (1 + r * cols + c)))
  })
  const map = paint(768, (g, x, y, w, h, rnd) => {
    g.fillStyle = `hsl(${38 + rnd() * 10} ${16 + rnd() * 12}% ${87 + rnd() * 6}%)`
    g.fillRect(x + 1.6, y + 1.6, w - 3.2, h - 3.2)
    g.fillStyle = 'rgba(255,255,255,.5)'
    g.fillRect(x + 1.6, y + 1.6, w - 3.2, 2)
    g.fillStyle = 'rgba(90,76,56,.16)'
    g.fillRect(x + 1.6, y + h - 4, w - 3.2, 2.4)
  }, '#aaa294')
  const normalMap = paint(384, (g, x, y, w, h, rnd) => {
    // Each tile sits at its own very slight angle, which breaks up the reflections
    g.fillStyle = `rgb(${128 + (rnd() - 0.5) * 16},${128 + (rnd() - 0.5) * 16},254)`
    g.fillRect(x + 1, y + 1, w - 2, h - 2)
    g.fillStyle = 'rgb(128,196,214)'
    g.fillRect(x + 1, y + 1, w - 2, 1.4)
    g.fillStyle = 'rgb(128,60,214)'
    g.fillRect(x + 1, y + h - 2.4, w - 2, 1.4)
  }, '#8080ff')
  normalMap.colorSpace = THREE.NoColorSpace
  for (const t of [map, normalMap]) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return { map, normalMap }
}

/** How shiny each part of the floor is: mopped tiles gleam, walked paths and dried splashes do not. */
function floorShine() {
  const t = canvasTexture(1024, 768, (g, w, h) => {
    const rnd = lottery(8)
    const [sx, sz] = [w / 12, h / 9]
    for (let i = 0; i < 24; i++) for (let j = 0; j < 18; j++) {
      const v = 92 + rnd() * 46
      g.fillStyle = `rgb(0,${v},0)`
      g.fillRect((i * w) / 24, (j * h) / 18, w / 24, h / 18)
    }
    g.filter = 'blur(16px)'
    g.fillStyle = 'rgba(0,255,0,.34)'
    for (const z of [-3.25, -1.47, 0.27, 2.3]) g.fillRect(2.4 * sx, (z + 4.5 - 0.22) * sz, 7 * sx, 0.44 * sz)
    g.fillRect(8.3 * sx, 0.8 * sz, 0.6 * sx, 7.6 * sz)
    g.filter = 'blur(3px)'
    for (let i = 0; i < 130; i++) { g.strokeStyle = `rgba(0,${rnd() < 0.5 ? 255 : 30},0,${0.1 + rnd() * 0.2})`; g.lineWidth = 2 + rnd() * 9; g.beginPath(); g.arc(rnd() * w, rnd() * h, 8 + rnd() * 70, rnd() * 6, rnd() * 6 + 0.8); g.stroke() }
    g.filter = 'none'
    g.strokeStyle = 'rgb(0,235,0)'
    g.lineWidth = 1.4
    for (let i = 0; i <= 24; i++) { g.beginPath(); g.moveTo((i * w) / 24, 0); g.lineTo((i * w) / 24, h); g.stroke() }
    for (let j = 0; j <= 18; j++) { g.beginPath(); g.moveTo(0, (j * h) / 18); g.lineTo(w, (j * h) / 18); g.stroke() }
  })
  t.colorSpace = THREE.NoColorSpace
  return t
}

/** Condensation on the four fridge doors, with runs, wiped streaks and something a customer drew. */
function condensation() {
  return canvasTexture(1040, 696, (g, w, h) => {
    const rnd = lottery(57)
    const door = w / 4
    for (let d = 0; d < 4; d++) {
      const mist = g.createLinearGradient(0, h, 0, h * 0.12)
      mist.addColorStop(0, 'rgba(226,240,247,.62)'); mist.addColorStop(0.45, 'rgba(226,240,247,.24)'); mist.addColorStop(1, 'rgba(226,240,247,0)')
      g.fillStyle = mist
      g.fillRect(d * door + 14, 0, door - 26, h)
      for (const side of [0, 1]) {
        const edge = g.createRadialGradient((d + side) * door, h, 10, (d + side) * door, h, h * 0.62)
        edge.addColorStop(0, 'rgba(236,246,250,.6)'); edge.addColorStop(1, 'rgba(236,246,250,0)')
        g.fillStyle = edge
        g.fillRect(d * door + 14, 0, door - 26, h)
      }
    }
    // Drops that ran down and took the mist with them
    g.globalCompositeOperation = 'destination-out'
    g.lineCap = 'round'
    for (let i = 0; i < 44; i++) {
      let [x, y] = [rnd() * w, h * (0.35 + rnd() * 0.4)]
      const end = y + h * (0.1 + rnd() * 0.35)
      g.strokeStyle = 'rgba(0,0,0,.75)'
      g.lineWidth = 2 + rnd() * 3.5
      g.beginPath(); g.moveTo(x, y)
      while (y < end) { y += 12; x += (rnd() - 0.5) * 3; g.lineTo(x, y) }
      g.stroke()
    }
    g.strokeStyle = 'rgba(0,0,0,.85)'
    g.lineWidth = 9
    const [cx, cy] = [door * 2.42, h * 0.66]
    g.beginPath(); g.arc(cx, cy, 44, 0, 7); g.stroke()
    for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * 17, cy - 8, 8, Math.PI * 1.1, Math.PI * 1.9); g.stroke() }
    g.beginPath(); g.arc(cx, cy + 6, 19, 0.3, Math.PI - 0.3); g.stroke()
    text(g, '또 와!', door * 0.52, h * 0.7, 92, '#000', { font: PEN })
    g.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 1500; i++) {
      const [x, y, r] = [rnd() * w, h * (1 - rnd() ** 1.6 * 0.86), 0.7 + rnd() ** 3 * 4.2]
      if (x % door < 14 || x % door > door - 12) continue
      g.fillStyle = 'rgba(190,214,226,.42)'
      g.beginPath(); g.ellipse(x, y, r, r * 1.18, 0, 0, 7); g.fill()
      if (r > 1.6) { g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.4, r * 0.32, 0, 7); g.fill() }
    }
  })
}

export type Materials = ReturnType<typeof makeMaterials>

export function makeMaterials(renderer: THREE.WebGLRenderer) {
  const env = environments(renderer)
  const plain = (e: THREE.Texture, roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness, envMap: e })
  const glow = () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  const inside = {
    matte: plain(env.inside, 0.78),
    gloss: plain(env.inside, 0.26),
    steel: plain(env.inside, 0.3, 0.95),
    oak: surface('oak', env.inside),
    floor: new THREE.MeshStandardMaterial({ map: floorTexture(), roughnessMap: floorShine(), roughness: 0.26, metalness: 0.2, envMap: env.inside, vertexColors: true }),
    glow: glow(),
    signs: new SignSheet(2560),
    lit: new THREE.MeshBasicMaterial({ toneMapped: false }),
    print: new THREE.MeshStandardMaterial({ roughness: 0.45, envMap: env.inside }),
    /** Notes, small labels and anything else somebody stuck up themselves. */
    notes: new SignSheet(2560),
    paper: new THREE.MeshStandardMaterial({ roughness: 0.86, envMap: env.inside }),
    tiles: new THREE.MeshStandardMaterial({ ...wallTiles(), roughness: 0.2, envMap: env.inside, vertexColors: true }),
    mirror: plain(env.inside, 0.03, 1),
    mist: new THREE.MeshBasicMaterial({ map: condensation(), transparent: true, depthWrite: false }),
  }
  const outside = {
    matte: plain(env.outside, 0.8),
    gloss: plain(env.outside, 0.22),
    steel: plain(env.outside, 0.34, 0.9),
    brick: surface('brick', env.outside),
    pavement: surface('pavement', env.outside),
    asphalt: surface('asphalt', env.outside),
    glow: glow(),
    signs: new SignSheet(),
    lit: new THREE.MeshBasicMaterial({ toneMapped: false }),
    /** The store's own signs, which go out with its power. */
    own: new THREE.MeshBasicMaterial({ toneMapped: false }),
    print: new THREE.MeshStandardMaterial({ roughness: 0.6, envMap: env.outside }),
  }
  inside.lit.map = inside.print.map = inside.signs.texture
  inside.paper.map = inside.notes.texture
  const noise = wearNoise()
  wear(inside.matte, noise, 1)
  wear(inside.gloss, noise, 0.85)
  wear(inside.steel, noise, 0.6)
  outside.lit.map = outside.own.map = outside.print.map = outside.signs.texture

  // Black glass that only adds its reflection. The scene behind it stays untouched.
  const pane = (e: THREE.Texture) => new THREE.MeshStandardMaterial({ color: '#000', roughness: 0.03, envMap: e, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  const glassIn = pane(env.inside)
  const glassOut = pane(env.outside)

  const store: [THREE.Vector3, THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(-6, 0, -4.5), new THREE.Vector3(6, CEILING, 4.55), new THREE.Vector3(0.2, 1.25, 2.6)]
  const road: [THREE.Vector3, THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(-26, 0, 4.6), new THREE.Vector3(26, 12, 19.5), new THREE.Vector3(0.5, 1.2, 9.6)]
  for (const m of [inside.floor, glassIn]) boxReflections(m, ...store, m === glassIn)
  for (const m of [outside.asphalt, outside.pavement, glassOut]) boxReflections(m, ...road, m === glassOut)

  ignoreShopLight(outside.matte, outside.gloss, outside.steel, outside.brick, outside.pavement, outside.asphalt, outside.print, glassIn, glassOut)
  softenLamps(inside.matte, inside.gloss, inside.oak, inside.floor, inside.print, inside.paper, inside.tiles)

  return { env, inside, outside, glassIn, glassOut, storeCentre: store[2], roadCentre: road[2] }
}

/** Soft shadow for the pavement, drawn the same way as the shop floor. */
export function pavementShadow() {
  const t = canvasTexture(1024, 384, (g, w, h) => {
    g.fillStyle = '#fff'
    g.fillRect(0, 0, w, h)
    g.filter = 'blur(9px)'
    g.fillStyle = 'rgba(0,0,0,.75)'
    const [sx, sz] = [w / 16, h / 6]
    for (const r of COLLIDERS) if (r.z0 > 4.6) g.fillRect((r.x0 + 8) * sx, (r.z0 - 4.6) * sz, (r.x1 - r.x0) * sx, (r.z1 - r.z0) * sz)
    g.fillRect(0, -8, w, 14)
  })
  return t
}
