import { useEffect, useRef } from 'react'
import { MOOD_FILES, WOODWIND_SCALE, moodOf, nextNote, noteGap } from '#/lib/sounds'
import type { Mood, SoundMix } from '#/lib/sounds'
import { quackCount, quackGap } from '#/lib/garden/gardenSounds'

/**
 * Calm reading sounds (T-0156 Design C2, D-0128): while her switch is on and the app is visible,
 * soft woodwind notes made with the Web Audio API and one quiet mood loop. Nothing at all happens
 * while the switch is off: no audio context, no fetch. Sound starts only after a tap (the switch's
 * own, or after a reload her first tap anywhere); it fades out when the tab is hidden and back in
 * when she returns. A recording that can't load leaves only the woodwinds, with no error text.
 */

type Ctx = AudioContext

const audioContextClass = (): (new () => Ctx) | null => {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { AudioContext?: new () => Ctx; webkitAudioContext?: new () => Ctx }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

interface Engine {
  ctx: Ctx
  master: GainNode
  mood: AudioNode | null
  moodGain: GainNode
  timer: ReturnType<typeof setTimeout> | undefined
  last: number
  mix: SoundMix
}

/** One soft woodwind note: a breathy oboe- or clarinet-like voice, slow attack, long release. */
function playNote(e: Engine) {
  const { ctx } = e
  e.last = nextNote(e.last, Math.random())
  const f = WOODWIND_SCALE[e.last] * (Math.random() < 0.3 ? 0.5 : 1)
  const t = ctx.currentTime
  const out = ctx.createGain()
  out.gain.setValueAtTime(0, t)
  out.gain.linearRampToValueAtTime(0.16, t + 0.5)
  out.gain.setTargetAtTime(0, t + 1.6, 0.6)
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = f * 3
  // clarinet-ish (odd harmonics, a square softened) or oboe-ish (a reedier saw softened)
  const osc = ctx.createOscillator()
  osc.type = Math.random() < 0.5 ? 'square' : 'sawtooth'
  osc.frequency.value = f
  const vibrato = ctx.createOscillator()
  const depth = ctx.createGain()
  vibrato.frequency.value = 4.8
  depth.gain.value = f * 0.004
  vibrato.connect(depth).connect(osc.frequency)
  osc.connect(filter).connect(out).connect(e.master)
  osc.start(t)
  vibrato.start(t)
  osc.stop(t + 4.5)
  vibrato.stop(t + 4.5)
}

/**
 * One soft duck quack, made here (Hanna, 3 Dec: no recording): a reedy voice through a nasal band
 * filter, the pitch dropping a little, a short swell; one to three in a row, quiet under the loop.
 */
function playQuack(e: Engine) {
  const { ctx } = e
  const n = quackCount(Math.random())
  for (let i = 0; i < n; i++) {
    const t = ctx.currentTime + i * 0.26 + Math.random() * 0.05
    const f = 430 + Math.random() * 60
    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(f, t)
    osc.frequency.exponentialRampToValueAtTime(f * 0.72, t + 0.18)
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 1100
    band.Q.value = 4
    const out = ctx.createGain()
    out.gain.setValueAtTime(0, t)
    out.gain.linearRampToValueAtTime(0.22, t + 0.03)
    out.gain.setTargetAtTime(0, t + 0.1, 0.05)
    osc.connect(band)
    band.connect(out)
    out.connect(e.moodGain)
    osc.start(t)
    osc.stop(t + 0.4)
    osc.onended = () => out.disconnect()
  }
}

/** The winter's soft wind, made here: filtered noise with a slow swell. */
function windSource(ctx: Ctx): AudioNode {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
    data[i] = last * 3.5
  }
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.loop = true
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 500
  band.Q.value = 0.7
  const lfo = ctx.createOscillator()
  const lfoGain = ctx.createGain()
  lfo.frequency.value = 0.08
  lfoGain.gain.value = 250
  lfo.connect(lfoGain).connect(band.frequency)
  src.connect(band)
  src.start()
  lfo.start()
  return band
}

async function moodSource(ctx: Ctx, mood: Mood): Promise<AudioNode | null> {
  if (mood === 'winter-wind') return windSource(ctx)
  const file = MOOD_FILES[mood]
  if (!file) return null
  try {
    const res = await fetch(file)
    if (!res.ok) return null
    const buffer = await ctx.decodeAudioData(await res.arrayBuffer())
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.loop = true
    src.start()
    return src
  } catch {
    // offline, or the file can't be played: only the woodwinds (Design C2)
    return null
  }
}

