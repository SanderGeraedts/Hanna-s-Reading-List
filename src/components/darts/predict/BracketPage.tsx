import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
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
  matchDay,
  pickClosed,
  setMatchDay,
  nicknameOf,
  setNickname,
  NICK_LEN,
  CLOSES,
  deadPick,
  dutchClock,
  pathMatch,
  pathOptions,
  sessionOf,
  sessionSet,
  setMatchSession,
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
  recordsOf,
  setRecord,
  setStat,
  withBracket,
} from '#/lib/darts/predict'
import type { Bracket, BracketWindow, RecordKind, StatKind, TourRecords } from '#/lib/darts/predict'
import { dayDiff, tournamentOf } from '#/lib/darts/tournaments'
import { addDaysIso } from '#/lib/darts/ical'
import { usePredict } from './usePredict'
import { ET, SERIES_NAME, etMatchNo, eventOf, eventsOf, isBye } from '#/lib/darts/tour'
import { AlsoOn, TourYearPage, YearLink } from './TourYear'
import { BracketTree } from './BracketTree'
import { Flag, FlagsContext, NameFlag, SeedsContext, SlotSeed, TopContext } from './Flag'
import { PlayerLink, PlayerPageButton } from '../PlayerLink'
import { COUNTRIES } from '#/lib/darts/countries'
import { fillOfficialDraw, officialDrawFits } from '#/lib/darts/worldsDraw'
import { matchTime, matchTimeLine, resultsOrder } from '#/lib/darts/orderOfPlay'
import { AveragesCard, CheckoutCard, HighestCheckoutsCard, MatchStatsEditor, StatsSection, TotalsCard } from './BracketStats'
import { statsSummary } from '#/lib/darts/predictStats'
import { LegsCard } from './BracketDoubles'
import { LeaderboardsCard } from './BracketLeaders'
import { GROUPS, SLAM, UK, UK_ENTRANTS, byeOf, drawable, groupLabel, groupSlots, isRounds, statsRound } from '#/lib/darts/rounds'
import { GroupsCard, RoundColumns, RoundDraw, sideText } from './BracketRounds'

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
export function BracketPage({
  window: w,
  nick,
  today,
  others = [],
  onSwitch,
  startMode,
}: {
  window: BracketWindow
  nick: string
  today: string
  others?: BracketWindow[]
  onSwitch?: (id: string) => void
  /** open on 🏁 Results (Tonight's "winners to enter › Results", T-0245) */
  startMode?: Mode
}) {
  const [p, setP] = usePredict()
  // a European Tour event (T-0218): its name, its number in the season, and the year view from the bottom link
  const ev = w.tour ? (eventOf(p.tour, { code: w.code, start: w.start }) ?? w.tour.events[0]) : null
  const [year, setYear] = useState(false)
  const t = ev ? { short: ev.name, full: `${SERIES_NAME.x} ${ev.n} of ${eventsOf(p.tour?.x).length}` } : tournamentOf(w.code)
  const kept = bracketOf(p, w)
  const b = useMemo(() => kept ?? newBracket(w.code, w.start, { end: w.end, hand: w.hand }), [kept, w])
  const save = (next: Bracket) => setP(withBracket(p, next))
  const top = activeTop(p)
  const [editing, setEditing] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const setup = !b.go || editing
  if (year) return <TourYearPage code={ET} today={today} onBack={() => setYear(false)} />
  return (
    <DashboardFrame>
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
        <AlsoOn others={others} onSwitch={onSwitch} />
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
          <BracketPlay
            bracket={b}
            nick={nick}
            today={today}
            onChange={save}
            onEdit={() => setEditing(true)}
            records={recordsOf(p, b.code)}
            onYear={ev ? () => setYear(true) : undefined}
            onRecord={(kind, v) => setP(setRecord(p, b.code, kind, v))}
            startMode={startMode}
          />
        )}
      </div>
      </SeedsContext.Provider>
      </TopContext.Provider>
      </FlagsContext.Provider>
    </DashboardFrame>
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
  const et = b.code === ET
  // a bracket of rounds (T-0217): no size to choose; the UK Open's round 1 in pairs, then the players joining in rounds 2, 3 and 4;
  // the Grand Slam's 16 groups of 3
  const rounds = isRounds(b)
  const rows = rounds
    ? b.code === UK
      ? [
          ...Array.from({ length: 32 }, (_, k) => ({ key: `m${k}`, label: `Match ${k + 1}`, slots: [2 * k, 2 * k + 1], m: k as number | null, head: k === 0 ? 'Round 1' : null })),
          ...UK_ENTRANTS.slice(1).flatMap(([from, n], j) =>
            Array.from({ length: n / 2 }, (_, k) => ({
              key: `e${j}-${k}`,
              label: `Players ${2 * k + 1} and ${2 * k + 2}`,
              slots: [from + 2 * k, from + 2 * k + 1],
              m: null as number | null,
              head: k === 0 ? (j === 2 ? 'Joining in round 4: the top 32' : `Joining in round ${j + 2}`) : null,
            })),
          ),
        ]
      : Array.from({ length: GROUPS }, (_, g) => ({ key: `g${g}`, label: groupLabel(g), slots: groupSlots(g), m: null as number | null, head: g === 0 ? 'The groups: three players each' : null }))
    : et
    ? [
        ...Array.from({ length: 16 }, (_, k) => ({ key: `s${k}`, label: `Seed ${k + 1}`, slots: [4 * k], m: null as number | null, head: k === 0 ? 'The seeds (they start in round 2)' : null })),
        ...Array.from({ length: 16 }, (_, k) => ({ key: `r${k}`, label: `Match ${k + 1}`, slots: [4 * k + 2, 4 * k + 3], m: 2 * k + 1 as number | null, head: k === 0 ? 'Round 1' : null })),
      ]
    : Array.from({ length: b.size / 2 }, (_, m) => ({ key: `m${m}`, label: `Match ${m + 1}`, slots: [2 * m, 2 * m + 1], m: m as number | null, head: null as string | null }))
  const word = teams ? 'team' : 'player'
  return (
    <div className="darts-cards">
      {!et && !rounds && (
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
          {b.size} {word}s · {roundCount(b)} rounds{anyResult ? ' · results are in, so the size stays' : ''}
        </p>
      </section>
      )}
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
        <p className="small-text muted">
          {rounds && b.code === SLAM
            ? 'Type the three players of every group. Each plays the other two; only the group winner goes on to the last 16.'
            : rounds
              ? 'Type round 1 in draw order (1 meets 2, 3 meets 4 …) and the players joining in later rounds. Each later round’s draw goes in on 🏁 Results once it is made.'
              : `Type the ${word}s in draw order: 1 meets 2, 3 meets 4, and so on.`}
        </p>
        <datalist id={listId}>
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <ol className="bracket-draw">
          {rows.map(({ key, label, slots, m, head }) => (
            <li key={key} className="bracket-draw-match">
              {head && <h3 className="bracket-draw-head">{head}</h3>}
              <span className="small-text muted bracket-draw-no">{label}</span>
              {slots.map((slot) => (
                <div key={slot} className="bracket-draw-slot">
                <FlagPick name={names[slot] ?? ''} code={flagFor(names[slot] ?? '')} onPick={(code) => onFlag(names[slot] ?? '', code)} />
                {!et && <SeedField bracket={{ ...b, names }} slot={slot} onChange={onChange} />}
                <input
                  key={slot}
                  className="input"
                  type="text"
                  list={listId}
                  aria-label={et ? `${label}${slots.length > 1 ? `, player ${slots.indexOf(slot) + 1}` : ''}` : `${word === 'team' ? 'Team' : 'Player'} ${slot + 1}`}
                  placeholder={et ? label : `${slot + 1}`}
                  value={names[slot] ?? ''}
                  maxLength={60}
                  onChange={(e) => setNames(names.map((x, j) => (j === slot ? e.target.value : x)))}
                  onBlur={() => {
                    if ((names[slot] ?? '') !== b.names[slot]) onChange(setName(b, slot, names[slot] ?? ''))
                  }}
                />
                {/* her own nickname for the player, never overwritten by Claude (T-0220) */}
                <NickField bracket={b} slot={slot} onChange={onChange} />
                </div>
              ))}
              {m !== null && <DayField bracket={b} m={m} label={`Day of ${label.toLowerCase()}`} onChange={onChange} />}
            </li>
          ))}
        </ol>
        <LaterDays bracket={b} onChange={onChange} from={rounds && b.code === SLAM ? 0 : 1} />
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
  for (let r = 0; r < roundCount(b); r++)
    for (let i = 0; i < matchesIn(b, r); i++) {
      const m = matchAt(b, r, i)
      if (known(b, m) && b.res[m] < 0) return r
    }
  return roundCount(b) - 1
}

