/**
 * A fresh start (Hanna, 9 December 2026, T-0174): from 1 January a card in Waiting for you walks
 * her through next year's four goals, one step each: books for the year, pages for the year, the
 * monthly goal and the pile goal. Every step shows how last year went and offers Cosy (a bit
 * less), Same and Stretch (a bit more), her own number, or Skip. Finishing or skipping the card
 * notes the year in her more-goals (`fs`), so it isn't asked again that year.
 */
import type { Book } from './library'
import { localDay } from './library'
import type { MoreGoals } from './moreGoalsStore'
import { pileProgress, yearPages } from './moreGoals'
import { goalBooks, periodStats } from './stats'

/** The card waits from 1 January until the end of this month at the latest. */
export const FRESH_START_LAST_MONTH = 3

export type StepId = 'books' | 'pages' | 'month' | 'pile'
export const STEPS: readonly StepId[] = ['books', 'pages', 'month', 'pile']

/** The year whose goals the card asks for today, or null when there is nothing to ask. */
export function freshStartYear(goals: MoreGoals | undefined, today = localDay()): number | null {
  const year = Number(today.slice(0, 4))
  const month = Number(today.slice(5, 7))
  if (!Number.isInteger(year) || month < 1 || month > FRESH_START_LAST_MONTH) return null
  if (goals?.fs !== undefined && goals.fs >= year) return null
  return year
}

/** The year noted as done (finished or skipped). */
export function freshStartDone(goals: MoreGoals | undefined, year: number): MoreGoals {
  return { ...(goals ?? {}), fs: year }
}

export interface Choices {
  cosy: number
  same: number
  stretch: number
}

/** How a step's numbers are rounded, and the smallest sensible goal. */
const SHAPE: Record<'books' | 'pages' | 'monthBooks' | 'monthPages' | 'pile', { step: number; min: number; start: number }> = {
  books: { step: 1, min: 1, start: 12 },
  pages: { step: 500, min: 500, start: 3000 },
  monthBooks: { step: 1, min: 1, start: 1 },
  monthPages: { step: 50, min: 100, start: 300 },
  pile: { step: 1, min: 1, start: 5 },
}
export type Shape = keyof typeof SHAPE

const roundTo = (n: number, step: number) => Math.round(n / step) * step

/** Cosy, Same and Stretch from last year's number: about 15% less and more, nicely rounded. */
export function choices(last: number, shape: Shape): Choices {
  const { step, min, start } = SHAPE[shape]
  const same = last > 0 ? Math.max(min, roundTo(last, step)) : start
  const cosy = Math.max(min, Math.min(same - step, roundTo(same * 0.85, step)))
  const stretch = Math.max(same + step, roundTo(same * 1.15, step))
  return { cosy: Math.min(cosy, same), same, stretch }
}

/** A friendly line for how last year went. Never a scolding: a missed goal is "so close". */
export function howItWent(done: number, goal: number | null | undefined, unit: string): string {
  const n = (x: number) => (Number.isInteger(x) ? x.toLocaleString('en-GB') : String(x).replace('.5', '½'))
  if (!goal) return done > 0 ? `${n(done)} ${unit}.` : `No ${unit} counted yet.`
  if (done >= goal) return `${n(done)} of ${n(goal)} ${unit}: goal met! 🎉`
  if (done >= goal * 0.8) return `${n(done)} of ${n(goal)} ${unit}: so close!`
  return `${n(done)} of ${n(goal)} ${unit}, and every one of them counted.`
}

export interface LastYear {
  year: number
  books: { done: number; goal: number | null }
  pages: { done: number; goal: number | null }
  month: { kind: 'b' | 'p'; perMonth: number; goal: number | null }
  pile: { shrunk: number; goal: number | null }
}

/** Last year's results and goals, for the four steps. */
export function lastYear(books: Book[], goals: MoreGoals | undefined, bookGoal: number | null, year: number, today = localDay()): LastYear {
  const last = year - 1
  const kind = goals?.m?.k ?? 'b'
  const perMonth = kind === 'b' ? periodStats(books, { kind: 'year', year: last }).books / 12 : yearPages(books, last) / 12
  return {
    year: last,
    books: { done: goalBooks(books, last), goal: bookGoal },
    pages: { done: yearPages(books, last), goal: goals?.p?.[String(last)] ?? null },
    month: { kind, perMonth, goal: goals?.m?.n ?? null },
    pile: { shrunk: pileProgress(books, last, today).shrunk, goal: goals?.pile?.[String(last)] ?? null },
  }
}

/** The number a step starts from: last year's result, or the goal when nothing was read. */
export function stepBase(ly: LastYear, step: StepId): { last: number; shape: Shape } {
  if (step === 'books') return { last: Math.round(ly.books.done) || ly.books.goal || 0, shape: 'books' }
  if (step === 'pages') return { last: ly.pages.done || ly.pages.goal || 0, shape: 'pages' }
  if (step === 'month') return { last: ly.month.perMonth || ly.month.goal || 0, shape: ly.month.kind === 'b' ? 'monthBooks' : 'monthPages' }
  return { last: ly.pile.shrunk || ly.pile.goal || 0, shape: 'pile' }
}

/** The more-goals with one step's new number for `year`. Books for the year are saved elsewhere. */
export function withStep(goals: MoreGoals | undefined, step: Exclude<StepId, 'books'>, year: number, n: number): MoreGoals {
  const g: MoreGoals = { ...(goals ?? {}) }
  if (step === 'pages') g.p = { ...(g.p ?? {}), [String(year)]: n }
  else if (step === 'pile') g.pile = { ...(g.pile ?? {}), [String(year)]: n }
  else g.m = { k: g.m?.k ?? 'b', n }
  return g
}
