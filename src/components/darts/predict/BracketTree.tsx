import { NONE, dutchClock, shortName, matchAt, matchDay, pickClosed, roundCount, roundLabels, setPick, setResult, undoResult } from '#/lib/darts/predict'
import type { Bracket } from '#/lib/darts/predict'
import { PERSON_COLOURS } from './colours'
import { NameFlag, SlotSeed } from './Flag'
import { useSecondTap } from '../../useSecondTap'

/**
 * The small tree drawing of the last 16 (T-0170): the last-16 rounds side by side, each match a box
 * joined to its next match by bracket lines, the winner in bold. Scrolls sideways inside its own box
 * on a phone. Used for a running bracket and for a kept one.
 *
 * With `play` (Hanna, 6 Dec 2026) the tree can be tapped like the match cards: on Picks a name is
 * the pick of whoever is chosen in "Picking for" (until midnight before the match's day), on
 * 🏁 Results it is the real winner (tap again to undo); every person's pick shows as coloured initials.
 */
export interface TreeData {
  size: number
  names: readonly string[]
  res: readonly number[]
  /** the picks shown (one person's), or none */
  picks?: readonly number[]
  /** the bracket's code: a European Tour draw (`x`, T-0218) has seeds with a bye in round 1 */
  code?: string
}

export interface TreePlay {
  bracket: Bracket
  people: string[]
  person: number
  mode: 'picks' | 'results'
  today: string
  onChange: (b: Bracket) => void
}

const initial = (n: string) => Array.from(n.trim())[0]?.toUpperCase() ?? '?'
const dayName = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

/** The slots playing each match of a bracket (round 1 from the draw, later rounds from the results). */
function players(d: TreeData, r: number, i: number): [number, number] {
  if (d.code === 'x' && r === 1) return [d.names[4 * i] ? 4 * i : NONE, d.res[matchAt(d.size, 0, 2 * i + 1)] ?? NONE]
  if (r === 0) return [2 * i, 2 * i + 1]
  return [d.res[matchAt(d.size, r - 1, 2 * i)] ?? NONE, d.res[matchAt(d.size, r - 1, 2 * i + 1)] ?? NONE]
}

/**
 * `quarter` (Hanna, 6 Dec 2026): one quarter of the draw (0–3), its rounds before the last 32, so
 * the early rounds show as four trees, each ending in that quarter's players of the last 16.
 */
