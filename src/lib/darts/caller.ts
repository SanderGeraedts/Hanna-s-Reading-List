import { addDays } from '../insightsMore'
import type { DartsEvent, Game, Leg } from './game'
import type { DartsPages } from './pages'
import { QUARTER_NAME } from './pages'

/**
 * The show's words (T-0150 Design §4): the caller's lines with her nickname, and The Bookworm's
 * friendly banter, one line a day (never mean, never nagging). Text only, never sound (D-0116 §7).
 */

export function callerText(e: Pick<DartsEvent, 'kind' | 'leg' | 'quarter' | 'title'>, nick: string, worm: string): string {
  switch (e.kind) {
    case 'leg-start':
      return `Leg ${e.leg}. ${nick} to throw first. Game on!`
    case 'rematch':
      return `It's a rematch! Back to 501. Game on!`
    case 'ton':
      return 'One hundred!'
    case 'ton-forty':
      return 'One hundred and forty!'
    case '180':
      return 'One hundred and eighty-y-y!'
    case 'leg-her':
      if (e.quarter) return `Game shot, and the leg, to ${nick}! Checked out at the ${QUARTER_NAME[e.quarter]} of ${e.title ?? 'the book'}!`
      return `Game shot, and the leg, to ${nick}!`
    case 'leg-worm':
      return `Game shot, and the leg, to ${worm}.`
    case 'set-her':
      return `Game shot, and the set, to ${nick}!`
    case 'set-worm':
      return `The set goes to ${worm}.`
    case 'match-her':
      return `Game shot, and the match, to ${nick}!`
    case 'match-worm':
      return `Game shot, and the match, to ${worm}. Rematch!`
    case 'nine-darter':
      return 'A nine-darter! Nine days, every one a reading day!'
    case 'big-fish':
      return 'The big fish! A checkout book of 170 pages or more!'
    case 'bullseye':
      return 'Bullseye finish: the last book of the series!'
    case 'whitewash':
      return 'Whitewash! Three legs to nil!'
  }
}

/** the caller's line for the start of a leg (the walk-on, the kick-off) */
export const legStartLine = (leg: Pick<Leg, 'leg' | 'rematch'>, nick: string) =>
  callerText({ kind: leg.rematch ? 'rematch' : 'leg-start', leg: leg.leg }, nick, '')

/** which events of one day the caller calls: the biggest first */
const RANK: DartsEvent['kind'][] = [
  'match-her',
  'match-worm',
  'set-her',
  'set-worm',
  'whitewash',
  'nine-darter',
  'big-fish',
  'bullseye',
  'leg-her',
  'leg-worm',
  '180',
  'ton-forty',
  'ton',
  'rematch',
  'leg-start',
]

/**
 * The latest caller line from the last 3 days: "you require a finished book" while she is at or
 * below 0 without a finish; else the biggest thing of the newest day with something; else null.
 */
export function callerLine(game: Game, nick: string, worm: string, today: string): string | null {
  if (game.current.start <= today && game.current.herLeft <= 0 && !game.current.winner) return `${nick}, you require a finished book or a quarter mark.`
  const since = addDays(today, -2)
  const recent = game.events.filter((e) => e.day >= since && e.day <= today)
  if (!recent.length) return null
  const day = recent.at(-1)!.day
  const that = recent.filter((e) => e.day === day)
  const top = [...that].sort((a, b) => RANK.indexOf(a.kind) - RANK.indexOf(b.kind))[0]
  return callerText(top, nick, worm)
}

const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

export const BANTER = {
  herAhead: ["You're throwing well today!", "Hm, I'd better read faster.", "These glasses aren't helping me catch up.", 'Lovely darts, <Nick>.'],
  wormAhead: ["I've had a quiet nibble through some pages.", "Just a little lead. Don't worry.", 'I read at breakfast. Crumbs everywhere.'],
  close: ['Ready when you are!', "Nice shirt, isn't it? Lilac is lucky.", 'Who checks out first?'],
  away: ['Missed you! I kept reading, sorry.'],
  herMatch: ["Well played! I'll get you next time."],
  wormMatch: ['Good game! Rematch from 501.'],
} as const

/** how far apart in pages before one of them is "ahead" */
export const AHEAD = 30

