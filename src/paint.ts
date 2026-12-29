import * as THREE from 'three'

export const PALETTE = {
  persimmon: '#e8552b',
  deep: '#b93c17',
  cream: '#fff3dc',
  navy: '#141c2e',
  steel: '#c9ced3',
  white: '#f3f2ee',
}

const FONT = '"Do Hyeon", "Malgun Gothic", sans-serif'

export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void

export function canvasTexture(w: number, h: number, draw: Draw): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!, w, h)
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export interface TextOptions { max?: number; align?: CanvasTextAlign; stroke?: string; strokeWidth?: number; shadow?: string }

export function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, o: TextOptions = {}) {
  g.save()
  g.font = `${size}px ${FONT}`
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

/** Two sets of reflections: bright ceiling tubes for indoors, dark sky and signs for outdoors. */
export function environments(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer)
  const bake = (build: (add: (color: string, power: number, w: number, h: number, d: number, x: number, y: number, z: number) => void) => void, room: string, roomPower: number) => {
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
    return target.texture
  }
  const inside = bake((add) => {
    for (const x of [-4, -1.4, 1.4, 4]) add('#fffcf6', 10.5, 0.4, 0.05, 10, x, 2.6, 0)
    add('#fffdf8', 0.8, 12, 0.05, 12, 0, 2.95, 0)
    add('#a7a39c', 0.4, 12, 0.05, 12, 0, -2.9, 0)
    add(PALETTE.persimmon, 0.7, 11.8, 0.3, 0.05, 0, 1.9, -5.9)
  }, '#c9cacb', 0.36)
  const outside = bake((add) => {
    add('#131a2a', 1, 12, 0.05, 12, 0, 2.9, 0)
    add('#fff6e8', 3, 9, 1.8, 0.05, 0, -0.6, -5.8)
    add(PALETTE.persimmon, 2.6, 9, 0.6, 0.05, 0, 0.9, -5.8)
    add('#ffb35c', 6, 0.4, 0.4, 0.4, 4, 2, 3)
    add('#59c7a0', 1.6, 0.05, 1.2, 1, 5.8, 0, 3)
    add('#ff7f66', 1.6, 1.4, 0.5, 0.05, -3, 0.4, 5.8)
  }, '#1a2233', 0.9)
  pmrem.dispose()
  return { inside, outside }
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
