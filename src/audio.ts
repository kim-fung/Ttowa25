import type { Model } from './data'
import type { SoundName } from './game'

/** What the player can hear from where they are standing. */
export interface Surroundings {
  x: number
  z: number
  power: boolean
  rain: boolean
  /** Hot summer nights are full of insects. */
  insects: boolean
  /** With the good speakers the whole band plays. Without them it is a small radio. */
  speakers: boolean
  song: number
  /** Metres to someone asleep, if anyone is. */
  sleeper: number | null
}

/** Pitch in Hz, how much it wanders, the shape of the sound and how fast they talk. */
const VOICES: Record<Model, [pitch: number, lilt: number, wave: OscillatorType, pace: number]> = {
  minjae: [178, 0.13, 'triangle', 0.098], park: [104, 0.09, 'sawtooth', 0.122], sora: [236, 0.16, 'triangle', 0.088], okja: [208, 0.27, 'sawtooth', 0.128],
  child: [402, 0.24, 'triangle', 0.09], suit: [126, 0.12, 'sawtooth', 0.104], dress: [262, 0.2, 'triangle', 0.094], blazer: [226, 0.15, 'sawtooth', 0.092],
  knit: [198, 0.14, 'triangle', 0.112], tee: [158, 0.17, 'sawtooth', 0.082],
  nurse: [244, 0.13, 'triangle', 0.1], rider: [142, 0.15, 'sawtooth', 0.076], hiker: [252, 0.3, 'sawtooth', 0.098], idol: [286, 0.22, 'triangle', 0.084],
  pyjama: [184, 0.11, 'triangle', 0.13], busker: [136, 0.2, 'triangle', 0.106], parka: [216, 0.18, 'triangle', 0.09], visitor: [206, 0.24, 'triangle', 0.1],
}
/** The two loudest bands of a few vowels: a, i, u, e, o. */
const VOWELS = [[780, 1250], [310, 2250], [340, 820], [520, 1850], [470, 900]]

interface Song { tempo: number; swing: number; chords: number[][]; tune: (number | null)[][]; bells?: boolean }
const O = null
/** Eighth-note tunes over seventh chords. Numbers are MIDI notes. */
const SONGS: Song[] = [
  { // Two in the morning
    tempo: 72, swing: 0.13,
    chords: [[53, 60, 64, 69], [52, 59, 62, 67], [50, 57, 60, 65], [55, 59, 62, 65], [53, 57, 60, 64], [52, 55, 59, 62], [50, 57, 60, 65], [48, 55, 59, 64]],
    tune: [[72, O, 76, O, 79, O, 76, O], [74, O, O, 71, O, O, O, O], [72, O, 74, O, 77, O, 76, 74], [71, O, O, O, O, O, 67, O], [69, O, 72, O, 76, O, 74, O], [71, O, O, 67, O, O, O, O], [69, O, 72, O, 74, O, 77, O], [76, O, O, O, O, O, O, O]],
  },
  { // Last bus
    tempo: 84, swing: 0.09,
    chords: [[48, 55, 59, 64], [57, 60, 64, 67], [50, 57, 60, 65], [55, 59, 62, 65], [52, 59, 62, 67], [57, 61, 64, 67], [50, 57, 60, 65], [55, 59, 62, 69]],
    tune: [[67, 69, O, 72, O, 76, O, O], [74, O, 72, O, 69, O, O, O], [65, 69, O, 72, O, 77, O, 76], [74, O, O, O, 71, O, O, O], [79, O, 76, O, 74, O, 71, O], [73, O, 76, O, O, O, 69, O], [72, O, 69, O, 65, O, 69, O], [71, O, O, 74, O, O, O, O]],
  },
  { // Steam on the window
    tempo: 64, swing: 0.15,
    chords: [[57, 60, 64, 67], [53, 60, 64, 69], [48, 55, 59, 64], [55, 59, 62, 69], [57, 60, 64, 67], [50, 57, 60, 65], [52, 56, 59, 62], [57, 60, 64, 71]],
    tune: [[76, O, O, 72, O, O, 69, O], [72, O, O, O, 69, 67, O, O], [64, O, 67, O, 72, O, O, O], [71, O, O, O, O, O, O, O], [76, O, O, 79, O, O, 76, O], [77, O, 74, O, 69, O, O, O], [68, O, 71, O, 74, O, O, O], [72, O, O, O, O, O, O, O]],
  },
  { // First snow
    tempo: 76, swing: 0.1, bells: true,
    chords: [[48, 55, 59, 64], [53, 57, 60, 64], [48, 55, 59, 64], [55, 59, 62, 65], [57, 60, 64, 67], [53, 57, 60, 64], [50, 57, 60, 65], [55, 59, 62, 65]],
    tune: [[79, O, 76, O, 72, O, 76, O], [81, O, O, 79, O, O, O, O], [76, O, 79, O, 84, O, 83, O], [79, O, O, O, O, O, O, O], [81, O, 79, O, 76, O, 72, O], [77, O, O, 76, O, O, O, O], [74, O, 77, O, 81, O, 79, 77], [74, O, O, O, O, O, O, O]],
  },
]
export const SNOW_SONG = 3

