import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Rect } from './layout'
import { HANDHELD, usesBrand, type Draw } from './paint'

export interface Place { rx?: number; ry?: number; rz?: number; /** Brightness by local position, for soft contact shading. */ shade?: (x: number, y: number, z: number) => number }

/**
 * A box with softened edges from only 24 points. Each face keeps its own flat normals,
 * so the narrow strips between faces shade as if they were rounded.
 */
function softBox(w: number, h: number, d: number, r: number): THREE.BufferGeometry {
  const half = [w / 2, h / 2, d / 2]
  const position: number[] = []
  const normal: number[] = []
  const uv: number[] = []
  const index: number[] = []
  const signs = (i: number) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]
  for (let i = 0; i < 8; i++) for (let a = 0; a < 3; a++) {
    const s = signs(i)
    const p = half.map((n, k) => s[k] * (k === a ? n : n - r))
    position.push(...p)
    normal.push(...[0, 1, 2].map((k) => (k === a ? s[a] : 0)))
    const [u, v] = a === 0 ? [-s[0] * p[2] / d, p[1] / h] : a === 1 ? [p[0] / w, -s[1] * p[2] / d] : [s[2] * p[0] / w, p[1] / h]
    uv.push(u + 0.5, v + 0.5)
  }
  const at = (i: number) => new THREE.Vector3().fromArray(position, i * 3)
  const triangle = (a: number, b: number, c: number) => {
    const [pa, pb, pc] = [at(a), at(b), at(c)]
    const outward = pb.clone().sub(pa).cross(pc.clone().sub(pa)).dot(pa.add(pb).add(pc)) > 0
    index.push(a, ...(outward ? [b, c] : [c, b]))
  }
  const quad = (a: number, b: number, c: number, e: number) => { triangle(a, b, c); triangle(b, e, c) }
  for (let a = 0; a < 3; a++) {
    const [b, c] = [(a + 1) % 3, (a + 2) % 3]
    for (const side of [0, 1 << a]) quad(...([0, 1 << b, 1 << c, (1 << b) | (1 << c)].map((n) => (side | n) * 3 + a) as [number, number, number, number]))
    // The strip along axis c joins the faces of a and b
    for (const corner of [0, 1 << a, 1 << b, (1 << a) | (1 << b)]) quad(corner * 3 + a, corner * 3 + b, (corner | (1 << c)) * 3 + a, (corner | (1 << c)) * 3 + b)
  }
  for (let i = 0; i < 8; i++) triangle(i * 3, i * 3 + 1, i * 3 + 2)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  return geo
}

/** Colours the player can change. A Builder takes them by name, as in '@wall', and they can be changed after everything is merged. */
const dyes: Record<string, THREE.Color> = {}
const dyed: { name: string; at: THREE.BufferAttribute; from: number; shades: Float32Array }[] = []

export function dye(colours: Record<string, string>) {
  const changed = new Set<string>()
  for (const [name, hex] of Object.entries(colours)) {
    const c = new THREE.Color(hex)
    if (dyes[name]?.equals(c)) continue
    dyes[name] = c
    changed.add(name)
  }
  for (const { name, at, from, shades } of dyed) {
    if (!changed.has(name)) continue
    const { r, g, b } = dyes[name]
    shades.forEach((s, i) => at.setXYZ(from + i, r * s, g * s, b * s))
    at.needsUpdate = true
  }
}

/**
 * Collects static shapes and joins everything that shares a material into one mesh.
 * Colour lives in the vertices, so a whole room of plain surfaces costs a handful of draw calls.
 */
export class Builder {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>()
  private origin = new THREE.Matrix4()
  private dyed = new Map<THREE.BufferGeometry, { name: string; shades: Float32Array }>()