export function useCalmSounds({ on, mix, volume, mood, quack = false }: { on: boolean; mix: SoundMix; volume: number; mood?: Mood; quack?: boolean }) {
  const engine = useRef<Engine | null>(null)
  const level = volume * 0.6

  // start (on her tap) and stop (fade out in 1 s)
  useEffect(() => {
    if (!on) {
      const e = engine.current
      if (!e) return
      clearTimeout(e.timer)
      e.master.gain.setTargetAtTime(0, e.ctx.currentTime, 0.3)
      const ctx = e.ctx
      engine.current = null
      const t = setTimeout(() => void ctx.close().catch(() => {}), 1200)
      return () => clearTimeout(t)
    }
    const Klass = audioContextClass()
    if (!Klass) return
    let gone = false
    const start = () => {
      if (gone) return
      if (!engine.current) {
        try {
          const ctx = new Klass()
          const master = ctx.createGain()
          master.gain.value = 0
          master.connect(ctx.destination)
          const moodGain = ctx.createGain()
          moodGain.gain.value = 0.5
          moodGain.connect(master)
          engine.current = { ctx, master, mood: null, moodGain, timer: undefined, last: 3, mix }
        } catch {
          return
        }
      }
      const e = engine.current!
      void e.ctx.resume().catch(() => {})
      if (e.ctx.state !== 'closed') e.master.gain.setTargetAtTime(document.hidden ? 0 : level, e.ctx.currentTime, 1)
    }
    start()
    // after a reload the browser waits for her first tap anywhere; nothing tells her to tap
    const onTap = () => start()
    window.addEventListener('pointerdown', onTap)
    window.addEventListener('keydown', onTap)
    return () => {
      gone = true
      window.removeEventListener('pointerdown', onTap)
      window.removeEventListener('keydown', onTap)
    }
  }, [on]) // eslint-disable-line react-hooks/exhaustive-deps

  // the volume
  useEffect(() => {
    const e = engine.current
    if (e && !document.hidden) e.master.gain.setTargetAtTime(level, e.ctx.currentTime, 0.2)
  }, [level])

  // what plays: woodwinds, the mood loop, or both
  useEffect(() => {
    if (!on) return
    let gone = false
    let wait: ReturnType<typeof setInterval> | undefined
    const setUp = () => {
      const e = engine.current
      if (!e) return false
      e.mix = mix
      clearTimeout(e.timer)
      if (mix !== 'nature') {
        const tick = () => {
          if (gone || engine.current !== e) return
          if (e.ctx.state === 'running' && !document.hidden) playNote(e)
          e.timer = setTimeout(tick, noteGap(Math.random()) * 1000)
        }
        e.timer = setTimeout(tick, 600)
      }
      if (e.mood) {
        e.mood.disconnect()
        e.mood = null
      }
      if (mix !== 'woodwinds')
        void moodSource(e.ctx, mood ?? moodOf()).then((node) => {
          if (gone || engine.current !== e || !node) return node?.disconnect()
          node.connect(e.moodGain)
          e.mood = node
        })
      return true
    }
    // the context comes with her first tap: set up as soon as it is there
    if (!setUp()) wait = setInterval(() => setUp() && clearInterval(wait), 500)
    return () => {
      gone = true
      clearInterval(wait)
      const e = engine.current
      if (e) {
        clearTimeout(e.timer)
        e.mood?.disconnect()
        e.mood = null
      }
    }
  }, [on, mix, mood])

  // the ducks at the garden pond: a soft quack now and then, with the nature loop only
  useEffect(() => {
    if (!on || !quack || mix === 'woodwinds') return
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      const e = engine.current
      if (e && e.ctx.state === 'running' && !document.hidden) playQuack(e)
      timer = setTimeout(tick, quackGap(Math.random()) * 1000)
    }
    timer = setTimeout(tick, 4000 + Math.random() * 6000)
    return () => clearTimeout(timer)
  }, [on, quack, mix])

  // a hidden tab or a locked phone: fade out; back: fade in
  useEffect(() => {
    if (!on) return
    const onVisible = () => {
      const e = engine.current
      if (!e) return
      if (document.hidden) e.master.gain.setTargetAtTime(0, e.ctx.currentTime, 0.4)
      else {
        void e.ctx.resume().catch(() => {})
        e.master.gain.setTargetAtTime(level, e.ctx.currentTime, 1)
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [on, level])
}

/**
 * Mounted once on the shelf page: plays nothing until her switch is on. `mood` sets the mood loop
 * instead of the room's (the garden's own sounds, Garden part 2); left out: the room's. `quack`: the
 * ducks are at the garden pond today.
 */
export function CalmSounds({ on, mix, volume, mood, quack }: { on: boolean; mix: SoundMix; volume: number; mood?: Mood; quack?: boolean }) {
  useCalmSounds({ on, mix, volume, mood, quack })
  return null
}
