import * as THREE from 'three'
import '@fontsource/do-hyeon/400.css'
import '@fontsource/ibm-plex-sans-kr/400.css'
import '@fontsource/ibm-plex-sans-kr/600.css'
import '@fontsource/nanum-pen-script/400.css'
import './style.css'
import { SNOW_SONG, Sound } from './audio'
import { CASH_KEYS } from './data'
import { Shift, type Action, type Prompt } from './game'
import { HANDHELD } from './paint'
import { Pace, ladder, type Step } from './pace'
import { Player } from './player'
import { afterShift, arrange, buy, loadSave, newSave, owns, perks, rename, storeSave, wear, type Trying } from './save'
import type { Part } from './looks'
import type { KeepsakeId } from './extras'
import { postcard, send } from './postcard'
import { Touch, type Point } from './touch'
import { UI, type Screen, type StyleTab } from './ui'
import { CAT_HOME } from './decor'
import { World } from './world'

const REACH = 2.5
const REPEAT_SECONDS = 0.16
/** Screens of 120 Hz and up skip frames evenly, landing between 60 and 90 a second. Slower ones show every frame. */
const FRAME_GAP = 9
const TILL = new THREE.Vector3(3.6, 1.6, 1.6)
const PACE_KEY = 'ttowa25.pace'
const readPace = () => { try { const n = localStorage.getItem(PACE_KEY); return n === null ? null : Number(n) } catch { return null } }
const ui = new UI()

declare const __GLYPHS__: string

