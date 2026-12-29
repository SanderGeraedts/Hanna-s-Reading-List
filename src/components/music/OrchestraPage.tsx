import { useEffect, useMemo, useState } from 'react'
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
  practiceMonth,
  shiftMonth,
  standalonesLine,
} from '#/lib/music/orchestra'
import { practiceDaysLine } from '#/lib/practice'
import { usePractice } from '../PracticeContext'
import { useSeat } from '../SeatContext'
import { SeatChoice } from './SeatChoice'
import { oboeChair } from '#/lib/music/seat'
import type { HerInstrument } from '#/lib/music/seat'
import { ConcertSlide, ProgrammeSlide } from './ConcertSlides'
import { PracticeLine } from './PracticeLine'
import { nightStage } from '#/lib/music/nightStage'
import { DEFAULT_VOLUME } from '#/lib/sounds'
import { christmasDays } from '#/lib/christmas'
import { learnedPieces, nextPieceLine } from '#/lib/music/repertoire'
import { musicLists, playToday } from '#/lib/music/seasonMusic'
import { liedjeMornings } from '#/lib/sinterklaasShoe'
import type { SintRecord } from '#/lib/sintStore'
import type { MusicLists } from '#/lib/music/seasonMusic'
import type { Score } from '#/lib/music/score'
import type { Instrument } from '#/lib/music/instruments'
import { orchestraNotes, useScorePlayer } from './useScorePlayer'
import { concertsOn, medley } from '#/lib/concerts'
import type { Concert } from '#/lib/concerts'
import { ConcertsCard } from './ConcertsCard'
import type { ConcertsChange } from './ConcertsCard'
import { ROUND } from '../Dialog'
import { ConcertGala } from './ConcertGala'
import type { AudiencePet } from './ConcertGala'

/**
 * The 🎻 Orchestra tab (Hanna, 2 Dec 2026): the bandstand and the musicians that left the garden,
 * on a little stage of their own (3D on a computer, the flat drawing on a phone), her practice
 * ticks and practice calendar, the year's concert and the earlier ones, who is in the orchestra
 * and what brings the next musician. ▶ Play makes them play a short piece together; nothing ever
 * plays by itself. Everything is worked out from her books and ticks; only which
 * instrument she plays is saved (T-0281, D-0150).
 */

interface Props {
  books: Book[]
  /** the day, for tests; the device's own otherwise */
  today?: string
  /** '🌙 Night stage →': the night stage moved to the 🌙 Night page (Hanna, 4 Dec 2026) */
  onOpenNight?: () => void
  /** a part of the 🌙 Night page (T-0234): a smaller heading, and no link back to it */
  embedded?: boolean
  /** her calm-sounds volume (0 to 1), which the orchestra plays at (Hanna, 5 Dec 2026) */
  soundVolume?: number
  /** her Sinterklaas record: the liedjes her shoe brought (5 Dec 2026) */
  sint?: SintRecord
  /** her real concerts (5 Dec 2026): the Next concert card, and the gala on the day */
  concerts?: Concert[]
  /** add, change or delete a concert (left out: the card only shows them) */
  onConcertsChange?: ConcertsChange
  /** her creatures, the gala's audience */
  audience?: readonly AudiencePet[]
}

