import { AlbumLink } from './albums/openAlbum'
import { useEffect, useRef, useState } from 'react'
import { DialogFoot, SidePanel, useAsk } from './Dialog'
import { RecolourBooks } from './RecolourBooks'
import type { RecolourPatch } from './RecolourBooks'
import {
  DECOR_NAMES,
  MUG_COLOURS,
  ROOM_EXTRAS,
  SHELF_NUDGES,
  WALLPAPERS,
  WALL_PATTERNS,
  WOODS,
  decorLabel,
  moveDecor,
  resetDecorating,
  toggleDecor,
} from '#/lib/room'
import type { MugColour, Room, WallPattern, Wallpaper, Wood } from '#/lib/room'
import { townLabel, weatherWords, windowView } from '#/lib/weather'
import type { Weather } from '#/lib/weather'
import { findTown } from '#/server/weather'
import type { TownMatch } from '#/server/weather'
import type { Book } from '#/lib/library'
import { ChristmasCollection } from './ChristmasCollection'
import { splitTreasures } from '#/lib/shelfTreasures'
import type { Treasure } from '#/lib/shelfTreasures'
import { lemonTree } from '#/lib/lemonTree'
import { usePhoneRoom, useUpright } from './usePhoneRoom'
import { canPin, dutchSeason, extraLine, isPinned, pinExtra, seasonRoom, tickExtra } from '#/lib/roomSeason'
import type { Season } from '#/lib/garden/seasons'

// in its own file, so the page loads it without the panel (T-0271)
export { useRoom } from './useRoom'

/**
 * The 🎨 Room panel: wood, wallpaper, books and decorations; the shelf changes live behind it. Only
 * decorating (D-0148): font, night mode, sounds, darts look, companion, holiday and
 * celebrations are on the ⚙️ Settings page.
 */
