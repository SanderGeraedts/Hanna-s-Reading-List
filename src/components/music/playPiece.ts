import type { PieceNote } from '#/lib/music/orchestra'

/**
 * Plays the orchestra's short piece (Orchestra tab, ▶ Play) with the Web Audio API, in the same
 * soft synthesised voices as the calm reading sounds (T-0156): no recordings, nothing fetched.
 * Only ever started by her press; returns a stop that fades it out. Without Web Audio: nothing.
 */

type Ctx = AudioContext

const audioContextClass = (): (new () => Ctx) | null => {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { AudioContext?: new () => Ctx; webkitAudioContext?: new () => Ctx }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

function voice(ctx: Ctx, out: AudioNode, n: PieceNote, start: number) {
  const t = start + n.at
  const gain = ctx.createGain()
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  const osc = ctx.createOscillator()
  osc.frequency.value = n.f
  let level = 0.12
  let attack = 0.06
  let release = n.dur
  switch (n.voice) {
    case 'oboe':
      osc.type = 'sawtooth'
      filter.frequency.value = n.f * 3
      level = 0.13
      break
    case 'clarinet':
      // her clarinet (T-0281): only odd overtones, rounded off: hollow where the oboe is reedy. The
      // level gives the same loudness as her oboe above (RMS after the filter, playPiece.test.ts)
      osc.type = 'square'
      filter.frequency.value = n.f * 1.8
      level = 0.0715
      break
    case 'woodwinds':
      osc.type = 'square'
      filter.frequency.value = n.f * 2.5
      level = 0.06
      break
    case 'strings':
      osc.type = 'sawtooth'
      filter.frequency.value = n.f * 2
      level = 0.05
      attack = 0.35
      break
    case 'brass':
      osc.type = 'sawtooth'
      filter.frequency.value = n.f * 4
      level = 0.07
      attack = 0.08
      break
    case 'percussion':
      // a soft timpani-like thump: a low sine that drops a little and dies away
      osc.type = 'sine'
      osc.frequency.setValueAtTime(n.f * 1.2, t)
      osc.frequency.exponentialRampToValueAtTime(n.f, t + 0.15)
      filter.frequency.value = 800
      level = 0.22
      attack = 0.005
      release = 0.4
      break
  }
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(level, t + attack)
  gain.gain.setTargetAtTime(0, t + Math.max(attack, release * 0.7), release * 0.25 + 0.05)
  osc.connect(filter).connect(gain).connect(out)
  osc.start(t)
  osc.stop(t + n.dur + 1)
}

/** Plays the notes now; the returned function stops it (a quick fade). */
export function playPiece(notes: readonly PieceNote[], volume = 0.6): () => void {
  const Klass = audioContextClass()
  if (!Klass) return () => {}
  let ctx: Ctx
  try {
    ctx = new Klass()
  } catch {
    return () => {}
  }
  const master = ctx.createGain()
  master.gain.value = volume
  master.connect(ctx.destination)
  void ctx.resume().catch(() => {})
  const start = ctx.currentTime + 0.1
  for (const n of notes) voice(ctx, master, n, start)
  let done = false
  return () => {
    if (done) return
    done = true
    try {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.15)
    } catch {
      /* already closed */
    }
    setTimeout(() => void ctx.close().catch(() => {}), 700)
  }
}