  /** Everything added inside `build` is placed relative to this point. */
  at(x: number, y: number, z: number, ry: number, build: () => void) {
    const before = this.origin.clone()
    this.origin.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z))
    build()
    this.origin = before
  }

  add(m: THREE.Material, color: string, source: THREE.BufferGeometry, x: number, y: number, z: number, o: Place = {}) {
    const geo = source.clone()
    const p = geo.attributes.position
    const name = color.startsWith('@') ? color.slice(1) : ''
    const c = name ? dyes[name] : new THREE.Color(color)
    const colors = new Float32Array(p.count * 3)
    const shades = new Float32Array(p.count)
    for (let i = 0; i < p.count; i++) {
      const s = (shades[i] = o.shade ? o.shade(p.getX(i), p.getY(i), p.getZ(i)) : 1)
      colors.set([c.r * s, c.g * s, c.b * s], i * 3)
    }
    if (name) this.dyed.set(geo, { name, shades })
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    if (!geo.index) geo.setIndex([...Array(p.count).keys()])
    geo.clearGroups()
    for (const name of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(name)) geo.deleteAttribute(name)
    geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)).setPosition(x, y, z).premultiply(this.origin))
    if (!this.parts.has(m)) this.parts.set(m, [])
    this.parts.get(m)!.push(geo)
  }

  box(m: THREE.Material, color: string, w: number, h: number, d: number, x: number, y: number, z: number, o?: Place) {
    this.add(m, color, new THREE.BoxGeometry(w, h, d), x, y, z, o)
  }

  /** Softened edges catch the light, which is most of what makes a surface look real. */
  round(m: THREE.Material, color: string, w: number, h: number, d: number, x: number, y: number, z: number, r = 0.012, o?: Place) {
    this.add(m, color, softBox(w, h, d, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), x, y, z, o)
  }

  block(m: THREE.Material, color: string, r: Rect, y0: number, y1: number, o?: Place) {
    this.box(m, color, r.x1 - r.x0, y1 - y0, r.z1 - r.z0, (r.x0 + r.x1) / 2, (y0 + y1) / 2, (r.z0 + r.z1) / 2, o)
  }

  tube(m: THREE.Material, color: string, top: number, bottom: number, h: number, x: number, y: number, z: number, o?: Place, segments = 18) {
    this.add(m, color, new THREE.CylinderGeometry(top, bottom, h, segments), x, y, z, o)
  }

  ball(m: THREE.Material, color: string, r: number, x: number, y: number, z: number, segments = 10) {
    this.add(m, color, new THREE.SphereGeometry(r, segments, Math.ceil(segments * 0.7)), x, y, z)
  }

  lathe(m: THREE.Material, color: string, points: number[][], x: number, y: number, z: number, segments = 20, o?: Place) {
    this.add(m, color, new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), segments), x, y, z, o)
  }

  /** A flat sheet whose texture repeats every `tile` metres. */
  sheet(m: THREE.Material, w: number, h: number, x: number, y: number, z: number, tile: number, o?: Place, color = '#ffffff') {
    const geo = new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / 3)), Math.max(1, Math.round(h / 3)))
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * h) / tile)
    this.add(m, color, geo, x, y, z, o)
  }

  flush(parent: THREE.Object3D, casts = false) {
    for (const [m, list] of this.parts) {
      const mesh = new THREE.Mesh(mergeGeometries(list), m)
      mesh.matrixAutoUpdate = false
      mesh.receiveShadow = true
      mesh.castShadow = casts
      parent.add(mesh)
      let from = 0
      for (const g of list) {
        const d = this.dyed.get(g)
        if (d) dyed.push({ ...d, at: mesh.geometry.attributes.color as THREE.BufferAttribute, from })
        from += g.attributes.position.count
        g.dispose()
      }
    }
    this.parts.clear()
    this.dyed.clear()
  }
}

/** Packs many painted signs into one texture so they can be drawn together. */
export class SignSheet {
  readonly texture: THREE.CanvasTexture
  private g: CanvasRenderingContext2D
  private x = 0
  private y = 0
  private row = 0
  private size: number
  private branded: (() => void)[] = []

  constructor(size = 2048) {
    this.size = size
    const canvas = document.createElement('canvas')
    const share = HANDHELD ? 0.5 : 1
    canvas.width = canvas.height = size * share
    this.g = canvas.getContext('2d')!
    this.g.scale(share, share)
    this.texture = new THREE.CanvasTexture(canvas)
    this.texture.colorSpace = THREE.SRGBColorSpace
    this.texture.anisotropy = 8
  }

  /** Paints a sign and returns a plane that shows just that part of the sheet. */
  sign(w: number, h: number, px: number, draw: Draw): THREE.PlaneGeometry {
    const [pw, ph] = [Math.round(px), Math.round((px * h) / w)]
    if (this.x + pw > this.size) { this.x = 0; this.y += this.row + 4; this.row = 0 }
    if (this.y + ph > this.size) throw new Error('Sign sheet is full')
    const [g, x, y] = [this.g, this.x, this.y]
    const paint = () => {
      g.save()
      g.beginPath()
      g.rect(x, y, pw, ph)
      g.clip()
      g.translate(x, y)
      draw(g, pw, ph)
      g.restore()
    }
    if (usesBrand(paint)) this.branded.push(paint)
    const geo = new THREE.PlaneGeometry(w, h)
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (this.x + 1 + uv.getX(i) * (pw - 2)) / this.size, 1 - (this.y + 1 + (1 - uv.getY(i)) * (ph - 2)) / this.size)
    this.x += pw + 4
    this.row = Math.max(this.row, ph)
    this.texture.needsUpdate = true
    return geo
  }

  /** Paints every sign in the store's own colours again. */
  repaint() {
    for (const paint of this.branded) paint()
    this.texture.needsUpdate = true
  }
}

