import { useEffect, useState } from 'react'
import { tournamentOf } from '#/lib/darts/tournaments'
import type { KeptBracket } from '#/lib/darts/predict'
import { usePredict } from './usePredict'
import { BracketTree } from './BracketTree'

/** One kept bracket's score line: "Hanna 41 (71 of 127) · Sander 37 (60 of 127)". */
export const scoreLine = (k: KeptBracket) => k.score.map((s) => `${s.n} ${s.ok} of ${s.of}`).join(' · ')

/**
 * "Past brackets" on the Darts page (T-0170): every kept bracket, newest first, with its score
 * line; a tap shows the kept last-16 tree (the first two years). Hidden while there are none.
 * `want`: a row tapped in the season table (T-0245), scrolled to and opened (`n` counts the taps).
 */
export function PastBrackets({ want }: { want?: { id: string; n: number } | null } = {}) {
  const [p] = usePredict()
  const [open, setOpen] = useState<string | null>(null)
  useEffect(() => {
    if (!want) return
    setOpen(want.id)
    const el = document.getElementById(`past-bracket-${want.id.replace(':', '-')}`)
    el?.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
  }, [want])
  if (!p.kept.length) return null
  const list = [...p.kept].reverse()
  return (
    <section className="dash-card darts-wide" aria-labelledby="past-brackets-title">
      <h2 id="past-brackets-title">🔮 Past brackets</h2>
      <ul className="past-brackets">
        {list.map((k) => {
          const id = `${k.code}:${k.start}`
          const t = tournamentOf(k.code)
          const title = `${t?.short ?? 'Darts'} ${k.start.slice(0, 4)}${k.won ? ' 🏆' : ''}`
          const shown = open === id
          return (
            <li key={id} id={`past-bracket-${k.code}-${k.start}`}>
              {k.names ? (
                <button type="button" className="past-bracket-btn" aria-expanded={shown} onClick={() => setOpen(shown ? null : id)}>
                  <strong>{title}</strong>
                  <span className="small-text">{scoreLine(k)}</span>
                </button>
              ) : (
                <div className="past-bracket-btn">
                  <strong>{title}</strong>
                  <span className="small-text">{scoreLine(k)}</span>
                </div>
              )}
              {shown && k.names && k.res && (
                <BracketTree data={{ size: k.size, names: k.names, res: k.res, picks: k.picks?.[0] }} label={`${title}: the last 16`} pickOf={k.score[0]?.n} />
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
