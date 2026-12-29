import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { isClearSwipe } from '#/lib/pageTabs'
import {
  FIRST_PASSPORT_YEAR,
  passportFelt,
  passportOf,
  passportPages,
  passportSummary,
  passportViews,
  passportYears,
  spokenDate,
  stampDate,
  stampName,
  stampShape,
  stampTilt,
} from '#/lib/passport'
import type { Passport, PassportPage as Page, Stamp } from '#/lib/passport'
import { NightFelt } from './night/NightFelt'
import { PassportPicker } from './PassportStamp'

/**
 * 🛂 Passport (T-0255): a felt reading passport per year from 2027, kept on a little felt shelf.
 * Inside, cream paper pages with a stamp per country where a finished story is set (its covers
 * tucked behind) and lilac "Imaginary lands" pages for made-up worlds. Paged with Back / Next,
 * a swipe or the arrow keys: one page on a phone, two-page spreads on a wide screen. No map.
 */

const WIDE = '(min-width: 900px)'
const MAX_COVERS = 3

function useWide(): boolean {
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(WIDE).matches)
  useEffect(() => {
    const m = window.matchMedia?.(WIDE)
    if (!m) return
    const on = () => setWide(m.matches)
    on()
    m.addEventListener?.('change', on)
    return () => m.removeEventListener?.('change', on)
  }, [])
  return wide
}

interface Props {
  books: Book[]
  onShowBook: (id: string) => void
  onUpdate: (id: string, patch: Partial<Book>) => void
}

export function PassportPage({ books, onShowBook, onUpdate }: Props) {
  const today = localDay()
  const years = passportYears(today)
  const [year, setYear] = useState<number>(() => years.at(-1) ?? FIRST_PASSPORT_YEAR)
  // a new year (1 January) opens its new passport
  const newest = years.at(-1)
  useEffect(() => {
    if (newest) setYear(newest)
  }, [newest])

  const passports = useMemo(() => years.map((y) => passportOf(books, y)), [books, years.join()])
  const open = passports.find((p) => p.year === year) ?? passports.at(-1)

  return (
    <div className="dashboard">
      <div className="passport-page">
        <header className="challenges-head">
          <h1>
            <span aria-hidden>🛂 </span>Passport
          </h1>
        </header>
        <PassportShelf passports={passports} open={open?.year ?? null} onOpen={setYear} />
        {open ? (
          <>
            <OpenPassport key={open.year} passport={open} onShowBook={onShowBook} />
            <WhereIsItSet passport={open} onShowBook={onShowBook} onUpdate={onUpdate} />
          </>
        ) : (
          <div className="passport-closed">
            <PassportCover year={FIRST_PASSPORT_YEAR} felt="#5b6f8a" />
            <p className="passport-note">Your first passport opens on 1 January {FIRST_PASSPORT_YEAR}.</p>
          </div>
        )}
      </div>
    </div>
  )
}

/** The little felt shelf: one standing passport per year, the open one a little forward. */
function PassportShelf({ passports, open, onOpen }: { passports: Passport[]; open: number | null; onOpen: (y: number) => void }) {
  const list = passports.length ? passports : null
  return (
    <div className="passport-shelf" role="group" aria-label="Your passports">
      <div className="passport-shelf-row">
        {list ? (
          list.map((p) => (
            <button
              key={p.year}
              type="button"
              className={`passport-standing${p.year === open ? ' open' : ''}`}
              style={{ '--felt': passportFelt(p) } as CSSProperties}
              aria-label={`Passport ${p.year}${p.year === open ? ', open' : ''}`}
              aria-pressed={p.year === open}
              onClick={() => onOpen(p.year)}
            >
              <span aria-hidden className="passport-standing-year">
                {p.year}
              </span>
            </button>
          ))
        ) : (
          <span className="passport-standing closed" style={{ '--felt': '#5b6f8a' } as CSSProperties} aria-hidden>
            <span className="passport-standing-year">{FIRST_PASSPORT_YEAR}</span>
          </span>
        )}
      </div>
      <div className="passport-shelf-board" aria-hidden />
    </div>
  )
}