export function RoomPanel({
  room,
  season = dutchSeason(new Date()).season,
  onRoom,
  onClose,
  weather = null,
  weatherFailed = false,
  books,
  treasures,
  onRecolour,
  onSettings,
  atPins,
}: {
  /** opened from the one-time note: the pins in view at once (T-0287) */
  atPins?: boolean
  /** "⚙️ Settings ›" under the title: the Settings page (T-0274) */
  onSettings?: () => void
  /** "Redo colours from covers" (BOOKS A): her press gives these patches to save; without it, no button */
  onRecolour?: (patches: RecolourPatch[]) => void
  /** her books, for the Christmas collection link (T-0146) */
  books?: Book[]
  /** her shelf treasures (shelfTreasures) and her dog's friendship points, for the Shelf treasures collection */
  treasures?: { all: readonly Treasure[]; dogPoints?: number; shelf?: readonly Treasure[]; onArrange?: () => void }
  room: Room
  /** the season the room shows (T-0287); left out: today's */
  season?: Season
  onRoom: (room: Room) => void
  onClose: () => void
  /** her town's weather as the window has it (useWeather), for the town line */
  weather?: Weather | null
  weatherFailed?: boolean
}) {
  const [xmasOpen, setXmasOpen] = useState(false)
  // on a phone there is no ladder and no reading pile, so no switches for them; her saved ticks stay (D-0160)
  const phone = usePhoneRoom()
  // the old mug decoration hides only while the cosy one is really here
  const drawn = seasonRoom(room, season, phone)
  const screen = { phone, upright: useUpright() }
  const pins = useRef<HTMLDivElement>(null)
  const toPins = () => {
    pins.current?.scrollIntoView({ block: 'start' })
    pins.current?.focus({ preventScroll: true })
  }
  useEffect(() => {
    if (atPins) toPins()
  }, [atPins])
  const [ask, question] = useAsk()
  const reset = () => onRoom(resetDecorating(room))
  return (
    // no dark backdrop: she sees the shelf change behind the panel
    <SidePanel title="Your room" emoji="🎨" onClose={onClose} className="room-sheet">
      {onSettings && (
        <button type="button" className="link-btn room-to-settings" onClick={onSettings}>
          Font, night mode, sounds and more: <span aria-hidden>⚙️</span> Settings ›
        </button>
      )}
      {/* up here, so she sees it as the panel opens; the pins themselves are under Your room */}
      <p className="small-text room-turns">
        A few at a time, others with each season. Pin what should always stay.{' '}
        <button type="button" className="link-btn small-text" onClick={toPins}>
          Choose what stays ›
        </button>
      </p>

      <div className="room-row" role="group" aria-label="Wood">
        <span className="muted small-text">Wood</span>
        <div className="room-choices">
          {(Object.keys(WOODS) as Wood[]).map((w) => (
            <button key={w} className={`room-choice${room.wood === w ? ' active' : ''}`} aria-pressed={room.wood === w} onClick={() => onRoom({ ...room, wood: w })}>
              <span className={`room-swatch wood-${w}`} aria-hidden />
              {WOODS[w]}
            </button>
          ))}
        </div>
      </div>

      <div className="room-row" role="group" aria-label="Wallpaper colour">
        <span className="muted small-text">Wallpaper colour: on the wall of your room; the pages take its colour</span>
        <div className="room-choices">
          {(Object.keys(WALLPAPERS) as Wallpaper[]).map((w) => (
            <button key={w} className={`room-choice${room.wallpaper === w ? ' active' : ''}`} aria-pressed={room.wallpaper === w} onClick={() => onRoom({ ...room, wallpaper: w })}>
              <span className={`room-swatch paper-${w}`} aria-hidden />
              {WALLPAPERS[w]}
            </button>
          ))}
        </div>
      </div>

      {/* the 3D room's wall only (T-0239): the pages keep their own wallpaper colour */}
      <div className="room-row" role="group" aria-label="Wallpaper pattern">
        <span className="muted small-text">Wallpaper pattern (the room)</span>
        <div className="room-choices">
          {(Object.keys(WALL_PATTERNS) as WallPattern[]).map((p) => (
            <button key={p} className={`room-choice${room.wallPattern === p ? ' active' : ''}`} aria-pressed={room.wallPattern === p} onClick={() => onRoom({ ...room, wallPattern: p })}>
              <span className={`room-swatch pattern-swatch pattern-${p} on-${room.wallpaper}`} aria-hidden />
              {WALL_PATTERNS[p]}
            </button>
          ))}
        </div>
      </div>

      {/* above the decorations, so it shows on a phone without scrolling (T-0034) */}
      <div className="room-row" role="group" aria-label="Books">
        <span className="muted small-text">Books</span>
        <label className="room-toggle">
          <input type="checkbox" checked={room.detailedBooks} onChange={() => onRoom({ ...room, detailedBooks: !room.detailedBooks })} />
          <span>Detailed books</span>
        </label>
        {books && onRecolour && <RecolourBooks books={books} onRecolour={onRecolour} />}
      </div>

      {/* the cosy room extras (D-0045): one group, so the decorations below stay reachable on a phone */}
      <div ref={pins} tabIndex={-1} className="room-row room-pins" role="group" aria-label="Your room">
        <span className="muted small-text">Your room</span>
        {ROOM_EXTRAS.filter(({ key }) => !(phone && key === 'ladder')).map(({ key, label }) => (
          <div key={key} className="room-extra">
            <div className="room-extra-row">
              <label className="room-toggle">
                <input type="checkbox" aria-label={label} aria-describedby={`room-when-${key}`} checked={room[key]} onChange={() => onRoom(tickExtra(room, key))} />
                <span>
                  {label}
                  {/* whether it is here now, or when it comes back (T-0287) */}
                  <small id={`room-when-${key}`} className="room-when">
                    {extraLine(room, key, season, screen)}
                  </small>
                </span>
              </label>
              {canPin(key) && (
                <button type="button" className="room-pin" aria-pressed={isPinned(room, key)} aria-label={`Pin ${label}, always in the room`} title={isPinned(room, key) ? 'Pinned: always in the room' : 'Pin: always in the room'} onClick={() => onRoom(pinExtra(room, key))}>
                  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                    <path className="room-pin-head" d="M9 3h6l-1 6 4 4v2H6v-2l4-4z" />
                    <path d="M12 15v6" />
                  </svg>
                </button>
              )}
            </div>
            {/* a setting shows only while its switch is on, so the panel stays short (T-0144 Design) */}
            {key === 'weatherWindow' && room.weatherWindow && <TownField room={room} onRoom={onRoom} weather={weather} failed={weatherFailed} />}
            {key === 'mug' && room.mug && <MugColours room={room} onRoom={onRoom} />}
            {/* how far her lemon tree is (D-0131), from all her books */}
            {key === 'plant' && room.plant && books && <span className="muted small-text lemon-line">{lemonTree(books).label}</span>}
            {key === 'seasonal' && books && (
              <button type="button" className="link-btn small-text xmas-link" onClick={() => setXmasOpen(true)}>
                Christmas collection ›
              </button>
            )}
          </div>
        ))}
      </div>

      {/* her shelf treasures (Hanna, 29 November 2026): the 12 newest on the shelf, all of them here */}
      {/* the collection is the Souvenirs album in 📚 Albums now (Hanna, 5 Dec 2026) */}
      {treasures && <TreasuresRow all={treasures.all} shelf={treasures.shelf} onArrange={treasures.onArrange} onOpen={onClose} />}

      {/* the shelf nudges (D-0106): their own group; a later Looks group goes after it, as its own */}
      <div className="room-row" role="group" aria-label="Shelf nudges">
        <span className="muted small-text">Shelf nudges</span>
        {SHELF_NUDGES.filter(({ key }) => !(phone && key === 'readingSpot')).map(({ key, label }) => (
          <label key={key} className="room-toggle">
            <input type="checkbox" checked={room[key]} onChange={() => onRoom({ ...room, [key]: !room[key] })} />
            <span>{label}</span>
          </label>
        ))}
      </div>

      <div className="room-row">
        <span className="muted small-text">Decorations, from the top shelf down</span>
        <ol className="room-decor">
          {room.decor.map((d, i) => (
            <li key={d.kind} className={d.on ? '' : 'off'}>
              <label className="room-toggle">
                <input type="checkbox" checked={d.on} onChange={() => onRoom(toggleDecor(room, d.kind))} />
                <span>{decorLabel(drawn, d.kind)}</span>
              </label>
              <span className="room-move">
                <button className="btn icon small" aria-label={`Move ${DECOR_NAMES[d.kind]} up`} disabled={i === 0} onClick={() => onRoom(moveDecor(room, d.kind, -1))}>
                  ↑
                </button>
                <button
                  className="btn icon small"
                  aria-label={`Move ${DECOR_NAMES[d.kind]} down`}
                  disabled={i === room.decor.length - 1}
                  onClick={() => onRoom(moveDecor(room, d.kind, 1))}
                >
                  ↓
                </button>
              </span>
            </li>
          ))}
        </ol>
      </div>

      {xmasOpen && books && <ChristmasCollection books={books} onClose={() => setXmasOpen(false)} />}
      {question}
      <DialogFoot>
        <button className="btn" onClick={() => (room.pins?.length ? ask({ title: 'Reset your room? Your pins go too.', yes: 'Reset', onYes: reset }) : reset())}>
          Reset
        </button>
        <button className="btn primary" onClick={onClose}>
          Done
        </button>
      </DialogFoot>
    </SidePanel>
  )
}

