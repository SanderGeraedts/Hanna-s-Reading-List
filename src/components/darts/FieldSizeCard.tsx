import { DEFAULT_SIZE, SIZES, roundsFor, setEntry, windowKey } from '#/lib/darts/entries'
import type { Entries, Entry } from '#/lib/darts/entries'
import { dayDiff, roundNames, tournamentOf } from '#/lib/darts/tournaments'
import type { Window } from '#/lib/darts/tournaments'

/**
 * "How many players?" (Hanna, 29 November): a week before a knock-out she picks its field, 8 to
 * 1024 players (32 is ticked until she picks), and sees how many rounds that makes; or "Skip this
 * one" for a busy week (no points, no penalty). Kept on this device (`entries.ts`). In Waiting for
 * you it is a section like "Darts this week?"; on the Darts tab a card of its own.
 */
export function FieldSize({ window: w, today, entries, onChange, heading }: { window: Window; today: string; entries: Entries; onChange: (e: Entries) => void; heading: 'h2' | 'h3' }) {
  const t = tournamentOf(w.code)
  if (!t) return null
  const chosen: Entry = entries[windowKey(w)] ?? DEFAULT_SIZE
  const days = dayDiff(today, w.start)
  const pick = (e: Entry) => onChange(setEntry(entries, w, e, today))
  const H = heading
  const names = chosen === 'skip' ? [] : roundNames(chosen)
  return (
    <>
      <H className={heading === 'h3' ? 'waiting-subtitle' : undefined} id={`darts-size-${w.code}`}>
        How many players?
      </H>
      <p className="small-text">
        {t.full} starts {days === 1 ? 'tomorrow' : `in ${days} days`}
      </p>
      {chosen === 'skip' ? (
        <>
          <p className="small-text">Skipped: no points, no penalty.</p>
          <button type="button" className="link-btn small-text" onClick={() => pick(DEFAULT_SIZE)}>
            Play after all
          </button>
        </>
      ) : (
        <>
          <div className="darts-week" role="group" aria-label="Players">
            {SIZES.map((n) => (
              <button
                key={n}
                type="button"
                className={n === chosen ? 'darts-week-day on' : 'darts-week-day'}
                aria-pressed={n === chosen}
                onClick={() => pick(n)}
              >
                {n}
              </button>
            ))}
          </div>
          <p className="small-text" aria-live="polite">
            {chosen} players · {roundsFor(chosen)} rounds: {names[0]} to the {names.at(-1)!.toLowerCase()}
          </p>
          <button type="button" className="link-btn small-text" onClick={() => pick('skip')}>
            Skip this one
          </button>
        </>
      )}
    </>
  )
}

/** The Darts tab's card. */
export function FieldSizeCard(props: { window: Window; today: string; entries: Entries; onChange: (e: Entries) => void }) {
  return (
    <section className="dash-card darts-wide" aria-labelledby={`darts-size-${props.window.code}`}>
      <FieldSize {...props} heading="h2" />
    </section>
  )
}
