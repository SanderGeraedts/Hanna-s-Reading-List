import { NONE, matchAt, matchesIn, pickClosed, playersOf, roundOf, setPick, setResult, shortName, undoResult } from '#/lib/darts/predict'
import type { Bracket } from '#/lib/darts/predict'
import {
  BYE,
  GROUPS,
  SLAM,
  byeOf,
  clockToday,
  drawEntry,
  drawOptions,
  drawable,
  groupLabel,
  groupSlots,
  groupTied,
  groupWinner,
  pickTied,
  pickedGroupWinner,
  setDrawEntry,
  setGroupPick,
  setGroupWinner,
} from '#/lib/darts/rounds'
import { PERSON_COLOURS } from './colours'
import { NameFlag, SlotSeed } from './Flag'
import { useSecondTap } from '../../useSecondTap'
import { PlayerLink } from '../PlayerLink'

/**
 * A bracket of rounds on the page (T-0217, D-0142): the UK Open's and the Grand Slam's knockout as
 * rounds in columns side by side, each in drawn order, without lines between them (a new draw every
 * round joins nothing); the draw of a round to type on 🏁 Results; the Grand Slam's groups.
 */

export interface RoundsPlay {
  bracket: Bracket
  people: string[]
  person: number
  mode: 'picks' | 'results'
  today: string
  onChange: (b: Bracket) => void
}

const initial = (n: string) => Array.from(n.trim())[0]?.toUpperCase() ?? '?'

/** What a side of a match shows while its player isn't known: "Winner of Round 1 match 5", "Not drawn yet". */
export function sideText(b: Bracket, labels: readonly string[], m: number, side: 0 | 1): string {
  const { r, i } = roundOf(b, m)
  const e = drawEntry(b, r, i, side)
  if (e === BYE) return 'Bye'
  if (e >= b.size) {
    const k = roundOf(b, e - b.size)
    return `Winner of ${labels[k.r]} match ${k.i + 1}`
  }
  if (b.code === SLAM && r === 1 && e === NONE) return `Winner of ${groupLabel(2 * i + side)}`
  if (r === 0) return 'Not typed yet'
  // a round without its own draw (the Grand Slam from the quarter-finals, the UK Open's final) follows from the round before
  if (!drawable(b, r)) return `Winner of ${labels[r - 1]} match ${2 * i + side + 1}`
  return 'Not drawn yet'
}