/** All sound is synthesised, so there are no audio files to load or license. */
export class Sound {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private room!: ConvolverNode
  private rain!: GainNode
  private rainTone!: BiquadFilterNode
  private insects!: GainNode
  private hum!: GainNode
  private motor!: GainNode
  private music!: GainNode
  private radio!: { low: BiquadFilterNode; high: BiquadFilterNode }
  private playing = ''
  private nextBar = 0
  private bar = 0
  private snoreAt = 0
  private dripAt = 0
  private level = 0.7
  private musicLevel = 0.6
  private hiss!: AudioBuffer

  start() {
    if (this.ctx) { void this.ctx.resume(); return }
    const ctx = (this.ctx = new AudioContext())
    const limiter = ctx.createDynamicsCompressor()
    this.master = this.gain(this.level, limiter)
    limiter.connect(ctx.destination)
    this.hiss = this.noiseBuffer(2)
    this.room = ctx.createConvolver()
    this.room.buffer = this.noiseBuffer(0.9, (t) => Math.exp(-t * 7))
    this.room.connect(this.gain(0.16, this.master))

    this.radio = { low: this.filter('lowpass', 9000, this.master), high: this.filter('highpass', 40) }
    this.radio.high.connect(this.radio.low)
    this.music = this.gain(0, this.radio.high)

    this.rainTone = this.filter('lowpass', 900, this.master)
    this.rain = this.gain(0, this.rainTone)
    this.loop(5, 'lowpass', 620, this.gain(0.6, this.rain))
    this.loop(4, 'bandpass', 3400, this.gain(0.2, this.rain))
    this.loop(7, 'highpass', 6200, this.gain(0.05, this.rain))

    this.insects = this.gain(0, this.master)
    for (const [f, speed, g] of [[4300, 23, 0.03], [3650, 17, 0.022], [5100, 31, 0.012]]) {
      const pulse = this.gain(g / 2, this.insects)
      this.osc('sine', f, pulse)
      this.osc('square', speed, this.gain(g / 2, pulse.gain))
    }

    // Chiller fans and ballast hum, plus a compressor that comes and goes
    this.hum = this.gain(0, this.master)
    for (const [f, g] of [[60, 0.016], [120, 0.009], [181, 0.003]]) this.osc('sine', f, this.gain(g, this.hum))
    this.loop(6, 'lowpass', 240, this.gain(0.07, this.hum))
    this.loop(5, 'bandpass', 780, this.gain(0.012, this.hum))
    this.motor = this.gain(0, this.hum)
    for (const [f, g] of [[49.5, 0.03], [99, 0.014], [148, 0.006]]) this.osc('triangle', f, this.gain(g, this.motor))
  }

