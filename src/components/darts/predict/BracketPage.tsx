import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  MAX_PEOPLE,
  NONE,
  activeTop,
  SIZES,
  TEAMS,
  bracketOf,
  known,
  knownNames,
  latestResults,
  shortName,
  flagOf,
  setFlag,
  seedOf,
  setSeed,
  todaysGames,
  matchDay,
  pickClosed,
  setMatchDay,
  leaders,
  roundOf,
  matchAt,
  matchesIn,
  newBracket,
  playersOf,
  resize,
  roundCount,
  roundLabels,
  scores,
  setName,
  setPeople,
  setPick,
  setResult,
  undoResult,
  withBracket,
} from '#/lib/darts/predict'
import type { Bracket, BracketWindow } from '#/lib/darts/predict'
import { dayDiff, tournamentOf } from '#/lib/darts/tournaments'
import { addDaysIso } from '#/lib/darts/ical'
import { usePredict } from './usePredict'
import { BracketTree } from './BracketTree'
import { Flag, FlagsContext, NameFlag, SeedsContext, SlotSeed, TopContext } from './Flag'
import { COUNTRIES } from '#/lib/darts/countries'
import { fillOfficialDraw, officialDrawFits } from '#/lib/darts/worldsDraw'
import { matchTime, matchTimeLine } from '#/lib/darts/orderOfPlay'

/** "Thu 12 Dec" */
const dayName = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
const short = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** "Starts in 5 days", "Starts today", "Started 11 Dec". */
export function startText(start: string, today: string) {
  const days = dayDiff(today, start)
  return days > 1 ? `Starts in ${days} days` : days === 1 ? 'Starts tomorrow' : days === 0 ? 'Starts today' : `Started ${short(start)}`
}

/**
 * The 🔮 bracket tab (T-0170): the setup until the draw is in, then the score table, the round
 * buttons with a card per match (picks per person, the real winner) and the last-16 tree.
 */
export function BracketPage({ window: w, nick, today }: { window: BracketWindow; nick: string; today: string }) {
  const [p, setP] = usePredict()
  const t = tournamentOf(w.code)
  const kept = bracketOf(p, w)
  const b = useMemo(() => kept ?? newBracket(w.code, w.start, { end: w.end, hand: w.hand }), [kept, w])
  const save = (next: Bracket) => setP(withBracket(p, next))
  const top = activeTop(p)
  const [editing, setEditing] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const setup = !b.go || editing
  return (
    <div className="dashboard">
      {/* darts on TV for every tournament, with snow and fairy lights on top for the Worlds (Hanna, 6 Dec 2026) */}
      <FlagsContext.Provider value={(n) => flagOf(p, n)}>
      <TopContext.Provider value={top}>
      <SeedsContext.Provider value={(slot) => seedOf(b, slot, top)}>
      <div className={w.code === 'w' ? 'bracket-page bracket-tv bracket-xmas' : 'bracket-page bracket-tv'}>
        {w.code === 'w' && (
          <div className="bracket-lights" aria-hidden>
            {Array.from({ length: 24 }, (_, i) => (
              <span key={i} />
            ))}
          </div>
        )}
        <header className="challenges-head">
          <h1 ref={heading} tabIndex={-1}>
            🔮 {t?.short ?? 'Darts'} bracket
          </h1>
        </header>
        <p className="small-text muted bracket-when">
          {t?.full} · {startText(w.start, today)}
        </p>
        {setup ? (
          <BracketSetup
            flagFor={(n) => flagOf(p, n)}
            onFill={() => {
              const r = fillOfficialDraw(p, b)
              setP(withBracket(r.predict, r.bracket))
            }}
            onFlag={(n, code) => setP(setFlag(p, n, code))}
            bracket={b}
            nick={nick}
            suggestions={knownNames(p)}
            teams={w.code === TEAMS}
            onChange={save}
            onDone={(next) => {
              save({ ...next, go: 1 })
              setEditing(false)
              requestAnimationFrame(() => heading.current?.focus())
            }}
          />
        ) : (
          <BracketPlay bracket={b} nick={nick} today={today} onChange={save} onEdit={() => setEditing(true)} />
        )}
      </div>
      </SeedsContext.Provider>
      </TopContext.Provider>
      </FlagsContext.Provider>
    </div>
  )
}

