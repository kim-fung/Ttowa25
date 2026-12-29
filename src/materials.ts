import * as THREE from 'three'
import { boxReflections, ignoreShopLight, SignSheet } from './build'
import { environments, lottery, canvasTexture } from './paint'
import { COLLIDERS, CUP_TABLE, WALLS, WINDOW_BAR } from './layout'

export const CEILING = 2.78

const manager = new THREE.LoadingManager()
const load = new THREE.TextureLoader(manager)
export const surfacesReady = new Promise<void>((done) => { manager.onLoad = done })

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
        if (WALLS.includes(r) || r === WINDOW_BAR || r === CUP_TABLE || r.z1 > 4.6 || r.z1 < -4 || Math.abs(r.x0) > 6) continue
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
    floor: new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.13, metalness: 0.14, envMap: env.inside, vertexColors: true }),
    glow: glow(),
    signs: new SignSheet(2560),
    lit: new THREE.MeshBasicMaterial({ toneMapped: false }),
    print: new THREE.MeshStandardMaterial({ roughness: 0.45, envMap: env.inside }),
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