  pause() { void this.ctx?.suspend() }

  set volume(v: number) { this.level = v; if (this.ctx) this.fade(this.master.gain, v, 0.05) }
  set musicVolume(v: number) { this.musicLevel = v; this.playing = '' }

  /** Called every frame. Everything here depends on where the player is standing. */
  ambience(o: Surroundings) {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    const outside = o.z > 4.6
    const byWindow = Math.max(0, 1 - Math.abs(o.z - 4.4) / 3.2)
    this.fade(this.rain.gain, o.rain ? (outside ? 0.42 : 0.12 + byWindow * 0.16) : 0, 0.3)
    this.fade(this.rainTone.frequency, outside ? 9000 : 700 + byWindow * 1700, 0.2)
    this.fade(this.insects.gain, o.insects ? (outside ? 0.7 : 0.09 + byWindow * 0.12) : 0, 0.4)

    // Drops tapping on the glass, heard one by one from close up
    if (o.rain && byWindow > 0.1 && now > this.dripAt) {
      this.dripAt = now + 0.03 + Math.random() * 0.16
      this.noise(0.018 + Math.random() * 0.02, 1900 + Math.random() * 3600, 0.05 * byWindow * (0.3 + Math.random()), 0, (Math.random() - 0.5) * 1.6)
    }

    const fridges = Math.hypot(Math.max(0, -3.2 - o.x, o.x - 6), Math.max(0, o.z + 3.8))
    this.fade(this.hum.gain, o.power && !outside ? 0.35 + 0.75 * Math.exp(-fridges / 1.5) : 0, 0.2)
    this.fade(this.motor.gain, Math.sin(now * 0.21) > -0.1 ? 1 : 0, 0.5)

    if (o.sleeper !== null && o.sleeper < 6 && now >= this.snoreAt) {
      this.snoreAt = now + 3.6
      this.snore(0.05 / (1 + o.sleeper * 0.5))
    }

    const playing = o.power ? `${o.song}${o.speakers}` : ''
    if (playing !== this.playing) {
      this.playing = playing
      this.fade(this.music.gain, o.power ? this.musicLevel * (o.speakers ? 0.55 : 0.34) : 0, 0.4)
      this.fade(this.radio.low.frequency, o.speakers ? 9000 : 2600, 0.1)
      this.fade(this.radio.high.frequency, o.speakers ? 40 : 420, 0.1)
      this.nextBar = Math.max(this.nextBar, now + 0.2)
    }
    if (o.power && now > this.nextBar - 0.4) this.playBar(SONGS[o.song % SONGS.length], o.speakers)
  }

