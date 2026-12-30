import * as THREE from 'three'
import { COLOURS, FURS } from './looks'

const chosen = { colours: COLOURS[0], fur: FURS[0] }
let used = false
const live = (read: () => string) => ({ get: () => { used = true; return read() }, enumerable: true })
/** The store's colours and the cat's, as the player chose them. Pictures that use one are painted again when it changes. */
export const BRAND = Object.defineProperties({}, {
  main: live(() => chosen.colours.main), deep: live(() => chosen.colours.deep), stripe: live(() => chosen.colours.stripe), dark: live(() => chosen.colours.dark),
  fur: live(() => chosen.fur.base), furLight: live(() => chosen.fur.light),
}) as Readonly<Record<'main' | 'deep' | 'stripe' | 'dark' | 'fur' | 'furLight', string>>
export const chooseBrand = (colours: typeof chosen.colours, fur: typeof chosen.fur) => { Object.assign(chosen, { colours, fur }) }
/** Paints something, and reports whether it used any of those colours. */
export const usesBrand = (paint: () => void): boolean => { used = false; paint(); return used }

const FONT = '"Do Hyeon", "Malgun Gothic", sans-serif'
/** For anything a person in the store wrote by hand. */
export const PEN = '"Nanum Pen Script", "Do Hyeon", cursive'

export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void

/** Phones and tablets have little graphics memory to spare, so their largest pictures are half size. */
export const HANDHELD = matchMedia('(hover: none) and (pointer: coarse)').matches
const LARGE = 300_000

export function canvasTexture(w: number, h: number, draw: Draw): THREE.CanvasTexture {
  let canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!, w, h)
  if (HANDHELD && w * h > LARGE) {
    const full = canvas
    canvas = document.createElement('canvas')
    canvas.width = w / 2
    canvas.height = h / 2
    canvas.getContext('2d')!.drawImage(full, 0, 0, w / 2, h / 2)
    full.width = full.height = 0
  }
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export interface TextOptions { max?: number; align?: CanvasTextAlign; stroke?: string; strokeWidth?: number; shadow?: string; font?: string }

export function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, o: TextOptions = {}) {
  g.save()
  g.font = `${size}px ${o.font ?? FONT}`
  g.textAlign = o.align ?? 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  if (o.shadow) { g.shadowColor = o.shadow; g.shadowBlur = size * 0.12; g.shadowOffsetY = size * 0.05 }
  if (o.stroke) {
    g.strokeStyle = o.stroke
    g.lineWidth = o.strokeWidth ?? size * 0.16
    g.strokeText(s, x, y, o.max)
  }
  g.fillStyle = color
  g.fillText(s, x, y, o.max)
  g.restore()
}

export function shade(color: string, amount: number): string {
  const c = new THREE.Color(color)
  return `#${(amount < 0 ? c.lerp(new THREE.Color('#000'), -amount) : c.lerp(new THREE.Color('#fff'), amount)).getHexString()}`
}

/** Small repeatable random numbers, so the store looks the same every visit. */
export function lottery(seed: number) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

/**
 * Two sets of reflections: bright ceiling tubes for indoors, dark sky and signs for outdoors.
 * Pass the old targets to redraw them in place, so every material holding one is right again.
 */
export function environments(renderer: THREE.WebGLRenderer, old: THREE.WebGLRenderTarget[] = []) {
  const pmrem = new THREE.PMREMGenerator(renderer)
  const bake = (build: (add: (color: string, power: number, w: number, h: number, d: number, x: number, y: number, z: number) => void) => void, room: string, roomPower: number, into?: THREE.WebGLRenderTarget) => {
    // three has no public way to choose where the picture goes
    if (into) Object.assign(pmrem, { _allocateTarget: () => into })
    const scene = new THREE.Scene()
    const walls = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(room).multiplyScalar(roomPower), side: THREE.BackSide }))
    scene.add(walls)
    build((color, power, w, h, d, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) }))
      m.position.set(x, y, z)
      scene.add(m)
    })
    const target = pmrem.fromScene(scene, 0.03)
    scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); o.material.dispose() } })
    return target
  }
  const inside = bake((add) => {
    for (const x of [-4, -1.4, 1.4, 4]) add('#fffcf6', 10.5, 0.4, 0.05, 10, x, 2.6, 0)
    add('#fffdf8', 0.8, 12, 0.05, 12, 0, 2.95, 0)
    add('#a7a39c', 0.4, 12, 0.05, 12, 0, -2.9, 0)
    add(BRAND.main, 0.7, 11.8, 0.3, 0.05, 0, 1.9, -5.9)
  }, '#c9cacb', 0.36, old[0])
  const outside = bake((add) => {
    add('#131a2a', 1, 12, 0.05, 12, 0, 2.9, 0)
    add('#fff6e8', 3, 9, 1.8, 0.05, 0, -0.6, -5.8)
    add(BRAND.main, 2.6, 9, 0.6, 0.05, 0, 0.9, -5.8)
    add('#ffb35c', 6, 0.4, 0.4, 0.4, 4, 2, 3)
    add('#59c7a0', 1.6, 0.05, 1.2, 1, 5.8, 0, 3)
    add('#ff7f66', 1.6, 1.4, 0.5, 0.05, -3, 0.4, 5.8)
  }, '#1a2233', 0.9, old[1])
  pmrem.dispose()
  return { inside: inside.texture, outside: outside.texture, targets: [inside, outside] }
}