export function BracketTree({ data, label, pickOf, play, quarter, fromLeft }: { data: TreeData; label: string; pickOf?: string; play?: TreePlay; quarter?: number; fromLeft?: number }) {
  // tapping the winner again takes the result away: a double tap must not do both
  const secondTap = useSecondTap()
  const R = roundCount(data.size)
  // the big tree from the last 32 (Hanna, 6 Dec 2026), the quarters the rounds before it
  const start = Math.max(0, R - Math.round(Math.log2(fromLeft ?? 32)))
  const from = quarter === undefined ? start : 0
  const to = quarter === undefined ? R - 1 : start - 1
  const labels = roundLabels(data.size)
  return (
    <div className="bracket-tree-box" role="group" aria-label={label} tabIndex={0}>
      <div className={play ? 'bracket-tree playing' : 'bracket-tree'}>
        {labels.slice(from, to + 1).map((name, k) => {
          const r = from + k
          const all = data.size / 2 ** (r + 1)
          const count = quarter === undefined ? all : all / 4
          const first = quarter === undefined ? 0 : quarter * count
          return (
            <div key={name} className={r === to ? 'bracket-tree-round last' : 'bracket-tree-round'}>
              <h4 className="small-text muted">{name}</h4>
              <ul>
                {Array.from({ length: count }, (_, n) => {
                  const i = first + n
                  const m = matchAt(data.size, r, i)
                  const [a, b] = players(data, r, i)
                  const win = data.res[m] ?? NONE
                  const pick = data.picks?.[m] ?? NONE
                  const ready = a >= 0 && b >= 0
                  const day = play ? matchDay(play.bracket, m) : null
                  const closed = !!play && win < 0 && pickClosed(play.bracket, m, play.today, clockOn(play.today))
                  return (
                    <li key={i} className="bracket-tree-match">
                      <div className={closed ? 'bracket-tree-pair closed' : 'bracket-tree-pair'}>
                        {play && day && <span className="bracket-tree-day">{`${dayName(day)}${closed ? ' · 🔒' : ''}`}</span>}
                        {[a, b].map((s, j) => {
                          const name = s >= 0 ? data.names[s] || '…' : '…'
                          // a European Tour seed in the last 32 (T-0218): a small "bye" tag, read as "(3) name, bye in round 1"
                          const bye = data.code === 'x' && r === 1 && j === 0 && s >= 0
                          const byeTag = bye ? <span className="bracket-tree-bye" aria-hidden>bye</span> : null
                          const won = s >= 0 && win === s
                          if (play) {
                            const p = play.bracket
                            const mine = s >= 0 && (p.picks[play.person]?.[m] ?? NONE) === s
                            const by = play.people.map((n, x) => ({ n, x })).filter(({ x }) => s >= 0 && p.picks[x]?.[m] === s)
                            const results = play.mode === 'results'
                            const can = ready && (results || (win < 0 && !closed))
                            const cls = ['bracket-tree-name', 'bracket-tree-btn', won ? 'won' : '', win >= 0 && !won ? 'lost' : '', !results && mine ? 'mine' : ''].filter(Boolean).join(' ')
                            return (
                              <button
                                key={j}
                                type="button"
                                className={cls}
                                disabled={!can}
                                aria-pressed={results ? won : mine}
                                aria-label={results ? `${name} won ${labels[r]} match ${i + 1}${won ? ': undo' : ''}` : `${name}: ${play.people[play.person]}'s pick in the tree`}
                                onClick={(e) => {
                                  if (secondTap(e)) return
                                  if (results) play.onChange(won ? undoResult(p, m) : setResult(p, m, s, play.today))
                                  else play.onChange(setPick(p, play.person, m, s, play.today, clockOn(play.today)))
                                }}
                              >
                                <span className="bracket-tree-label">
                                  {byeTag}
                                  <SlotSeed slot={s} />
                                  <NameFlag name={s >= 0 ? data.names[s] : undefined} />
                                  <span className="bracket-name">{s >= 0 && data.names[s] ? shortName(data.names[s]) : name}</span>
                                </span>
                                {by.map(({ n, x }) => (
                                  <span key={x} className="bracket-badge small" style={{ ['--who' as string]: PERSON_COLOURS[x] }} aria-hidden>
                                    {initial(n)}
                                    {win >= 0 && <span className="bracket-badge-mark">{won ? '✓' : '✗'}</span>}
                                  </span>
                                ))}
                              </button>
                            )
                          }
                          const picked = s >= 0 && pick === s
                          return (
                            <span key={j} className={won ? 'bracket-tree-name won' : 'bracket-tree-name'}>
                              {byeTag}
                              {bye && <span className="visually-hidden">{`(${s / 4 + 1}) ${name}, bye in round 1`}</span>}
                              <SlotSeed slot={s} />
                              <NameFlag name={s >= 0 ? data.names[s] : undefined} />
                              {s >= 0 && data.names[s] ? shortName(data.names[s]) : name}
                              {picked && (
                                <span className="bracket-tree-pick" aria-label={pickOf ? `${pickOf}'s pick` : 'picked'}>
                                  {win < 0 ? ' •' : win === s ? ' ✓' : ' ✗'}
                                </span>
                              )}
                            </span>
                          )
                        })}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** the Dutch time now when it is still `today` there (T-0219) */
const clockOn = (today: string) => {
  const c = dutchClock()
  return c.day === today ? c.time : undefined
}
