/**
 * Tidy up v2 (Hanna, 5 December 2026): the room's little counters ("3 hidden things left",
 * cleaning jobs, rows to sort) and the "Show outlines" switch (off at first, remembered per room
 * on this device).
 */

const plural = (n: number, one: string, many: string) => `${n === 1 ? 'one' : n} ${n === 1 ? one : many}`

export function TidyCounters({ hidden, jobs, rows }: { hidden: number; jobs: number; rows: number }) {
  return (
    <p className="small-text tidy-counters">
      <span>
        <span aria-hidden>🔍</span> {hidden ? `${hidden} hidden ${hidden === 1 ? 'thing' : 'things'} left` : 'All hidden things found'}
      </span>
      <span>
        <span aria-hidden>🧽</span> {jobs ? `${plural(jobs, 'cleaning job', 'cleaning jobs')} left` : 'All clean'}
      </span>
      <span>
        <span aria-hidden>✨</span> {rows ? `${plural(rows, 'row', 'rows')} to sort` : 'Every row in order'}
      </span>
    </p>
  )
}

export function TidyOutlinesSwitch({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="tidy-switch small-text">
      <input type="checkbox" role="switch" checked={on} aria-checked={on} onChange={(e) => onChange(e.currentTarget.checked)} />
      Show outlines
    </label>
  )
}