/** Repeating noise for worn surfaces. Red and green are soft blotches at two sizes, blue is thin scratches. */
export function wearNoise(): THREE.CanvasTexture {
  const size = 256
  const rnd = lottery(91)
  const cloud = (octaves: number[]) => {
    const out = new Float32Array(size * size)
    octaves.forEach((cells, k) => {
      const grid = Float32Array.from({ length: cells * cells }, () => rnd())
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const [fx, fy] = [(x / size) * cells, (y / size) * cells]
        const [ix, iy] = [Math.floor(fx), Math.floor(fy)]
        const [tx, ty] = [fx - ix, fy - iy].map((t) => t * t * (3 - 2 * t))
        const at = (i: number, j: number) => grid[((iy + j) % cells) * cells + ((ix + i) % cells)]
        out[y * size + x] += ((at(0, 0) * (1 - tx) + at(1, 0) * tx) * (1 - ty) + (at(0, 1) * (1 - tx) + at(1, 1) * tx) * ty) / 2 ** (k + 1)
      }
    })
    return out
  }
  const [r, gr] = [cloud([4, 9, 21, 47]), cloud([13, 31, 64, 128])]
  const scratches = canvasTexture(size, size, (g) => {
    g.fillStyle = '#000'
    g.fillRect(0, 0, size, size)
    for (let i = 0; i < 46; i++) {
      g.strokeStyle = `rgba(255,255,255,${0.25 + rnd() * 0.6})`
      g.lineWidth = 0.6 + rnd()
      const [x, y, a, l] = [rnd() * size, rnd() * size, (rnd() - 0.5) * 0.7, 5 + rnd() * 34]
      for (const ox of [-size, 0, size]) { g.beginPath(); g.moveTo(x + ox, y); g.lineTo(x + ox + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke() }
    }
  })
  const blue = (scratches.image as HTMLCanvasElement).getContext('2d')!.getImageData(0, 0, size, size).data
  const t = canvasTexture(size, size, (g) => {
    const img = g.createImageData(size, size)
    for (let i = 0; i < size * size; i++) img.data.set([r[i] * 270, gr[i] * 270, blue[i * 4], 255], i * 4)
    g.putImageData(img, 0, 0)
  })
  scratches.dispose()
  t.colorSpace = THREE.NoColorSpace
  // Soft blotches look the same without the extra filtering, which costs time on every surface
  t.anisotropy = 1
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/** Faint creases for plastic film and foil. */
export function creases(seed = 5): THREE.CanvasTexture {
  const size = 256
  const rnd = lottery(seed)
  const height = new Float32Array(size * size)
  for (let k = 0; k < 46; k++) {
    const x0 = rnd() * size, y0 = rnd() * size, a = rnd() * Math.PI, len = 20 + rnd() * 90, wide = 2 + rnd() * 7, amp = 0.4 + rnd()
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const dx = x - x0, dy = y - y0
      const along = dx * Math.cos(a) + dy * Math.sin(a)
      if (Math.abs(along) > len) continue
      const across = -dx * Math.sin(a) + dy * Math.cos(a)
      if (Math.abs(across) < wide * 3) height[y * size + x] += amp * Math.exp(-((across / wide) ** 2)) * (1 - Math.abs(along) / len)
    }
  }
  const t = canvasTexture(size, size, (g) => {
    const img = g.createImageData(size, size)
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const at = (i: number, j: number) => height[((j + size) % size) * size + ((i + size) % size)]
      const nx = (at(x - 1, y) - at(x + 1, y)) * 0.9
      const ny = (at(x, y + 1) - at(x, y - 1)) * 0.9
      const l = Math.hypot(nx, ny, 1)
      img.data.set([(nx / l) * 127 + 128, (ny / l) * 127 + 128, (1 / l) * 127 + 128, 255], (y * size + x) * 4)
    }
    g.putImageData(img, 0, 0)
  })
  t.colorSpace = THREE.NoColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}