/** Years of use: grime low down, faint blotches, scuffed kick plates and an uneven shine. */
export function wear(m: THREE.MeshStandardMaterial, noise: THREE.Texture, amount: number) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.wearMap = { value: noise }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorn; varying vec3 vFacing; varying float vHigh;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWorn = position; vFacing = abs( normal ); vHigh = ( modelMatrix * vec4( position, 1.0 ) ).y;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorn; varying vec3 vFacing; varying float vHigh; uniform sampler2D wearMap;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 wornAt = vFacing.y > 0.7 ? vWorn.xz : vFacing.x > 0.7 ? vWorn.zy : vWorn.xy;
        vec3 broad = texture2D( wearMap, wornAt * 0.19 ).rgb;
        vec3 fine = texture2D( wearMap, wornAt * vec2( 0.9, 1.7 ) ).rgb;
        float low = exp( - max( vHigh, 0.0 ) * 5.0 );
        float grime = smoothstep( 0.45, 0.85, broad.r ) * 0.10 + smoothstep( 0.55, 0.9, fine.g ) * 0.05 + low * ( 0.06 + 0.2 * fine.g ) + fine.b * ( 0.05 + 0.4 * low );
        diffuseColor.rgb *= 1.0 - grime * ${amount.toFixed(2)} * vec3( 0.82, 1.0, 1.3 );`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp( roughnessFactor + ( broad.g - 0.45 ) * 0.34 * ${amount.toFixed(2)}, 0.04, 1.0 );`)
  }
  m.customProgramCacheKey = () => `wear${amount}`
}

/** The shop's ceiling light has no walls to stop it, so anything outdoors has to ignore it. */
export function ignoreShopLight(...materials: THREE.Material[]) { relight('night', '( NUM_DIR_LIGHTS > 0 )', '0', materials) }

/** Indoors the lamps out front only need to brighten things. Working out their highlights is slow and hardly shows. */
export function softenLamps(...materials: THREE.Material[]) {
  relight('indoors', 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
    'if ( directLight.visible ) reflectedLight.directDiffuse += saturate( dot( geometryNormal, directLight.direction ) ) * directLight.color * BRDF_Lambert( material.diffuseContribution );', materials)
}

/** Swaps the first match in three's lighting code. Point lamps come first there. */
function relight(name: string, from: string, to: string, materials: THREE.Material[]) {
  const chunk = THREE.ShaderChunk.lights_fragment_begin.replace(from, to)
  for (const m of materials) {
    const [before, key] = [m.onBeforeCompile, m.customProgramCacheKey()]
    m.onBeforeCompile = (shader, renderer) => {
      before.call(m, shader, renderer)
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', chunk)
    }
    m.customProgramCacheKey = () => `${name}${key}`
  }
}

/**
 * Bends reflections to fit a room, so a floor mirrors the shelf actually standing on it.
 * The map itself is captured once from the finished scene.
 */
export function boxReflections(m: THREE.MeshStandardMaterial, min: THREE.Vector3, max: THREE.Vector3, from: THREE.Vector3, glass = false) {
  m.onBeforeCompile = (shader) => {
    const v = (p: THREE.Vector3) => `vec3(${p.toArray().map((n) => n.toFixed(3)).join(',')})`
    const line = 'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );'
    const chunk = THREE.ShaderChunk.envmap_physical_pars_fragment
    if (!chunk.includes(line)) return
    shader.fragmentShader = shader.fragmentShader.replace('#include <envmap_physical_pars_fragment>', chunk.replace(line, `${line}
      vec3 at = cameraPosition + ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz;
      vec3 far = max( ( ${v(max)} - at ) / reflectVec, ( ${v(min)} - at ) / reflectVec );
      reflectVec = normalize( at + reflectVec * max( min( min( far.x, far.y ), far.z ), 0.0 ) - ${v(from)} );`))
    // Lamps would show up in glass as floating dots, so it only takes the photographed reflection.
    if (glass) shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular = vec3( 0.0 );')
  }
  m.customProgramCacheKey = () => `box${glass}${min.toArray()}${max.toArray()}${from.toArray()}`
}