/**
 * The weather window's town (D-0111 §2, T-0144 Design): typed once, looked up with Open-Meteo
 * through the server, saved in the room on this device. Never the phone's location.
 */
function TownField({ room, onRoom, weather, failed }: { room: Room; onRoom: (room: Room) => void; weather: Weather | null; failed: boolean }) {
  const town = room.weatherTown
  const [editing, setEditing] = useState(!town)
  const [text, setText] = useState(town?.name ?? '')
  const [state, setState] = useState<'idle' | 'looking' | 'matches' | 'none' | 'unreachable'>('idle')
  const [matches, setMatches] = useState<TownMatch[]>([])
  const input = useRef<HTMLInputElement>(null)
  const firstMatch = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (state === 'matches') firstMatch.current?.focus()
  }, [state])

  const choose = (m: TownMatch) => {
    onRoom({ ...room, weatherTown: { name: m.name, ...(m.country && { country: m.country }), lat: m.lat, lon: m.lon } })
    setMatches([])
    setState('idle')
    setEditing(false)
  }
  const find = async () => {
    if (state === 'looking' || text.trim().length < 2) return
    setState('looking')
    let found: TownMatch[] | null = null
    try {
      found = await findTown({ data: { query: text } })
    } catch {
      found = null
    }
    if (found === null) return setState('unreachable')
    if (found.length === 0) return setState('none')
    if (found.length === 1) return choose(found[0])
    setMatches(found.slice(0, 5))
    setState('matches')
  }

  const view = windowView({ town, weather, now: new Date() })
  const line = town ? `${townLabel(town)} · ${weatherWords(view)}` : ''
  const status =
    state === 'looking'
      ? 'Looking…'
      : state === 'none'
        ? 'No town found. Check the spelling?'
        : state === 'unreachable' || (!editing && failed && !view.live)
          ? "Can't get the weather now. Showing day and night."
          : ''

  return (
    <div className="room-setting town-field">
      {town && !editing ? (
        <div className="town-chosen">
          <span className="town-line" title={line} aria-label={line}>
            {line}
          </span>
          <button
            type="button"
            className="btn small"
            onClick={() => {
              setText(town.name)
              setEditing(true)
              setState('idle')
            }}
          >
            Change
          </button>
        </div>
      ) : (
        <form
          className="town-find"
          onSubmit={(e) => {
            e.preventDefault()
            void find()
          }}
        >
          <label className="town-label">
            <span className="muted small-text">Your town</span>
            <input
              ref={input}
              className="input"
              type="text"
              autoComplete="off"
              placeholder="e.g. Utrecht"
              value={text}
              maxLength={100}
              onChange={(e) => {
                setText(e.target.value)
                if (state !== 'looking') setState('idle')
              }}
            />
          </label>
          <button type="submit" className="btn small" disabled={state === 'looking'}>
            Find
          </button>
        </form>
      )}
      {state === 'matches' && (
        <ul
          className="town-matches"
          aria-label="Towns found"
          onKeyDown={(e) => {
            if (e.key !== 'Escape') return
            // back to the field, without closing the panel
            e.stopPropagation()
            setState('idle')
            setMatches([])
            input.current?.focus()
          }}
        >
          {matches.map((m, i) => {
            const label = [m.name, m.region, m.country].filter(Boolean).join(', ')
            return (
              <li key={`${m.lat},${m.lon}`}>
                <button type="button" className="room-choice town-match" ref={i === 0 ? firstMatch : undefined} aria-label={label} onClick={() => choose(m)}>
                  <span className="town-line">{label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <p className="muted small-text town-status" role="status" aria-live="polite">
        {status}
      </p>
      <p className="muted small-text town-note">Only on this device.</p>
    </div>
  )
}

/** The mug's pastels: six named round swatches, the chosen one with the app's gold ring. */
function MugColours({ room, onRoom }: { room: Room; onRoom: (room: Room) => void }) {
  return (
    <div className="room-setting mug-colours" role="group" aria-label="Mug colour">
      <span className="muted small-text" aria-hidden>
        Mug colour
      </span>
      <div className="mug-swatches">
        {(Object.keys(MUG_COLOURS) as MugColour[]).map((c) => (
          <button
            key={c}
            type="button"
            className={`mug-swatch${room.mugColour === c ? ' active' : ''}`}
            aria-pressed={room.mugColour === c}
            aria-label={MUG_COLOURS[c].label}
            title={MUG_COLOURS[c].label}
            onClick={() => room.mugColour !== c && onRoom({ ...room, mugColour: c })}
          >
            <span style={{ background: MUG_COLOURS[c].hex }} aria-hidden />
          </button>
        ))}
      </div>
    </div>
  )
}

/** The Shelf treasures line in the room panel: how many she has and the way to the collection. */
function TreasuresRow({ all, shelf: onShelf, onArrange, onOpen }: { all: readonly Treasure[]; shelf?: readonly Treasure[]; onArrange?: () => void; onOpen: () => void }) {
  const split = splitTreasures(all)
  // what really stands on the shelf (her arrangement and the holiday keepsakes, 5 Dec 2026)
  const shelf = onShelf ?? split.shelf
  const collection = onShelf ? all.filter((t) => !onShelf.some((s) => s.key === t.key)) : split.collection
  return (
    <div className="room-row" role="group" aria-label="Shelf treasures">
      <span className="muted small-text">Shelf treasures</span>
      <p className="small-text room-hint">
        {all.length === 0 && shelf.length === 0 ? 'Earn little treasures for your shelf: a keepsake from every 5-star book, a trophy for a finished series, and more.' : `${shelf.length} on your shelf${collection.length ? `, ${collection.length} more in the collection` : ''}.`}
      </p>
      <AlbumLink id="souvenirs" label="Shelf treasures" before={onOpen} />
      {/* Arrange treasures (Hanna, 5 Dec 2026): put them where she wants on the shelf */}
      {onArrange && shelf.length + collection.length > 0 && (
        <button type="button" className="btn small" onClick={onArrange}>
          Arrange treasures
        </button>
      )}
    </div>
  )
}