/** The Bookworm's line of the day: the same all day, picked by the day from what fits now. */
export function banterLine(game: Game, byDay: DartsPages, nick: string, today: string): string {
  let group: readonly string[]
  const last = game.matches.filter((m) => m.winner).at(-1)
  const lastRead = Object.keys(byDay)
    .filter((d) => d <= today && byDay[d].pages > 0)
    .sort()
    .at(-1)
  const away = !!lastRead && lastRead <= addDays(today, -3) && game.matches[0].start <= addDays(today, -3)
  if (last?.end && last.end >= addDays(today, -1)) group = last.winner === 'her' ? BANTER.herMatch : BANTER.wormMatch
  else if (away) group = BANTER.away
  else {
    const { herLeft, wormLeft, days } = game.current
    if (days <= 1 || Math.abs(herLeft - wormLeft) < AHEAD) group = BANTER.close
    else group = herLeft < wormLeft ? BANTER.herAhead : BANTER.wormAhead
  }
  return group[hash(`banter:${today}`) % group.length].replace('<Nick>', nick)
}

/**
 * The caller about her books (Hanna, 12 December 2026, T-0202): cheerful, a bit over the top, naming
 * the book she read most today, or one of her current books. `<Title>`, `<Pages>`, `<Nick>`,
 * `<Count>` and `<Other>` are filled in; a line is only picked when what it needs is there.
 */
export const BOOK_CALLS = {
  today: [
    'What a throw! <Pages> pages of <Title>!',
    '<Nick> is on fire with <Title>! <Pages> pages and counting!',
    'Treble twenty, treble twenty, treble <Title>!',
    '<Pages> pages of <Title>! The crowd is on its feet!',
    'Listen to that crowd! <Title> is flying off the oche!',
    "Is there anything <Nick> can't read? <Pages> pages of <Title>!",
    "That's the <Title> show, ladies and gentlemen!",
  ],
  many: ["<Count> books on the go, she's throwing from everywhere!", '<Title> on the board, <Other> warming up! What a line-up!'],
  current: [
    'Still in there with <Title>! Every page a dart!',
    'The walk-on music for <Title> is playing! Game on!',
    "Keep your eye on <Title>, it's a checkout waiting to happen!",
  ],
} as const

const COUNT_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']

export interface CallerBook {
  id: string
  title: string
  status: string
  wish?: unknown
}

/**
 * A caller line about her books, the same all day: from today's pages (`byDay`: the books' darts
 * pages as read) and the books she is reading (`skip`: sleep reads). Null when she reads nothing now.
 */
export function bookCallerLine(byDay: DartsPages, books: readonly CallerBook[], nick: string, today: string, skip: ReadonlySet<string> = new Set()): string | null {
  const byId = new Map(books.map((b) => [b.id, b]))
  const todays = Object.entries(byDay[today]?.books ?? {})
    .filter(([id, p]) => p > 0 && byId.has(id) && !skip.has(id))
    .sort((a, b) => b[1] - a[1])
  const current = books.filter((b) => b.status === 'reading' && !b.wish && !skip.has(b.id))
  const seed = hash(`caller-books:${today}`)
  const top = todays[0] ? { title: byId.get(todays[0][0])!.title, pages: Math.round(todays[0][1]) } : null
  const title = top?.title ?? current[seed % Math.max(1, current.length)]?.title
  if (!title) return null
  const other = current.find((b) => b.title !== title)?.title
  const pool: string[] = [...BOOK_CALLS.current]
  if (top && top.pages >= 5) pool.push(...BOOK_CALLS.today)
  if (current.length >= 2 && other) pool.push(...BOOK_CALLS.many)
  const count = COUNT_WORDS[current.length] ?? String(current.length)
  return pool[seed % pool.length]
    .replace('<Title>', title)
    .replace('<Pages>', String(top?.pages ?? 0))
    .replace('<Nick>', nick)
    .replace('<Count>', count)
    .replace('<Other>', other ?? '')
}

/**
 * The scoreboard's caller (T-0202): what happened today (or "you require a finished book") comes
 * first; else a line about her books; else the latest thing of the last 3 days.
 */
export function callerOfTheDay(game: Game, byDay: DartsPages, books: readonly CallerBook[], nick: string, worm: string, today: string, skip?: ReadonlySet<string>): string | null {
  const line = callerLine(game, nick, worm, today)
  const onFinish = game.current.start <= today && game.current.herLeft <= 0 && !game.current.winner
  if (onFinish || game.events.some((e) => e.day === today)) return line
  return bookCallerLine(byDay, books, nick, today, skip) ?? line
}
