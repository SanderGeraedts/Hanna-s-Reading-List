import { createHash, timingSafeEqual } from 'node:crypto'
import { cleanPredict } from '#/lib/darts/predict'
import type { Predict } from '#/lib/darts/predict'
import {
  McpInputError,
  describeBrackets,
  describeRound,
  describeTop,
  currentRound,
  setTopList,
  fillDraw,
  fillMatchDays,
  fillResults,
  fillRecords,
  fillStats,
  fillDoubles,
  fillLegDarts,
  addFish,
  fillNicknames,
  fillRoundDraw,
  fillGroup,
  addNine,
  findBracket,
  roundIndex,
  setPlayerPicks,
  describeTour,
  fillTourEvents,
  fillTourResults,
  setTourRace,
  startTourEvent,
} from '#/lib/darts/predictMcp'
import type { Change } from '#/lib/darts/predictMcp'
import { PocketBaseError, pb, pocketbaseUrl } from './pocketbase'

/**
 * The bracket MCP server (T-0172, D-0137): Claude reads Hanna's running darts prediction brackets
 * and plays along as "Claude". MCP over Streamable HTTP in its simplest form: POST one JSON-RPC
 * 2.0 message, get one JSON answer back; no sessions, no event stream.
 *
 * Needs on Netlify: BRACKET_MCP_TOKEN (the bearer token Claude sends) and BRACKET_MCP_SECRET (the
 * same value as on the account server). Without the token the route isn't there (404). Her
 * brackets are read and saved through `/api/nightly/bracket-mcp` on the account server
 * (deploy/nas/pb_hooks/bracket_mcp.pb.js), which knows the one account it serves; nobody signs in.
 */

export const PROTOCOL_VERSION = '2025-06-18'
export const MAX_BODY = 64 * 1024
const HOOK = '/api/nightly/bracket-mcp'

export const mcpToken = () => process.env.BRACKET_MCP_TOKEN?.trim() || null
export const mcpSecret = () => process.env.BRACKET_MCP_SECRET?.trim() || null

/** Compares in constant time (both sides hashed to the same length). Never logs either. */
export function sameToken(given: string | null, token: string): boolean {
  if (!given) return false
  const a = createHash('sha256').update(given).digest()
  const b = createHash('sha256').update(token).digest()
  return timingSafeEqual(a, b)
}

/** Today in Amsterdam (yyyy-mm-dd): picks close at midnight there. */
export const amsterdamToday = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(now)

// ---------------------------------------------------------------- the account server

interface Stored {
  kept: boolean
  predict?: unknown
}

export async function readStored(secret: string): Promise<Predict> {
  const got = await pb<Stored>(HOOK, { headers: { 'x-bracket-secret': secret } })
  if (!got?.kept) throw new McpInputError('The brackets are not kept on the server yet.')
  return cleanPredict(got.predict ?? null)
}

export async function writeStored(secret: string, base: number, predict: Predict): Promise<void> {
  await pb(HOOK, { method: 'POST', headers: { 'x-bracket-secret': secret }, body: { base, predict } })
}

/** Reads, changes and saves; when she saved in between (409), once more from her newer value. */
async function change(secret: string, fn: (p: Predict) => Change): Promise<Change> {
  for (let attempt = 0; ; attempt++) {
    const before = await readStored(secret)
    const out = fn(before)
    if (!out.changed) return out
    try {
      await writeStored(secret, before.at, out.predict)
      return out
    } catch (e) {
      if (!(e instanceof PocketBaseError && e.status === 409) || attempt >= 1) throw e
    }
  }
}

// ---------------------------------------------------------------- tools

