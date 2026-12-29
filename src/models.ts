import * as THREE from 'three'
import type { Product } from './data'

export const PALETTE = {
  persimmon: '#e8552b',
  cream: '#fff3dc',
  navy: '#141c2e',
  steel: '#c9ced3',
  white: '#f4f2ec',
}

const FONT = '"Do Hyeon", "Malgun Gothic", sans-serif'

export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

export function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, maxWidth?: number, align: CanvasTextAlign = 'center') {
  g.font = `${size}px ${FONT}`
  g.fillStyle = color
  g.textAlign = align
  g.textBaseline = 'middle'
  g.fillText(s, x, y, maxWidth)
}

/** Lathes space their texture by point index. Spacing it by height keeps labels undistorted. */
function labelByHeight(geometry: THREE.BufferGeometry, height: number) {
  const { position, uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) uv.setY(i, position.getY(i) / height)
}

export interface ProductModel { geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[]; height: number }

function label(p: Product, w: number, h: number): THREE.CanvasTexture {
  return canvasTexture(w, h, (g) => {
    g.fillStyle = p.color
    g.fillRect(0, 0, w, h)
    g.fillStyle = p.accent
    if (p.shape === 'bag') {
      g.beginPath()
      g.arc(w / 2, h * 0.68, w * 0.33, 0, Math.PI * 2)
      g.fill()
      g.fillRect(0, 0, w, h * 0.05)
      g.fillRect(0, h * 0.95, w, h * 0.05)
      text(g, p.ko, w / 2, h * 0.17, w * 0.27, p.accent, w * 0.86)
      text(g, p.name, w / 2, h * 0.32, w * 0.15, p.accent, w * 0.86)
      g.strokeStyle = p.color
      g.lineWidth = w * 0.045
      for (let i = -1; i <= 1; i++) {
        g.beginPath()
        g.arc(w / 2 + i * w * 0.15, h * 0.68, w * 0.12, Math.PI, Math.PI * 1.9)
        g.stroke()
      }
    } else if (p.shape === 'box') {
      g.fillRect(0, h * 0.62, w, h * 0.38)
      text(g, p.ko, w / 2, h * 0.33, h * 0.4, p.accent, w * 0.88)
      text(g, p.name, w / 2, h * 0.82, h * 0.28, p.color, w * 0.88)
    } else {
      g.fillRect(0, h * 0.34, w, h * 0.34)
      text(g, p.ko, w / 2, h * 0.45, h * 0.19, p.color, w * 0.22)
      text(g, p.name, w / 2, h * 0.6, h * 0.12, p.color, w * 0.22)
    }
  })
}

export function productModel(p: Product): ProductModel {
  const plain = new THREE.MeshLambertMaterial({ color: p.color })
  switch (p.shape) {
    case 'triangle': {
      const s = 0.2
      const shape = new THREE.Shape([new THREE.Vector2(-s / 2, 0), new THREE.Vector2(s / 2, 0), new THREE.Vector2(0, s * 0.9)])
      const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 })
      geometry.translate(0, 0.012, -0.04)
      const pos = geometry.attributes.position
      const uv = geometry.attributes.uv
      for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 0.24 + 0.5, pos.getY(i) / 0.22)
      const map = canvasTexture(128, 128, (g) => {
        g.fillStyle = p.color
        g.fillRect(0, 0, 128, 128)
        g.fillStyle = p.accent
        g.fillRect(36, 74, 56, 54)
        g.fillStyle = PALETTE.persimmon
        g.fillRect(0, 60, 128, 12)
      })
      return { geometry, material: new THREE.MeshLambertMaterial({ map }), height: 0.2 }
    }
    case 'can':
    case 'bottle': {
      const h = p.shape === 'can' ? 0.17 : 0.27
      const r = p.shape === 'can' ? 0.042 : 0.045
      const geometry = p.shape === 'can'
        ? new THREE.CylinderGeometry(r, r, h, 14)
        : new THREE.LatheGeometry([[0, 0], [r, 0], [r, 0.18], [0.022, 0.23], [0.022, 0.27], [0, 0.27]].map(([x, y]) => new THREE.Vector2(x, y)), 14)
      if (p.shape === 'can') geometry.translate(0, h / 2, 0)
      else labelByHeight(geometry, h)
      geometry.rotateY(Math.PI)
      const side = new THREE.MeshLambertMaterial({ map: label(p, 512, 256) })
      const cap = new THREE.MeshLambertMaterial({ color: PALETTE.steel })
      return { geometry, material: p.shape === 'can' ? [side, cap, cap] : side, height: h }
    }
    case 'milk': {
      const pts = [[0, 0], [0.036, 0], [0.055, 0.03], [0.058, 0.07], [0.055, 0.105], [0.038, 0.135], [0.038, 0.15], [0, 0.15]]
      const geometry = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 16)
      labelByHeight(geometry, 0.15)
      geometry.rotateY(Math.PI)
      return { geometry, material: new THREE.MeshLambertMaterial({ map: label(p, 512, 256) }), height: 0.15 }
    }
    case 'bag': {
      const geometry = new THREE.BoxGeometry(0.2, 0.25, 0.09, 2, 4, 1)
      const pos = geometry.attributes.position
      for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) * (1 - (Math.abs(pos.getY(i)) / 0.125) ** 2 * 0.8))
      geometry.translate(0, 0.125, 0)
      geometry.computeVertexNormals()
      const face = new THREE.MeshLambertMaterial({ map: label(p, 256, 320) })
      return { geometry, material: [plain, plain, plain, plain, face, face], height: 0.25 }
    }
    case 'box': {
      const wide = p.id === 'dosirak'
      const [w, h, d] = wide ? [0.3, 0.09, 0.2] : [0.24, 0.16, 0.12]
      const geometry = new THREE.BoxGeometry(w, h, d)
      geometry.translate(0, h / 2, 0)
      const face = new THREE.MeshLambertMaterial({ map: label(p, 256, wide ? 80 : 170) })
      const top = new THREE.MeshLambertMaterial({ map: label(p, 256, 160) })
      return { geometry, material: [plain, plain, top, plain, face, face], height: h }
    }
  }
}

