import * as THREE from 'three'
import '@fontsource/do-hyeon/400.css'
import '@fontsource/ibm-plex-sans-kr/400.css'
import '@fontsource/ibm-plex-sans-kr/600.css'
import './style.css'
import { Sound } from './audio'
import { CASH_KEYS } from './data'
import { Shift, type Action, type Prompt } from './game'
import { Player } from './player'
import { afterShift, buy, loadSave, newSave, storeSave } from './save'
import { UI, type Screen } from './ui'
import { World } from './world'

const REACH = 2.5
const REPEAT_SECONDS = 0.16
const TILL = new THREE.Vector3(3.6, 1.6, 1.6)
const ui = new UI()

declare const __GLYPHS__: string

async function boot() {
  const canvas = document.getElementById('view') as HTMLCanvasElement
  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  } catch {
    ui.fail('graphics')
    return
  }
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1

  // Signs and packs are painted once, so every Korean glyph they use has to be ready first.
  await Promise.race([document.fonts.load('40px "Do Hyeon"', __GLYPHS__), new Promise((r) => setTimeout(r, 6000))]).catch(() => {})

  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 120)
  const world = new World(renderer, camera, calm.matches)
  try {
    await world.load((done, total) => ui.progress(done, total))
  } catch {
    ui.fail('files')
    return
  }
  const player = new Player(camera, canvas)
  const sound = new Sound()
  const raycaster = new THREE.Raycaster()
  raycaster.far = REACH
  const centre = new THREE.Vector2()

  let save = loadSave()
  let shift = new Shift({ night: save.night, cat: save.cat })
  let screen: Screen = 'loading'
  let using = false
  let spent = false
  let progress = 0
  let targetKey = ''
  let stride = 0

  /* Picture quality. Automatic mode trades sharpness for a steady frame rate. */
  let scale = Math.min(devicePixelRatio, 1.75)
  let frames = 0
  let elapsed = 0
  const resize = () => {
    renderer.setPixelRatio(scale)
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
  }
  const watchSpeed = (dt: number) => {
    if (ui.settings.quality !== 'auto') return
    frames++
    if ((elapsed += dt) < 1.5) return
    const fps = frames / elapsed
    frames = elapsed = 0
    const next = fps < 45 ? Math.max(0.6, scale * 0.85) : fps > 57 ? Math.min(devicePixelRatio, 1.75, scale * 1.08) : scale
    if (Math.abs(next - scale) > 0.02) { scale = next; resize() }
  }
  const apply = () => {
    const { quality, sensitivity, volume, music } = ui.settings
    scale = quality === 'low' ? 0.7 : Math.min(devicePixelRatio, quality === 'high' ? 2 : 1.75)
    player.sensitivity = sensitivity
    sound.volume = volume
    sound.musicVolume = music
    resize()
  }
  ui.onSettings = apply

  const go = (next: Screen) => {
    screen = next
    using = false
    progress = 0
    ui.show(next)
  }
  const start = () => {
    shift = new Shift({ night: save.night, upgrades: save.upgrades, scenes: save.scenes, cat: save.cat, tutorial: save.night === 1 })
    world.reset()
    player.reset()
    sound.start()
    void player.capture()
    ui.intro(shift)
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
    const record = !early && save.best > 0 && shift.profit > save.best
    if (!early) { save = afterShift(save, shift); storeSave(save) }
    ui.summary(shift, early, save, record)
    go('summary')
    player.release()
    sound.pause()
  }

  player.onUnlock = pause
  addEventListener('resize', resize)
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
  document.getElementById('start')!.addEventListener('click', start)
  document.getElementById('again')!.addEventListener('click', start)
  document.getElementById('resume')!.addEventListener('click', resume)
  document.getElementById('quit')!.addEventListener('click', () => finish(true))
  document.getElementById('restart')!.addEventListener('click', (e) => {
    if ((e.currentTarget as HTMLElement).dataset.sure !== 'yes') { ui.askRestart(true); return }
    save = newSave()
    storeSave(save)
    ui.title(save)
    document.getElementById('start')!.focus()
  })
  ui.onBuy = (id) => {
    save = buy(save, id)
    storeSave(save)
    ui.shop(save)
    document.getElementById('again')!.focus()
  }

  const press = () => {
    if (shift.talk) { shift.advanceTalk(); spent = true; return }
    using = true
    spent = false
    progress = 0
  }
  const release = () => { using = false; progress = 0 }
  canvas.addEventListener('mousedown', (e) => { if (screen === 'playing' && e.button === 0) press() })
  addEventListener('mouseup', release)
  addEventListener('keyup', (e) => { if (e.code === 'KeyE') release() })
  addEventListener('keydown', (e) => {
    if (screen !== 'playing') return
    if (e.code === 'KeyE' && !e.repeat) press()
    else if (e.code === 'Escape') pause()
    else if (e.code === 'KeyT') shift.skipTutorial()
    else if (e.code === 'Backspace') shift.clearChange()
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (!e.repeat) shift.giveChange() }
    else {
      const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code)
      if (!n) return
      const i = +n[1] - 1
      if (e.repeat && (shift.idCheck || shift.talk)) return
      if (shift.idCheck) { if (i < 2) shift.answerId(i === 0) }
      else if (shift.talk) { if (i < 2) shift.advanceTalk(i as 0 | 1) }
      else shift.addChange(CASH_KEYS[i])
    }
    e.preventDefault()
  })

  function aim(): { action: Action; prompt: Prompt } | null {
    raycaster.setFromCamera(centre, camera)
    let info: { action: Action; prompt: Prompt } | null = null
    for (const hit of raycaster.intersectObjects(world.activeTargets(), true)) {
      const action = hit.object.userData.action as Action | undefined
      const prompt = action && shift.describe(action)
      if (prompt && !prompt.disabled) return { action, prompt }
      if (prompt) info ??= { action, prompt }
    }
    return info
  }

  function interact(dt: number) {
    const at = shift.talk ? null : aim()
    const key = at ? JSON.stringify(at.action) : ''
    if (key !== targetKey) { targetKey = key; progress = 0 }
    if (at && using && !at.prompt.disabled) {
      if (at.prompt.hold) {
        progress += dt / at.prompt.hold
        if (progress >= 1) { shift.perform(at.action); progress = 0; spent = true; using = false }
      } else if (at.prompt.repeat) {
        if (!spent || (progress += dt / REPEAT_SECONDS) >= 1) { shift.perform(at.action); progress = 0; spent = true }
      } else if (!spent) { shift.perform(at.action); spent = true }
    }
    ui.prompt(at?.prompt ?? null, at?.prompt.hold ? progress : 0)
  }

  const timer = new THREE.Timer()
  renderer.setAnimationLoop((now) => {
    timer.update(now)
    const real = timer.getDelta()
    const dt = Math.min(real, 0.1)
    const t = timer.getElapsed()
    if (screen === 'playing') {
      watchSpeed(real)
      const friend = shift.find(shift.talk?.id)
      if (friend) player.face(world.headOf(friend).setY(1.3), dt)
      else player.update(dt)
      camera.updateMatrixWorld()
      if (Math.floor(player.walked / 0.72) !== stride) { stride = Math.floor(player.walked / 0.72); sound.play('step') }
      interact(dt)
      shift.update(dt)
      for (const e of shift.events.splice(0)) e.t === 'sound' ? sound.play(e.name) : ui.toast(e.text, e.tone)
      sound.ambience({ rain: shift.plan.rain, z: camera.position.z, power: shift.power, music: shift.upgrades.has('speaker') })
      ui.hud(shift, camera.position.distanceTo(TILL) < 2.6)
      ui.speech(shift.customers, shift.talk?.id ?? null, camera, (c) => world.headOf(c))
      if (shift.over) finish(false)
    } else if (screen === 'title' || screen === 'loading') {
      const drift = calm.matches ? 0 : Math.sin(t * 0.12) * 0.5
      camera.position.set(-4.4 + drift, 1.75, 13.4)
      camera.lookAt(-3.4 + drift * 0.4, 2.35, 4)
    }
    world.sync(shift, screen === 'title' ? { x: 99, z: 99 } : camera.position, t, screen === 'pause' || screen === 'summary' ? 0 : dt)
    renderer.render(world.scene, camera)
  })

  if (import.meta.env.DEV) Object.assign(window, { dev: { get shift() { return shift }, set shift(s) { shift = s }, get save() { return save }, player, camera, renderer, world } })
  apply()
  ui.title(save)
  go('title')
}

void boot()
