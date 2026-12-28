import * as THREE from 'three'
import '@fontsource/do-hyeon/400.css'
import '@fontsource/ibm-plex-sans-kr/latin-400.css'
import '@fontsource/ibm-plex-sans-kr/latin-600.css'
import './style.css'
import { Sound } from './audio'
import { CASH_KEYS, PRODUCTS } from './data'
import { Shift, type Action, type Prompt } from './game'
import { Player } from './player'
import { UI, type Screen } from './ui'
import { World } from './world'

const REACH = 2.5
const REPEAT_SECONDS = 0.16
const ui = new UI()

async function boot() {
  const canvas = document.getElementById('view') as HTMLCanvasElement
  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  } catch {
    ui.show('failed')
    return
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))

  // Signs are painted onto textures once, so the Korean glyphs must be ready first.
  const glyphs = PRODUCTS.map((p) => p.ko + p.name).join('') + '또와25밤새열려있어요오늘의행사라면끓여드세노래방치킨시약국합계어서코너창고Storeroom₩0123456789,+'
  await Promise.race([document.fonts.load('40px "Do Hyeon"', glyphs), new Promise((r) => setTimeout(r, 4000))]).catch(() => {})

  const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 60)
  const world = new World(camera)
  const player = new Player(camera, canvas)
  const sound = new Sound()
  const raycaster = new THREE.Raycaster()
  raycaster.far = REACH
  const centre = new THREE.Vector2()

  let shift = new Shift()
  let screen: Screen = 'title'
  let using = false
  let spent = false
  let progress = 0
  let targetKey = ''

  const go = (next: Screen) => {
    screen = next
    using = false
    progress = 0
    ui.show(next)
  }
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
  }
  const start = () => {
    shift = new Shift()
    world.reset()
    player.reset()
    sound.start()
    void player.capture()
    go('playing')
  }
  const pause = () => {
    if (screen !== 'playing') return
    player.release()
    sound.pause()
    go('pause')
  }
  const resume = () => {
    sound.start()
    void player.capture()
    go('playing')
  }
  const finish = (early: boolean) => {
    ui.summary(shift, early)
    go('summary')
    player.release()
  }

  player.onUnlock = pause
  addEventListener('resize', resize)
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
  document.getElementById('start')!.addEventListener('click', start)
  document.getElementById('again')!.addEventListener('click', start)
  document.getElementById('resume')!.addEventListener('click', resume)
  document.getElementById('quit')!.addEventListener('click', () => finish(true))
  document.getElementById('sensitivity')!.addEventListener('input', (e) => { player.sensitivity = +(e.target as HTMLInputElement).value })
  document.getElementById('volume')!.addEventListener('input', (e) => { sound.volume = +(e.target as HTMLInputElement).value })

  const press = () => { using = true; spent = false; progress = 0 }
  const release = () => { using = false; progress = 0 }
  canvas.addEventListener('mousedown', (e) => { if (screen === 'playing' && e.button === 0) press() })
  addEventListener('mouseup', release)
  addEventListener('keyup', (e) => { if (e.code === 'KeyE') release() })
  addEventListener('keydown', (e) => {
    if (screen !== 'playing') return
    if (e.code === 'KeyE' && !e.repeat) press()
    else if (e.code === 'Escape') pause()
    else if (e.code === 'Backspace') shift.clearChange()
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (!e.repeat) shift.giveChange() }
    else {
      const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code)
      if (!n) return
      shift.addChange(CASH_KEYS[+n[1] - 1])
    }
    e.preventDefault()
  })

  function aim(): { action: Action; prompt: Prompt } | null {
    raycaster.setFromCamera(centre, camera)
    let info: { action: Action; prompt: Prompt } | null = null
    for (const hit of raycaster.intersectObjects(world.activeTargets(), false)) {
      const action = hit.object.userData.action as Action
      const prompt = shift.describe(action)
      if (prompt && !prompt.disabled) return { action, prompt }
      if (prompt) info ??= { action, prompt }
    }
    return info
  }

  function interact(dt: number) {
    const at = aim()
    const key = at ? JSON.stringify(at.action) : ''
    if (key !== targetKey) { targetKey = key; progress = 0 }
    if (at && using && !at.prompt.disabled) {
      if (at.prompt.hold) {
        progress += dt / at.prompt.hold
        if (progress >= 1) { shift.perform(at.action); progress = 0; spent = true }
      } else if (at.prompt.repeat) {
        if (!spent || (progress += dt / REPEAT_SECONDS) >= 1) { shift.perform(at.action); progress = 0; spent = true }
      } else if (!spent) { shift.perform(at.action); spent = true }
    }
    ui.prompt(at?.prompt ?? null, at?.prompt.hold ? progress : 0)
  }

  const timer = new THREE.Timer()
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  renderer.setAnimationLoop((now) => {
    timer.update(now)
    const dt = Math.min(timer.getDelta(), 0.1)
    const t = timer.getElapsed()
    if (screen === 'playing') {
      player.update(dt)
      camera.updateMatrixWorld()
      interact(dt)
      shift.update(dt)
      for (const e of shift.events.splice(0)) e.t === 'sound' ? sound.play(e.name) : ui.toast(e.text, e.tone)
      ui.hud(shift, camera.position.distanceTo(new THREE.Vector3(3.6, 1.6, 1.6)) < 2.6)
      ui.speech(shift.customers, camera, (c) => world.headOf(c))
      if (shift.over) finish(false)
    } else if (screen === 'title') {
      const drift = calm.matches ? 0 : Math.sin(t * 0.12) * 0.5
      camera.position.set(-3.6 + drift, 1.9, 13.2)
      camera.lookAt(-3.4 + drift * 0.4, 1.9, 4)
    }
    world.sync(shift, screen === 'title' ? { x: 99, z: 99 } : camera.position, t, screen === 'pause' ? 0 : dt)
    renderer.render(world.scene, camera)
  })

  if (import.meta.env.DEV) Object.assign(window, { dev: { get shift() { return shift }, player, camera, renderer } })
  resize()
  go('title')
}

void boot()
