import { HER } from './tournaments'
import type { Game } from './tournaments'

/**
 * The live scoreboard of her match in a running tournament (Hanna, 11 December 2026, T-0197):
 * both scores big, which day of the round it is, and how far she is in front or behind. Her score
 * is her darts pages on the round's days; her opponent's grows by their usual day for every day
 * played, today included. A tie goes to her (as in 501).
 */
export interface Scoreboard {
  her: number
  theirs: number
  opponent: number
  /** day `day` of `days` of the round (0 when the round has no days) */
  day: number
  days: number
  /** the round's last day, `yyyy-mm-dd` */
  lastDay: string | null
  /** her score minus theirs */
  lead: number
  /** the plain line under the score */
  status: string
}

const pages = (n: number) => (n === 1 ? '1 page' : `${n} pages`)

export function scoreboard(g: Game, roundDays: readonly string[], today: string): Scoreboard {
  const herA = g.a === HER
  const her = herA ? g.sa : g.sb
  const theirs = herA ? g.sb : g.sa
  const opponent = herA ? g.b : g.a
  const lead = her - theirs
  const day = roundDays.filter((d) => d <= today).length
  const last = roundDays.at(-1) ?? null
  const lastToday = last === today
  let status: string
  if (lead > 0) status = `You lead by ${pages(lead)}${lastToday ? '. Last day: hold on!' : ''}`
  else if (lead === 0) status = 'Level! A tie goes your way'
  else status = `${pages(-lead)} behind: read ${pages(-lead)} to draw level${lastToday ? ' before tonight ends' : ''}`
  return { her, theirs, opponent, day, days: roundDays.length, lastDay: last, lead, status }
}
