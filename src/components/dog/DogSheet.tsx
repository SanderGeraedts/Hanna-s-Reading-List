import { AlbumLink } from '../albums/openAlbum'
import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react'
import { cutName, nameLength } from '#/lib/dog/store'
import {

  CARE_CAP,
  LAST_TRICK,
  LEVEL_TRICKS,
  MOOD_LINES,
  TRICK_NAMES,
  WALK_TRICKS,
  levelName,
  towardNext,
  towardWords,
  trickOfLevel,
} from '#/lib/dog/friendship'
import type { CareAction, Trick } from '#/lib/dog/friendship'
import { DEFAULT_COLOURS, useDog } from './DogContext'
import type { DogApi } from './DogContext'
import { DogPortrait } from './DogPortrait'
import { HerToys, PostcardDialog, WalksSection } from './DogWalks'
import { AGE_MAX, HABITS, QUIRK_MAX, SPOTS, TREATS, cleanQuirk } from '#/lib/dog/about'
import type { About } from '#/lib/dog/about'
import { TOYS } from '#/lib/dog/walks'
import { OUTFITS } from '#/lib/dog/outfits'

/**
 * Her dog's panels (T-0154 Design §4, §5, §7): "Meet your dog" the first time (nothing saved
 * before Done), then "<name> and you": the friendship heart, today's care, her tricks and her
 * look. In the place and style of the 🎨 panel; a dialog with focus kept inside, Esc closes and
 * focus goes back to where it came from.
 */
export function DogSheet() {
  const dog = useDog()
  if (!dog?.panel) return null
  return dog.panel === 'meet' && !dog.met ? <MeetSheet dog={dog} /> : dog.met ? <FriendSheet dog={dog} /> : null
}

