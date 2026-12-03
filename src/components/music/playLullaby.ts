import type { LullabyNote, NightVoice } from '#/lib/music/nightStage'

/**
 * Plays Brahms' lullaby on the night stage (TODO LIST part 17) with the Web Audio API, made by the
 * app the way the orchestra's piece is (`playPiece.ts`): soft synthesised voices, no recordings,
 * nothing fetched. Only ever started by her press; returns a stop that fades it out. Without Web
 * Audio: nothing.
 */

type Ctx = AudioContext

const audioContextClass = (): (new () => Ctx) | null => {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { AudioContext?: new () => Ctx; webkitAudioContext?: new () => Ctx }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

/** One tone: an oscillator through a gain, rising over `attack` and dying away over `decay`. */
function tone(ctx: Ctx, out: AudioNode, type: OscillatorType, f: number, t: number, level: number, attack: number, decay: number, hold = 0) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.value = f
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(level, t + attack)
  gain.gain.setTargetAtTime(0, t + attack + hold, decay / 3)
  osc.connect(gain).connect(out)
  osc.start(t)
  osc.stop(t + attack + hold + decay * 2 + 0.1)
}

function voice(ctx: Ctx, out: AudioNode, n: LullabyNote, v: NightVoice, start: number) {
  const t = start + n.at
  switch (v) {
    case 'pluck':
      // a harp or a kalimba: quick to speak, dying away
      tone(ctx, out, 'triangle', n.f, t, 0.12, 0.008, 1.1)
      tone(ctx, out, 'sine', n.f * 2, t, 0.03, 0.005, 0.5)
      break
    case 'bell':
      // a celesta, a music box, chimes: a clear tone with a bright, inharmonic shimmer
      tone(ctx, out, 'sine', n.f, t, 0.1, 0.004, 1.6)
      tone(ctx, out, 'sine', n.f * 2.76, t, 0.025, 0.003, 0.6)
      break
    case 'bowl':
      // a singing bowl: two tones a breath apart, swelling slowly and ringing long
      tone(ctx, out, 'sine', n.f, t, 0.08, 0.25, 2.4, n.dur * 0.3)
      tone(ctx, out, 'sine', n.f * 1.004, t, 0.05, 0.3, 2.4, n.dur * 0.3)
      break
    case 'flute':
      // a lullaby flute or an ocarina: a soft breath held for the note
      tone(ctx, out, 'sine', n.f, t, 0.1, 0.08, 0.25, Math.max(0, n.dur - 0.12))
      tone(ctx, out, 'triangle', n.f, t, 0.025, 0.1, 0.25, Math.max(0, n.dur - 0.12))
      break
  }
}

/** Plays the notes now, each part in its instrument's voice; the returned function stops it (a quick fade). */
export function playLullaby(notes: readonly LullabyNote[], voices: readonly NightVoice[], volume: number): () => void {
  const Klass = audioContextClass()
  if (!Klass || !notes.length) return () => {}
  let ctx: Ctx
  try {
    ctx = new Klass()
  } catch {
    return () => {}
  }
  const master = ctx.createGain()
  // her own volume (the calm sounds' slider), shared out over the parts so many never get loud
  const parts = Math.max(1, voices.length)
  master.gain.value = Math.max(0, Math.min(1, volume)) * (1.6 / Math.sqrt(parts))
  const soft = ctx.createBiquadFilter()
  soft.type = 'lowpass'
  soft.frequency.value = 3200
  soft.connect(master)
  master.connect(ctx.destination)
  void ctx.resume().catch(() => {})
  const start = ctx.currentTime + 0.1
  for (const n of notes) voice(ctx, soft, n, voices[n.part] ?? 'bell', start)
  let done = false
  return () => {
    if (done) return
    done = true
    try {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.2)
    } catch {
      /* already closed */
    }
    setTimeout(() => void ctx.close().catch(() => {}), 900)
  }
}
