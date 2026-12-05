/**
 * The games' two little sounds (Hanna, 5 December 2026; first made for Tidy up): a soft pop when a thing snaps
 * home and a chime when it's done. Synthesised with the Web Audio API, like the calm
 * reading sounds (T-0156): nothing fetched. Only played when her sounds are on (the caller passes
 * volume 0 otherwise); without Web Audio, nothing.
 */

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { AudioContext?: new () => AudioContext; webkitAudioContext?: new () => AudioContext }
  const Ctx = w.AudioContext ?? w.webkitAudioContext
  if (!Ctx) return null
  try {
    ctx ??= new Ctx()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

function tone(c: AudioContext, f: number, at: number, dur: number, level: number, type: OscillatorType = 'sine', drop = 1) {
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(f, at)
  if (drop !== 1) osc.frequency.exponentialRampToValueAtTime(f * drop, at + dur * 0.6)
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(level, at + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  osc.connect(gain).connect(c.destination)
  osc.start(at)
  osc.stop(at + dur + 0.05)
}

/** A soft pop: a short, rounded blip that drops a little. */
export function playPop(volume: number) {
  if (!(volume > 0)) return
  const c = audio()
  if (!c) return
  try {
    tone(c, 660, c.currentTime, 0.14, 0.18 * volume, 'sine', 0.6)
  } catch {
    /* no sound: the game goes on */
  }
}

/** A little rising chime of three bell notes. */
export function playChime(volume: number) {
  if (!(volume > 0)) return
  const c = audio()
  if (!c) return
  try {
    const t = c.currentTime
    ;[784, 988, 1319].forEach((f, i) => {
      tone(c, f, t + i * 0.16, 1.2, 0.12 * volume)
      tone(c, f * 2.76, t + i * 0.16, 0.5, 0.025 * volume)
    })
  } catch {
    /* no sound */
  }
}