  play(name: SoundName) {
    switch (name) {
      case 'door': this.bell(784, 0, 0.1); this.bell(622, 0.22, 0.1); this.bell(698, 0.44, 0.08); this.noise(0.5, 500, 0.05, 0.05); break
      case 'scan': this.tone(2080, 0, 0.1, 0.17, 'square'); this.noise(0.2, 700, 0.1, 0.08); break
      case 'pay': [1046, 1318, 1568].forEach((f, i) => this.bell(f, i * 0.075, 0.08)); break
      case 'coin': for (const [f, d] of [[3150, 0], [4270, 0.012], [3720, 0.13], [5010, 0.2]]) this.tone(f * (0.96 + Math.random() * 0.08), d, 0.16, 0.035); this.noise(0.02, 5200, 0.05); break
      case 'bill': this.noise(0.07, 3300, 0.12); this.noise(0.09, 2300, 0.09, 0.07); break
      case 'drawer': this.noise(0.12, 420, 0.3); this.bell(1870, 0.05, 0.07); this.noise(0.05, 260, 0.35, 0.16); break
      case 'receipt': for (let i = 0; i < 9; i++) this.noise(0.04, 2600 + (i % 3) * 420, 0.07, 0.12 + i * 0.06); this.noise(0.05, 4300, 0.16, 0.72); break
      case 'bag': for (let i = 0; i < 6; i++) this.noise(0.05 + Math.random() * 0.05, 1700 + Math.random() * 2600, 0.08, i * 0.055); break
      case 'card': this.tone(1320, 0, 0.09, 0.05); this.tone(1760, 0.12, 0.14, 0.05); break
      case 'found': [784, 988, 1175, 1568].forEach((f, i) => this.bell(f, i * 0.085, 0.07)); this.noise(0.3, 6500, 0.03, 0.2); break
      case 'page': this.noise(0.16, 2100, 0.1); this.noise(0.1, 3600, 0.07, 0.09); break
      case 'sob': this.glide([[0, 470], [0.14, 560], [0.3, 430]], 0.035); this.glide([[0.42, 450], [0.52, 520], [0.72, 390]], 0.03); break
      case 'error': this.tone(233, 0, 0.14, 0.05, 'square'); this.tone(185, 0.15, 0.2, 0.05, 'square'); break
      case 'stock': this.noise(0.045, 1100, 0.22); this.noise(0.03, 3800, 0.08, 0.02); break
      case 'lift': this.noise(0.14, 320, 0.4); this.noise(0.08, 1500, 0.08, 0.07); break
      case 'wipe': this.noise(0.16, 2400, 0.12); this.noise(0.18, 2900, 0.12, 0.16); break
      case 'water': for (let i = 0; i < 7; i++) this.noise(0.12, 700 + i * 130, 0.13, i * 0.07); break
      case 'sizzle': this.noise(0.25, 900, 0.12); this.noise(1.8, 4600, 0.07, 0.1); break
      case 'chat': this.tone(523, 0, 0.1, 0.045); this.tone(659, 0.08, 0.16, 0.045); break
      case 'meow': this.glide([[0, 620], [0.12, 930], [0.32, 760], [0.55, 520]], 0.05); break
      case 'powerdown': this.glide([[0, 130], [0.9, 28]], 0.22); this.noise(0.06, 1800, 0.3); break
      case 'powerup': this.noise(0.05, 1500, 0.35); this.glide([[0.05, 40], [0.7, 120]], 0.14); break
      case 'truck': this.glide([[0, 58], [1.2, 74], [2.4, 44]], 0.2); this.noise(2.3, 180, 0.3); this.noise(0.5, 2600, 0.12, 2.2); break
      case 'step': this.noise(0.06, 210 + Math.random() * 90, 0.7); this.noise(0.022, 1900, 0.07, 0.01); break
    }
  }

  /** A few wordless syllables in the speaker's own pitch. `pan` runs from -1 on the left to 1 on the right. */
  voice(model: Model, length: number, distance: number, pan: number) {
    if (!this.ctx || distance > 9) return
    const [pitch, lilt, wave, pace] = VOICES[model]
    const to = this.panned(pan, this.master)
    const loud = 0.3 / (1 + distance * distance * 0.16)
    const count = Math.max(2, Math.min(9, Math.round(length / 3.4)))
    for (let i = 0; i < count; i++) {
      const at = this.ctx.currentTime + i * pace * 1.18
      const long = pace * (i === count - 1 ? 1.7 : 0.9 + Math.random() * 0.3)
      const from = pitch * (1 + (Math.random() - 0.45) * lilt - (i / count) * 0.06)
      const osc = this.ctx.createOscillator()
      osc.type = wave
      osc.frequency.setValueAtTime(from, at)
      osc.frequency.linearRampToValueAtTime(from * (1 + (Math.random() - 0.5) * lilt), at + long)
      const out = this.envelope(loud, i * pace * 1.18, long, to, 0.014)
      const vowel = VOWELS[Math.floor(Math.random() * VOWELS.length)]
      vowel.forEach((f, k) => {
        const band = this.filter('bandpass', f * (pitch > 300 ? 1.2 : pitch < 140 ? 0.92 : 1), out)
        band.Q.value = 5
        osc.connect(this.gain(k ? 0.55 : 1, band))
      })
      osc.connect(this.gain(0.1, out))
      osc.start(at)
      osc.stop(at + long + 0.03)
    }
  }

