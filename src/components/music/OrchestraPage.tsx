import { useEffect, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { comboDays } from '#/lib/garden/music'
import { BANDSTAND_LINE, bandstandIsNew, joinLine, markMusicSeen, newMusicians } from '#/lib/garden/musicSeen'
import { FAMILY_OF, FAMILY_TINT, HER_TINT, INSTRUMENT_NAMES } from '#/lib/music/instruments'
import {
  bandstandLine,
  broughtBy,
  comboRun,
  familiesOf,
  monthName,
  nextMusician,
  nextMusicianLine,
  orchestraYears,
  piece,
  pieceLength,
  practiceMonth,
  shiftMonth,
  standalonesLine,
} from '#/lib/music/orchestra'
import { practiceDaysLine } from '#/lib/practice'
import { usePractice } from '../PracticeContext'
import { ConcertSlide, ProgrammeSlide } from './ConcertSlides'
import { PracticeLine } from './PracticeLine'
import { playPiece } from './playPiece'
import { nightStage } from '#/lib/music/nightStage'
import { DEFAULT_VOLUME } from '#/lib/sounds'
import { NightStage } from './NightStage'

/**
 * The 🎻 Orchestra tab (Hanna, 2 Dec 2026): the bandstand and the musicians that left the garden,
 * on a little stage of their own (3D on a computer, the flat drawing on a phone), her practice
 * ticks and practice calendar, the year's concert and the earlier ones, who is in the orchestra
 * and what brings the next musician. ▶ Play makes them play a short piece together; nothing ever
 * plays by itself. Everything is worked out from her books and ticks; nothing new is saved.
 */

interface Props {
  books: Book[]
  /** the day, for tests; the device's own otherwise */
  today?: string
  /** her calm-sounds volume (0 to 1), which the night stage's lullaby plays at */
  soundVolume?: number
  /** the hour, for tests; the device's clock otherwise (the night stage glows after 22:00) */
  hour?: number
}

export function OrchestraPage({ books, today = localDay(), soundVolume = DEFAULT_VOLUME, hour }: Props) {
  const { days: practice } = usePractice()
  const combo = useMemo(() => comboDays(books, practice, today), [books, practice, today])
  const years = useMemo(() => orchestraYears(books, practice, combo, today), [books, practice, combo, today])
  const thisYear = years[0]
  const [picked, setPicked] = useState<number | null>(null)
  const shown = years.find((y) => y.year === picked) ?? thisYear
  const isNow = shown.year === thisYear.year
  const next = useMemo(() => nextMusician(books, today), [books, today])
  const run = comboRun(combo, today)
  // the night stage (TODO LIST parts 16 and 17): the shown year's night instruments, apart from the orchestra
  const night = useMemo(() => nightStage(books, shown.year, today), [books, shown.year, today])

  // ▶ Play: the piece and the orchestra playing, until it ends or she stops it
  const [playing, setPlaying] = useState(false)
  const stop = useRef<(() => void) | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const end = () => {
    stop.current?.()
    stop.current = null
    clearTimeout(timer.current)
    setPlaying(false)
  }
  useEffect(() => end, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onHide = () => document.hidden && end()
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const play = () => {
    if (playing) return end()
    const notes = piece(familiesOf(shown.music.musicians))
    stop.current = playPiece(notes)
    setPlaying(true)
    timer.current = setTimeout(end, (pieceLength(notes) + 0.4) * 1000)
  }

  // the bandstand rising and a new musician's concert, once per device (silent, as in the garden)
  const [show, setShow] = useState<{ concert: boolean; rising: boolean; joined: string[]; line: string } | null>(null)
  useEffect(() => {
    const y = thisYear.year
    const music = thisYear.music
    const fresh = newMusicians(y, music)
    const rise = bandstandIsNew(y, music)
    if (!fresh.length && !rise) return
    markMusicSeen(y, rise, fresh)
    const line = [rise ? BANDSTAND_LINE : '', fresh.length ? joinLine(fresh) : ''].filter(Boolean).join(' ')
    setShow({ concert: fresh.length > 0, rising: rise, joined: fresh.map((m) => m.id), line })
    const t = setTimeout(() => setShow((s) => s && { ...s, concert: false, rising: false }), 6000)
    return () => clearTimeout(t)
  }, [thisYear]) // eslint-disable-line react-hooks/exhaustive-deps
  const welcome = isNow ? show : null

  const count = shown.music.musicians.length
  return (
    <div className="dashboard">
      <div className="orchestra-page">
        <header className="challenges-head">
          <h1>🎻 Orchestra</h1>
          <button type="button" className="btn orchestra-play" aria-pressed={playing} onClick={play}>
            {playing ? '■ Stop' : '▶ Play'}
          </button>
        </header>
        {years.length > 1 && (
          <div className="chips" role="group" aria-label="Years">
            {years.map((y) => (
              <button
                key={y.year}
                type="button"
                className={y.year === shown.year ? 'btn small active' : 'btn small'}
                aria-pressed={y.year === shown.year}
                onClick={() => {
                  end()
                  setPicked(y.year)
                }}
              >
                {y.year}
              </button>
            ))}
          </div>
        )}

        <section className="dash-card orchestra-stage-card" aria-labelledby="orchestra-stage-title">
          <div className="dash-card-head">
            <h2 id="orchestra-stage-title">The stage</h2>
            <span className="muted small-text">
              {count === 0 ? 'Just you and your oboe so far' : `You and ${count} ${count === 1 ? 'musician' : 'musicians'}`}
            </span>
          </div>
          {/* the concert view, the same as in the year story (Hanna, 2 December: not the plain 3D stage) */}
          <div className={night.nights > 0 ? 'orchestra-stages with-night' : 'orchestra-stages'}>
            <div className="orchestra-stage">
              <ConcertSlide music={shown.music} playing={playing} />
            </div>
            {/* the night instruments' own moonlit stage, beside the orchestra's: shown once the year has a sleep-read night */}
            {night.nights > 0 && <NightStage stage={night} volume={soundVolume} hour={hour} onPlay={() => playing && end()} />}
          </div>
          {welcome?.line && <p className="small-text orchestra-news">{welcome.line}</p>}
          {isNow && <p className="small-text">{bandstandLine(shown.music, run)}</p>}
          {playing && (
            <p className="visually-hidden" role="status">
              The orchestra is playing.
            </p>
          )}
        </section>

        <div className="orchestra-cards">
          <section className="dash-card" aria-labelledby="orchestra-who-title">
            <div className="dash-card-head">
              <h2 id="orchestra-who-title">Who's in the orchestra</h2>
            </div>
            <ul className="orchestra-who">
              <li>
                <span className="orchestra-dot" style={{ background: HER_TINT }} aria-hidden />
                <span>
                  <strong>Oboe · you</strong>
                  <br />
                  <span className="muted small-text">Your own seat, front and centre</span>
                </span>
              </li>
              {shown.music.musicians.map((m) => (
                <li key={m.id}>
                  <span className="orchestra-dot" style={{ background: FAMILY_TINT[FAMILY_OF[m.instrument]] }} aria-hidden />
                  <span>
                    <strong>
                      {INSTRUMENT_NAMES[m.instrument]} · {m.series}
                    </strong>
                    <br />
                    <span className="muted small-text">
                      {broughtBy(m)}
                      {m.genre ? ` (${m.genre.toLowerCase()})` : ''}
                      {m.standalones ? `: ${m.standalones.join(', ')}` : ''}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            {isNow && (
              <p className="small-text orchestra-next">
                <strong>Next musician:</strong> <span>{nextMusicianLine(next)}</span>
                <br />
                <span>{standalonesLine(books, today)}</span>
              </p>
            )}
          </section>

          <PracticeCard practice={practice} today={today} />
        </div>

        <section className="dash-card orchestra-concert" aria-labelledby="orchestra-concert-title">
          <div className="dash-card-head">
            <h2 id="orchestra-concert-title">{isNow ? "This year's concert" : `The ${shown.year} concert`}</h2>
            {practiceDaysLine(shown.music.practiceDays) && <span className="muted small-text">{practiceDaysLine(shown.music.practiceDays)}</span>}
          </div>
          {count > 0 ? (
            <div className="orchestra-concert-body">
              <ProgrammeSlide year={shown.year} music={shown.music} />
            </div>
          ) : (
            <p className="muted small-text">The concert begins with the first musician: finish a series and they take their seat.</p>
          )}
          {years.length > 1 && (
            <div className="orchestra-earlier">
              <h3 className="small-text">Look back</h3>
              <div className="chips" role="group" aria-label="Concerts of other years">
                {years
                  .filter((y) => y.year !== shown.year)
                  .map((y) => (
                    <button
                      key={y.year}
                      type="button"
                      className="btn small"
                      onClick={() => {
                        end()
                        setPicked(y.year)
                      }}
                    >
                      🎼 {y.year}
                      {y.music.musicians.length ? ` · ${y.music.musicians.length} ${y.music.musicians.length === 1 ? 'musician' : 'musicians'}` : ''}
                    </button>
                  ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

/** Her practice: today's tick (the same as in Reading today) and a month of 🎵 days. */
function PracticeCard({ practice, today }: { practice: ReadonlySet<string>; today: string }) {
  const [month, setMonth] = useState(today.slice(0, 7))
  const m = practiceMonth(month, practice, today)
  const atNow = month >= today.slice(0, 7)
  return (
    <section className="dash-card" aria-labelledby="orchestra-practice-title">
      <div className="dash-card-head">
        <h2 id="orchestra-practice-title">Practice</h2>
      </div>
      <PracticeLine today={today} />
      <div className="orchestra-month-head">
        <button type="button" className="btn small" aria-label="Month before" onClick={() => setMonth(shiftMonth(month, -1))}>
          ‹
        </button>
        <span className="small-text">{monthName(month)}</span>
        <button type="button" className="btn small" aria-label="Month after" disabled={atNow} onClick={() => setMonth(shiftMonth(month, 1))}>
          ›
        </button>
      </div>
      <table className="orchestra-month">
        <thead>
          <tr>
            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
              <th key={d} scope="col" className="small-text">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {m.weeks.map((w, i) => (
            <tr key={i}>
              {w.map((c, j) => (
                <td
                  key={j}
                  className={c ? `${c.practised ? 'practised' : ''}${c.today ? ' today' : ''}${c.future ? ' future' : ''}` : undefined}
                  aria-label={c ? `${c.date}${c.practised ? ', practised' : ''}` : undefined}
                >
                  {c && (
                    <>
                      <span aria-hidden>{c.date}</span>
                      {c.practised && (
                        <span className="orchestra-month-note" aria-hidden>
                          🎵
                        </span>
                      )}
                    </>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small-text">{practiceDaysLine(m.count) ? `${practiceDaysLine(m.count)} in ${monthName(month).split(' ')[0]}` : 'No practice days ticked this month yet.'}</p>
    </section>
  )
}