const BRACKET = { type: ['string', 'integer'], description: 'The bracket: its id from list_brackets (like "w:2026-12-11") or its index.' }
const PLAYER = { type: ['string', 'integer'], description: "A player's name as shown, or their draw slot." }
const AVG = { type: 'number', minimum: 0, maximum: 180, description: '3-dart average, one decimal (like 104.2).' }
const COUNT = { type: 'integer', minimum: 0, maximum: 99 }
const PCT = { type: 'number', minimum: 0, maximum: 100, description: 'Checkout percentage, one decimal (like 64.3).' }
const POINTS = { type: 'integer', minimum: 0, maximum: 46655, description: 'Points scored in the match (all darts).' }
const DARTS = { type: 'integer', minimum: 0, maximum: 9999, description: 'Darts thrown in the match.' }
const TRIES = { type: 'integer', minimum: 0, maximum: 999, description: 'Checkout tries: darts thrown at a double to finish.' }
const QUICK = { type: 'integer', minimum: 9, maximum: 99, description: 'Darts of the quickest leg won.' }
const CHECKOUT = { type: 'integer', minimum: 2, maximum: 170, description: 'The highest checkout in the match.' }
const FIRST9 = { type: 'integer', minimum: 0, maximum: 46655, description: 'Points of the first 3 visits (9 darts) of every leg, added up over the match.' }
const FIRST9_DARTS = { type: 'integer', minimum: 0, maximum: 999, description: 'Darts in those first 3 visits, added up (9 a leg, fewer when a leg ended sooner).' }
const SETS = { type: 'integer', minimum: 0, maximum: 35, description: 'Sets won (legs in a match without sets).' }
const STATS = {
  winner_average: AVG,
  loser_average: AVG,
  winner_180s: COUNT,
  loser_180s: COUNT,
  winner_big_fishes: COUNT,
  loser_big_fishes: COUNT,
  winner_checkout_pct: PCT,
  loser_checkout_pct: PCT,
  winner_checkouts: { ...COUNT, description: 'Checkouts hit (legs won).' },
  loser_checkouts: { ...COUNT, description: 'Checkouts hit (legs won).' },
  // the leaderboards (T-0212): exact tournament averages are points ÷ darts × 3
  winner_points: POINTS,
  loser_points: POINTS,
  winner_darts: DARTS,
  loser_darts: DARTS,
  winner_checkout_tries: TRIES,
  loser_checkout_tries: TRIES,
  winner_quickest_leg: QUICK,
  loser_quickest_leg: QUICK,
  winner_legs_12_or_fewer: { ...COUNT, description: 'Legs won in 12 darts or fewer.' },
  loser_legs_12_or_fewer: { ...COUNT, description: 'Legs won in 12 darts or fewer.' },
  // highest checkouts, the first 9 and comebacks (T-0216)
  winner_highest_checkout: CHECKOUT,
  loser_highest_checkout: CHECKOUT,
  winner_first9_points: FIRST9,
  loser_first9_points: FIRST9,
  winner_first9_darts: FIRST9_DARTS,
  loser_first9_darts: FIRST9_DARTS,
  winner_sets: SETS,
  loser_sets: SETS,
  winner_sets_when_most_behind: { ...SETS, description: 'Sets won when the match winner was furthest behind in sets (legs in a match without sets); give both, only for a match the winner trailed.' },
  loser_sets_when_most_behind: { ...SETS, description: 'The loser\'s sets at that moment.' },
  winner_deciding_set_legs_when_most_behind: { ...SETS, description: 'Legs of the deciding set when the winner was furthest behind in it; give both, only when 2 or more legs behind.' },
  loser_deciding_set_legs_when_most_behind: { ...SETS, description: 'The loser\'s legs in the deciding set at that moment.' },
}

