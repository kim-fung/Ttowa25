import type { SoundName } from './game'

/** All sound is synthesised, so there are no audio files to load or license. */
export class Sound {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private room!: ConvolverNode
  private rain!: GainNode
  private hum!: GainNode
  private music!: GainNode
  private musicOn = false
  private nextBar = 0
  private bar = 0
  private level = 0.7
  private musicLevel = 0.6

  start() {
    if (this.ctx) { void this.ctx.resume(); return }
    const ctx = (this.ctx = new AudioContext())
    const limiter = ctx.createDynamicsCompressor()
    this.master = this.gain(this.level, limiter)
    limiter.connect(ctx.destination)
    this.room = ctx.createConvolver()
    this.room.buffer = this.noiseBuffer(0.9, (t) => Math.exp(-t * 7))
    this.room.connect(this.gain(0.16, this.master))
    this.music = this.gain(0, this.master)
    this.rain = this.gain(0, this.master)
    this.loop(5, 'lowpass', 620, this.gain(0.6, this.rain))
    this.loop(4, 'bandpass', 3400, this.gain(0.16, this.rain))
    this.hum = this.gain(1, this.master)
    // Chiller compressors and ballast hum
    for (const [f, g] of [[60, 0.012], [120, 0.007], [181, 0.0025]]) {
      const osc = ctx.createOscillator()
      osc.frequency.value = f
      osc.connect(this.gain(g, this.hum))
      osc.start()
    }
    this.loop(6, 'lowpass', 240, this.gain(0.05, this.hum))
  }

  pause() { void this.ctx?.suspend() }

  set volume(v: number) { this.level = v; if (this.ctx) this.fade(this.master, v, 0.05) }
  set musicVolume(v: number) { this.musicLevel = v; if (this.ctx) this.fade(this.music, v * 0.5, 0.05) }

  /** Called every frame. Rain is louder outside and by the door; the hum stops with the power. */
  ambience(o: { rain: boolean; z: number; power: boolean; music: boolean }) {
    if (!this.ctx) return
    this.fade(this.rain, o.rain ? (o.z > 4.6 ? 0.42 : 0.1 + Math.max(0, o.z) * 0.02) : 0, 0.3)
    this.fade(this.hum, o.power ? 1 : 0, 0.2)
    const on = o.music && o.power
    if (on !== this.musicOn) { this.musicOn = on; this.fade(this.music, on ? this.musicLevel * 0.5 : 0, 0.5); this.nextBar = this.ctx.currentTime + 0.2 }
    if (on && this.ctx.currentTime > this.nextBar - 0.4) this.playBar()
  }

  play(name: SoundName) {
    switch (name) {
      case 'door': this.bell(784, 0, 0.1); this.bell(622, 0.22, 0.1); this.bell(698, 0.44, 0.08); this.noise(0.5, 500, 0.05, 0.05); break
      case 'scan': this.tone(2080, 0, 0.085, 0.06, 'square'); break
      case 'pay': [1046, 1318, 1568].forEach((f, i) => this.bell(f, i * 0.075, 0.08)); this.noise(0.35, 5200, 0.05, 0.3); break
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
      case 'step': this.noise(0.05, 210 + Math.random() * 90, 0.13); this.noise(0.022, 1900, 0.018, 0.01); break
    }
  }

  private gain(value: number, to: AudioNode): GainNode {
    const g = this.ctx!.createGain()
    g.gain.value = value
    g.connect(to)
    return g
  }

  private fade(g: GainNode, to: number, seconds: number) { g.gain.setTargetAtTime(to, this.ctx!.currentTime, seconds) }

  private envelope(peak: number, delay: number, length: number, to: AudioNode, attack = 0.008) {
    const g = this.gain(0, to)
    const at = this.ctx!.currentTime + delay
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(peak, at + attack)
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
    const end = points[points.length - 1][0]
    const osc = this.ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(points[0][1], now)
    for (const [t, f] of points) osc.frequency.linearRampToValueAtTime(f, now + t)
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 1500
    osc.connect(filter).connect(this.envelope(peak, 0, end + 0.15, this.master, 0.06))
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

  private filtered(src: AudioBufferSourceNode, type: BiquadFilterType, freq: number, to: AudioNode) {
    const filter = this.ctx!.createBiquadFilter()
    filter.type = type
    filter.frequency.value = freq
    src.connect(filter).connect(to)
  }

  private noise(length: number, freq: number, peak: number, delay = 0) {
    if (!this.ctx) return
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuffer(length)
    this.filtered(src, 'bandpass', freq, this.envelope(peak, delay, length, this.master, 0.004))
    src.start(this.ctx.currentTime + delay)
  }

  private loop(seconds: number, type: BiquadFilterType, freq: number, to: AudioNode) {
    const src = this.ctx!.createBufferSource()
    src.buffer = this.noiseBuffer(seconds)
    src.loop = true
    this.filtered(src, type, freq, to)
    src.start()
  }

  /** Slow electric-piano chords with a sparse melody, one bar at a time. */
  private playBar() {
    const chords = [[53, 60, 64, 69], [52, 59, 62, 67], [50, 57, 60, 65], [55, 59, 62, 65], [53, 57, 60, 64], [52, 55, 59, 62], [57, 60, 64, 67], [55, 58, 62, 65]]
    const scale = [72, 74, 76, 79, 81, 84]
    const note = (n: number) => 440 * 2 ** ((n - 69) / 12)
    const at = Math.max(0, this.nextBar - this.ctx!.currentTime)
    const beat = 60 / 68
    const keys = (n: number, delay: number, peak: number, length: number) => {
      this.tone(note(n), at + delay, length, peak, 'sine', this.music, 0.02)
      this.tone(note(n) * 2, at + delay, length * 0.4, peak * 0.22, 'sine', this.music)
    }
    const chord = chords[this.bar++ % chords.length]
    this.tone(note(chord[0] - 12), at, beat * 3.4, 0.09, 'triangle', this.music, 0.03)
    chord.slice(1).forEach((n, i) => { keys(n, i * 0.035, 0.055, beat * 3.6); keys(n, beat * 2.5 + i * 0.02, 0.032, beat * 1.3) })
    for (const b of [0.5, 1.5, 2, 3, 3.5]) if (Math.random() < 0.4) keys(scale[Math.floor(Math.random() * scale.length)], b * beat, 0.05, beat * 1.8)
    this.nextBar = this.ctx!.currentTime + at + beat * 4
  }
}
