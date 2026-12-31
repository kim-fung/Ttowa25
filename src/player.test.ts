import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { Player } from './player'

/** Just enough of a browser to hand over the mouse, or refuse to. */
class Page extends EventTarget {
  pointerLockElement: unknown = null
  refuse = false
  asked = 0
  dom = Object.assign(new EventTarget(), {
    requestPointerLock: async () => {
      this.asked++
      if (this.refuse) throw new Error('Too soon after the last time')
      this.hold(this.dom)
    },
  })
  exitPointerLock = () => this.hold(null)
  hold(who: unknown) { this.pointerLockElement = who; this.dispatchEvent(new Event('pointerlockchange')) }
}

describe('looking around', () => {
  let page: Page
  let world: EventTarget
  let player: Player
  let now = 0
  const send = (type: string, detail = {}) => world.dispatchEvent(Object.assign(new Event(type), detail))
  const key = (code: string) => send('keydown', { code })
  const yaw = () => (player as unknown as { camera: THREE.Camera }).camera.rotation.y
  const settle = () => new Promise((done) => setTimeout(done, 0))
  const sweep = () => { const from = yaw(); send('mousemove', { movementX: 100, movementY: 0 }); return Math.abs(yaw() - from) }

  beforeEach(() => {
    page = new Page()
    world = new EventTarget()
    now = 0
    vi.stubGlobal('document', page)
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    vi.stubGlobal('addEventListener', world.addEventListener.bind(world))
    vi.stubGlobal('performance', { now: () => now })
    player = new Player(new THREE.PerspectiveCamera(), page.dom as unknown as HTMLElement)
    player.reset()
  })
  afterEach(() => vi.unstubAllGlobals())

  it('works with the mouse while walking', async () => {
    await player.capture()
    key('KeyW')
    player.update(0.1)
    expect(sweep()).toBeGreaterThan(0.1)
  })

  it('comes back when the browser first refuses the mouse, as soon as the player walks or clicks', async () => {
    for (const again of [() => key('KeyW'), () => page.dom.dispatchEvent(new Event('mousedown'))]) {
      page.refuse = true
      await player.capture()
      expect(sweep()).toBe(0)
      page.refuse = false
      now += 1300
      again()
      await settle()
      expect(player.locked).toBe(true)
      expect(sweep()).toBeGreaterThan(0.1)
      player.release()
    }
  })

  it('does not pester a browser that never allows it, or ask while the game is paused', async () => {
    page.refuse = true
    await player.capture()
    for (let i = 0; i < 30; i++) { now += 33; key('KeyW'); await settle() }
    expect(page.asked).toBeLessThan(6)
    // Dragging still works there
    page.dom.dispatchEvent(new Event('mousedown'))
    await settle()
    expect(sweep()).toBeGreaterThan(0.1)
    player.release()
    const { asked } = page
    now += 5000
    key('KeyW')
    await settle()
    expect(page.asked).toBe(asked)
  })

  it('gives the mouse straight back if it arrives after pausing', () => {
    player.release()
    page.hold(page.dom)
    expect(page.pointerLockElement).toBeNull()
    expect(player.locked).toBe(false)
  })

  it('works with the arrow keys, for touchpads that stop while a key is held', () => {
    const [from, { z, x }] = [yaw(), (player as unknown as { camera: THREE.Camera }).camera.position.clone()]
    key('ArrowRight')
    for (let i = 0; i < 30; i++) player.update(1 / 30)
    const at = (player as unknown as { camera: THREE.Camera }).camera.position
    expect(yaw()).toBeLessThan(from - 1)
    expect(Math.hypot(at.x - x, at.z - z)).toBeLessThan(0.001)
    key('KeyW')
    for (let i = 0; i < 10; i++) player.update(1 / 30)
    expect(Math.hypot(at.x - x, at.z - z)).toBeGreaterThan(0.3)
  })
})