export interface Person {
  group: THREE.Group
  hit: THREE.Mesh
  pose(moving: boolean, sitting: boolean, t: number): void
}

const SKIN = ['#f1c9a5', '#e8b98f', '#dba57c']
const HAIR = ['#1c1715', '#2b1f1a', '#3a2a22']

const personGeo = {
  torso: new THREE.CapsuleGeometry(0.2, 0.36, 4, 12),
  head: new THREE.SphereGeometry(0.15, 18, 14),
  hair: new THREE.SphereGeometry(0.163, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
  limb: new THREE.CapsuleGeometry(0.065, 0.42, 3, 8),
  leg: new THREE.CapsuleGeometry(0.085, 0.5, 3, 8),
  eye: new THREE.SphereGeometry(0.016, 8, 6),
  shadow: new THREE.CircleGeometry(0.34, 20),
  hit: new THREE.BoxGeometry(0.6, 1.75, 0.6),
}
const shadowMat = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22, depthWrite: false })
const eyeMat = new THREE.MeshBasicMaterial({ color: '#201a18' })

export function makePerson(kind: 'student' | 'taxi' | 'office', look: number): Person {
  const group = new THREE.Group()
  const body = new THREE.Group()
  group.add(body)
  const mat = (color: string) => new THREE.MeshLambertMaterial({ color })
  const tops = { student: ['#55708f', '#8b9a6b', '#c98a3c'], taxi: ['#d9b33c', '#4f6f5c', '#7a5a43'], office: ['#e9e6de', '#cdd9e6', '#ead9d2'] }[kind]
  const top = mat(tops[look % 3])
  const trousers = mat({ student: '#2e3542', taxi: '#4a4238', office: '#23262e' }[kind])
  const skin = mat(SKIN[look % SKIN.length])
  const hair = mat(HAIR[(look >> 2) % HAIR.length])

  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = body) => {
    const mesh = new THREE.Mesh(geo, m)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  const box = (w: number, h: number, d: number, color: string, x: number, y: number, z: number) => add(new THREE.BoxGeometry(w, h, d), mat(color), x, y, z)
  const joint = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, drop: number) => {
    const pivot = new THREE.Group()
    pivot.position.set(x, y, 0)
    body.add(pivot)
    add(geo, m, 0, -drop, 0, pivot)
    return pivot
  }

  add(personGeo.torso, top, 0, 1.06, 0)
  add(personGeo.head, skin, 0, 1.53, 0)
  const h = add(personGeo.hair, hair, 0, 1.55, -0.012)
  h.rotation.x = -0.25
  add(personGeo.eye, eyeMat, -0.055, 1.54, 0.143)
  add(personGeo.eye, eyeMat, 0.055, 1.54, 0.143)
  const legs = [joint(personGeo.leg, trousers, -0.1, 0.76, 0.36), joint(personGeo.leg, trousers, 0.1, 0.76, 0.36)]
  const arms = [joint(personGeo.limb, top, -0.25, 1.28, 0.24), joint(personGeo.limb, top, 0.25, 1.28, 0.24)]

  if (kind === 'student') {
    box(0.32, 0.42, 0.16, ['#3d4d3a', '#7b3b34', '#33415c'][look % 3], 0, 1.1, -0.25)
    if (look % 2) add(new THREE.TorusGeometry(0.075, 0.008, 6, 16), eyeMat, 0, 1.54, 0.15).scale.set(1.5, 0.6, 1)
  } else if (kind === 'taxi') {
    const cap = add(new THREE.CylinderGeometry(0.165, 0.17, 0.09, 18), mat('#2c3a4a'), 0, 1.65, 0)
    cap.rotation.x = -0.06
    box(0.24, 0.02, 0.14, '#1f2a36', 0, 1.62, 0.18)
    box(0.41, 0.3, 0.3, '#3b4654', 0, 1.08, 0)
  } else {
    box(0.055, 0.34, 0.02, ['#9b2f2a', '#2f5d74', '#7a6a2f'][look % 3], 0.02, 1.12, 0.205).rotation.z = 0.12
    if (look % 2) add(new THREE.SphereGeometry(0.1, 12, 10), hair, 0, 1.52, -0.14)
  }

  const shadow = add(personGeo.shadow, shadowMat, 0, 0.012, 0, group)
  shadow.rotation.x = -Math.PI / 2
  const hit = add(personGeo.hit, shadowMat, 0, 0.9, 0, group)
  hit.visible = false
  group.scale.setScalar(0.96 + (look % 7) * 0.013)

  return {
    group,
    hit,
    pose(moving, sitting, t) {
      const swing = moving ? Math.sin(t * 8 + look) * 0.55 : 0
      legs[0].rotation.x = sitting ? -1.45 : swing
      legs[1].rotation.x = sitting ? -1.45 : -swing
      const eat = sitting ? -1.1 + Math.sin(t * 2.4 + look) * 0.22 : 0
      arms[0].rotation.x = sitting ? -0.8 : -swing * 0.8
      arms[1].rotation.x = sitting ? eat : swing * 0.8
      body.position.y = sitting ? -0.08 : Math.abs(swing) * 0.04
    },
  }
}