/** A dialog shell: focus to the heading on open, Tab stays inside, Esc closes. */
function Sheet({ label, title, onClose, children, low = false }: { label: string; title: ReactNode; onClose: () => void; children: ReactNode; low?: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const head = useRef<HTMLHeadingElement>(null)
  const headId = useId()
  useEffect(() => {
    head.current?.focus()
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const trap = (e: ReactKeyboardEvent) => {
    if (e.key !== 'Tab' || !ref.current) return
    const all = [...ref.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]')]
    if (!all.length) return
    const first = all[0]
    const last = all[all.length - 1]
    if (e.shiftKey && (document.activeElement === first || document.activeElement === head.current)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }
  return (
    <section ref={ref} className={`quick-sheet room-sheet dog-sheet${low ? ' lowered' : ''}`} role="dialog" aria-label={label} aria-labelledby={headId} onKeyDown={trap}>
      <div className="quick-head">
        <h2 id={headId} ref={head} tabIndex={-1}>
          {title}
        </h2>
        <button type="button" className="btn icon small" aria-label="Close" onClick={onClose}>
          ×
        </button>
      </div>
      {children}
    </section>
  )
}

const SWATCHES = [
  { label: 'Coat', aria: 'Coat colour' },
  { label: 'Feathering', aria: 'Feathering colour' },
  { label: 'Nose & eyes', aria: 'Nose and eyes colour' },
] as const

function Swatches({ colours, onChange }: { colours: readonly string[]; onChange: (c: string[]) => void }) {
  return (
    <>
      <div className="dog-swatches">
        {SWATCHES.map((s, i) => (
          <label key={s.label} className="dog-swatch">
            <input
              type="color"
              aria-label={s.aria}
              value={colours[i]}
              onChange={(e) => {
                const next = [...colours]
                next[i] = e.target.value
                onChange(next)
              }}
            />
            <span className="small-text">{s.label}</span>
          </label>
        ))}
      </div>
      <button type="button" className="link-btn small-text" onClick={() => onChange([...DEFAULT_COLOURS])}>
        Back to her own colours
      </button>
    </>
  )
}

function NameField({ value, onChange, id }: { value: string; onChange: (s: string) => void; id: string }) {
  return (
    <input
      id={id}
      className="dog-name-input"
      type="text"
      placeholder="Her name"
      autoComplete="off"
      value={value}
      // at most 20 characters she sees (an emoji counts as one): extra characters are simply not taken
      onChange={(e) => onChange(nameLength(e.target.value) > 20 ? cutName(e.target.value) : e.target.value)}
    />
  )
}

function MeetSheet({ dog }: { dog: DogApi }) {
  const [name, setName] = useState('')
  const [colours, setColours] = useState<string[]>([...DEFAULT_COLOURS])
  const nameId = useId()
  const ok = name.trim().length > 0
  return (
    <Sheet label="Meet your dog" title="Meet your dog" onClose={dog.closePanel}>
      <div className="dog-meet-portrait">
        <DogPortrait colours={colours} size={88} />
      </div>
      <div className="room-row">
        <label className="muted small-text" htmlFor={nameId}>
          What's her name?
        </label>
        <NameField id={nameId} value={name} onChange={setName} />
      </div>
      <div className="room-row" role="group" aria-label="Her colours">
        <span className="muted small-text">Her colours</span>
        <Swatches colours={colours} onChange={setColours} />
      </div>
      <div className="dashboard-bar-actions">
        <button type="button" className="btn small primary" disabled={!ok} onClick={() => dog.meet(name.trim(), colours)}>
          Done
        </button>
      </div>
    </Sheet>
  )
}

/** The friendship heart: fills from the bottom in lilac; full with a gold edge at Best friend. */
function Heart({ share, best }: { share: number; best: boolean }) {
  const id = useId().replace(/:/g, '')
  const h = 30 * share
  return (
    <svg className="dog-heart" width="56" height="56" viewBox="0 0 32 32" aria-hidden focusable="false">
      <defs>
        <clipPath id={`h${id}`}>
          <path d="M16 29 C5 21 2 15 2 10 C2 5.5 5.5 3 9 3 C12 3 14.5 5 16 7.5 C17.5 5 20 3 23 3 C26.5 3 30 5.5 30 10 C30 15 27 21 16 29 Z" />
        </clipPath>
      </defs>
      <path d="M16 29 C5 21 2 15 2 10 C2 5.5 5.5 3 9 3 C12 3 14.5 5 16 7.5 C17.5 5 20 3 23 3 C26.5 3 30 5.5 30 10 C30 15 27 21 16 29 Z" fill="var(--pastel-lilac-soft)" />
      <rect x="0" y={31 - h} width="32" height={h + 1} fill="var(--pastel-lilac)" clipPath={`url(#h${id})`} />
      <path
        d="M16 29 C5 21 2 15 2 10 C2 5.5 5.5 3 9 3 C12 3 14.5 5 16 7.5 C17.5 5 20 3 23 3 C26.5 3 30 5.5 30 10 C30 15 27 21 16 29 Z"
        fill="none"
        stroke={best ? '#e2b53c' : 'var(--pastel-lilac)'}
        strokeWidth={best ? 1.4 : 1}
      />
    </svg>
  )
}

const TILES: Array<{ action: CareAction; icon: string; word: string }> = [
  { action: 'walk', icon: '🐾', word: 'Walk' },
  { action: 'pet', icon: '💜', word: 'Pet' },
  { action: 'wash', icon: '🫧', word: 'Bath' },
  { action: 'brush', icon: '🪮', word: 'Brush' },
  { action: 'biscuit', icon: '🦴', word: 'Biscuit' },
  { action: 'fetch', icon: '🎾', word: 'Fetch' },
]

function Dots({ n, cap }: { n: number; cap: number }) {
  return (
    <span className="dog-dots" aria-hidden>
      {Array.from({ length: cap }, (_, i) => (
        <span key={i} className={i < n ? 'on' : ''} />
      ))}
    </span>
  )
}

const SHOWN_KEY = 'hannas-reading-list:dog-level-shown'
const readShown = (): { day: string; level: number } | null => {
  try {
    return JSON.parse(localStorage.getItem(SHOWN_KEY) ?? 'null')
  } catch {
    return null
  }
}

function FriendSheet({ dog }: { dog: DogApi }) {
  const [said, setSaid] = useState('')
  const [low, setLow] = useState(false)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(dog.name)
  const nameId = useId()
  const lowTimer = useRef<number | null>(null)
  const level = dog.level
  const best = dog.bestFriend
  const share = best ? 1 : towardNext(dog.dog.p)
  const next = best ? null : levelName(level + 1)
  const words = towardWords(share)
  const heartLine = best ? `Friendship: Best friend, level 10 of 10.` : `Friendship: ${levelName(level)}, level ${level} of 10. ${words[0].toUpperCase()}${words.slice(1)} to ${next}.`
  // a level reached: shown here for the rest of that day, and its trick plays once
  const [shown, setShown] = useState(readShown)
  const [card, setCard] = useState<string | null>(null)
  // before a pick (and while a finish party waits) Walks is the first thing she sees
  const walksFirst = !dog.walk.view
  const walks = <WalksSection dog={dog} onOpenCard={setCard} />
  useEffect(() => {
    if (!dog.newLevel) return
    const s = { day: dog.today, level: dog.newLevel }
    try {
      localStorage.setItem(SHOWN_KEY, JSON.stringify(s))
    } catch {
      /* storage blocked */
    }
    setShown(s)
    const t = trickOfLevel(dog.newLevel)
    if (t) dog.play({ kind: 'trick', trick: t })
    dog.seenLevel()
  }, [dog.newLevel]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => void (lowTimer.current !== null && window.clearTimeout(lowTimer.current)), [])
  const reached = shown && shown.day === dog.today && shown.level === level ? level : null
  const learned = reached ? trickOfLevel(reached) : undefined

  const count = (a: CareAction) => (dog.dog.d === dog.today && dog.dog.a ? Number(dog.dog.a[['walk', 'pet', 'wash', 'brush', 'biscuit', 'fetch'].indexOf(a)]) : 0)
  const doCare = (action: Exclude<CareAction, 'walk'>) => {
    const r = dog.care(action)
    if (!r) {
      setSaid("You're offline: try again in a moment.")
      return
    }
    setSaid(r.grew ? 'She loves it!' : 'She loves it! Friendship grows again tomorrow.')
    // on a phone the sheet lowers to a slim bar while she does it in the room
    if (window.matchMedia?.('(max-width: 640px)').matches) {
      setLow(true)
      if (lowTimer.current !== null) window.clearTimeout(lowTimer.current)
      lowTimer.current = window.setTimeout(() => setLow(false), 3000)
    }
  }
  const knows = new Set(dog.tricks)
  const later: Array<{ trick: Trick; why: string }> = [
    ...LEVEL_TRICKS.filter(([, t]) => !knows.has(t)).map(([l, t]) => ({ trick: t, why: `Learns at ${levelName(l)}` })),
    ...WALK_TRICKS.filter((t) => !knows.has(t)).map((t) => ({ trick: t, why: 'After a finished walk' })),
    ...(knows.has(LAST_TRICK) ? [] : [{ trick: LAST_TRICK, why: 'A secret for Best friends' }]),
  ]

  if (low)
    return (
      <section className="quick-sheet room-sheet dog-sheet lowered" role="dialog" aria-label={`${dog.name} and you`}>
        <button type="button" className="dog-bar" onClick={() => setLow(false)}>
          {dog.name} and you ˄
        </button>
        <p className="visually-hidden" aria-live="polite">
          {said}
        </p>
      </section>
    )

  return (
    <Sheet
      label={`${dog.name} and you`}
      onClose={dog.closePanel}
      title={
        <span className="dog-head">
          <DogPortrait colours={dog.colours} size={40} heart={best} outfit={dog.outfits.worn} />
          <span className="dog-head-name">{dog.name} and you</span>
        </span>
      }
    >
      <p className="muted small-text dog-mood">{MOOD_LINES[dog.mood]}</p>
      {dog.dayLine && <p className="small-text dog-day-line">{dog.dayLine}</p>}
      {walksFirst && walks}

      <div className="dog-friend" role="img" aria-label={heartLine}>
        <Heart share={share} best={best} />
        <div className="dog-friend-text">
          <strong>{levelName(level)}</strong>
          {best ? (
            <span className="small-text">Forever. 💛</span>
          ) : (
            <>
              <span className="dog-bar-track" aria-hidden>
                <span style={{ width: `${Math.round(share * 100)}%` }} />
              </span>
              <span className="muted small-text">Next: {next}</span>
            </>
          )}
        </div>
      </div>
      {reached && (
        <p className="small-text dog-reached">
          You're {levelName(reached)} now! 💜{learned && ` She learned ${TRICK_NAMES[learned]}.`}
        </p>
      )}

      <div className="room-row" role="group" aria-label="Today">
        <span className="muted small-text">Today</span>
        <div className="dog-tiles">
          {TILES.map(({ action, icon, word }) => {
            const n = count(action)
            const cap = CARE_CAP[action]
            if (action === 'walk') {
              const text = dog.muddy ? 'Muddy paws' : dog.walked ? 'Done ✓' : 'After your first pages'
              return (
                <div key={action} className="dog-tile" role="img" aria-label={dog.walked ? 'Walk: done today' : `Walk: ${text}`}>
                  <span aria-hidden>{icon}</span>
                  <span className="dog-tile-word">{word}</span>
                  <span className="dog-tile-note small-text">{text}</span>
                  <Dots n={n} cap={cap} />
                </div>
              )
            }
            if (action === 'wash' && !dog.muddy)
              return (
                <div key={action} className="dog-tile" role="img" aria-label={`Bath: clean`}>
                  <span aria-hidden>{icon}</span>
                  <span className="dog-tile-word">{word}</span>
                  <span className="dog-tile-note small-text">Clean ✓</span>
                  <Dots n={n} cap={cap} />
                </div>
              )
            const label = action === 'brush' && dog.shiny ? 'Shiny ✓' : null
            return (
              <button key={action} type="button" className="dog-tile" aria-label={`${word}, ${n} of ${cap} today`} onClick={() => doCare(action)}>
                <span aria-hidden>{icon}</span>
                <span className="dog-tile-word">{word}</span>
                {label && <span className="dog-tile-note small-text">{label}</span>}
                <Dots n={n} cap={cap} />
              </button>
            )
          })}
        </div>
        <p className="small-text dog-said" aria-live="polite">
          {said}
        </p>
      </div>

      <div className="room-row" role="group" aria-label="Tricks">
        <span className="muted small-text">Tricks</span>
        <div className="dog-tricks">
          {dog.tricks.map((t) => (
            <button key={t} type="button" className="dog-trick" onClick={() => dog.play({ kind: 'trick', trick: t })}>
              {TRICK_NAMES[t]}
            </button>
          ))}
          {later.map(({ trick, why }) => (
            <span key={trick} className="dog-trick later small-text">
              {why}
            </span>
          ))}
        </div>
      </div>

      {!walksFirst && walks}
      {/* her postcards are in 📚 Albums now (Hanna, 5 Dec 2026); one tapped on a walk still opens here */}
      <div className="room-row" role="group" aria-label="Postcards">
        <span className="muted small-text">Postcards</span>
        <AlbumLink id="postcards" label={`${dog.walk.postcards.length} ${dog.walk.postcards.length === 1 ? 'postcard' : 'postcards'}`} before={dog.closePanel} />
      </div>
      {card && dog.walk.postcards.some((c) => c.id === card) && (
        <PostcardDialog cards={dog.walk.postcards} start={dog.walk.postcards.findIndex((c) => c.id === card)} colours={dog.colours} onClose={() => setCard(null)} />
      )}

      <div className="room-row" role="group" aria-label="Her look">
        <span className="muted small-text">Her look</span>
        <div className="dog-look-name">
          {editing ? (
            <>
              <label className="visually-hidden" htmlFor={nameId}>
                Name
              </label>
              <NameField id={nameId} value={draft} onChange={setDraft} />
              <button
                type="button"
                className="btn small primary"
                disabled={!draft.trim()}
                onClick={() => {
                  if (dog.setName(draft.trim())) setEditing(false)
                }}
              >
                Save
              </button>
            </>
          ) : (
            <>
              <span className="small-text">
                Name: <strong>{dog.name}</strong>
              </span>
              <button
                type="button"
                className="link-btn small-text"
                onClick={() => {
                  setDraft(dog.name)
                  setEditing(true)
                }}
              >
                Edit
              </button>
            </>
          )}
        </div>
        <span className="muted small-text">Colours</span>
        <Swatches colours={dog.colours} onChange={(c) => dog.setColours(c)} />
        <HerToys found={dog.dog.y ?? ''} />
      </div>
      <Outfits dog={dog} />
      <AboutHer dog={dog} />
    </Sheet>
  )
}


/**
 * Her outfits (Hanna, 3 December 2026): earned only. The ones she has earned to pick, the locked
 * ones greyed with how to earn them, and None. The raincoat on rainy walks and the darts bandana on
 * darts days go on by themselves.
 */
function Outfits({ dog }: { dog: DogApi }) {
  const { earned, pick, worn } = dog.outfits
  const chosen = pick && earned.includes(pick) ? pick : undefined
  const auto = worn.darts
    ? 'Darts day: she wears her little darts bandana today.'
    : worn.coat === 'raincoat' && chosen !== 'r'
      ? 'A rainy walk: her raincoat went on by itself.'
      : null
  return (
    <div className="room-row" role="group" aria-label="Outfits">
      <span className="muted small-text">Outfits</span>
      <div className="dog-tricks dog-outfits">
        <button type="button" className={`dog-trick${chosen ? '' : ' active'}`} aria-pressed={!chosen} onClick={() => dog.setOutfit(undefined)}>
          None
        </button>
        {OUTFITS.map((o) =>
          earned.includes(o.letter) ? (
            <button key={o.letter} type="button" className={`dog-trick${chosen === o.letter ? ' active' : ''}`} aria-pressed={chosen === o.letter} onClick={() => dog.setOutfit(o.letter)}>
              <span className="dog-outfit-dot" style={{ background: o.colour }} aria-hidden />
              {o.name}
            </button>
          ) : (
            <span key={o.letter} className="dog-trick later small-text" aria-label={`${o.name}: locked. ${o.how}.`}>
              🔒 {o.name} · {o.how}
            </span>
          ),
        )}
      </div>
      <p className="muted small-text">{auto ?? 'On rainy walks her raincoat goes on by itself, on darts days a little darts bandana.'}</p>
    </div>
  )
}

/**
 * About her (Hanna, 29 November 2026, built 3 December): favourite toy, treat and sleeping spot,
 * habits, age and a few quirks. Saved with her dog in her small settings, never anywhere else.
 * Her birthday is set with the celebrations in ⚙️ Settings.
 */
function AboutHer({ dog }: { dog: DogApi }) {
  const [open, setOpen] = useState(false)
  const about: About = dog.dog.h ?? {}
  const [quirks, setQuirks] = useState<string[]>(() => [...(about.q ?? []), '', ''].slice(0, 2))
  const set = (patch: Partial<About>) => {
    const next: About = { ...about, ...patch }
    for (const k of Object.keys(next) as Array<keyof About>) if (next[k] === undefined || next[k] === '') delete next[k]
    dog.setAbout(next)
  }
  const habits = about.k ?? ''
  const pickRow = (label: string, value: string | undefined, list: ReadonlyArray<{ letter: string; name: string }>, onPick: (v: string | undefined) => void) => (
    <label className="dog-about-row small-text">
      <span className="muted">{label}</span>
      <select value={value ?? ''} onChange={(e) => onPick(e.target.value || undefined)}>
        <option value="">Not set</option>
        {list.map((x) => (
          <option key={x.letter} value={x.letter}>
            {x.name}
          </option>
        ))}
      </select>
    </label>
  )
  return (
    <div className="room-row dog-about" role="group" aria-label="About her">
      <button type="button" className="link-btn small-text" aria-expanded={open} onClick={() => setOpen(!open)}>
        🐶 About {dog.name || 'her'} {open ? '▴' : '▾'}
      </button>
      {open && (
        <>
          {pickRow('Favourite toy', about.t, TOYS, (t) => set({ t }))}
          {pickRow('Favourite treat', about.e, TREATS, (e) => set({ e }))}
          {pickRow('Favourite sleeping spot', about.z, SPOTS, (z) => set({ z }))}
          <label className="dog-about-row small-text">
            <span className="muted">Age (years)</span>
            <input
              type="number"
              min={0}
              max={AGE_MAX}
              value={about.g ?? ''}
              onChange={(e) => {
                const g = e.target.value === '' ? undefined : Math.max(0, Math.min(AGE_MAX, Math.round(Number(e.target.value))))
                set({ g: Number.isFinite(g) ? g : undefined })
              }}
            />
          </label>
          <fieldset className="dog-about-habits">
            <legend className="muted small-text">Her habits (up to 4)</legend>
            {HABITS.map((h) => {
              const on = habits.includes(h.letter)
              return (
                <button
                  key={h.letter}
                  type="button"
                  className={`chip small-text${on ? ' active' : ''}`}
                  aria-pressed={on}
                  disabled={!on && habits.length >= 4}
                  onClick={() => set({ k: on ? habits.replace(h.letter, '') || undefined : habits + h.letter })}
                >
                  {h.name}
                </button>
              )
            })}
          </fieldset>
          {quirks.map((q, i) => (
            <label key={i} className="dog-about-row small-text">
              <span className="muted">Quirk {i + 1}</span>
              <input
                type="text"
                maxLength={QUIRK_MAX}
                placeholder={i === 0 ? 'e.g. snores like a little bear' : 'e.g. loves the postman'}
                value={q}
                onChange={(e) => setQuirks(quirks.map((x, j) => (j === i ? e.target.value : x)))}
                onBlur={() => set({ q: quirks.map(cleanQuirk).filter((x): x is string => !!x) })}
              />
            </label>
          ))}
          <p className="muted small-text">Her birthday is set with the celebrations in ⚙️ Settings. Her favourite toy lies by her basket.</p>
        </>
      )}
    </div>
  )
}
