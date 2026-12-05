import { useEffect, useRef, useState } from 'react'
import type { Instrument } from '#/lib/music/instruments'
import { pieceLength } from '#/lib/music/orchestra'
import type { PieceNote } from '#/lib/music/orchestra'
import { arrange, orchestraVolume, parseScore, partsOf } from '#/lib/music/score'
import type { Score } from '#/lib/music/score'
import { playPiece } from './playPiece'

/** The notes the year's orchestra plays for a score: her oboe and each of her instruments a part. */
export const orchestraNotes = (score: Score, instruments: readonly Instrument[]) => arrange(parseScore(score), instruments)

/**
 * ▶ for the orchestra's music (Hanna, 5 December 2026): one thing at a time, at her calm-sounds
 * volume, only ever on her press; stopped by a second press, on leaving or when the page hides.
 * `playing` is the key of what plays (a score's id), null when quiet.
 */
export function useScorePlayer(volume: number) {
  const [playing, setPlaying] = useState<string | null>(null)
  const stop = useRef<(() => void) | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const end = () => {
    stop.current?.()
    stop.current = null
    clearTimeout(timer.current)
    setPlaying(null)
  }
  useEffect(() => end, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onHide = () => document.hidden && end()
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  /** Plays `notes` under `key`; pressing the same key again stops it. */
  const play = (key: string, notes: readonly PieceNote[], instruments: readonly Instrument[]) => {
    const was = playing
    end()
    if (was === key) return
    stop.current = playPiece(notes, orchestraVolume(volume, partsOf(instruments)))
    setPlaying(key)
    timer.current = setTimeout(end, (pieceLength(notes) + 0.6) * 1000)
  }
  const playScore = (score: Score, instruments: readonly Instrument[], key = score.id) => play(key, orchestraNotes(score, instruments), instruments)
  return { playing, play, playScore, end }
}