export function OrchestraPage({ books, today = localDay(), onOpenNight, embedded = false, soundVolume = DEFAULT_VOLUME, sint, concerts, onConcertsChange, audience = [] }: Props) {
  const { days: practice } = usePractice()
  const combo = useMemo(() => comboDays(books, practice, today), [books, practice, today])
  // what she plays, per year: her own pick (T-0281, D-0150)
  const seat = useSeat()
  const years = useMemo(() => orchestraYears(books, practice, combo, today, seat.seat), [books, practice, combo, today, seat.seat])
  const thisYear = years[0]
  const [picked, setPicked] = useState<number | null>(null)
  const shown = years.find((y) => y.year === picked) ?? thisYear
  const isNow = shown.year === thisYear.year
  const her: HerInstrument = shown.music.her ?? 'oboe'
  const [choosing, setChoosing] = useState(false)
  const next = useMemo(() => nextMusician(books, today), [books, today])
  const run = comboRun(combo, today)
  // the night stage (TODO LIST parts 16 and 17) lives on the 🌙 Night page now (4 Dec 2026): only a link here
  const night = useMemo(() => nightStage(books, shown.year, today), [books, shown.year, today])

  // ▶ Play (Hanna, 5 December 2026): the year's repertoire, the Sinterklaas liedjes and the
  // December pieces, each instrument its own part, at her calm-sounds volume. Nothing on the
  // screen moves while it plays.
  const player = useScorePlayer(soundVolume)
  const playing = player.playing !== null
  const end = player.end
  const instruments: Instrument[] = useMemo(() => shown.music.musicians.map((m) => m.instrument), [shown.music.musicians])
  const days = useMemo(() => christmasDays(books), [books])
  const lists: MusicLists = useMemo(
    () =>
      isNow
        ? musicLists(days, shown.music.musicians.length, today, liedjeMornings(sint, Number(today.slice(0, 4))))
        : { pieces: learnedPieces(shown.music.musicians.length), carols: [], liedjes: [], sinterklaas: false, december: false },
    [isNow, days, shown.music.musicians.length, today, sint],
  )
  const todays = isNow ? playToday(today, lists) : lists.pieces.length ? { score: lists.pieces[lists.pieces.length - 1], kind: 'piece' as const } : null
  // the page's own ▶ Play is only "playing" for its own music: the gala's medley has its own button
  const ownPlaying = playing && player.playing !== 'gala'
  const play = () => {
    if (ownPlaying) return end()
    // nothing learned yet: the short warm-up the orchestra always knew
    if (!todays) return player.play('warm-up', piece(familiesOf(shown.music.musicians), her), instruments)
    player.playScore(todays.score, instruments, her)
  }
  const playOne = (score: Score) => player.playScore(score, instruments, her)
  // concert day (Hanna, 5 December 2026): the gala, whose ▶ plays the opening of the newest pieces
  // this year's orchestra learned one after the other (the warm-up before the first is learned)
  const gala = concertsOn(concerts, today)[0] ?? null
  const playMedley = () => {
    const year = thisYear.music.musicians
    const own = year.map((m) => m.instrument)
    const pieces = learnedPieces(year.length).map((s) => orchestraNotes(s, own, thisYear.music.her))
    player.play('gala', medley(pieces.length ? pieces : [piece(familiesOf(year), thisYear.music.her)]), own)
  }

  const showYear = (y: number) => {
    end()
    setChoosing(false)
    setPicked(y)
  }
  // a pick shows at once on the stage; music that plays stops, and the pick itself makes no sound
  const pickInstrument = (i: HerInstrument) => {
    if (i === her) return
    end()
    seat.pick(i)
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
    <div className={embedded ? 'night-concert' : 'dashboard'}>
      <div className="orchestra-page">
        <header className="challenges-head">
          {embedded ? <h2>🎻 Evening concert</h2> : <h1>🎻 Orchestra</h1>}
          <button type="button" className="btn primary orchestra-play" aria-pressed={ownPlaying} onClick={play}>
            {ownPlaying ? '■ Stop' : '▶ Play'}
          </button>
        </header>
        {gala && <ConcertGala concert={gala} audience={audience} playing={player.playing === 'gala'} onPlay={playMedley} />}
        {todays && (
          <p className="small-text orchestra-today">
            {todays.kind === 'liedje' ? "Today's liedje" : todays.kind === 'carol' ? "Today's Christmas piece" : 'Newest piece'}: <strong>{todays.score.title}</strong> · {todays.score.composer}
          </p>
        )}
        {years.length > 1 && (
          <div className="chips" role="group" aria-label="Years">
            {years.map((y) => (
              <button
                key={y.year}
                type="button"
                className={y.year === shown.year ? 'btn small active' : 'btn small'}
                aria-pressed={y.year === shown.year}
                onClick={() => showYear(y.year)}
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
              {count === 0 ? `Just you and your ${her} so far` : `You and ${count} ${count === 1 ? 'musician' : 'musicians'}`}
            </span>
          </div>
          {/* the concert view, the same as in the year story (Hanna, 2 December: not the plain 3D stage) */}
          <div className="orchestra-stages">
            {/* nothing moves on the stage while the music plays (Hanna, 5 Dec 2026) */}
            <div className={`orchestra-stage${playing ? ' orchestra-still' : ''}`}>
              <ConcertSlide music={shown.music} onHer={isNow && seat.ready ? () => setChoosing((o) => !o) : undefined} />
            </div>
          </div>
          <SeatChoice year={shown.year} isNow={isNow} her={her} open={choosing && isNow && seat.ready} onOpen={setChoosing} onPick={pickInstrument} ready={seat.ready} everywhere={seat.everywhere} />
          {/* the night instruments' moonlit stage moved to the 🌙 Night page (Hanna, 4 Dec 2026): a link to it */}
          {night.nights > 0 && onOpenNight && (
            <p className="small-text orchestra-night-link">
              <button type="button" className="link-btn" onClick={onOpenNight}>
                🌙 Night stage →
              </button>
            </p>
          )}
          {welcome?.line && <p className="small-text orchestra-news">{welcome.line}</p>}
          {isNow && <p className="small-text">{bandstandLine(shown.music, run)}</p>}
          {playing && (
            <p className="visually-hidden" role="status">
              The orchestra is playing.
            </p>
          )}
        </section>

        {isNow && <ConcertsCard concerts={concerts} today={today} onChange={onConcertsChange} />}

        <Repertoire lists={lists} isNow={isNow} musicians={shown.music.musicians.length} playing={player.playing} onPlay={playOne} />

        <div className="orchestra-cards">
          <section className="dash-card" aria-labelledby="orchestra-who-title">
            <div className="dash-card-head">
              <h2 id="orchestra-who-title">Who's in the orchestra</h2>
            </div>
            <ul className="orchestra-who">
              <li>
                <span className="orchestra-dot" style={{ background: HER_TINT }} aria-hidden />
                <span>
                  <strong>{INSTRUMENT_NAMES[her]} · you</strong>
                  <br />
                  <span className="muted small-text">Your own seat, front and centre</span>
                </span>
              </li>
              {oboeChair(her, count) && (
                <li>
                  <span className="orchestra-dot" style={{ background: FAMILY_TINT.woodwinds }} aria-hidden />
                  <span>
                    <strong>Oboe · gives the A</strong>
                    <br />
                    <span className="muted small-text">Everyone tunes to it before the concert</span>
                  </span>
                </li>
              )}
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
                      onClick={() => showYear(y.year)}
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

/** One piece in a list: its name, who wrote it, one line about it, and ▶. */
function PieceRow({ score, on, onPlay }: { score: Score; on: boolean; onPlay: (s: Score) => void }) {
  return (
    <li className="repertoire-piece">
      <button type="button" className={`${ROUND} repertoire-play`} aria-pressed={on} aria-label={`${on ? 'Stop' : 'Play'} ${score.title}`} onClick={() => onPlay(score)}>
        {on ? '■' : '▶'}
      </button>
      <span>
        <strong>{score.title}</strong> <span className="muted small-text">· {score.composer}</span>
        <br />
        <span className="small-text repertoire-story">{score.story}</span>
      </span>
    </li>
  )
}

/**
 * The repertoire (Hanna, 5 December 2026): the pieces this year's orchestra has learned (one per
 * two musicians, newest first), and in their weeks the 🎁 Sinterklaas liedjes and the 🎄 December
 * pieces from the Advent doors. Each ▶ plays only that piece.
 */
function Repertoire({ lists, isNow, musicians, playing, onPlay }: { lists: MusicLists; isNow: boolean; musicians: number; playing: string | null; onPlay: (s: Score) => void }) {
  const row = (s: Score) => <PieceRow key={s.id} score={s} on={playing === s.id} onPlay={onPlay} />
  return (
    <section className="dash-card orchestra-repertoire" aria-labelledby="orchestra-repertoire-title">
      <div className="dash-card-head">
        <h2 id="orchestra-repertoire-title">Repertoire</h2>
        <span className="muted small-text">
          {lists.pieces.length} {lists.pieces.length === 1 ? 'piece' : 'pieces'}
        </span>
      </div>
      {lists.sinterklaas && (
        <div className="repertoire-group">
          <h3 className="small-text">🎁 Sinterklaas</h3>
          {lists.liedjes.length ? (
            <ul className="repertoire-list">{[...lists.liedjes].reverse().map(row)}</ul>
          ) : (
            <p className="muted small-text">Put your shoe out on an evening you read: some mornings it holds a new liedje.</p>
          )}
        </div>
      )}
      {lists.december && (
        <div className="repertoire-group">
          <h3 className="small-text">🎄 December</h3>
          {lists.carols.length ? (
            <ul className="repertoire-list">{[...lists.carols].reverse().map(row)}</ul>
          ) : (
            <p className="muted small-text">Every Advent door you open adds a Christmas piece.</p>
          )}
        </div>
      )}
      {(lists.sinterklaas || lists.december) && <h3 className="small-text repertoire-year">🎻 This year's pieces</h3>}
      {lists.pieces.length ? (
        <ul className="repertoire-list">{[...lists.pieces].reverse().map(row)}</ul>
      ) : (
        <p className="muted small-text">The orchestra learns its first piece when two musicians have joined.</p>
      )}
      {isNow && <p className="small-text orchestra-next">{nextPieceLine(musicians)}</p>}
    </section>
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
        <button type="button" className={ROUND} aria-label="Month before" onClick={() => setMonth(shiftMonth(month, -1))}>
          ‹
        </button>
        <span className="small-text">{monthName(month)}</span>
        <button type="button" className={ROUND} aria-label="Month after" disabled={atNow} onClick={() => setMonth(shiftMonth(month, 1))}>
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
