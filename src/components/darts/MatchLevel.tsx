import type { Level } from '#/lib/darts/levels'
import { LEVEL_NAME } from '#/lib/darts/levels'
import type { MatchLevelNow } from './useDarts'

/**
 * Easy, normal or hard for this match (T-0207 Design): three soft pastel buttons with one line
 * under each on the match's first day, then a small locked chip ("Easy match").
 */

const CHOICES: Array<{ level: Level; line: string }> = [
  { level: 'e', line: 'Bookworm reads 20 % less' },
  { level: 'n', line: 'as usual' },
  { level: 'h', line: '20 % more' },
]

export function MatchLevel({ now, worm }: { now: MatchLevelNow; worm: string }) {
  if (!now.open) {
    // after the first day: locked; a match she never answered is simply normal, nothing to show
    return now.level ? (
      <p className="darts-level-locked">
        <span className={`darts-chip darts-level-chip ${now.level}`}>{LEVEL_NAME[now.level]} match</span>
      </p>
    ) : null
  }
  return (
    <div className="darts-level">
      <p className="small-text darts-level-ask" id={`darts-level-${now.match}`}>
        {now.level ? `${LEVEL_NAME[now.level]} match · you can still change it today` : 'New match! Easy, normal or hard?'}
      </p>
      <div className="darts-level-choices" role="group" aria-labelledby={`darts-level-${now.match}`}>
        {CHOICES.map((c) => (
          <button
            key={c.level}
            type="button"
            className={`darts-level-choice ${c.level}${now.level === c.level ? ' on' : ''}`}
            aria-pressed={now.level === c.level}
            onClick={() => now.choose(c.level)}
          >
            <span className="darts-level-name">
              {now.level === c.level && <span aria-hidden>✓ </span>}
              {LEVEL_NAME[c.level]}
            </span>
            <span className="darts-level-line">{c.level === 'n' ? c.line : c.line.replace('Bookworm', worm === 'The Bookworm' ? 'Bookworm' : worm)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