/** The rounds as columns (the Grand Slam's from the last 16): tap a name to pick it, or on 🏁 Results who won. */
export function RoundColumns({ labels, play }: { labels: readonly string[]; play: RoundsPlay }) {
  const b = play.bracket
  const from = b.code === SLAM ? 1 : 0
  return (
    <div className="bracket-tree-box" role="group" aria-label={`The rounds, with ${play.people[play.person]}'s picks`} tabIndex={0}>
      <div className="bracket-tree playing bracket-columns">
        {labels.slice(from).map((name, k) => {
          const r = from + k
          return (
            <div key={name} className="bracket-tree-round last">
              <h4 className="small-text muted">{name}</h4>
              <ul>
                {Array.from({ length: matchesIn(b, r) }, (_, i) => (
                  <ColumnMatch key={i} play={play} labels={labels} m={matchAt(b, r, i)} />
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ColumnMatch({ play, labels, m }: { play: RoundsPlay; labels: readonly string[]; m: number }) {
  // tapping the winner again takes the result away: a double tap must not do both
  const secondTap = useSecondTap()
  const b = play.bracket
  const { r, i } = roundOf(b, m)
  const players = playersOf(b, m)
  const bye = byeOf(b, m)
  const win = b.res[m]
  const ready = players.every((s) => s >= 0)
  const closed = win < 0 && pickClosed(b, m, play.today, clockToday(play.today))
  const results = play.mode === 'results'
  return (
    <li className="bracket-tree-match">
      <div className={closed ? 'bracket-tree-pair closed' : 'bracket-tree-pair'}>
        {players.map((s, j) => {
          if (s < 0) {
            const text = bye >= 0 ? 'Bye' : sideText(b, labels, m, j as 0 | 1)
            return (
              <span key={j} className="bracket-tree-name bracket-columns-empty">
                {text}
              </span>
            )
          }
          const name = b.names[s]
          const won = win === s || bye === s
          const mine = (b.picks[play.person]?.[m] ?? NONE) === s
          const by = play.people.map((n, x) => ({ n, x })).filter(({ x }) => b.picks[x]?.[m] === s)
          const can = ready && (results || (win < 0 && !closed))
          const cls = ['bracket-tree-name', 'bracket-tree-btn', won ? 'won' : '', win >= 0 && !won ? 'lost' : '', !results && mine ? 'mine' : ''].filter(Boolean).join(' ')
          return (
            <button
              key={j}
              type="button"
              className={cls}
              disabled={!can}
              aria-pressed={results ? won : mine}
              aria-label={results ? `${name} won ${labels[r]} match ${i + 1}${won ? ': undo' : ''}` : `${name}: ${play.people[play.person]}'s pick in ${labels[r]} match ${i + 1}`}
              onClick={(e) => {
                if (secondTap(e)) return
                if (results) play.onChange(win === s ? undoResult(b, m) : setResult(b, m, s, play.today))
                else play.onChange(setPick(b, play.person, m, s, play.today, clockToday(play.today)))
              }}
            >
              <span className="bracket-tree-label">
                <SlotSeed slot={s} />
                <NameFlag name={name} />
                <span className="bracket-name">{shortName(name)}</span>
                {bye === s && <span className="bracket-tree-bye"> bye</span>}
              </span>
              {by.map(({ n, x }) => (
                <span key={x} className="bracket-badge small" style={{ ['--who' as string]: PERSON_COLOURS[x] }} aria-hidden>
                  {initial(n)}
                  {win >= 0 && <span className="bracket-badge-mark">{win === s ? '✓' : '✗'}</span>}
                </span>
              ))}
            </button>
          )
        })}
      </div>
    </li>
  )
}


/** A draw entry's text in the draw's lists: the player, "Winner of Round 1 match 5", or "Bye". */
function entryText(b: Bracket, labels: readonly string[], e: number): string {
  if (e === BYE) return 'Bye'
  if (e >= b.size) {
    const k = roundOf(b, e - b.size)
    return `Winner of ${labels[k.r]} match ${k.i + 1}`
  }
  return b.names[e] || `Slot ${e + 1}`
}

/**
 * The draw of one round (Hanna, 13 Dec 2026), on 🏁 Results: per match its two players, each from the
 * players who went through from the round before (or "the winner of match …" while it is still to be
 * played), those joining in this round, or a bye. A match with a result keeps its draw.
 */
export function RoundDraw({ bracket: b, round: r, labels, onChange }: { bracket: Bracket; round: number; labels: readonly string[]; onChange: (b: Bracket) => void }) {
  const options = drawOptions(b, r)
  const undrawn = Array.from({ length: matchesIn(b, r) }, (_, i) => i).filter((i) => drawEntry(b, r, i, 0) === NONE || drawEntry(b, r, i, 1) === NONE).length
  return (
    <details className="bracket-round-draw" open={undrawn > 0}>
      <summary>
        <h3>{`✏️ The draw of ${labels[r]}`}</h3>
        <span className="small-text muted">{undrawn ? ` · ${undrawn} to draw` : ' · drawn'}</span>
      </summary>
      <p className="small-text muted">
        {b.code === SLAM
          ? 'The group winners meet in the official order (A’s winner against B’s, C’s against D’s …). Change it here only if the real draw is different.'
          : r <= 3
            ? 'Type the draw once it is made: who went through from the round before, the players joining in this round, or a bye. Picks open once both players are in.'
            : 'Type the draw once it is made: who went through from the round before. Picks open once both players are in.'}
      </p>
      <ol className="bracket-round-draw-list">
        {Array.from({ length: matchesIn(b, r) }, (_, i) => {
          const m = matchAt(b, r, i)
          const locked = b.res[m] >= 0
          return (
            <li key={i}>
              <span className="small-text muted">{`Match ${i + 1}`}</span>
              {([0, 1] as const).map((side) => {
                const now = drawEntry(b, r, i, side)
                const list = [...(now !== NONE ? [now] : []), ...options.filter((e) => e !== now)]
                return (
                  <select
                    key={side}
                    className="input"
                    value={now}
                    disabled={locked}
                    aria-label={`${labels[r]} match ${i + 1}, player ${side + 1}`}
                    onChange={(e) => onChange(setDrawEntry(b, r, i, side, Number(e.target.value)))}
                  >
                    <option value={NONE}>{b.code === SLAM && now === NONE ? `Official: ${entryOrWinner(b, 2 * i + side)}` : '—'}</option>
                    {list.map((e) => (
                      <option key={e} value={e}>
                        {entryText(b, labels, e)}
                      </option>
                    ))}
                  </select>
                )
              })}
            </li>
          )
        })}
      </ol>
    </details>
  )
}

const entryOrWinner = (b: Bracket, g: number) => {
  const w = groupWinner(b, g)
  return w >= 0 ? b.names[w] : `winner of ${groupLabel(g)}`
}

/**
 * The Grand Slam's groups (Hanna, 13 Dec 2026): per group its three players, who each person's game
 * picks make the group winner (on a 1-1-1 tie they choose), and the real winner from the results, or
 * set on 🏁 Results (a 1-1-1 tie, or when the real one is known otherwise).
 */
export function GroupsCard({ play }: { play: RoundsPlay }) {
  const b = play.bracket
  const secondTap = useSecondTap()
  const results = play.mode === 'results'
  const who = play.people[play.person]
  return (
    <section className="dash-card darts-wide" aria-labelledby="bracket-groups-title">
      <h2 id="bracket-groups-title">The groups</h2>
      <p className="small-text muted">
        {results
          ? 'The group winner follows from the results. On a 1-1-1 tie (or when you know it already), tap who won the group.'
          : `Pick the group games on Groups above: whoever ${who} has winning two games wins the group. A right group winner is one more right pick.`}
      </p>
      <ul className="bracket-groups">
        {Array.from({ length: GROUPS }, (_, g) => {
          const real = groupWinner(b, g)
          const mine = pickedGroupWinner(b, play.person, g)
          const tie = pickTied(b, play.person, g) && real < 0
          return (
            <li key={g} className="bracket-group">
              <h3>{groupLabel(g)}</h3>
              <ul className="bracket-group-players">
                {groupSlots(g).map((s) => {
                  const name = b.names[s]
                  if (!name) return <li key={s} className="muted">Not typed yet</li>
                  if (results)
                    return (
                      <li key={s}>
                        <button
                          type="button"
                          className={real === s ? 'bracket-player won' : 'bracket-player'}
                          aria-pressed={real === s}
                          aria-label={`${name} won ${groupLabel(g)}${real === s && b.gw?.[g] === s ? ': undo' : ''}`}
                          onClick={(e) => secondTap(e) || play.onChange(setGroupWinner(b, g, b.gw?.[g] === s ? null : s))}
                        >
                          <span className="bracket-player-name">
                            <NameFlag name={name} />
                            {shortName(name)}
                            {real === s && ' 🏆'}
                          </span>
                        </button>
                      </li>
                    )
                  if (tie)
                    return (
                      <li key={s}>
                        <button
                          type="button"
                          className={mine === s ? 'bracket-player on' : 'bracket-player'}
                          aria-pressed={mine === s}
                          aria-label={`${name}: ${who}'s group winner of ${groupLabel(g)}`}
                          onClick={() => play.onChange(setGroupPick(b, play.person, g, s, play.today, clockToday(play.today)))}
                        >
                          <span className="bracket-player-name">
                            <NameFlag name={name} />
                            {shortName(name)}
                          </span>
                        </button>
                      </li>
                    )
                  return (
                    <li key={s} className={real === s ? 'bracket-group-winner' : undefined}>
                      <NameFlag name={name} />
                      <PlayerLink name={name}>{shortName(name)}</PlayerLink>
                      {real === s && ' 🏆'}
                      {mine === s && <span className="bracket-tree-pick" aria-label={`${who}'s group winner`}>{real < 0 ? ' •' : real === s ? ' ✓' : ' ✗'}</span>}
                    </li>
                  )
                })}
              </ul>
              {!results && tie && <p className="small-text">{`${who}'s picks tie 1-1-1: who wins the group?`}</p>}
              {!results && !tie && mine >= 0 && real >= 0 && mine !== real && <p className="small-text muted">{`${who} had ${shortName(b.names[mine])}`}</p>}
              {results && groupTied(b, g) && real < 0 && <p className="small-text">1-1-1: tap who won the group.</p>}
            </li>
          )
        })}
      </ul>
      {!results && <p className="small-text muted bracket-groups-key">{`• ${who}'s group winner, still to be played · ✓ right · ✗ wrong`}</p>}
    </section>
  )
}
