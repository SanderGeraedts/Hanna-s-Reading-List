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

/** A puff of soft noise through a band-pass sweeping from f0 to f1: the sound of paper. */
function paper(c: AudioContext, at: number, dur: number, level: number, f0: number, f1: number) {
  const n = Math.max(1, Math.floor(c.sampleRate * dur))
  const buf = c.createBuffer(1, n, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.random())
  const src = c.createBufferSource()
  src.buffer = buf
  const band = c.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = 0.9
  band.frequency.setValueAtTime(f0, at)
  band.frequency.exponentialRampToValueAtTime(f1, at + dur)
  const gain = c.createGain()
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(level, at + dur * 0.3)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  src.connect(band).connect(gain).connect(c.destination)
  src.start(at)
  src.stop(at + dur + 0.02)
}

/**
 * The Pop-up book's page turn (17 Dec 2026): a soft paper swish, then a few small flaps as the
 * pieces fold up, back ones first.
 */
export function playPageTurn(volume: number, flaps = 3) {
  if (!(volume > 0)) return
  const c = audio()
  if (!c) return
  try {
    const t = c.currentTime
    paper(c, t, 0.42, 0.22 * volume, 1400, 4200)
    for (let i = 0; i < Math.min(5, flaps); i++) paper(c, t + 0.6 + i * 0.14, 0.08, 0.12 * volume, 900, 600)
  } catch {
    /* no sound */
  }
}

/** A pull-tab sliding in its paper slot. */
export function playPaperSlide(volume: number) {
  if (!(volume > 0)) return
  const c = audio()
  if (!c) return
  try {
    paper(c, c.currentTime, 0.22, 0.12 * volume, 2400, 1200)
  } catch {
    /* no sound */
  }
}