/** Before the draw is in: the size, the people and the names in draw order. */
function BracketSetup({
  bracket: b,
  nick,
  suggestions,
  teams,
  onChange,
  onDone,
  flagFor,
  onFlag,
  onFill,
}: {
  onFill: () => void
  flagFor: (name: string) => string | null
  onFlag: (name: string, code: string | null) => void
  bracket: Bracket
  nick: string
  suggestions: string[]
  teams: boolean
  onChange: (b: Bracket) => void
  onDone: (b: Bracket) => void
}) {
  const [names, setNames] = useState(b.names)
  const [people, setPeopleText] = useState(() => Array.from({ length: MAX_PEOPLE }, (_, i) => b.people[i] ?? ''))
  useEffect(() => setNames(b.names), [b.names])
  const anyResult = b.res.some((r) => r >= 0)
  const listId = 'bracket-name-list'
  const current = () => setPeople(b.names.reduce((x, _, i) => setName(x, i, names[i] ?? ''), b), people)
  const ready = current().names.some((_, i) => i % 2 === 0 && current().names[i] && current().names[i + 1])
  const word = teams ? 'team' : 'player'
  return (
    <div className="darts-cards">
      <section className="dash-card darts-wide" aria-labelledby="bracket-size-title">
        <h2 id="bracket-size-title">How big is the draw?</h2>
        <div className="bracket-chips" role="group" aria-label="Draw size">
          {SIZES.map((n) => (
            <button
              key={n}
              type="button"
              className={n === b.size ? 'darts-week-day on' : 'darts-week-day'}
              aria-pressed={n === b.size}
              disabled={anyResult && n !== b.size}
              onClick={() => onChange(resize(b, n))}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="small-text muted">
          {b.size} {word}s · {roundCount(b.size)} rounds{anyResult ? ' · results are in, so the size stays' : ''}
        </p>
      </section>
      <section className="dash-card darts-wide" aria-labelledby="bracket-people-title">
        <h2 id="bracket-people-title">Who is playing?</h2>
        <p className="small-text muted">You ({nick}) and up to three others. You enter their picks for them.</p>
        <div className="bracket-people">
          {people.map((v, i) => (
            <div key={i} className="darts-field">
              <label htmlFor={`bracket-person-${i}`}>Person {i + 2}</label>
              <input
                id={`bracket-person-${i}`}
                className="input"
                type="text"
                value={v}
                maxLength={60}
                placeholder={i === 0 ? 'A name' : 'Optional'}
                onChange={(e) => setPeopleText(people.map((x, j) => (j === i ? e.target.value : x)))}
                onBlur={() => onChange(setPeople(b, people))}
              />
            </div>
          ))}
        </div>
      </section>
      <section className="dash-card darts-wide" aria-labelledby="bracket-draw-title">
        <h2 id="bracket-draw-title">The draw</h2>
        {/* the official Worlds draw in one go (Hanna, 9 Dec 2026): names, countries and days, only where nothing is filled in yet */}
        {officialDrawFits(b) && (
          <p>
            <button type="button" className="btn primary" onClick={onFill}>
              📋 Fill in the official draw
            </button>{' '}
            <span className="small-text muted">All 128 players, their countries and the match days. What you filled in yourself stays.</span>
          </p>
        )}
        <p className="small-text muted">Type the {word}s in draw order: 1 meets 2, 3 meets 4, and so on.</p>
        <datalist id={listId}>
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <ol className="bracket-draw">
          {Array.from({ length: b.size / 2 }, (_, m) => (
            <li key={m} className="bracket-draw-match">
              <span className="small-text muted bracket-draw-no">Match {m + 1}</span>
              {[2 * m, 2 * m + 1].map((slot) => (
                <div key={slot} className="bracket-draw-slot">
                <FlagPick name={names[slot] ?? ''} code={flagFor(names[slot] ?? '')} onPick={(code) => onFlag(names[slot] ?? '', code)} />
                <SeedField bracket={{ ...b, names }} slot={slot} onChange={onChange} />
                <input
                  key={slot}
                  className="input"
                  type="text"
                  list={listId}
                  aria-label={`${word === 'team' ? 'Team' : 'Player'} ${slot + 1}`}
                  placeholder={`${slot + 1}`}
                  value={names[slot] ?? ''}
                  maxLength={60}
                  onChange={(e) => setNames(names.map((x, j) => (j === slot ? e.target.value : x)))}
                  onBlur={() => {
                    if ((names[slot] ?? '') !== b.names[slot]) onChange(setName(b, slot, names[slot] ?? ''))
                  }}
                />
                </div>
              ))}
              <DayField bracket={b} m={m} label={`Day of match ${m + 1}`} onChange={onChange} />
            </li>
          ))}
        </ol>
        <LaterDays bracket={b} onChange={onChange} />
        <button type="button" className="btn primary" disabled={!ready} onClick={() => onDone(current())}>
          {b.go ? 'Back to the picks' : 'Ready: to the picks'}
        </button>
        {!ready && <p className="small-text muted">Type at least one match to start.</p>}
      </section>
    </div>
  )
}

/** The first round with a match to pick or play, else the last one with something in it. */
function startRound(b: Bracket) {
  for (let r = 0; r < roundCount(b.size); r++)
    for (let i = 0; i < matchesIn(b.size, r); i++) {
      const m = matchAt(b.size, r, i)
      if (known(b, m) && b.res[m] < 0) return r
    }
  return roundCount(b.size) - 1
}

import { PERSON_COLOURS } from './colours'
import { TodaysGamesList } from './TodaysGames'

export { PERSON_COLOURS }
const initial = (n: string) => Array.from(n.trim())[0]?.toUpperCase() ?? '?'

type Mode = 'picks' | 'results'

/**
 * The bracket once the draw is in (Hanna, 6 Dec 2026): a bar that stays at the top with Picks and
 * 🏁 Results, and on Picks one "Picking for" switch; the score, the rounds, the match cards (played
 * ones at the bottom) and the last-16 tree.
 */
function BracketPlay({ bracket: b, nick, today, onChange, onEdit }: { bracket: Bracket; nick: string; today: string; onChange: (b: Bracket) => void; onEdit: () => void }) {
  const labels = roundLabels(b.size)
  const [round, setRound] = useState(() => startRound(b))
  const [who, setWho] = useState(0)
  const [mode, setMode] = useState<Mode>('picks')
  const people = [nick, ...b.people]
  const person = Math.min(who, people.length - 1)
  const lines = scores(b, nick)
  const lead = leaders(lines)
  const anyResult = lines[0].of > 0
  const count = matchesIn(b.size, round)
  // open matches first, played ones at the bottom of the round (Hanna, 6 Dec 2026)
  const order = Array.from({ length: count }, (_, i) => i).sort((x, y) => {
    const px = b.res[matchAt(b.size, round, x)] >= 0 ? 1 : 0
    const py = b.res[matchAt(b.size, round, y)] >= 0 ? 1 : 0
    return px - py || x - y
  })
  return (
    <div className="darts-cards">
      <div className="bracket-bar" role="group" aria-label="Picks or results">
        <div className="bracket-modes">
          <button type="button" className={mode === 'picks' ? 'bracket-mode on' : 'bracket-mode'} aria-pressed={mode === 'picks'} onClick={() => setMode('picks')}>
            Picks
          </button>
          <button type="button" className={mode === 'results' ? 'bracket-mode on' : 'bracket-mode'} aria-pressed={mode === 'results'} onClick={() => setMode('results')}>
            🏁 Results
          </button>
        </div>
        {mode === 'picks' ? (
          people.length > 1 && (
            <div className="bracket-who" role="group" aria-label="Picking for">
              <span className="small-text">Picking for:</span>
              {people.map((n, i) => (
                <button
                  key={i}
                  type="button"
                  className={i === person ? 'bracket-who-btn on' : 'bracket-who-btn'}
                  style={{ ['--who' as string]: PERSON_COLOURS[i] }}
                  aria-pressed={i === person}
                  onClick={() => setWho(i)}
                >
                  <span className="bracket-badge" aria-hidden>
                    {initial(n)}
                  </span>
                  {n}
                </button>
              ))}
            </div>
          )
        ) : (
          <p className="small-text bracket-bar-hint">Tap who really won. Tap again to undo.</p>
        )}
      </div>

      {/* on a computer the score takes half the width, Latest results the other half (Hanna, 6 Dec 2026) */}
      <section className="dash-card" aria-labelledby="bracket-score-title">
        <h2 id="bracket-score-title">Score</h2>
        <table className="bracket-score">
          <thead>
            <tr>
              <th scope="col">Who</th>
              <th scope="col">Right picks</th>
            </tr>
          </thead>
          <tbody>
            {/* the leader on top (Hanna, 6 Dec 2026): most right picks (no points); colours stay per person */}
            {lines
              .map((l, i) => ({ l, i }))
              .sort((x, y) => y.l.ok - x.l.ok || x.i - y.i)
              .map(({ l, i }) => (
              <tr key={i} className={anyResult && lead.includes(i) ? 'lead' : undefined}>
                <th scope="row">
                  <span className="bracket-badge" style={{ ['--who' as string]: PERSON_COLOURS[i] }} aria-hidden>
                    {initial(l.n)}
                  </span>{' '}
                  {l.n}
                  {anyResult && lead.includes(i) && <span className="bracket-lead">{lead.length > 1 ? ' · shares the lead' : ' · leads'}</span>}
                </th>
                <td>{`${l.ok} of ${l.of}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <LatestResults bracket={b} people={people} labels={labels} />

      {/* Today's games and the Order of Merit's top 32 side by side on a computer (Hanna, 6 Dec 2026) */}
      <section className="dash-card" aria-labelledby="bracket-today-title">
        <h2 id="bracket-today-title">Today's games</h2>
        {todaysGames(b, today).length > 0 ? (
          <TodaysGamesList bracket={b} games={todaysGames(b, today)} people={people} />
        ) : (
          <p className="small-text muted">No games today. Fill in the days in the draw (Edit the draw), and today's matches show here.</p>
        )}
      </section>
      <Top32Card />

      <section className="dash-card darts-wide" aria-labelledby="bracket-round-title">
        <h2 id="bracket-round-title">{mode === 'results' ? `🏁 ${labels[round]}: results` : labels[round]}</h2>
        <div className="bracket-chips" role="group" aria-label="Rounds">
          {labels.map((l, r) => (
            <button key={l} type="button" className={r === round ? 'darts-week-day on' : 'darts-week-day'} aria-pressed={r === round} onClick={() => setRound(r)}>
              {l}
            </button>
          ))}
        </div>
        <ul className="bracket-matches">
          {order.map((i) => {
            const m = matchAt(b.size, round, i)
            return (
              <MatchCard
                key={m}
                bracket={b}
                m={m}
                no={i + 1}
                people={people}
                person={person}
                mode={mode}
                today={today}
                onPick={(slot) => onChange(setPick(b, person, m, slot, today))}
                onWinner={(slot) => onChange(setResult(b, m, slot, today))}
                onUndo={() => onChange(undoResult(b, m))}
              />
            )
          })}
        </ul>
      </section>

      {/* the rounds before the last 32 as four trees, one per quarter of the draw, only for draws over 32 (Hanna, 6 Dec 2026) */}
      {b.size > 32 && (
        <section className="dash-card darts-wide" aria-labelledby="bracket-quarters-title">
          <h2 id="bracket-quarters-title">The quarters</h2>
          <div className="bracket-quarters">
            {[0, 1, 2, 3].map((q) => (
              // each quarter folds open and shut, with a line between them (Hanna, 6 Dec 2026)
              <details key={q} className="bracket-quarter">
                <summary>
                  <h3>{`Quarter ${q + 1}`}</h3>
                </summary>
                <BracketTree
                  data={{ size: b.size, names: b.names, res: b.res, picks: b.picks[person] }}
                  label={`Quarter ${q + 1} of the draw, with ${people[person]}'s picks`}
                  pickOf={people[person]}
                  quarter={q}
                  play={{ bracket: b, people, person, mode, today, onChange }}
                />
              </details>
            ))}
          </div>
        </section>
      )}

      {b.size >= 8 && (
        <section className="dash-card darts-wide" aria-labelledby="bracket-tree-title">
          <h2 id="bracket-tree-title">{b.size > 32 ? 'From the last 32' : 'The tree'}</h2>
          <BracketTree data={{ size: b.size, names: b.names, res: b.res, picks: b.picks[person] }} label={`The bracket tree, with ${people[person]}'s picks`} pickOf={people[person]}
            play={{ bracket: b, people, person, mode, today, onChange }}
          />
          <p className="small-text muted">{mode === 'results' ? 'Tap who really won. Tap again to undo.' : `Tap a name to pick it for ${people[person]} · ✓ right · ✗ wrong`}</p>
        </section>
      )}

      <section className="dash-card darts-wide">
        <button type="button" className="btn small" onClick={onEdit}>
          Edit the draw or the people
        </button>
      </section>
    </div>
  )
}

function MatchCard({
  bracket: b,
  m,
  no,
  people,
  person,
  mode,
  today,
  onPick,
  onWinner,
  onUndo,
}: {
  bracket: Bracket
  m: number
  no: number
  people: string[]
  person: number
  mode: Mode
  today: string
  onPick: (slot: number) => void
  onWinner: (slot: number) => void
  onUndo: () => void
}) {
  const [a, c] = playersOf(b, m)
  const ready = a >= 0 && c >= 0
  const win = b.res[m]
  const locked = win >= 0
  const name = (s: number) => (s >= 0 ? b.names[s] : 'Not known yet')
  const pick = b.picks[person]?.[m] ?? NONE
  const pickedBy = (s: number) => people.map((n, i) => ({ n, i })).filter(({ i }) => b.picks[i]?.[m] === s)
  const results = mode === 'results'
  // the match's day (Hanna, 6 Dec 2026): picks can change until midnight before it
  const day = matchDay(b, m)
  const time = matchTime(b, m)
  const closed = !locked && pickClosed(b, m, today)
  const when = day
    ? `${dayName(day)}${closed ? ' · 🔒 picks closed' : addDaysIso(today, 1) === day ? ' · picks close tonight' : ''}`
    : ''
  return (
    <li className={locked ? 'bracket-match done' : closed ? 'bracket-match closed' : 'bracket-match'}>
      <span className="small-text bracket-match-no">
        {locked ? `Match ${no} · played` : `Match ${no}`}
        {!results && when && <span className="bracket-match-day">{` · ${when}`}</span>}
      </span>
      {/* the official order of play (Hanna, 11 Dec 2026, T-0194): session, place and start time */}
      {!locked && time && <span className="small-text bracket-match-time">{matchTimeLine(time)}</span>}

      <div className="bracket-pair">
        {[a, c].map((s, j) => {
          const by = s >= 0 ? pickedBy(s) : []
          const won = locked && win === s
          const lost = locked && win !== s
          const cls = ['bracket-player', !results && s >= 0 && pick === s ? 'on' : '', won ? 'won' : '', lost ? 'lost' : ''].filter(Boolean).join(' ')
          if (results)
            return (
              <button
                key={j}
                type="button"
                className={cls}
                aria-pressed={won}
                aria-label={won ? `${name(s)} won match ${no}: undo` : `${name(s)} won match ${no}`}
                disabled={!ready}
                onClick={() => (won ? onUndo() : onWinner(s))}
              >
                <span className="bracket-player-name">
                  <SlotSeed slot={s} />
                  <NameFlag name={s >= 0 ? b.names[s] : undefined} />
                  {s >= 0 ? shortName(b.names[s]) : name(s)}
                  {won && ' 🏆'}
                </span>
              </button>
            )
          return (
            <button
              key={j}
              type="button"
              className={cls}
              aria-pressed={s >= 0 && pick === s}
              aria-label={ready ? `${name(s)}: ${people[person]}'s pick${locked ? ' (the result is in)' : closed ? ' (picks closed)' : ''}` : name(s)}
              disabled={!ready || locked || closed}
              onClick={() => onPick(s)}
            >
              <span className="bracket-player-name">
                <SlotSeed slot={s} />
                <NameFlag name={s >= 0 ? b.names[s] : undefined} />
                {s >= 0 ? shortName(b.names[s]) : name(s)}
                {won && ' 🏆'}
              </span>
              {by.length > 0 && (
                <span className="bracket-badges">
                  {by.map(({ n, i }) => (
                    <span
                      key={i}
                      className="bracket-badge"
                      style={{ ['--who' as string]: PERSON_COLOURS[i] }}
                      title={`${n}${locked ? (won ? ': right' : ': wrong') : ''}`}
                      aria-label={`${n}'s pick${locked ? (won ? ', right' : ', wrong') : ''}`}
                    >
                      {initial(n)}
                      {locked && <span className="bracket-badge-mark">{won ? '✓' : '✗'}</span>}
                    </span>
                  ))}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </li>
  )
}

/** The last five real results entered, newest first, with who picked right (Hanna, 6 Dec 2026). */
function LatestResults({ bracket: b, people, labels }: { bracket: Bracket; people: string[]; labels: string[] }) {
  const latest = latestResults(b)
  return (
    <section className="dash-card" aria-labelledby="bracket-latest-title">
      <h2 id="bracket-latest-title">Latest results</h2>
      {latest.length === 0 ? (
        <p className="small-text muted">No results yet. Enter them on 🏁 Results once the matches are played.</p>
      ) : (
        <ul className="bracket-latest">
          {latest.map((m) => {
            const win = b.res[m]
            const lose = playersOf(b, m).find((s) => s !== win) ?? NONE
            const by = people.map((n, i) => ({ n, i, pick: b.picks[i]?.[m] ?? NONE })).filter((x) => x.pick >= 0)
            return (
              <li key={m}>
                <span className="small-text muted">{labels[roundOf(b.size, m).r]}</span>
                <span className="bracket-latest-line">
                  <SlotSeed slot={win} /><NameFlag name={b.names[win]} /> <strong>{b.names[win]}</strong> beat {lose >= 0 && <NameFlag name={b.names[lose]} />} {lose >= 0 ? b.names[lose] : '…'}
                </span>
                {by.length > 0 && (
                  <span className="bracket-badges">
                    {by.map(({ n, i, pick }) => (
                      <span key={i} className="bracket-badge" style={{ ['--who' as string]: PERSON_COLOURS[i] }} title={`${n}: ${pick === win ? 'right' : 'wrong'}`} aria-label={`${n}: ${pick === win ? 'right' : 'wrong'}`}>
                        {initial(n)}
                        <span className="bracket-badge-mark">{pick === win ? '✓' : '✗'}</span>
                      </span>
                    ))}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/** A match's day (Hanna, 6 Dec 2026: on the draw page): picks for it can change until midnight before it. */
function DayField({ bracket: b, m, label, onChange }: { bracket: Bracket; m: number; label: string; onChange: (b: Bracket) => void }) {
  return (
    <label className="small-text bracket-day-field">
      <span>Day</span>
      <input type="date" className="input" value={matchDay(b, m) ?? ''} aria-label={label} onChange={(e) => onChange(setMatchDay(b, m, e.target.value || null))} />
    </label>
  )
}

/** The days of the later rounds, a round at a time, on the draw page. */
function LaterDays({ bracket: b, onChange }: { bracket: Bracket; onChange: (b: Bracket) => void }) {
  const labels = roundLabels(b.size)
  const [round, setRound] = useState(1)
  if (labels.length < 2) return null
  const name = (s: number) => (s >= 0 ? b.names[s] : '')
  return (
    <div className="bracket-later-days">
      <h3>Days of the later rounds</h3>
      <p className="small-text muted">Fill them in when you know them. Picks for a match can change until midnight before its day.</p>
      <div className="bracket-chips" role="group" aria-label="Round">
        {labels.slice(1).map((l, k) => (
          <button key={l} type="button" className={k + 1 === round ? 'darts-week-day on' : 'darts-week-day'} aria-pressed={k + 1 === round} onClick={() => setRound(k + 1)}>
            {l}
          </button>
        ))}
      </div>
      <ul className="bracket-day-list">
        {Array.from({ length: matchesIn(b.size, round) }, (_, i) => {
          const m = matchAt(b.size, round, i)
          const [x, y] = playersOf(b, m)
          return (
            <li key={m}>
              <span className="small-text">{`Match ${i + 1}${x >= 0 && y >= 0 ? `: ${name(x)} v ${name(y)}` : ''}`}</span>
              <DayField bracket={b} m={m} label={`Day of ${labels[round]} match ${i + 1}`} onChange={onChange} />
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** The country of a name in the draw (Hanna, 6 Dec 2026): picked once, remembered for every bracket, and changeable (a player can switch countries). */
function FlagPick({ name, code, onPick }: { name: string; code: string | null; onPick: (code: string | null) => void }) {
  return (
    <label className="bracket-flag-pick" title={name ? 'Country' : 'Type the name first'}>
      <Flag code={code} />
      {!code && <span aria-hidden>🏳</span>}
      <select value={code ?? ''} disabled={!name.trim()} aria-label={name ? `Country of ${name}` : 'Country'} onChange={(e) => onPick(e.target.value || null)}>
        <option value="">No flag</option>
        {[...COUNTRIES]
          .sort((a, b) => a[1].localeCompare(b[1]))
          .map(([c, n]) => (
            <option key={c} value={c}>
              {n}
            </option>
          ))}
      </select>
    </label>
  )
}

/** A player's seed in the draw (Hanna, 6 Dec 2026): typed in by her, since the Order of Merit isn't fetched. */
function SeedField({ bracket: b, slot, onChange }: { bracket: Bracket; slot: number; onChange: (b: Bracket) => void }) {
  const top = useContext(TopContext)
  const saved = seedOf(b, slot, top)
  const [text, setText] = useState(saved ? String(saved) : '')
  useEffect(() => setText(saved ? String(saved) : ''), [saved])
  return (
    <input
      className="input bracket-seed-field"
      type="text"
      inputMode="numeric"
      maxLength={3}
      placeholder="Seed"
      aria-label={`Seed of player ${slot + 1}`}
      value={text}
      onChange={(e) => setText(e.target.value.replace(/\D/g, ''))}
      onBlur={() => {
        const n = text ? Number(text) : null
        if (n !== saved) onChange(setSeed(b, slot, n, top))
      }}
    />
  )
}

/** The Order of Merit's top 32 (Hanna, 6 Dec 2026), scrollable; updated in `top32.ts`, or newer through the bracket MCP server (D-0137). */
function Top32Card() {
  const top = useContext(TopContext)
  return (
    <section className="dash-card" aria-labelledby="bracket-top32-title">
      <h2 id="bracket-top32-title">Top 32</h2>
      <p className="small-text muted">{`PDC Order of Merit · ${short(top.updated)}`}</p>
      <ol className="bracket-top32" tabIndex={0} aria-label="The top 32 of the Order of Merit">
        {top.players.map(([n], i) => (
          <li key={n}>
            <span className="bracket-seed">{i + 1}</span>
            <NameFlag name={n} />
            {n}
          </li>
        ))}
      </ol>
    </section>
  )
}