  private snore(peak: number) {
    for (const [d, f, l] of [[0, 92, 1.1], [1.5, 260, 0.9]]) {
      this.noise(l, f * 3, peak * (d ? 0.5 : 1.5), d)
      if (!d) this.tone(f, d, l, peak * 0.7, 'sawtooth', this.filter('lowpass', 380, this.master), 0.4)
    }
  }

  private gain(value: number, to: AudioNode | AudioParam): GainNode {
    const g = this.ctx!.createGain()
    g.gain.value = value
    g.connect(to as AudioNode)
    return g
  }

  private filter(type: BiquadFilterType, frequency: number, to?: AudioNode): BiquadFilterNode {
    const f = this.ctx!.createBiquadFilter()
    f.type = type
    f.frequency.value = frequency
    if (to) f.connect(to)
    return f
  }

  private osc(type: OscillatorType, frequency: number, to: AudioNode) {
    const o = this.ctx!.createOscillator()
    o.type = type
    o.frequency.value = frequency
    o.connect(to)
    o.start()
  }

  private panned(pan: number, to: AudioNode): AudioNode {
    const p = this.ctx!.createStereoPanner()
    p.pan.value = Math.max(-1, Math.min(1, pan))
    p.connect(to)
    return p
  }

  private fade(param: AudioParam, to: number, seconds: number) { param.setTargetAtTime(to, this.ctx!.currentTime, seconds) }

  private envelope(peak: number, delay: number, length: number, to: AudioNode, attack = 0.008) {
    const g = this.gain(0, to)
    const at = this.ctx!.currentTime + delay
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(peak, at + Math.min(attack, length * 0.5))
    g.gain.exponentialRampToValueAtTime(0.0001, at + length)
    if (to === this.master) g.connect(this.room)
    return g
  }

  private tone(freq: number, delay: number, length: number, peak: number, type: OscillatorType = 'sine', to: AudioNode = this.master, attack?: number) {
    if (!this.ctx) return
    const at = this.ctx.currentTime + delay
    const osc = this.ctx.createOscillator()
    osc.type = type
    osc.frequency.value = freq
    osc.connect(this.envelope(peak, delay, length, to, attack))
    osc.start(at)
    osc.stop(at + length + 0.02)
  }

  private bell(freq: number, delay: number, peak: number) {
    this.tone(freq, delay, 0.75, peak)
    this.tone(freq * 2.76, delay, 0.28, peak * 0.28)
    this.tone(freq * 5.4, delay, 0.1, peak * 0.12)
  }

  private glide(points: [number, number][], peak: number) {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    const start = points[0][0]
    const end = points[points.length - 1][0]
    const osc = this.ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(points[0][1], now)
    for (const [t, f] of points) osc.frequency.linearRampToValueAtTime(f, now + t)
    osc.connect(this.filter('lowpass', 1500, this.envelope(peak, start, end - start + 0.15, this.master, 0.06)))
    osc.start()
    osc.stop(now + end + 0.2)
  }

  private noiseBuffer(seconds: number, shape: (t: number) => number = () => 1) {
    const ctx = this.ctx!
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * shape(i / ctx.sampleRate)
    return buffer
  }

  private noise(length: number, freq: number, peak: number, delay = 0, pan = 0, to: AudioNode = this.master, type: BiquadFilterType = 'bandpass') {
    if (!this.ctx) return
    const src = this.ctx.createBufferSource()
    src.buffer = this.hiss
    src.loop = true
    src.connect(this.filter(type, freq, this.envelope(peak, delay, length, pan ? this.panned(pan, to) : to, 0.004)))
    const at = this.ctx.currentTime + delay
    src.start(at, Math.random())
    src.stop(at + length + 0.02)
  }

