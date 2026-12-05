import { useMemo, useState } from 'react'
import type { Book } from '#/lib/library'
import { ROOMS, askForMoreLine, keysLeft, openRoom, readProgress, roomById, tidyRoom } from '#/lib/tidy'
import type { Room, Tidy } from '#/lib/tidy'
import { RoomThumb } from './TidyArt'
import { TidyRoom } from './TidyRoom'

interface Props {
  books: readonly Book[]
  tidy: Tidy | undefined
  /** a change to her rooms, made on them as they are now (saved with her shelf) */
  onTidyChange: (change: (now: Tidy | undefined) => Tidy | undefined) => void
  /** the room in the address (?room=), or null for all rooms */
  room: string | null
  onRoom: (id: string | null) => void
  /** 0 when her sounds are off */
  volume?: number
  /** back to the 🎲 Games page (Tidy up lives there, 5 Dec 2026) */
  onAllGames?: () => void
}

/**
 * The 🧹 Tidy up page (Hanna, 5 December 2026): her keys, the ten rooms (closed, open or tidy),
 * and the room she is tidying. A key opens the closed room she picks.
 */
export function TidyPage({ books, tidy, onTidyChange, room, onRoom, volume = 0, onAllGames }: Props) {
  const keys = keysLeft(books, tidy)
  const ask = askForMoreLine(tidy)
  const playing = roomById(room)
  const open = !!playing && !!tidy?.o.includes(playing.id)
  // halfway rooms on this device ("Carry on")
  const [halfway] = useState(() => new Set(Object.keys(readProgress().rooms)))
  const opened = useMemo(() => new Set(tidy?.o ?? []), [tidy])
  const tidied = useMemo(() => new Set(tidy?.t ?? []), [tidy])

  if (playing && open) {
    return (
      <div className="dashboard">
        <div className="tidy-page">
          <TidyRoom key={playing.id} room={playing} tidy={tidy} volume={volume} onTidied={(id) => onTidyChange((now) => tidyRoom(now, id))} onBack={() => onRoom(null)} />
        </div>
      </div>
    )
  }

  const openWithKey = (r: Room) => {
    onTidyChange((now) => openRoom(now, r.id, books))
    onRoom(r.id)
  }

  return (
    <div className="dashboard">
      <div className="tidy-page">
        <header className="challenges-head games-head">
          {onAllGames && (
            <button type="button" className="btn small" onClick={onAllGames}>
              ← All games
            </button>
          )}
          <h1>🧹 Tidy up</h1>
        </header>
        <p className="tidy-keys">
          <span aria-hidden>🗝️</span>{' '}
          {keys > 0 ? (
            <>
              <strong>
                {keys} {keys === 1 ? 'key' : 'keys'}
              </strong>{' '}
              to open a room of your choice.
            </>
          ) : (
            <>No keys right now.</>
          )}{' '}
          <span className="muted">Every book you finish gives a key.</span>
        </p>
        {ask && <p className="tidy-ask">{ask}</p>}
        <ul className="tidy-rooms">
          {ROOMS.map((r) => {
            const state = tidied.has(r.id) ? 'tidy' : opened.has(r.id) ? 'open' : 'closed'
            return (
              <li key={r.id} className={`tidy-card tidy-card-${state}`}>
                <RoomThumb room={r} state={state} />
                <div className="tidy-card-text">
                  <h2>
                    <span aria-hidden>{r.icon}</span> {r.name}
                  </h2>
                  <p className="muted small-text">{state === 'tidy' ? `All tidy. ${r.resident.name} lives here.` : r.blurb}</p>
                  {state === 'closed' ? (
                    keys > 0 ? (
                      <button type="button" className="btn small primary" onClick={() => openWithKey(r)}>
                        🗝️ Open with a key<span className="visually-hidden">: {r.name}</span>
                      </button>
                    ) : (
                      <p className="muted small-text">🔒 Closed: finish a book for a key.</p>
                    )
                  ) : (
                    <button type="button" className={`btn small${state === 'open' ? ' primary' : ''}`} onClick={() => onRoom(r.id)}>
                      {halfway.has(r.id) ? 'Carry on' : state === 'tidy' ? 'Tidy it again' : 'Tidy up'}
                      <span className="visually-hidden"> {r.name}</span>
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
