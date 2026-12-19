import { AlbumLink } from './albums/openAlbum'
import { useEffect, useRef, useState } from 'react'
import { RecolourBooks } from './RecolourBooks'
import type { RecolourPatch } from './RecolourBooks'
import {
  DECOR_NAMES,
  DEFAULT_ROOM,
  MUG_COLOURS,
  NIGHT_MODES,
  ROOM_EXTRAS,
  SHELF_NUDGES,
  WALLPAPERS,
  WALL_PATTERNS,
  WOODS,
  cleanRoom,
  decorLabel,
  isNightNow,
  moveDecor,
  toggleDecor,
} from '#/lib/room'
import type { MugColour, Room, WallPattern, Wallpaper, Wood } from '#/lib/room'
import type { ShopDecorKind } from '#/lib/shelfLayout'
import { SOUNDS_HINT, SOUND_MIXES } from '#/lib/sounds'
import { SoundCredits } from './music/SoundCredits'
import { townLabel, weatherWords, windowView } from '#/lib/weather'
import type { Weather } from '#/lib/weather'
import { findTown } from '#/server/weather'
import type { TownMatch } from '#/server/weather'
import type { Book } from '#/lib/library'
import { ChristmasCollection } from './ChristmasCollection'
import { splitTreasures } from '#/lib/shelfTreasures'
import type { Treasure } from '#/lib/shelfTreasures'
import { CelebrationsSettings } from './CelebrationsSettings'
import { lemonTree } from '#/lib/lemonTree'
import { FONTS, SEASON_LOOK, THEMES, fontHref, paletteFor } from '#/lib/look'
import { localDay } from '#/lib/library'
import { seasonOf } from '#/lib/garden/seasons'
import { lookSeason } from '#/lib/seasonLook'

const KEY = 'hannas-reading-list:room'
const NONE: readonly ShopDecorKind[] = []

/**
 * Her room (Make the room yours), remembered on this device. The wallpaper
 * goes on <html data-wallpaper>, so every page's CSS can follow it.
 *
 * `owned`: the decorations she bought in the creature shop (T-0031 §11, from her choices log, so
 * the same on every device). One she hasn't seen here yet joins at the end, switched on; whether
 * it shows stays per device. Reset switches them on again and keeps them.
 */
export function useRoom(owned: readonly ShopDecorKind[] = NONE) {
  const read = () => {
    try {
      return cleanRoom(JSON.parse(localStorage.getItem(KEY) ?? 'null'), owned)
    } catch {
      return cleanRoom(DEFAULT_ROOM, owned)
    }
  }
  const [room, setState] = useState<Room>(read)
  const ownedKey = owned.join(',')
  // a purchase seen for the first time (here or synced from another device): it joins the room
  useEffect(() => {
    setState((prev) => cleanRoom(prev, owned))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownedKey])
  useEffect(() => {
    document.documentElement.dataset.wallpaper = room.wallpaper
  }, [room.wallpaper])
  /**
   * Night mode on the pages (D-0085). With `auto` it follows **the phone's own dark
   * setting**, and follows it live: turn the phone dark and the pages turn with it, without
   * a reload. It goes on <html>, so every page's CSS follows it. The 3D room keeps its own
   * evening by the clock (D-0045).
   */
  const [deviceDark, setDeviceDark] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches === true,
  )
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!m) return
    const on = () => setDeviceDark(m.matches)
    on()
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.night = isNightNow(room.night, deviceDark) ? 'on' : 'off'
  }, [room.night, deviceDark])
  /**
   * The pages' theme and font (look.ts) go on <html data-theme> and <html data-font>, so every
   * page's CSS follows them. Seasonal is worked out from today's date when the app opens. Only
   * the chosen font's stylesheet is fetched; Clean & simple needs none.
   */
  useEffect(() => {
    document.documentElement.dataset.theme = paletteFor(room.theme, localDay())
  }, [room.theme])
  // the season's soft accent on the dashboard (Hanna, 5 December 2026), from the season's first day
  useEffect(() => {
    document.documentElement.dataset.season = lookSeason(localDay())
  }, [])
  useEffect(() => {
    document.documentElement.dataset.font = room.font
    const href = fontHref(room.font)
    if (!href || document.querySelector(`link[data-look-font="${room.font}"]`)) return
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = href
    link.dataset.lookFont = room.font
    document.head.appendChild(link)
  }, [room.font])
  const setRoom = (raw: Room) => {
    const next = cleanRoom(raw, owned)
    setState(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* storage blocked: it still holds for this visit */
    }
  }
  return [room, setRoom] as const
}