import { PERSON_COLOURS } from './colours'
import { DashboardFrame } from '../DartsFrame'
import { useSecondTap } from '../../useSecondTap'

export { PERSON_COLOURS }
const initial = (n: string) => Array.from(n.trim())[0]?.toUpperCase() ?? '?'

export type Mode = 'picks' | 'results'

/**
 * The bracket once the draw is in (Hanna, 6 Dec 2026): a bar that stays at the top with Picks and
 * 🏁 Results, and on Picks one "Picking for" switch; the score, the rounds, the match cards (played
 * ones at the bottom) and the last-16 tree.
 */
function BracketPlay({
  bracket: b,
  nick,
  today,
  onChange,
  onEdit,
  records,
  onRecord,
  onYear,
  startMode = 'picks',
}: {
  bracket: Bracket
  nick: string
  today: string
  onChange: (b: Bracket) => void
  onEdit: () => void
  records: TourRecords
  onRecord: (kind: RecordKind, value: [number, string] | null) => void
  onYear?: () => void
  /** 🏁 Results from Tonight's "winners to enter › Results" (T-0245) */
  startMode?: Mode
}) {
  const et = b.code === ET
  // the European Tour's first round is "R1", not "Last 64" (T-0218)
  const labels = et ? ['R1', ...roundLabels(b).slice(1)] : roundLabels(b)
  const [round, setRound] = useState(() => startRound(b))
  const [who, setWho] = useState(0)
  const [mode, setMode] = useState<Mode>(startMode)
  // once a minute, so picks close at 11:59 / 17:59 on an open page too (T-0219)
  const [, setTick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 60_000)
    return () => clearInterval(t)
  }, [])
  // tapping the winner again takes the result away, and a played match moves down the list with the next
  // one in its place: a double tap must not undo it, or fill in the next match too (T-0300)
  const secondTap = useSecondTap()
  const people = [nick, ...b.people]
  const person = Math.min(who, people.length - 1)
  const lines = scores(b, nick)
  const lead = leaders(lines)
  const anyResult = lines[0].of > 0
  const count = matchesIn(b, round)
  // open matches first, played ones at the bottom of the round (Hanna, 6 Dec 2026); entering results,
  // each in playing order (T-0213, 13 Dec 2026): it follows the saved results, so it moves on a tap, never while typing
  const order = mode === 'results' ? resultsOrder(b, round, count) : Array.from({ length: count }, (_, i) => i).sort((x, y) => {
    const px = b.res[matchAt(b, round, x)] >= 0 ? 1 : 0
    const py = b.res[matchAt(b, round, y)] >= 0 ? 1 : 0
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

      {/* two columns on a computer, each card straight under the one before, no empty space (Hanna, 13 Dec 2026, T-0213):
          left Score and Today's games, right Latest results and the top 32; a phone keeps one column */}
      <div className="bracket-flow darts-wide">
        <div className="bracket-flow-col">
          {/* on a computer the score takes half the width, Latest results the other half (Hanna, 6 Dec 2026) */}
          <section className="dash-card bracket-score-card" aria-labelledby="bracket-score-title">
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
          {/* Today's games are the Tonight card on top of Darts now, the top 32 on 👤 Players (T-0245) */}
        </div>
        <div className="bracket-flow-col">
          <LatestResults bracket={b} people={people} labels={labels} />
        </div>
      </div>

      {/* every stat block in one collapsible section, remembered per device (Hanna, 13 Dec 2026, T-0214) */}
      <StatsSection summary={statsSummary(b)}>
        {/* a round's best and lowest averages, and the 180s and big fishes against the record (T-0209) */}
        <AveragesCard bracket={b} labels={labels} />
        <CheckoutCard bracket={b} labels={labels} />
        {/* the highest checkouts (T-0216) */}
        <HighestCheckoutsCard bracket={b} labels={labels} />
        <TotalsCard bracket={b} records={records} onRecord={onRecord} plain={et} />
        {/* the legs: the doubles they were won on (T-0210) and the darts they took (T-0211) */}
        <LegsCard bracket={b} labels={labels} />
        {/* the players' leaderboards over the whole tournament (T-0212) */}
        <LeaderboardsCard bracket={b} labels={labels} />
      </StatsSection>

      <section className="dash-card darts-wide" aria-labelledby="bracket-round-title">
        <h2 id="bracket-round-title">{mode === 'results' ? `🏁 ${labels[round]}: results` : labels[round]}</h2>
        <div className="bracket-chips" role="group" aria-label="Rounds">
          {labels.map((l, r) => (
            <button key={l} type="button" className={r === round ? 'darts-week-day on' : 'darts-week-day'} aria-pressed={r === round} onClick={() => setRound(r)}>
              {l}
            </button>
          ))}
        </div>
          {/* the draw of a round of the UK Open (or the Grand Slam's last 16), typed once it is made (T-0217) */}
          {mode === 'results' && drawable(b, round) && <RoundDraw bracket={b} round={round} labels={labels} onChange={onChange} />}
        <ul className="bracket-matches">
          {order.filter((i) => !isBye(b, matchAt(b, round, i)) && byeOf(b, matchAt(b, round, i)) < 0).map((i) => {
            const m = matchAt(b, round, i)
            return (
              <MatchCard
                key={m}
                bracket={b}
                m={m}
                labels={labels}
                no={et && round === 0 ? etMatchNo(m) : i + 1}
                people={people}
                person={person}
                mode={mode}
                today={today}
                secondTap={secondTap}
                onPick={(slot) => onChange(setPick(b, person, m, slot, today, clockOn(today)))}
                onSession={(s) => onChange(setMatchSession(b, m, s))}
                onWinner={(slot) => onChange(setResult(b, m, slot, today))}
                onUndo={() => onChange(undoResult(b, m))}
                onStat={(kind, side, v) => onChange(setStat(b, m, kind, side, v))}
              />
            )
          })}
        </ul>
      </section>

      {/* the Grand Slam's groups (T-0217) */}
      {isRounds(b) && b.code === SLAM && <GroupsCard play={{ bracket: b, people, person, mode, today, onChange }} />}

      {/* a bracket of rounds (T-0217): every round a column, in drawn order, no lines (a new draw each round) */}
      {isRounds(b) && (
        <section className="dash-card darts-wide" aria-labelledby="bracket-columns-title">
          <h2 id="bracket-columns-title">{b.code === SLAM ? 'The knockout' : 'Round by round'}</h2>
          <RoundColumns labels={labels} play={{ bracket: b, people, person, mode, today, onChange }} />
          <p className="small-text muted">{mode === 'results' ? 'Tap who really won. Tap again to undo.' : `Tap a name to pick it for ${people[person]} · ✓ right · ✗ wrong`}</p>
        </section>
      )}

      {/* the rounds before the last 32 as four trees, one per quarter of the draw, only for draws over 32 (Hanna, 6 Dec 2026) */}
      {b.size > 32 && !et && !isRounds(b) && (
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

      {b.size >= 8 && !isRounds(b) && (
        <section className="dash-card darts-wide" aria-labelledby="bracket-tree-title">
          <h2 id="bracket-tree-title">{b.size > 32 ? 'From the last 32' : 'The tree'}</h2>
          <BracketTree data={{ size: b.size, names: b.names, res: b.res, picks: b.picks[person], code: b.code }} label={`The bracket tree, with ${people[person]}'s picks`} pickOf={people[person]}
            play={{ bracket: b, people, person, mode, today, onChange }}
          />
          <p className="small-text muted">{mode === 'results' ? 'Tap who really won. Tap again to undo.' : `Tap a name to pick it for ${people[person]} · ✓ right · ✗ wrong`}</p>
        </section>
      )}

      <section className="dash-card darts-wide">
        <button type="button" className="btn small" onClick={onEdit}>
          Edit the draw or the people
        </button>
        {onYear && <YearLink code={ET} onOpen={onYear} />}
      </section>
    </div>
  )
}

function MatchCard({
  bracket: b,
  m,
  labels,
  no,
  people,
  person,
  mode,
  today,
  secondTap,
  onPick,
  onWinner,
  onUndo,
  onStat,
  onSession,
}: {
  bracket: Bracket
  m: number
  labels: string[]
  no: number
  people: string[]
  person: number
  mode: Mode
  today: string
  secondTap: (e: MouseEvent) => boolean
  onPick: (slot: number) => void
  onWinner: (slot: number) => void
  onUndo: () => void
  onStat: (kind: StatKind, side: 0 | 1, value: number | null) => void
  onSession: (s: 'a' | 'e' | null) => void
}) {
  const [a, c] = playersOf(b, m)
  const ready = a >= 0 && c >= 0
  const win = b.res[m]
  const locked = win >= 0
  // the European Tour's last 32 (T-0218): the seed's opponent is "Winner of match 5" until round 1 is played
  const name = (s: number, side: 0 | 1 = 0) =>
    s >= 0 ? b.names[s] : b.code === ET && roundOf(b, m).r === 1 ? `Winner of match ${roundOf(b, m).i + 1}` : isRounds(b) ? sideText(b, labels, m, side) : 'Not known yet'
  // the Grand Slam's group games (T-0217): "Group A · game 2"
  const group = isRounds(b) && b.code === SLAM && roundOf(b, m).r === 0 ? `${groupLabel(Math.floor(m / 3))} · game ${(m % 3) + 1}` : null
  const pick = b.picks[person]?.[m] ?? NONE
  const pickedBy = (s: number) => people.map((n, i) => ({ n, i })).filter(({ i }) => b.picks[i]?.[m] === s)
  const results = mode === 'results'
  // the match's day (Hanna, 6 Dec 2026): picks can change until midnight before it
  const day = matchDay(b, m)
  const time = matchTime(b, m)
  // picks close at 11:59 (afternoon) or 17:59 (evening) Dutch time on the day (T-0219)
  const closed = !locked && pickClosed(b, m, today, clockOn(today))
  const closeAt = CLOSES[sessionOf(b, m)]
  const when = day
    ? `${dayName(day)}${closed ? ' · 🔒 picks closed' : day === today || addDaysIso(today, 1) === day ? ` · picks close ${day === today ? 'at' : 'tomorrow at'} ${closeAt}` : ''}`
    : ''
  // a path match (T-0219): its picks close before its players are known; pick from your own winners before it
  const path = !ready && !locked && !results && pathMatch(b, m)
  const options = path ? pathOptions(b, person, m) : []
  return (
    <li className={locked ? 'bracket-match done' : closed ? 'bracket-match closed' : 'bracket-match'}>
      <span className="small-text bracket-match-no">
        {`${group ?? `Match ${no}`}${locked ? ' · played' : ''}`}
        {!results && when && <span className="bracket-match-day">{` · ${when}`}</span>}
      </span>
      {/* the official order of play (Hanna, 11 Dec 2026, T-0194): session, place and start time */}
      {!locked && time && <span className="small-text bracket-match-time">{matchTimeLine(time)}</span>}

      {path && (
        <div className="bracket-pair bracket-path" role="group" aria-label={`${people[person]}'s path pick for match ${no}`}>
          <span className="small-text bracket-path-label">Your path</span>
          {options.length === 0 && <span className="small-text muted">Pick the matches before this one first.</span>}
          {options.map((s) => {
            const dead = pick === s && deadPick(b, s, m)
            return (
              <button
                key={s}
                type="button"
                className={['bracket-player', pick === s ? 'on' : '', dead ? 'dead' : ''].filter(Boolean).join(' ')}
                aria-pressed={pick === s}
                aria-label={`${b.names[s]}: ${people[person]}'s path pick${dead ? ' (out already)' : ''}${closed ? ' (picks closed)' : ''}`}
                disabled={closed}
                onClick={() => onPick(s)}
              >
                <span className="bracket-player-name">
                  <NameFlag name={b.names[s]} />
                  <span className="bracket-name">{shortName(b.names[s])}</span>
                </span>
              </button>
            )
          })}
        </div>
      )}
      {!locked && !path && pick >= 0 && !ready && deadPick(b, pick, m) && <span className="small-text bracket-path-dead">{`${people[person]}'s path pick ${shortName(b.names[pick])} is out`}</span>}
      {results && !locked && (
        <label className="small-text bracket-session">
          Session{' '}
          <select className="input" value={sessionSet(b, m) ?? ''} aria-label={`Session of match ${no}`} onChange={(e) => onSession((e.target.value || null) as 'a' | 'e' | null)}>
            <option value="">{`Not set (${sessionOf(b, m) === 'e' ? 'evening' : 'afternoon'})`}</option>
            <option value="a">Afternoon · picks close 11:59</option>
            <option value="e">Evening · picks close 17:59</option>
          </select>
        </label>
      )}
      {!path && (
      <div className="bracket-pair">
        {[a, c].map((s, j) => {
          const by = s >= 0 ? pickedBy(s) : []
          const won = locked && win === s
          const lost = locked && win !== s
          const cls = ['bracket-player', !results && s >= 0 && pick === s ? 'on' : '', won ? 'won' : '', lost ? 'lost' : ''].filter(Boolean).join(' ')
          const button = results ? (
              <button
                type="button"
                className={cls}
                aria-pressed={won}
                aria-label={won ? `${name(s, j as 0 | 1)} won match ${no}: undo` : `${name(s, j as 0 | 1)} won match ${no}`}
                disabled={!ready}
                onClick={(e) => secondTap(e) || (won ? onUndo() : onWinner(s))}
              >
                <span className="bracket-player-name">
                  <SlotSeed slot={s} />
                  <NameFlag name={s >= 0 ? b.names[s] : undefined} />
                  <span className="bracket-name">{s >= 0 ? shortName(b.names[s]) : name(s, j as 0 | 1)}</span>
                  {won && ' 🏆'}
                </span>
              </button>
            ) : (
            <button
              type="button"
              className={cls}
              aria-pressed={s >= 0 && pick === s}
              aria-label={ready ? `${name(s)}: ${people[person]}'s pick${locked ? ' (the result is in)' : closed ? ' (picks closed)' : ''}` : name(s, j as 0 | 1)}
              disabled={!ready || locked || closed}
              onClick={() => onPick(s)}
            >
              <span className="bracket-player-name">
                <SlotSeed slot={s} />
                <NameFlag name={s >= 0 ? b.names[s] : undefined} />
                <span className="bracket-name">{s >= 0 ? shortName(b.names[s]) : name(s, j as 0 | 1)}</span>
                {won && ' 🏆'}
              </span>
              {/* the darts nickname on its own line, readable (T-0220; Hanna, 13 Dec 2026) */}
              {s >= 0 && nicknameOf(b, s) && <span className="bracket-nick">{nicknameOf(b, s)}</span>}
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
          // the player's page a tap away (T-0246): the name itself picks or enters the result
          return (
            <div key={j} className="bracket-side">
              {button}
              <PlayerPageButton name={s >= 0 ? b.names[s] : undefined} />
            </div>
          )
        })}
      </div>
      )}
      {/* a bracket of rounds keeps stats only from the last 32 on (T-0217, D-0139's budget) */}
      {results && locked && statsRound(b, roundOf(b, m).r) && <MatchStatsEditor bracket={b} m={m} no={no} onChange={onStat} />}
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
                <span className="small-text muted">{labels[roundOf(b, m).r]}</span>
                <span className="bracket-latest-line">
                  <SlotSeed slot={win} /><NameFlag name={b.names[win]} /> <PlayerLink name={b.names[win]} strong /> beat {lose >= 0 && <NameFlag name={b.names[lose]} />} {lose >= 0 ? <PlayerLink name={b.names[lose]} /> : '…'}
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
function LaterDays({ bracket: b, onChange, from = 1 }: { bracket: Bracket; onChange: (b: Bracket) => void; from?: number }) {
  const labels = roundLabels(b)
  const [round, setRound] = useState(from)
  if (labels.length < 2) return null
  const name = (s: number) => (s >= 0 ? b.names[s] : '')
  return (
    <div className="bracket-later-days">
      <h3>Days of the later rounds</h3>
      <p className="small-text muted">Fill them in when you know them. Picks for a match can change until midnight before its day.</p>
      <div className="bracket-chips" role="group" aria-label="Round">
        {labels.slice(from).map((l, k) => (
          <button key={l} type="button" className={k + from === round ? 'darts-week-day on' : 'darts-week-day'} aria-pressed={k + from === round} onClick={() => setRound(k + from)}>
            {l}
          </button>
        ))}
      </div>
      <ul className="bracket-day-list">
        {Array.from({ length: matchesIn(b, round) }, (_, i) => {
          const m = matchAt(b, round, i)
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
export function Top32Card() {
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
            <PlayerLink name={n} />
          </li>
        ))}
      </ol>
    </section>
  )
}

/** The Dutch time now when it is still `today` there (T-0219); else none, and the whole day counts. */
export function clockOn(today: string): string | undefined {
  const c = dutchClock()
  return c.day === today ? c.time : undefined
}

/** A player's darts nickname, typed or fixed by her (T-0220); saved when the field is left. */
function NickField({ bracket: b, slot, onChange }: { bracket: Bracket; slot: number; onChange: (b: Bracket) => void }) {
  const saved = nicknameOf(b, slot) ?? ''
  const [value, setValue] = useState(saved)
  useEffect(() => setValue(saved), [saved])
  if (!b.names[slot]) return null
  return (
    <input
      className="input bracket-nick-field"
      type="text"
      aria-label={`Nickname of ${b.names[slot]}`}
      placeholder="Nickname"
      maxLength={NICK_LEN}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => {
        if (value.trim() !== saved) onChange(setNickname(b, slot, value.trim() ? value : null))
      }}
    />
  )
}