/** The felt cover: "PASSPORT", the year and a stitched globe. */
function PassportCover({ year, felt, back = false }: { year: number; felt: string; back?: boolean }) {
  const id = `passport-felt-${year}${back ? '-back' : ''}`
  return (
    <div className={`passport-cover${back ? ' back' : ''}`} style={{ '--felt': felt } as CSSProperties}>
      <svg className="passport-cover-felt" viewBox="0 0 68 96" preserveAspectRatio="none" aria-hidden>
        <defs>
          <NightFelt id={id} />
        </defs>
        <rect x={1} y={1} width={66} height={94} rx={4} fill={felt} filter={`url(#${id})`} />
        <rect x={4} y={4} width={60} height={88} rx={3} fill="none" stroke="#f6e9c8" strokeWidth={0.5} strokeDasharray="1.6 1.2" opacity={0.85} />
        {!back && (
          <g transform="translate(34 50)" fill="none" stroke="#f6e9c8" strokeWidth={0.6} strokeDasharray="1.4 1" opacity={0.9}>
            <circle r={12} />
            <ellipse rx={5} ry={12} />
            <line x1={-12} x2={12} />
            <path d="M-10.4 -6 H10.4 M-10.4 6 H10.4" />
          </g>
        )}
      </svg>
      {!back && (
        <div className="passport-cover-words">
          <span className="passport-cover-name">PASSPORT</span>
          <span className="passport-cover-year">{year}</span>
        </div>
      )}
    </div>
  )
}

function OpenPassport({ passport, onShowBook }: { passport: Passport; onShowBook: (id: string) => void }) {
  const wide = useWide()
  const pages = useMemo(() => passportPages(passport), [passport])
  const views = useMemo(() => passportViews(pages.length, wide), [pages.length, wide])
  const [at, setAt] = useState(0)
  const [turned, setTurned] = useState<'next' | 'back' | null>(null)
  const index = Math.min(at, views.length - 1)
  // switching between one page and spreads keeps the page that was showing
  const lastPage = useRef(0)
  useEffect(() => {
    const v = views.findIndex((x) => x.includes(lastPage.current))
    setAt(v < 0 ? 0 : v)
  }, [views])
  const go = (d: 1 | -1) => {
    const next = Math.max(0, Math.min(views.length - 1, index + d))
    if (next === index) return
    lastPage.current = views[next][0]
    setTurned(d > 0 ? 'next' : 'back')
    setAt(next)
  }
  const touch = useRef<{ x: number; y: number; t: number } | null>(null)
  const felt = passportFelt(passport)
  const view = views[index]

  return (
    <section
      className="passport-open"
      role="region"
      aria-label={`Reading passport ${passport.year}`}
      tabIndex={0}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).closest('input, textarea')) return
        if (e.key === 'ArrowRight') {
          e.preventDefault()
          go(1)
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault()
          go(-1)
        }
      }}
      onTouchStart={(e) => {
        const t = e.touches[0]
        touch.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY, t: Date.now() } : null
      }}
      onTouchEnd={(e) => {
        const s = touch.current
        touch.current = null
        const t = e.changedTouches[0]
        if (!s || !t) return
        const dx = t.clientX - s.x
        if (isClearSwipe(dx, t.clientY - s.y, Date.now() - s.t)) go(dx < 0 ? 1 : -1)
      }}
    >
      <div key={index} className={`passport-book${view.length === 2 ? ' spread' : ''}${turned ? ` turn-${turned}` : ''}`}>
        {view.map((i) => (
          <PassportPageView key={i} page={pages[i]} passport={passport} felt={felt} onShowBook={onShowBook} onOpen={() => go(1)} />
        ))}
      </div>
      <div className="passport-nav">
        <button type="button" className="btn small" disabled={index === 0} onClick={() => go(-1)}>
          ← Back
        </button>
        <span className="passport-count" aria-live="polite">
          {`Page ${index + 1} of ${views.length}`}
        </span>
        <button type="button" className="btn small" disabled={index === views.length - 1} onClick={() => go(1)}>
          Next →
        </button>
      </div>
    </section>
  )
}