/** The 🎨 Room panel: wood, wallpaper, books and decorations; the shelf changes live behind it. */
export interface DartsLookSwitch {
  on: boolean
  /** the muted line under it, only when it applies ("December: darts days from 14:00") */
  note: string | null
  onToggle: () => void
}

/** The companion row (T-0154, D-0121 §6): Dog or Shelf pet, and the link to her dog's panel. */
export interface CompanionChoice {
  /** she has met her dog (a name is saved) */
  met: boolean
  name: string
  dog: boolean
  onChoose: (dog: boolean) => void
  onOpen: (from: HTMLElement) => void
}

export function RoomPanel({
  room,
  onRoom,
  onClose,
  weather = null,
  weatherFailed = false,
  books,
  treasures,
  darts,
  companion,
  holiday,
  onRecolour,
}: {
  /** "Redo colours from covers" (BOOKS A): her press gives these patches to save; without it, no button */
  onRecolour?: (patches: RecolourPatch[]) => void
  /** her books, for the Christmas collection link (T-0146) */
  books?: Book[]
  /** her shelf treasures (shelfTreasures) and her dog's friendship points, for the Shelf treasures collection */
  treasures?: { all: readonly Treasure[]; dogPoints?: number; shelf?: readonly Treasure[]; onArrange?: () => void }
  room: Room
  onRoom: (room: Room) => void
  onClose: () => void
  /** her town's weather as the window has it (useWeather), for the town line */
  weather?: Weather | null
  weatherFailed?: boolean
  /** the darts look switch (T-0151, D-0119): only after the darts kick-off */
  darts?: DartsLookSwitch
  /** her dog (T-0154): shown once her dog settings are known */
  companion?: CompanionChoice
  /** holiday mode (30 November 2026): its dates, goal and "Pack your books" */
  holiday?: React.ReactNode
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const [xmasOpen, setXmasOpen] = useState(false)
  return (
    // no dark backdrop: she sees the shelf change behind the panel
    <section className="quick-sheet room-sheet" role="dialog" aria-label="Make the room yours">
      <div className="quick-head">
        <h2>
          <span aria-hidden>🎨</span> Your room
        </h2>
        <button className="btn icon small" aria-label="Close" onClick={onClose}>
          ×
        </button>
      </div>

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
        <span className="muted small-text">Wallpaper colour (every page)</span>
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

      {/* the pages' colours and font (look.ts, 2 Dec 2026): the 3D room keeps its own wood and wallpaper */}
      <div className="room-row" role="group" aria-label="Colours">
        <span className="muted small-text">Colours (every page)</span>
        <div className="room-choices">
          {THEMES.map(({ id, label, swatch }) => (
            <button key={id} type="button" className={`room-choice${room.theme === id ? ' active' : ''}`} aria-pressed={room.theme === id} onClick={() => onRoom({ ...room, theme: id })}>
              <span className="look-swatch" aria-hidden>
                {swatch.map((c, i) => (
                  <span key={i} style={{ background: c }} />
                ))}
              </span>
              {label}
            </button>
          ))}
        </div>
        {room.theme === 'seasonal' && (
          <span className="muted small-text">Changes by itself with the season. Now: {SEASON_LOOK[seasonOf(localDay()) ?? 'winter']}</span>
        )}
      </div>

      <div className="room-row" role="group" aria-label="Font">
        <span className="muted small-text">Font</span>
        <div className="room-choices">
          {FONTS.map(({ id, label, sample }) => (
            <button key={id} type="button" className={`room-choice look-font-choice${room.font === id ? ' active' : ''}`} aria-pressed={room.font === id} onClick={() => onRoom({ ...room, font: id })}>
              <span style={{ fontFamily: sample }}>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {companion && (
        <div className="room-row" role="group" aria-label="Your companion">
          <span className="muted small-text">Your companion</span>
          <div className="room-choices">
            <button
              type="button"
              className={`room-choice${companion.dog ? ' active' : ''}${companion.met ? '' : ' muted-choice'}`}
              aria-pressed={companion.dog}
              disabled={!companion.met}
              aria-describedby={companion.met ? undefined : 'companion-first'}
              onClick={() => !companion.dog && companion.onChoose(true)}
            >
              Dog
            </button>
            <button type="button" className={`room-choice${companion.dog ? '' : ' active'}`} aria-pressed={!companion.dog} onClick={() => companion.dog && companion.onChoose(false)}>
              Shelf pet
            </button>
          </div>
          {!companion.met && (
            <span id="companion-first" className="muted small-text">
              Meet your dog first
            </span>
          )}
          <button type="button" className="link-btn dog-link" onClick={(e) => companion.onOpen(e.currentTarget)}>
            {companion.met ? `${companion.name} and you ›` : 'Meet your dog ›'}
          </button>
        </div>
      )}

      {darts && (
        <div className="room-row" role="group" aria-label="Darts">
          <span className="muted small-text">Darts</span>
          <label className="room-toggle">
            <input type="checkbox" checked={darts.on} onChange={darts.onToggle} />
            <span>Darts look</span>
          </label>
          {darts.note && <span className="muted small-text">{darts.note}</span>}
        </div>
      )}

      {holiday}

      {/* night mode for the pages (D-0085): after dark by default, because she reads in bed */}
      <div className="room-row" role="group" aria-label="Night mode">
        <span className="muted small-text">Night mode</span>
        <div className="segmented night-pick">
          {NIGHT_MODES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className={room.night === id ? 'active' : undefined}
              aria-pressed={room.night === id}
              onClick={() => room.night !== id && onRoom({ ...room, night: id })}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* the cosy room extras (D-0045): one group, so the decorations below stay reachable on a phone */}
      <div className="room-row" role="group" aria-label="Your room">
        <span className="muted small-text">Your room</span>
        {ROOM_EXTRAS.map(({ key, label }) => (
          <div key={key} className="room-extra">
            <label className="room-toggle">
              <input type="checkbox" checked={room[key]} onChange={() => onRoom({ ...room, [key]: !room[key] })} />
              <span>{label}</span>
            </label>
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

      {/* the celebration days (Hanna, 29 November 2026): a switch for each, her birthdays, the collection */}
      <CelebrationsSettings books={books} onLeave={onClose} />

      {/* calm reading sounds (T-0156 Design C1, D-0128): off on a fresh device */}
      <div className="room-row" role="group" aria-label="Sounds">
        <span className="muted small-text">Sounds</span>
        <label className="room-toggle">
          <input type="checkbox" checked={room.calmSounds} aria-describedby="calm-sounds-hint" onChange={() => onRoom({ ...room, calmSounds: !room.calmSounds })} />
          <span>Calm reading sounds</span>
        </label>
        <p id="calm-sounds-hint" className="muted small-text room-hint">
          {SOUNDS_HINT}
        </p>
        {room.calmSounds && (
          <>
            <div className="chips" role="radiogroup" aria-label="Sounds to play">
              {SOUND_MIXES.map(({ id, label }) => (
                <button key={id} type="button" role="radio" aria-checked={room.soundMix === id} className={room.soundMix === id ? 'btn small active' : 'btn small'} onClick={() => onRoom({ ...room, soundMix: id })}>
                  {label}
                </button>
              ))}
            </div>
            <label className="room-toggle room-volume">
              <span>Volume</span>
              <input type="range" min={0} max={1} step={0.05} value={room.soundVolume} aria-label="Volume" onChange={(e) => onRoom({ ...room, soundVolume: Number(e.target.value) })} />
            </label>
          </>
        )}
        <SoundCredits />
      </div>

      {/* the shelf nudges (D-0106): their own group; a later Looks group goes after it, as its own */}
      <div className="room-row" role="group" aria-label="Shelf nudges">
        <span className="muted small-text">Shelf nudges</span>
        {SHELF_NUDGES.map(({ key, label }) => (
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
                <span>{decorLabel(room, d.kind)}</span>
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
      <div className="dashboard-bar-actions">
        <button className="btn small" onClick={() => onRoom(DEFAULT_ROOM)}>
          Reset
        </button>
        <button className="btn small primary" onClick={onClose}>
          Done
        </button>
      </div>
    </section>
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
