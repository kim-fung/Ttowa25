import type { GameEvent } from './game'

type SoundName = Extract<GameEvent, { t: 'sound' }>['name']

/** All sound is synthesised, so there are no audio files to load or license. */
export class Sound {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private level = 0.7

  start() {
    if (this.ctx) { void this.ctx.resume(); return }
    this.ctx = new AudioContext()
    this.master = this.ctx.createGain()
    this.master.gain.value = this.level
    this.master.connect(this.ctx.destination)
    this.ambience()
  }

  pause() { void this.ctx?.suspend() }

  set volume(v: number) {
    this.level = v
    if (this.master) this.master.gain.value = v
  }

  play(name: SoundName) {
    switch (name) {
      case 'door': this.tone(784, 0, 0.35, 0.09); this.tone(622, 0.2, 0.5, 0.09); break
      case 'scan': this.tone(1950, 0, 0.09, 0.07, 'square'); break
      case 'pay': [1046, 1318, 1568].forEach((f, i) => this.tone(f, i * 0.07, 0.35, 0.08)); break
      case 'error': this.tone(220, 0, 0.16, 0.08, 'square'); this.tone(174, 0.14, 0.22, 0.08, 'square'); break
      case 'stock': this.noise(0.05, 900, 0.16); break
      case 'lift': this.noise(0.16, 380, 0.3); break
      case 'wipe': this.noise(0.22, 2600, 0.12); break
      case 'water': this.noise(0.5, 1300, 0.14); break
      case 'sizzle': this.noise(1.4, 4200, 0.08); break
      case 'chat': this.tone(523, 0, 0.12, 0.06); this.tone(659, 0.09, 0.2, 0.06); break
    }
  }

  private tone(freq: number, delay: number, length: number, gain: number, type: OscillatorType = 'sine') {
    if (!this.ctx || !this.master) return
    const at = this.ctx.currentTime + delay
    const osc = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    osc.type = type
    osc.frequency.value = freq
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(gain, at + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, at + length)
    osc.connect(g).connect(this.master)
    osc.start(at)
    osc.stop(at + length + 0.02)
  }

  private noiseBuffer(seconds: number) {
    const ctx = this.ctx!
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    return buffer
  }

  private noise(length: number, freq: number, gain: number) {
    if (!this.ctx || !this.master) return
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuffer(length)
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = freq
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(gain, this.ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + length)
    src.connect(filter).connect(g).connect(this.master)
    src.start()
  }

  private ambience() {
    const ctx = this.ctx!
    const rain = ctx.createBufferSource()
    rain.buffer = this.noiseBuffer(3)
    rain.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 750
    const g = ctx.createGain()
    g.gain.value = 0.05
    rain.connect(filter).connect(g).connect(this.master!)
    rain.start()
    const hum = ctx.createOscillator()
    hum.frequency.value = 120
    const hg = ctx.createGain()
    hg.gain.value = 0.006
    hum.connect(hg).connect(this.master!)
    hum.start()
  }
}