  private loop(seconds: number, type: BiquadFilterType, freq: number, to: AudioNode) {
    const src = this.ctx!.createBufferSource()
    src.buffer = this.noiseBuffer(seconds)
    src.loop = true
    src.connect(this.filter(type, freq, to))
    src.start()
  }

  /** One bar of the song. The band is electric piano, a soft lead, bass, brushed drums and a warm pad. */
  private playBar(song: Song, full: boolean) {
    const ctx = this.ctx!
    const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
    const at = Math.max(0, this.nextBar - ctx.currentTime)
    const beat = 60 / song.tempo
    const n = this.bar++
    const step = n % song.chords.length
    // Eight bars alone, then the tune, then a rest from it
    const part = Math.floor(n / song.chords.length) % 4
    const [root, ...upper] = song.chords[step]
    const when = (eighth: number) => at + beat * (eighth / 2 + (eighth % 2 ? song.swing : 0)) + Math.random() * 0.012
    const keys = (note: number, delay: number, peak: number, length: number) => {
      this.tone(hz(note), delay, length, peak, 'sine', this.music, 0.012)
      this.tone(hz(note) * 2, delay, length * 0.4, peak * 0.24, 'sine', this.music)
      this.tone(hz(note) * 7, delay, 0.09, peak * 0.07, 'sine', this.music)
    }
    upper.forEach((note, i) => {
      keys(note, when(0) + i * 0.022, 0.05, beat * 2.4)
      keys(note, when(3) + i * 0.012, 0.026, beat * 0.9)
      if (step % 2) keys(note, when(6) + i * 0.012, 0.03, beat * 1.2)
    })
    if (part !== 0) song.tune[step].forEach((note, i) => {
      if (note === null) return
      // The third time round, the tune answers itself an octave up
      const high = part === 2 && i > 3 ? 12 : 0
      if (song.bells) { this.tone(hz(note + high) * 2, when(i), 1.2, 0.03, 'sine', this.music); this.tone(hz(note + high) * 5.4, when(i), 0.3, 0.007, 'sine', this.music) }
      this.tone(hz(note + high), when(i), beat * 1.1, 0.055, 'triangle', this.music, 0.03)
    })
    if (part !== 3) for (const i of [2, 6]) this.noise(0.13, 1900, 0.075, when(i), 0, this.music)
    for (let i = 0; i < 8; i++) if (part !== 3 || i % 2 === 0) this.noise(0.035, 8200, (i % 2 ? 0.018 : 0.028) * (0.7 + Math.random() * 0.5), when(i), 0, this.music, 'highpass')
    if (song.bells) for (let i = 0; i < 8; i += 2) this.noise(0.09, 7400, 0.03, when(i), 0.3, this.music)
    if (full) {
      const bass = root - 12
      for (const [i, note, l] of [[0, bass, 1.4], [3, bass, 0.5], [4, bass + 7, 1], [7, (song.chords[(step + 1) % song.chords.length][0]) - 13, 0.4]]) this.tone(hz(note), when(i), beat * l, 0.17, 'triangle', this.music, 0.02)
      for (const i of part === 3 ? [0] : [0, 5]) this.kick(when(i))
      for (const [i, note] of upper.entries()) for (const cents of [-5, 6]) this.tone(hz(note) * 2 ** (cents / 1200), at, beat * 4.3, 0.011, 'sawtooth', this.pad(i), beat)
    }
    this.nextBar = ctx.currentTime + at + beat * 4
  }

  private pad(i: number) { return this.filter('lowpass', 620 + i * 120, this.music) }

  private kick(delay: number) {
    const at = this.ctx!.currentTime + delay
    const osc = this.ctx!.createOscillator()
    osc.frequency.setValueAtTime(118, at)
    osc.frequency.exponentialRampToValueAtTime(44, at + 0.13)
    osc.connect(this.envelope(0.3, delay, 0.24, this.music, 0.004))
    osc.start(at)
    osc.stop(at + 0.26)
  }
}