async function boot() {
  void ui.loaded(0.05)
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
  const fonts = ['Do Hyeon', 'Nanum Pen Script'].map((f) => document.fonts.load(`40px "${f}"`, __GLYPHS__))
  await Promise.race([Promise.all(fonts), new Promise((r) => setTimeout(r, 6000))]).catch(() => {})
  await ui.loaded(0.2)

  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 120)
  let save = loadSave()
  const world = new World(renderer, camera, calm.matches, save.look)
  await ui.loaded(0.3)
  try {
    await world.load((share) => ui.loaded(0.3 + share * 0.45))
  } catch (e) {
    console.error(e)
    ui.fail('files')
    return
  }
  const player = new Player(camera, canvas)
  const sound = new Sound()
  const raycaster = new THREE.Raycaster()
  raycaster.far = REACH
  const centre = new THREE.Vector2()
  /** What a finger is resting on. Everyone else aims with the middle of the screen. */
  let finger: { at: THREE.Vector2; until: number } | null = null

  let shift = new Shift(perks(save))
  let screen: Screen = 'loading'
  let using = false
  let spent = false
  let progress = 0
  let targetKey = ''
  let stride = 0

  /* Picture quality. Automatic trades sharpness, then shadows, for smooth movement, and remembers what suited this device. */
  const steps = ladder(Math.min(devicePixelRatio, HANDHELD ? 1.5 : 1.75))
  const usual = HANDHELD ? Math.max(0, steps.findIndex((s) => s.sharp <= 1.2)) : 0
  let pace = new Pace(steps, readPace() ?? usual)
  let scale = pace.step.sharp
  /** The settings that never move. Only Low goes without shadows. */
  const SHARPNESS = { low: 0.7, medium: Math.min(devicePixelRatio * 0.85, 1.25), high: Math.min(devicePixelRatio, 2) }
  let picture = ''
  /** Frames still to draw behind a menu, where nothing moves. */
  let stale = 0
  /** Upright phones get a taller view, so the store stays as wide as it is on a desk. */
  const fitView = () => {
    camera.aspect = innerWidth / innerHeight
    const across = Math.tan(THREE.MathUtils.degToRad(29)) / camera.aspect
    camera.fov = Math.min(96, Math.max(68, THREE.MathUtils.radToDeg(2 * Math.atan(across))))
    camera.updateProjectionMatrix()
  }
  const resize = () => {
    renderer.setDrawingBufferSize(innerWidth, innerHeight, scale)
    fitView()
    if (screen === 'style') pose()
    stale = 2
  }
  const show = (step: Step) => {
    scale = step.sharp
    world.setDetail(step.shadows)
    resize()
  }
  const watchSpeed = (dt: number) => {
    if (ui.settings.quality !== 'auto') return
    if (!pace.frame(dt)) return
    try { localStorage.setItem(PACE_KEY, String(pace.level)) } catch { /* Worked out again next time. */ }
    show(pace.step)
  }
  const apply = () => {
    const { quality, sensitivity, volume, music } = ui.settings
    if (quality !== picture) {
      // Choosing Automatic again gives it a fresh start
      if (picture && quality === 'auto') pace = new Pace(steps, usual)
      picture = quality
      show(quality === 'auto' ? pace.step : { sharp: SHARPNESS[quality], shadows: quality !== 'low' })
    }
    player.sensitivity = sensitivity
    sound.volume = volume
    sound.musicVolume = music
  }
  ui.onSettings = apply

  const go = (next: Screen) => {
    screen = next
    using = false
    progress = 0
    stale = 2
    ui.show(next)
  }
  /** Starts sound and takes over the mouse. Phones go full screen where they can. */
  const enter = () => {
    sound.start()
    if (ui.touch) {
      player.dragMode = false
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {})
    } else void player.capture()
  }
  const start = () => {
    shift = new Shift({ ...perks(save), tutorial: save.night === 1 })
    world.reset()
    world.dress(save.shown, shift, save.keepsakes)
    player.reset()
    // Upright phones see less to the sides, so stand right in front of the goods
    if (camera.aspect < 0.8) camera.position.z = 1.2
    enter()
    ui.intro(shift)
    go('playing')
  }
  const pause = () => {
    if (screen !== 'playing') return
    letGo()
    ui.request(shift)
    go('pause')
  }
  const letGo = () => {
    finger = null
    player.release()
    touch.reset()
    sound.pause()
  }
  const resume = () => {
    enter()
    go('playing')
  }
  let from: Screen = 'title'
  let added: KeepsakeId[] = []
  let dawnEnds = 0
  let woke = 0
  const openBook = () => {
    if (screen === 'book') return
    from = screen
    if (screen === 'playing') { sound.play('page'); letGo() }
    if (from !== 'title') shift.learn('book')
    ui.book(screen === 'playing' || screen === 'pause' ? shift.tasted : new Set(save.tasted))
    go('book')
  }
  const closeBook = () => { if (from === 'playing') resume(); else go(from) }

  /* Making it yours. Whatever is owned is kept at once, and the rest is only tried on until it is paid for. */
  let trying: Trying = {}
  let tab: StyleTab = 'store'
  let outside = false
  let before = { look: '', position: camera.position.clone(), turn: camera.quaternion.clone() }
  const VIEWS = { store: [2.95, 1.95, 3.45, -3.6, 0.55, -0.2], front: [0.4, 1.7, 14, 0.4, 2.3, 4], cat: [CAT_HOME.x - 0.22, 1.16, 3.42, CAT_HOME.x, 1.0, CAT_HOME.z] }
  const roomLook = () => [save.look.colours, save.look.wall, save.look.floor].join()
  /** Stands somewhere with a good view, in whatever part of the screen the panel leaves free. */
  const pose = () => {
    const view = tab === 'store' && outside ? 'front' : tab
    const [x, y, z, tx, ty, tz] = VIEWS[view]
    world.showing = view
    camera.position.set(x, y, z)
    camera.lookAt(tx, ty, tz)
    const { width, height } = document.getElementById('style')!.getBoundingClientRect()
    const below = width > innerWidth * 0.9
    camera.setViewOffset(innerWidth, innerHeight, below ? 0 : width / 2, below ? height / 2 : 0, innerWidth, innerHeight)
  }
  const hasCat = () => save.cat || shift.cat === 'friend'
  const dressUp = () => {
    world.style({ ...save.look, ...trying })
    ui.style({ save, trying, tab, cat: hasCat(), outside })
  }
  const openStyle = () => {
    from = screen
    before = { look: roomLook(), position: camera.position.clone(), turn: camera.quaternion.clone() }
    trying = {}
    tab = hasCat() && !save.look.cat && save.night > 2 ? 'cat' : 'store'
    outside = false
    dressUp()
    go('style')
    pose()
  }
  const closeStyle = () => {
    trying = {}
    world.style(save.look)
    world.showing = null
    camera.clearViewOffset()
    camera.position.copy(before.position)
    camera.quaternion.copy(before.turn)
    // Shiny things still mirror the old colours until they are photographed again
    if (before.look !== roomLook()) world.restore()
    if (from === 'title') ui.title(save)
    if (from === 'summary') ui.shop(save)
    go(from)
    document.getElementById(`${from}-style`)?.focus({ preventScroll: true })
  }
  ui.onStyle = ({ tab: next, pick, buy: pay, outside: turn }) => {
    const active = document.activeElement as HTMLElement | null
    const { part, pick: id, set, tab: tabbed } = active?.dataset ?? {}
    if (next && next !== tab) { tab = next; trying = {}; document.getElementById('style-options')!.scrollTop = 0 }
    if (turn) outside = !outside
    if (pick) {
      trying = { ...trying, ...pick }
      // A matching set stays together until all of it is yours
      const parts = Object.keys(pick) as Part[]
      const mine = parts.every((p) => owns(save, p, trying[p]!)) ? parts : []
      if (mine.length) save = wear(save, Object.fromEntries(mine.map((p) => [p, trying[p]])))
      for (const p of mine) delete trying[p]
    }
    if (pay) {
      const paid = wear(save, trying)
      if (paid !== save) { save = paid; trying = {} }
    }
    if (pick || pay) keep()
    dressUp()
    pose()
    // The buttons were just drawn again, so go back to the one that was pressed
    const again = part ? `[data-part="${part}"][data-pick="${id}"]` : set ? `[data-set="${set}"]` : tabbed ? `[data-tab="${tabbed}"]` : turn ? '[data-outside]' : pay ? '#style-done' : ''
    if (again) document.querySelector<HTMLElement>(again)?.focus({ preventScroll: true })
  }
  ui.onName = (who, name) => { save = rename(save, who, name); shift.rename(save.look.you, save.look.cat); keep() }

  /** Saves, and says so on the morning screen if the browser refuses. */
  const keep = () => { document.getElementById('unsaved')!.hidden = storeSave(save) }
  const ambience = (rain = false) => {
    const sleeper = shift.customers.find((c) => c.phase === 'asleep')
    const { season } = shift.plan
    sound.ambience({
      x: camera.position.x, z: camera.position.z, power: shift.power, rain, insects: season === 'heat', speakers: shift.upgrades.has('speaker'),
      song: season === 'snow' || season === 'christmas' ? SNOW_SONG : shift.night % SNOW_SONG, sleeper: sleeper ? hear(sleeper.x, sleeper.z).distance : null,
    })
  }
  const finish = (early: boolean) => {
    const record = !early && save.best > 0 && shift.profit > save.best
    const had = save.keepsakes
    if (!early) save = afterShift(save, shift)
    keep()
    added = save.keepsakes.filter((id) => !had.includes(id))
    ui.summary(shift, early, save, record, added)
    if (early) { go('summary'); letGo(); return }
    // A moment outside at sunrise before the numbers
    world.dress(save.shown, shift, save.keepsakes)
    ui.morning(shift)
    sound.play('found')
    dawnEnds = performance.now() + 4200
    go('morning')
    ambience(false)
    finger = null
    player.release()
    touch.reset()
  }
  const wakeUp = () => {
    if (screen !== 'morning') return
    world.sunrise = 1
    woke = performance.now()
    go('summary')
    sound.pause()
  }
  // A tap already on its way at six o'clock shouldn't skip the sunrise
  document.getElementById('morning')!.addEventListener('click', () => { if (performance.now() > dawnEnds - 3400) wakeUp() })
  let sending = false
  document.getElementById('share')!.addEventListener('click', async () => {
    if (sending) return
    sending = true
    const name = `ttowa25-night-${shift.night}.png`
    const draw = () => {
      try {
        renderer.setDrawingBufferSize(900, 760, 1)
        camera.aspect = 900 / 760
        camera.fov = 62
        camera.updateProjectionMatrix()
        outFront(0)
        renderer.render(world.scene, camera)
        return postcard(renderer.domElement, ui.card(shift, added))
      } finally { resize() }
    }
    try {
      const blob = await draw()
      if (blob) await send(blob, name)
    } finally { sending = false }
  })

  player.onUnlock = pause
  addEventListener('resize', resize)
  canvas.addEventListener('webglcontextrestored', () => { world.restore(); stale = 2 })
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); wakeUp() } })
  document.getElementById('start')!.addEventListener('click', start)
  document.getElementById('again')!.addEventListener('click', () => { if (performance.now() > woke + 500) start() })
  document.getElementById('home')!.addEventListener('click', () => {
    if (performance.now() < woke + 500) return
    // A fresh night, so nobody is left standing in the store from the last one
    shift = new Shift(perks(save))
    world.reset()
    world.dress(save.shown, shift, save.keepsakes)
    ui.title(save)
    document.getElementById('title')!.scrollTop = 0
    go('title')
  })
  document.getElementById('resume')!.addEventListener('click', resume)
  document.getElementById('quit')!.addEventListener('click', () => finish(true))
  document.getElementById('restart')!.addEventListener('click', (e) => {
    if ((e.currentTarget as HTMLElement).dataset.sure !== 'yes') { ui.askRestart(true); return }
    save = newSave()
    keep()
    shift = new Shift(perks(save))
    world.dress(save.shown, shift, save.keepsakes)
    world.style(save.look)
    world.restore()
    ui.title(save)
    document.getElementById('start')!.focus()
  })
  ui.onBuy = (id) => {
    save = buy(save, id)
    keep()
    ui.shop(save)
    world.dress(save.shown, shift, save.keepsakes)
    stale = 2
    document.getElementById('again')!.focus({ preventScroll: true })
  }
  ui.onArrange = (id) => {
    save = arrange(save, id)
    keep()
    ui.shop(save)
    world.dress(save.shown, shift, save.keepsakes)
    stale = 2
    document.querySelector<HTMLElement>(`[data-show="${id}"]`)?.focus({ preventScroll: true })
  }
  for (const el of document.querySelectorAll('[data-book]')) el.addEventListener('click', openBook)
  for (const el of document.querySelectorAll('[data-style]')) el.addEventListener('click', openStyle)
  document.getElementById('style-done')!.addEventListener('click', closeStyle)
  document.getElementById('book-close')!.addEventListener('click', closeBook)

  const press = () => {
    if (shift.talk) { shift.advanceTalk(); spent = true; return }
    using = true
    spent = false
    progress = 0
    // Quick jobs happen at once, so a short press is never lost between two slow frames
    const at = aim()
    if (at && !at.prompt.disabled && !at.prompt.hold) { act(at.action); spent = true }
  }
  const release = () => { using = false; progress = 0; finger = null }

  /** Everything the number keys and the on-screen buttons can do. */
  const answer = (i: number) => {
    if (shift.idCheck) { if (i < 2) shift.answerId(i === 0) }
    else if (shift.talk) { if (i < 2) shift.advanceTalk(i as 0 | 1) }
    else if (shift.choice) shift.direct(i)
    else shift.addChange(CASH_KEYS[i])
  }
  const command = (name: string) => {
    if (screen !== 'playing') return
    if (name === 'pause') pause()
    else if (name === 'book') openBook()
    else if (name === 'skip') { if (shift.tutorial) shift.skipTutorial(); else if (shift.tip) shift.learn(shift.tip.tip.id) }
    else if (name === 'next') { if (shift.talk?.stage !== 'replies') shift.advanceTalk() }
    else if (name === 'undo') shift.undoChange()
    else answer(+name)
  }
  document.getElementById('hud')!.addEventListener('pointerdown', (e) => {
    const button = (e.target as HTMLElement).closest<HTMLElement>('[data-do]')
    if (!button || e.button !== 0) return
    e.preventDefault()
    command(button.dataset.do!)
  })
  const use = document.getElementById('use')!
  /** Keeps to whatever the label is showing, even if a finger picked it out rather than the middle of the screen. */
  const pressShown = () => { if (finger) finger.until = Infinity; press() }
  use.addEventListener('pointerdown', (e) => { if (screen !== 'playing') return; e.preventDefault(); pressShown() })
  for (const name of ['pointerup', 'pointercancel', 'pointerleave']) use.addEventListener(name, release)

  const touch = new Touch(canvas, player, {
    playing: () => screen === 'playing',
    label: (x, y) => {
      const { left, right, top, bottom } = document.getElementById('prompt')!.getBoundingClientRect()
      return right > left && x > left - 8 && x < right + 8 && y > top - 8 && y < bottom + 8
    },
    hold: (p, label, thumb) => {
      // The walking thumb only holds something if there is a job right under it
      if (thumb) {
        const under = shift.talk ? null : aim(new THREE.Vector2(p.x, p.y))
        if (!under || under.prompt.disabled || !(under.prompt.hold || under.prompt.repeat)) return false
      }
      if (label) {
        // The label sits where people drag to look around, so quick jobs wait for the finger to lift
        const shown = shift.talk ? null : aim()
        if (!shown?.prompt.hold && !shown?.prompt.repeat) return false
        pressShown()
        return true
      }
      finger = { at: new THREE.Vector2(p.x, p.y), until: Infinity }
      press()
      return true
    },
    tap: (p, label) => tap(p, label),
    release,
  })
  const tap = (p: Point, label: boolean) => {
    if (shift.talk) { if (shift.talk.stage !== 'replies') shift.advanceTalk(); return }
    const at = label ? finger?.at ?? centre : new THREE.Vector2(p.x, p.y)
    const found = aim(at)
    if (!found || found.prompt.disabled || found.prompt.hold) {
      if (at !== centre) finger = { at, until: performance.now() + 1400 }
      return
    }
    act(found.action)
  }
  const act = (action: Action) => shift.perform(action)
  canvas.addEventListener('mousedown', (e) => { if (screen === 'playing' && e.button === 0) press() })
  addEventListener('mouseup', release)
  addEventListener('keyup', (e) => { if (e.code === 'KeyE') release() })
  addEventListener('keydown', (e) => {
    if (screen === 'book' && (e.code === 'Escape' || e.code === 'KeyB')) { closeBook(); e.preventDefault(); return }
    if (screen === 'style' && e.code === 'Escape' && !e.isComposing) { closeStyle(); e.preventDefault(); return }
    if (screen !== 'playing') return
    if (e.code === 'KeyE' && !e.repeat) press()
    else if (e.code === 'Escape') pause()
    else if (e.code === 'KeyT') command('skip')
    else if (e.code === 'KeyB') openBook()
    else if (e.code === 'Backspace') command('undo')
    else {
      const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code)
      if (!n) return
      if (e.repeat && (shift.idCheck || shift.talk || shift.choice)) return
      answer(+n[1] - 1)
    }
    e.preventDefault()
  })

  function aim(point = finger?.at ?? centre): { action: Action; prompt: Prompt } | null {
    raycaster.setFromCamera(point, camera)
    let info: { action: Action; prompt: Prompt } | null = null
    let someone = false
    for (const hit of raycaster.intersectObjects(world.activeTargets(), true)) {
      const action = hit.object.userData.action as Action | undefined
      // Anything without a job is part of the building, and hides whatever is behind it
      if (!action) break
      if (!world.faces(hit.object, raycaster.ray.direction)) continue
      // A suggestion has to be a ramyeon in plain view, never one behind somebody
      if (action.t === 'cust') someone = true
      const prompt = shift.describe(action)
      if (prompt && someone && action.t === 'flavour') break
      if (prompt && !prompt.disabled) return { action, prompt }
      if (prompt) info ??= { action, prompt }
    }
    return info
  }

  function interact(dt: number) {
    if (finger && performance.now() > finger.until) finger = null
    const at = shift.talk ? null : aim()
    const key = at ? JSON.stringify(at.action) : ''
    if (key !== targetKey) { targetKey = key; progress = 0 }
    if (at && using && !at.prompt.disabled) {
      if (at.prompt.hold) {
        progress += dt / at.prompt.hold
        if (progress >= 1) { act(at.action); progress = 0; spent = true; using = false }
      } else if (at.prompt.repeat) {
        if (!spent || (progress += dt / REPEAT_SECONDS) >= 1) { act(at.action); progress = 0; spent = true }
      } else if (!spent) { act(at.action); spent = true }
    }
    ui.prompt(at?.prompt ?? null, at?.prompt.hold ? progress : 0)
  }

  /** Distance to someone, and which side they are on. */
  const ear = new THREE.Vector3()
  const hear = (x: number, z: number) => {
    ear.set(x, camera.position.y, z).applyMatrix4(camera.matrixWorldInverse)
    const distance = ear.length()
    return { distance, pan: distance < 0.6 ? 0 : (ear.x / distance) * 0.8 }
  }

  const outFront = (t: number) => {
    const drift = calm.matches ? 0 : Math.sin(t * 0.12) * 0.5
    camera.position.set(-4.4 + drift, 1.75, 13.4)
    camera.lookAt(-3.4 + drift * 0.4, 2.35, 4)
  }
  const timer = new THREE.Timer()
  let drawn = 0
  const frame = (now: number) => {
    if (now - drawn < FRAME_GAP) return
    drawn = now
    timer.update(now)
    const real = timer.getDelta()
    const dt = Math.min(real, 0.1)
    const t = timer.getElapsed()
    if (screen === 'playing') {
      watchSpeed(real)
      const friend = shift.find(shift.talk?.id)
      player.kneeling = shift.customers.some((c) => c.phase === 'lost' && c.care > 0 && !!c.speech && Math.hypot(c.x - camera.position.x, c.z - camera.position.z) < 2)
      if (friend) player.face(world.headOf(friend).setY(1.32), dt)
      else player.update(dt)
      camera.updateMatrixWorld()
      if (Math.floor(player.walked / 0.72) !== stride) { stride = Math.floor(player.walked / 0.72); sound.play('step') }
      interact(dt)
      const nearTill = camera.position.distanceTo(TILL) < 2.6
      shift.atCounter = nearTill
      if (player.walked > 2.5) shift.learn('walk')
      shift.update(dt)
      // Kept straight away, so leaving early never brings back a tip that has done its job
      if (shift.learned.size > save.learned.length) { save = { ...save, learned: [...shift.learned] }; keep() }
      for (const e of shift.events.splice(0)) {
        if (e.t === 'sound') sound.play(e.name)
        else if (e.t === 'toast') ui.toast(e.text, e.tone)
        else if (e.t === 'effect') world.effect(e.effect, shift)
        else {
          const who = shift.find(e.id)
          if (who) { const { distance, pan } = hear(who.x, who.z); sound.voice(e.model, e.length, distance, pan) }
        }
      }
      ambience(shift.plan.rain)
      ui.hud(shift, nearTill)
      const { target } = shift
      const person = target?.t === 'cust' ? shift.find(target.id) : null
      ui.point(person ? world.headOf(person) : target && world.spotOf(target, camera.position), camera, !!person)
      ui.speech(shift.customers, shift.talk?.id ?? null, camera, (c) => world.headOf(c), (c) => shift.wants(c) || (c === person && ui.settings.tips === 'on'))
      if (shift.over) finish(false)
    } else if (screen === 'title' || screen === 'morning') outFront(t)
    if (screen === 'morning') world.sunrise = Math.min(1, world.sunrise + dt / 2.5)
    if (screen === 'morning' && now > dawnEnds) wakeUp()
    const still = ['pause', 'summary', 'book'].includes(screen)
    if (still && stale-- <= 0) return
    const { x, z } = screen === 'title' || screen === 'morning' || screen === 'style' ? { x: 99, z: 99 } : camera.position
    world.sync(shift, { x, z, walked: player.walked }, t, still ? 0 : dt)
    renderer.render(world.scene, camera)
  }

  if (import.meta.env.DEV) Object.assign(window, { dev: { get shift() { return shift }, set shift(s) { shift = s }, get save() { return save }, player, camera, renderer, world } })
  apply()
  world.dress(save.shown, shift, save.keepsakes)
  ui.title(save)

  // The first picture is by far the slowest, so it is drawn before the loading screen lifts
  outFront(0)
  world.sync(shift, { x: 99, z: 99, walked: 0 }, 0, 0)
  await renderer.compileAsync(world.scene, camera)
  await ui.loaded(0.9)
  renderer.render(world.scene, camera)
  await ui.loaded(1)
  go('title')
  renderer.setAnimationLoop(frame)
}

boot().catch((e) => { console.error(e); ui.fail('files') })
