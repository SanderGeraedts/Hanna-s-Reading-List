import { useEffect, useState } from 'react'
import { ROOM_EXTRAS } from '#/lib/room'
import type { Room, RoomExtra } from '#/lib/room'
import { waiting } from '#/lib/roomSeason'
import { TURNS_TOLD_KEY } from '#/lib/roomTurns'
import type { Screen } from '#/lib/roomSeason'
import type { Season } from '#/lib/garden/seasons'
import { usePhoneRoom, useUpright } from './usePhoneRoom'

const list = (words: string[]) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`)
const name = (key: RoomExtra) => (key === 'ladder' ? 'ladder' : ROOM_EXTRAS.find((e) => e.key === key)!.label.toLowerCase().replace(' & ', ' and '))

/** What the note says: what left the room and when it comes back; null when nothing did. */
export function turnsText(room: Room, season: Season, screen?: Screen): string | null {
  const back = waiting(room, season, screen)
  if (back.length === 0) return null
  return `Your room now takes turns with the seasons. ${back.map((w) => `Back in ${w.season}: ${list(w.keys.map(name))}.`).join(' ')} Pin what should always stay.`
}

/**
 * The one note about the room taking turns (T-0287, UX review), at the first opening only. It takes no focus and
 * stands under the header, away from the round buttons.
 */
export function RoomTurnsNote({ room, season, onPins, onClose }: { room: Room; season: Season; onPins: () => void; onClose: () => void }) {
  const phone = usePhoneRoom()
  const upright = useUpright()
  // put in after the empty status line is there, so a screen reader reads it out
  const [text, setText] = useState<string | null>(null)
  useEffect(() => {
    setText(turnsText(room, season, { phone, upright }))
    try {
      localStorage.setItem(TURNS_TOLD_KEY, '1')
    } catch {
      /* storage blocked: turnsUntold says no then */
    }
    // as the room was when she opened the app: it says what left it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className={`room-turns-note${text ? '' : ' empty-note'}`}>
      <p role="status" aria-live="polite">
        {text}
      </p>
      {text && (
        <div className="room-turns-actions">
          <button type="button" className="btn primary" onClick={onPins}>
            Choose what stays
          </button>
          <button type="button" className="btn" onClick={onClose}>
            OK
          </button>
        </div>
      )}
    </div>
  )
}