export const TOOLS = [
  {
    name: 'list_brackets',
    description:
      "Hanna's running darts prediction brackets: tournament, id, start, draw size, rounds, the people playing (Hanna first), whether Claude plays, the current round to pick and the empty draw slots.",
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'get_round',
    description:
      "One round of a bracket: per match its number, both players (name, seed, country; null when not known yet), its day, whether picks are closed, the real winner if in and Claude's pick. Round 1 also shows the draw slots, for set_draw.",
    inputSchema: {
      type: 'object',
      properties: { bracket: BRACKET, round: { type: ['string', 'integer'], description: 'Round number (1 = first) or label like "Last 16"; default the current round.' } },
      required: ['bracket'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_picks',
    description:
      "Sets Claude's own picks (adds Claude to the bracket when there is room). Only between the match's two known players, or for a path match (get_round says path_pick: its picks close before its players are known, like later rounds in one evening) one of Claude's own winners of the two matches before it; before its picks close (11:59 afternoon, 17:59 evening, Dutch time) and before its result is in. Never changes anyone else's picks. Returns what was set and what was refused.",
    inputSchema: {
      type: 'object',
      properties: {
        bracket: BRACKET,
        picks: {
          type: 'array',
          maxItems: 160,
          items: {
            type: 'object',
            properties: {
              match: { type: 'integer' },
              player: PLAYER,
              group: { type: 'string', description: 'Grand Slam only, instead of match: the group (A-P) whose winner Claude chooses when its own three game picks there tie 1-1-1.' },
            },
            required: ['player'],
          },
        },
      },
      required: ['bracket', 'picks'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_draw',
    description:
      'Fills names into EMPTY draw slots only (never replaces a name). An optional country code (like "nl", "eng") is remembered only for a name that has no country yet. Seeds stay automatic.',
    inputSchema: {
      type: 'object',
      properties: {
        bracket: BRACKET,
        names: {
          type: 'array',
          maxItems: 160,
          items: { type: 'object', properties: { slot: { type: 'integer' }, name: { type: 'string' }, country: { type: 'string' } }, required: ['slot', 'name'] },
        },
      },
      required: ['bracket', 'names'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_round_draw',
    description:
      "UK Open only (a bracket of rounds: list_brackets says shape \"rounds\"): fills a round's draw, rounds 2 to the semi-finals (round 1 is set_draw; the final needs none). The pairs go, in order, into the round's matches that have no draw yet; never over what Hanna typed. Each player is a real winner of the round before (or had a bye there) or one joining in this round (round 2: 32 new players, round 3: 32 more, round 4: the top 32); a joining player not in the draw yet is put into an empty slot of those joining. \"bye\" for a bye. Picks for a match open once both its players are known.",
    inputSchema: {
      type: 'object',
      properties: {
        bracket: BRACKET,
        round: { type: ['string', 'integer'], description: 'Round number (2 to 8) or label like "Round 4".' },
        pairs: { type: 'array', maxItems: 32, items: { type: 'array', minItems: 2, maxItems: 2, items: { type: 'string' } }, description: 'Like [["Luke Littler", "Gerwyn Price"], ["Luke Humphries", "bye"]], in drawn order.' },
      },
      required: ['bracket', 'round', 'pairs'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_group',
    description:
      "Grand Slam only (16 groups of 3, A to P; only the group winner goes on to the last 16, A's winner against B's, C's against D's …): fills a group's three players into its EMPTY slots (a name already there is kept), and optionally its winner when none is known yet (a 1-1-1 tie, or known before the results). A winner already following from the results, or set by Hanna, is kept.",
    inputSchema: {
      type: 'object',
      properties: {
        bracket: BRACKET,
        group: { type: ['string', 'integer'], description: 'A to P (or 1 to 16).' },
        players: { type: 'array', minItems: 3, maxItems: 3, items: { type: 'object', properties: { name: { type: 'string' }, country: { type: 'string' } }, required: ['name'] }, description: 'The group\'s three players in its order: games are 1 v 2, 1 v 3, 2 v 3.' },
        winner: PLAYER,
      },
      required: ['bracket', 'group'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_match_days',
    description:
      "Sets match days (yyyy-mm-dd) and optionally the session (\"afternoon\" or \"evening\"), only for matches whose picks are still open: no result yet and not past their closing time. Picks close on the match's day at 11:59 for an afternoon session and 17:59 for an evening one, Dutch time; no session counts as afternoon. A session already set is kept.",
    inputSchema: {
      type: 'object',
      properties: {
        bracket: BRACKET,
        days: { type: 'array', maxItems: 160, items: { type: 'object', properties: { match: { type: 'integer' }, day: { type: 'string' }, session: { type: 'string', enum: ['afternoon', 'evening'] } }, required: ['match'] } },
      },
      required: ['bracket', 'days'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_results',
    description:
      'Enters real winners, only for matches with both players known, played (their day today or earlier, if set) and no result yet. Never changes or undoes a result. Optionally the match stats along with each result (see set_stats).',
    inputSchema: {
      type: 'object',
      properties: {
        bracket: BRACKET,
        results: { type: 'array', maxItems: 160, items: { type: 'object', properties: { match: { type: 'integer' }, winner: PLAYER, ...STATS }, required: ['match', 'winner'] } },
      },
      required: ['bracket', 'results'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_stats',
    description:
      "Fills match stats for matches whose result is in: the winner's and the loser's 3-dart average (one decimal), 180s, big fishes (170 checkouts), checkout percentage (one decimal), checkouts hit, and for the leaderboards points, darts thrown, checkout tries, the quickest leg won and the legs won in 12 darts or fewer. Only values still empty are filled; a value already there (Hanna's or earlier) is kept and reported. get_round shows the stats so far.",
    inputSchema: {
      type: 'object',
      properties: {
        bracket: BRACKET,
        stats: { type: 'array', maxItems: 160, items: { type: 'object', properties: { match: { type: 'integer' }, ...STATS }, required: ['match'] } },
      },
      required: ['bracket', 'stats'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_records',
    description:
      'Fills a tournament\'s records: the most 180s or the most big fishes (170 checkouts) in one edition, with that edition (like "2024/25"). tournament is the code from list_brackets (like "w" for the Worlds); stat is "180s", "big_fishes" or "nine_darters" (most 9-darters in one edition). Only a record not set yet is filled; list_brackets shows the records.',
    inputSchema: {
      type: 'object',
      properties: {
        records: {
          type: 'array',
          maxItems: 20,
          items: {
            type: 'object',
            properties: { tournament: { type: 'string' }, stat: { type: 'string', enum: ['180s', 'big_fishes', 'nine_darters'] }, count: { type: 'integer', minimum: 0 }, edition: { type: 'string' } },
            required: ['tournament', 'stat', 'count', 'edition'],
          },
        },
      },
      required: ['records'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_doubles',
    description:
      'The legs won per double in one round: counts are that ROUND\'s totals so far (like {"D20": 51, "D16": 30, "BULL": 2}; D1 to D20 and BULL), and matches_with_data the round\'s matches that throw data comes from. Only goes up: each double keeps the larger of its count and the given one, the same for matches_with_data; nothing is lowered or cleared. The whole tournament is the sum of the rounds; list_brackets shows both.',
    inputSchema: {
      type: 'object',
      properties: {
        bracket: BRACKET,
        round: { type: ['string', 'integer'], description: 'Round number (1 = first) or label like "Last 16".' },
        counts: { type: 'object', additionalProperties: { type: 'integer', minimum: 0 }, description: 'Legs won per double in the round, totals so far, like {"D20": 51, "BULL": 2}.' },
        matches_with_data: { type: 'integer', minimum: 0, description: 'The round\'s matches with throw data so far (the doubles come from these).' },
      },
      required: ['bracket', 'round', 'counts'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_leg_darts',
    description:
      'Darts per leg won in one round: counts are the round\'s TOTALS so far, keyed by the number of darts (like {"11": 8, "12": 12, "15": 30}; 9 or more; 40 and over together under "40"). Only goes up: each keeps the larger of its count and the given one. list_brackets shows them per round.',
    inputSchema: {
      type: 'object',
      properties: {
        bracket: BRACKET,
        round: { type: ['string', 'integer'], description: 'Round number (1 = first) or label like "Last 16".' },
        counts: { type: 'object', additionalProperties: { type: 'integer', minimum: 0 }, description: 'Legs won per number of darts, the round\'s totals.' },
      },
      required: ['bracket', 'round', 'counts'],
      additionalProperties: false,
    },
  },
  {
    name: 'add_nine_darter',
    description: 'Adds a 9-darter: the player who threw it, the opponent and the round. The same one again is ignored; nothing is removed.',
    inputSchema: {
      type: 'object',
      properties: {
        bracket: BRACKET,
        player: PLAYER,
        opponent: PLAYER,
        round: { type: ['string', 'integer'], description: 'Round number (1 = first) or label like "Last 16".' },
      },
      required: ['bracket', 'player', 'opponent', 'round'],
      additionalProperties: false,
    },
  },
  {
    name: 'add_big_fish',
    description: 'Adds a big fish (a 170 checkout): the player who threw it, the opponent and the round. The same one again is ignored; nothing is removed. At most 40 per bracket.',
    inputSchema: {
      type: 'object',
      properties: {
        bracket: BRACKET,
        player: PLAYER,
        opponent: PLAYER,
        round: { type: ['string', 'integer'], description: 'Round number (1 = first) or label like "Last 16".' },
      },
      required: ['bracket', 'player', 'opponent', 'round'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_nicknames',
    description: 'Adds darts nicknames for players in the draw, by name: {"Luke Littler": "The Nuke"} (from the PDC rankings API, participant.nickname; the Sport1 player data, nickName, as a fallback). Only where a player has none yet; hers are never changed. Up to 24 characters each.',
    inputSchema: {
      type: 'object',
      properties: { bracket: BRACKET, nicknames: { type: 'object', additionalProperties: { type: 'string' } } },
      required: ['bracket', 'nicknames'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_top32',
    description: "The PDC top 32 the app uses for automatic seeds and flags: seed, name, country, the day it is from, and whether it is the built-in list or one saved through set_top32.",
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'set_top32',
    description:
      'Saves a newer PDC Order of Merit top 32: exactly 32 different players, seed 1 first, each with a country code (like "eng", "nl"); updated is the day of the ranking (yyyy-mm-dd), not before the built-in list and not after today. Her typed seeds and chosen flags still win.',
    inputSchema: {
      type: 'object',
      properties: {
        updated: { type: 'string' },
        players: { type: 'array', minItems: 32, maxItems: 32, items: { type: 'object', properties: { name: { type: 'string' }, country: { type: 'string' } }, required: ['name', 'country'] } },
      },
      required: ['updated', 'players'],
      additionalProperties: false,
    },
  },
  // the European Tour and the Players Championships (T-0218): the year views and an event's bracket
  {
    name: 'set_tour_events',
    description:
      "Adds a season's European Tour events or Players Championships to the year view (from the PDC tournaments list): number (ET 1-13, PC 1-34), name (short, like \"Baltic Sea Open\"), start and end. Only new numbers are added; an event already there is kept.",
    inputSchema: {
      type: 'object',
      properties: {
        series: { type: 'string', enum: ['european_tour', 'players_championship'] },
        year: { type: 'integer', description: 'The season, like 2026.' },
        events: { type: 'array', items: { type: 'object', properties: { number: { type: 'integer' }, name: { type: 'string' }, start: { type: 'string' }, end: { type: 'string' } }, required: ['number', 'name', 'start'] } },
      },
      required: ['series', 'year', 'events'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_tour_results',
    description:
      "Fills a played event's short line in the year view: winner, runner_up, final_score (\"8-6\", legs, winner first), highest_checkout with highest_checkout_by, one_eighties (the event's total), best_average (a match average) with best_average_by, nine_darters_by (one name per 9-darter). Only empty fields are filled.",
    inputSchema: {
      type: 'object',
      properties: {
        series: { type: 'string', enum: ['european_tour', 'players_championship'] },
        year: { type: 'integer', description: 'The season, like 2026.' },
        events: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              number: { type: 'integer' },
              winner: { type: 'string' },
              runner_up: { type: 'string' },
              final_score: { type: 'string' },
              highest_checkout: { type: 'integer', minimum: 2, maximum: 170 },
              highest_checkout_by: { type: 'string' },
              one_eighties: { type: 'integer', minimum: 0 },
              best_average: { type: 'number', minimum: 0, maximum: 180 },
              best_average_by: { type: 'string' },
              nine_darters_by: { type: 'array', items: { type: 'string' } },
            },
            required: ['number'],
          },
        },
      },
      required: ['series', 'year', 'events'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_tour_race',
    description:
      'Saves the prize-money race of the season on a day (European Tour Order of Merit: top 32 go to the European Championship; Players Championship Order of Merit: top 64 go to the Finals), place 1 first, prize_money in whole pounds, titles this season. Up to 48 (ET) or 80 (PC) players. A newer day replaces it; an older one is refused.',
    inputSchema: {
      type: 'object',
      properties: {
        series: { type: 'string', enum: ['european_tour', 'players_championship'] },
        year: { type: 'integer', description: 'The season, like 2026.' },
        updated: { type: 'string' },
        players: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, prize_money: { type: 'integer', minimum: 0 }, titles: { type: 'integer', minimum: 0 } }, required: ['name', 'prize_money'] } },
      },
      required: ['series', 'year', 'updated', 'players'],
      additionalProperties: false,
    },
  },
  {
    name: 'start_tour_event',
    description:
      "Opens the bracket of a season's event, by its number, so set_draw, set_match_days, set_results, set_stats, set_doubles, set_leg_darts, add_nine_darter, add_big_fish and set_nicknames can fill it (its id is in the answer and in list_brackets). European Tour: a 64 draw where seed k (1-16) is in slot 4(k-1), the slot after each seed stays empty (a bye) and round-1 match k is slots 4(k-1)+2 and +3; Hanna and Claude pick. Players Championship: a 128 draw, stats only (no picks); the PC bracket before it is folded into its short line.",
    inputSchema: {
      type: 'object',
      properties: {
        series: { type: 'string', enum: ['european_tour', 'players_championship'] },
        year: { type: 'integer', description: 'The season, like 2026.' },
        number: { type: 'integer' },
      },
      required: ['series', 'year', 'number'],
      additionalProperties: false,
    },
  },
] as const

const asArgs = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {})

/** Runs a tool; a McpInputError is the caller's mistake and comes back as a tool error. */
export async function runTool(name: string, rawArgs: unknown, secret: string, now = new Date()): Promise<unknown> {
  const args = asArgs(rawArgs)
  const today = amsterdamToday(now)
  const at = now.getTime()
  const report = (c: Change) => ({ changed: c.changed, done: c.done, refused: c.refused })
  switch (name) {
    case 'list_brackets':
    {
      const p = await readStored(secret)
      return { today, brackets: describeBrackets(p, today), tour: describeTour(p) }
    }
    case 'get_round': {
      const p = await readStored(secret)
      const i = findBracket(p, args.bracket)
      let r = args.round === undefined || args.round === null || args.round === '' ? currentRound(p.open[i], today) : roundIndex(p.open[i], args.round)
      if (r < 0) r = 0
      return describeRound(p, i, r, today, at)
    }
    case 'set_picks':
      return report(await change(secret, (p) => setPlayerPicks(p, args.bracket, args.picks, today, at)))
    case 'set_draw':
      return report(await change(secret, (p) => fillDraw(p, args.bracket, args.names, today, at)))
    case 'set_round_draw':
      return report(await change(secret, (p) => fillRoundDraw(p, args.bracket, args.round, args.pairs, today, at)))
    case 'set_group':
      return report(await change(secret, (p) => fillGroup(p, args.bracket, args.group, args.players, args.winner, today, at)))
    case 'set_match_days':
      return report(await change(secret, (p) => fillMatchDays(p, args.bracket, args.days, today, at)))
    case 'set_results':
      return report(await change(secret, (p) => fillResults(p, args.bracket, args.results, today, at)))
    case 'set_stats':
      return report(await change(secret, (p) => fillStats(p, args.bracket, args.stats, today, at)))
    case 'set_records':
      return report(await change(secret, (p) => fillRecords(p, args.records, today, at)))
    case 'set_doubles':
      return report(await change(secret, (p) => fillDoubles(p, args.bracket, args.round, args.counts, args.matches_with_data, today, at)))
    case 'set_leg_darts':
      return report(await change(secret, (p) => fillLegDarts(p, args.bracket, args.round, args.counts, today, at)))
    case 'add_nine_darter':
      return report(await change(secret, (p) => addNine(p, args.bracket, args.player, args.opponent, args.round, today, at)))
    case 'add_big_fish':
      return report(await change(secret, (p) => addFish(p, args.bracket, args.player, args.opponent, args.round, today, at)))
    case 'set_nicknames':
      return report(await change(secret, (p) => fillNicknames(p, args.bracket, args.nicknames, today, at)))
    case 'get_top32':
      return describeTop(await readStored(secret))
    case 'set_top32':
      return report(await change(secret, (p) => setTopList(p, args, today, at)))
    case 'set_tour_events':
      return report(await change(secret, (p) => fillTourEvents(p, args.series, args.year, args.events, today, at)))
    case 'set_tour_results':
      return report(await change(secret, (p) => fillTourResults(p, args.series, args.year, args.events, today, at)))
    case 'set_tour_race':
      return report(await change(secret, (p) => setTourRace(p, args.series, args.year, args.updated, args.players, today, at)))
    case 'start_tour_event':
      return report(await change(secret, (p) => startTourEvent(p, args.series, args.year, args.number, today, at)))
    default:
      throw new UnknownTool(name)
  }
}

class UnknownTool extends Error {}

// ---------------------------------------------------------------- JSON-RPC over HTTP

type Id = string | number | null
const rpc = (id: Id, body: { result: unknown } | { error: { code: number; message: string } }, status = 200) =>
  Response.json({ jsonrpc: '2.0', id, ...body }, { status })
const rpcError = (id: Id, code: number, message: string, status = 200) => rpc(id, { error: { code, message } }, status)
const text = (value: unknown, isError = false) => ({ content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }], ...(isError && { isError: true }) })

export async function handleMcp(request: Request, now = new Date()): Promise<Response> {
  const token = mcpToken()
  // inert until Sander sets the token
  if (!token) return new Response('Not found', { status: 404 })
  const auth = request.headers.get('authorization') ?? ''
  const given = /^Bearer\s+(.+)$/i.exec(auth)?.[1]?.trim() ?? null
  if (!sameToken(given, token)) return new Response('Unauthorized', { status: 401, headers: { 'www-authenticate': 'Bearer' } })
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } })
  const secret = mcpSecret()
  if (!secret || !pocketbaseUrl()) return new Response('Not set up', { status: 503 })

  const raw = await request.text()
  if (raw.length > MAX_BODY) return new Response('Too large', { status: 413 })
  let msg: unknown
  try {
    msg = JSON.parse(raw)
  } catch {
    return rpcError(null, -32700, 'Parse error', 400)
  }
  if (!msg || typeof msg !== 'object' || Array.isArray(msg) || (msg as { jsonrpc?: unknown }).jsonrpc !== '2.0') return rpcError(null, -32600, 'Invalid request', 400)
  const { id, method, params } = msg as { id?: Id; method?: unknown; params?: unknown }
  // a notification or an answer from the client: nothing to answer
  if (id === undefined || typeof method !== 'string') return new Response(null, { status: 202 })
  if (!(typeof id === 'string' || typeof id === 'number')) return rpcError(null, -32600, 'Invalid request', 400)

  switch (method) {
    case 'initialize':
      return rpc(id, {
        result: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: 'hannas-bracket', version: '1.0.0' },
          instructions:
            'Play along in Hanna\'s darts prediction brackets as "Claude": list_brackets, get_round, then set_picks for your own picks. You may also fill what is still empty (draw names, the UK Open\'s round draws with set_round_draw, the Grand Slam\'s groups with set_group, match days, results, match stats with set_results or set_stats, tournament records with set_records; set_doubles, set_leg_darts, add_nine_darter, add_big_fish and set_nicknames only add). Nothing she entered can be changed.',
        },
      })
    case 'ping':
      return rpc(id, { result: {} })
    case 'tools/list':
      return rpc(id, { result: { tools: TOOLS } })
    case 'tools/call': {
      const p = asArgs(params)
      if (typeof p.name !== 'string') return rpcError(id, -32602, 'Give the tool name.')
      try {
        return rpc(id, { result: text(await runTool(p.name, p.arguments, secret, now)) })
      } catch (e) {
        if (e instanceof UnknownTool) return rpcError(id, -32602, `Unknown tool: ${p.name}`)
        if (e instanceof McpInputError) return rpc(id, { result: text(e.message, true) })
        return rpc(id, { result: text("The brackets can't be reached right now.", true) })
      }
    }
    default:
      return rpcError(id, -32601, 'Method not found')
  }
}