function PassportPageView({ page, passport, felt, onShowBook, onOpen }: { page: Page; passport: Passport; felt: string; onShowBook: (id: string) => void; onOpen: () => void }) {
  if (page.kind === 'cover')
    return (
      <div className="passport-leaf cover">
        <PassportCover year={passport.year} felt={felt} />
        <button type="button" className="btn primary passport-open-btn" onClick={onOpen}>
          Open
        </button>
      </div>
    )
  if (page.kind === 'back')
    return (
      <div className="passport-leaf cover">
        <PassportCover year={passport.year} felt={felt} back />
      </div>
    )
  if (page.kind === 'first')
    return (
      <div className="passport-leaf paper first">
        <h2>Reading passport {passport.year}</h2>
        <p>{passportSummary(passport)}</p>
      </div>
    )
  const lands = page.kind === 'lands'
  return (
    <div className={`passport-leaf paper${lands ? ' lands' : ''}`}>
      {lands && (
        <>
          <span aria-hidden className="passport-sparkles">
            {['✦', '✧', '✦', '✧', '✦'].map((s, i) => (
              <span key={i}>{s}</span>
            ))}
          </span>
          <h2>Imaginary lands</h2>
        </>
      )}
      {page.kind === 'stamps' && page.empty === 'first-use' && (
        <div className="passport-stamp empty">
          <p>No stamps yet. Finish a book and its country gets the first stamp.</p>
        </div>
      )}
      {page.kind === 'stamps' && page.empty === 'no-countries' && <p className="passport-none">No countries yet</p>}
      {page.stamps.length > 0 && (
        <ul className="passport-stamps">
          {page.stamps.map((s) => (
            <StampView key={s.name} stamp={s} onShowBook={onShowBook} />
          ))}
        </ul>
      )}
    </div>
  )
}

function StampView({ stamp, onShowBook }: { stamp: Stamp; onShowBook: (id: string) => void }) {
  const name = stampName(stamp.name)
  const shape = stampShape(stamp.name, stamp.kind)
  const shown = stamp.books.slice(0, MAX_COVERS)
  const more = stamp.books.length - shown.length
  const n = stamp.books.length
  return (
    <li
      className={`passport-stamp ${shape}${name.length > 16 ? ' long' : ''}`}
      style={{ '--tilt': `${stampTilt(stamp.name)}deg` } as CSSProperties}
      aria-label={`${name}, first stamp ${spokenDate(stamp.first)}, ${n} ${n === 1 ? 'book' : 'books'}`}
    >
      <div className="passport-covers">
        {shown.map((b, i) => (
          <button key={b.id} type="button" className="passport-cover-tuck" style={{ '--i': i } as CSSProperties} aria-label={`Open ${b.title}`} onClick={() => onShowBook(b.id)}>
            {b.coverUrl ? <img src={b.coverUrl} alt="" loading="lazy" /> : <span className="passport-cover-plain" style={{ background: b.color }} />}
          </button>
        ))}
        {more > 0 && (
          <span className="passport-more" aria-hidden>
            +{more}
          </span>
        )}
      </div>
      <div className="passport-ink" aria-hidden>
        <span className="passport-ink-name">{name}</span>
        <span className="passport-ink-date">{stampDate(stamp.first)}</span>
      </div>
    </li>
  )
}

/** The year's finished books without a stamp, each with "Pick a country". Hidden when there are none. */
function WhereIsItSet({ passport, onShowBook, onUpdate }: { passport: Passport; onShowBook: (id: string) => void; onUpdate: (id: string, patch: Partial<Book>) => void }) {
  const [picking, setPicking] = useState<string | null>(null)
  if (!passport.unplaced.length) return null
  return (
    <section className="dash-card passport-where" aria-labelledby="passport-where-h">
      <h2 id="passport-where-h">Where is it set?</h2>
      <ul>
        {passport.unplaced.map((b) => (
          <li key={b.id}>
            <button type="button" className="passport-cover-tuck" aria-label={`Open ${b.title}`} onClick={() => onShowBook(b.id)}>
              {b.coverUrl ? <img src={b.coverUrl} alt="" loading="lazy" /> : <span className="passport-cover-plain" style={{ background: b.color }} />}
            </button>
            <span className="passport-where-title">{b.title}</span>
            <button type="button" className="btn small" aria-expanded={picking === b.id} onClick={() => setPicking(picking === b.id ? null : b.id)}>
              Pick a country
            </button>
            {picking === b.id && <PassportPicker book={b} onPick={(value) => onUpdate(b.id, { passportPlace: value })} onClose={() => setPicking(null)} />}
          </li>
        ))}
      </ul>
    </section>
  )
}
