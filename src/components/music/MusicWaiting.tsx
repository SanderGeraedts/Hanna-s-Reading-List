import { useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { orchestra } from '#/lib/garden/music'
import { freshPiece, learnedLine, seenMark } from '#/lib/music/repertoire'
import { musicAskLine } from '#/lib/music/seasonMusic'
import { useScorePlayer } from './useScorePlayer'
import { useSeat } from '../SeatContext'
import { seatIn } from '#/lib/music/seat'

/** This device's "seen" marks: the year and how many pieces she has heard about, and the ask's year. */
export const MUSIC_LEARNED_SEEN = 'hannas-reading-list:music-learned-seen'
export const MUSIC_ASK_SEEN = 'hannas-reading-list:music-ask-seen'

const read = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* storage blocked: it still holds for this visit */
  }
}

/**
 * The music's lines in Waiting for you (Hanna, 5 December 2026):
 * - "Your orchestra learned Morning Mood! ▶ Listen", once per new piece on this device. Nothing
 *   plays until she presses ▶ Listen; Nice puts it away.
 * - In the month before the intocht of a year without its own music batch: "Time to ask for a new
 *   batch of Sinterklaas and Christmas music!", until Not now (that year, this device).
 * Undefined when there is nothing to say, so the dashboard can leave the block out.
 */
export function useMusicWaiting(books: readonly Book[], today: string, volume: number): React.ReactNode | undefined {
  const year = Number(today.slice(0, 4))
  const musicians = useMemo(() => orchestra(books, year, today), [books, year, today])
  const [seen, setSeen] = useState(() => read(MUSIC_LEARNED_SEEN))
  const [askSeen, setAskSeen] = useState(() => read(MUSIC_ASK_SEEN))
  // the piece stays on the card while she listens, even though it now counts as seen
  const [heard, setHeard] = useState<string | null>(null)
  const player = useScorePlayer(volume)
  const her = seatIn(useSeat().seat, year)
  const instruments = musicians.map((m) => m.instrument)

  const fresh = freshPiece(year, musicians.length, seen)
  const piece = fresh ?? (heard ? (freshPiece(year, musicians.length, null) ?? null) : null)
  const ask = musicAskLine(today)
  const askShown = ask && askSeen !== String(ask.year)
  if (!piece && !askShown) return undefined

  const markSeen = () => {
    const mark = seenMark(year, musicians.length)
    write(MUSIC_LEARNED_SEEN, mark)
    setSeen(mark)
  }
  const on = !!piece && player.playing === piece.id
  return (
    <ul className="waiting-list music-waiting">
      {piece && (
        <li>
          <span className="badge-icon" aria-hidden>
            🎻
          </span>
          <div className="waiting-info">
            <p className="waiting-title">
              <strong>{learnedLine(piece)}</strong>
            </p>
            <p className="muted small-text">
              {piece.composer}. {piece.story}
            </p>
            <div className="chips">
              <button
                type="button"
                className="btn small primary"
                aria-pressed={on}
                onClick={() => {
                  setHeard(piece.id)
                  markSeen()
                  player.playScore(piece, instruments, her)
                }}
              >
                {on ? '■ Stop' : '▶ Listen'}
              </button>
              <button
                type="button"
                className="btn small"
                onClick={() => {
                  player.end()
                  setHeard(null)
                  markSeen()
                }}
              >
                Nice
              </button>
            </div>
          </div>
        </li>
      )}
      {askShown && (
        <li>
          <span className="badge-icon" aria-hidden>
            🎶
          </span>
          <div className="waiting-info">
            <p className="waiting-title">
              <strong>{ask.line}</strong>
            </p>
            <div className="chips">
              <button
                type="button"
                className="btn small"
                onClick={() => {
                  write(MUSIC_ASK_SEEN, String(ask.year))
                  setAskSeen(String(ask.year))
                }}
              >
                Not now
              </button>
            </div>
          </div>
        </li>
      )}
    </ul>
  )
}
