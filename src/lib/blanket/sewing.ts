/** Sewing new squares on, when the blanket is opened after a finish (T-0293, §7 of docs/task-notes/T-0293.md). In ms. */

export const SEWING = 2000
const REST = 200
/** With more new squares than this only the last ones are sewn; the rest are there. */
export const MOST_SEWN = 12

/** When each of `n` squares starts and how long it takes: they share the time, each overlapping half of the next. */
export function sewTimes(n: number): { delay: number; time: number }[] {
  const time = (2 * (SEWING - REST)) / (n + 1)
  return Array.from({ length: n }, (_, i) => ({ delay: REST + (i * time) / 2, time }))
}

export const sewnText = (titles: readonly string[]) => (titles.length === 1 ? `${titles[0]} is sewn on` : `${titles.length} new squares are sewn on`)
