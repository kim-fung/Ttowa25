/** One rung of picture quality. Going down loses sharpness first, then shadows. */
export interface Step { sharp: number; shadows: boolean }

/** Every rung this screen can use, best first. */
export function ladder(most: number): Step[] {
  const sharp = [1.5, 1.2, 1, 0.85, 0.7].filter((s) => s < most * 0.95)
  return [...[most, ...sharp].map((s) => ({ sharp: s, shadows: true })), { sharp: Math.min(most, 0.7), shadows: false }, { sharp: Math.min(most, 0.55), shadows: false }]
}

/** Seconds ignored after a change, because the change itself takes a moment. */
const SETTLE = 0.4
const CLIMB_AFTER = 20

/**
 * Automatic quality. It drops as soon as movement stops being smooth, and is slow to try anything sharper.
 * Once a rung has proved too heavy it is left alone, so the picture never swings back and forth.
 */
export class Pace {
  level: number
  /** Frames a second worth aiming for. Lower when the phone itself holds the game back, as in Low Power Mode. */
  target = 60
  private steps: Step[]
  private highest = 0
  private frames: number[] = []
  private elapsed = 0
  private wait = 1.5
  private shaky = 0
  private smooth = 0
  /** Where the current run of drops began, and how fast it was there. */
  private from: { level: number; pace: number } | null = null

  constructor(steps: Step[], level: number) {
    this.steps = steps
    this.level = Math.min(Math.max(0, Math.round(level) || 0), steps.length - 1)
    // Bringing shadows back in the middle of a night would freeze the picture for a moment
    if (!this.step.shadows) this.highest = steps.findIndex((s) => !s.shadows)
  }

  get step(): Step { return this.steps[this.level] }

  /** Takes the length of one frame. True when the picture should change. */
  frame(dt: number): boolean {
    // Coming back from another app is not a slow frame
    if (dt > 1) return false
    if (this.wait > 0) { this.wait -= dt; return false }
    this.frames.push(dt)
    if ((this.elapsed += dt) < 1) return false
    // The odd long frame is something loading, not a picture that is too heavy
    const kept = this.frames.sort((a, b) => a - b).slice(0, Math.max(1, this.frames.length - Math.ceil(this.frames.length * 0.05)))
    const pace = kept.length / kept.reduce((a, b) => a + b, 0)
    const spent = this.elapsed
    this.frames = []
    this.elapsed = 0
    if (pace > this.target * 1.15) this.target = Math.min(60, pace)
    return pace < this.target * 0.92 ? this.drop(pace) : this.hold(spent)
  }

  private drop(pace: number): boolean {
    this.smooth = 0
    const far = pace < this.target * 0.75
    if (!far && ++this.shaky < 2) return false
    this.shaky = 0
    this.from ??= { level: this.level, pace }
    if (this.level < this.steps.length - 1) return this.move(Math.min(this.steps.length - 1, this.level + (far ? 2 : 1)))
    // Nothing left to give up. If none of it helped, the picture was never the problem, so it may as well look good
    const { from } = this
    this.from = null
    this.target = pace
    return pace < from.pace * 1.15 && from.level < this.level ? this.move(from.level) : false
  }

  private hold(spent: number): boolean {
    this.shaky = 0
    this.from = null
    if ((this.smooth += spent) < CLIMB_AFTER || this.level <= this.highest) return false
    this.smooth = 0
    this.level--
    this.wait = SETTLE
    return true
  }

  private move(level: number): boolean {
    this.level = this.highest = level
    this.wait = SETTLE
    return true
  }
}
