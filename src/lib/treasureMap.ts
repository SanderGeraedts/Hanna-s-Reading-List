/**
 * The treasure map month (Hanna, 9 December 2026, T-0180): on the Games page a new hand-drawn map
 * each month. Every reading day is one step along its dotted path; on days 4, 8, 12 and 16 she
 * reaches a landmark with a little drawn find, and on day 20 she digs up the chest with that
 * month's trinket. Extra days make the trail sparkle. Keepsakes only: nothing else changes.
 * Worked out from her reading days (sleep-read days count, as reading days always do), so
 * nothing is saved. The first map is the month it was built in.
 */

export const STEPS_TO_CHEST = 20
export const STOP_DAYS = [4, 8, 12, 16] as const
/** maps start in the month the game was built */
export const FIRST_MAP = '2026-12'

export interface Stop {
  landmark: string
  find: string
  /** an emoji standing in for the little drawing in lists */
  icon: string
}

export interface MapTheme {
  name: string
  /** land, water and accent colours of the drawing */
  land: string
  water: string
  accent: string
  stops: readonly [Stop, Stop, Stop, Stop]
  trinket: { name: string; icon: string }
}

/** One theme per calendar month, January first. */
export const THEMES: readonly MapTheme[] = [
  { name: 'The frosted fjord', land: '#e8eef4', water: '#a9c8e0', accent: '#7aa0c4', stops: [{ landmark: 'an ice bridge', find: 'a snowflake brooch', icon: '❄️' }, { landmark: 'a fisher’s hut', find: 'a knitted mitten', icon: '🧤' }, { landmark: 'a frozen waterfall', find: 'a silver bell', icon: '🔔' }, { landmark: 'a reindeer camp', find: 'a little sled', icon: '🛷' }], trinket: { name: 'a northern-lights snow globe', icon: '🔮' } },
  { name: 'The valley of hearts', land: '#f6e2e6', water: '#c9dcef', accent: '#d98ba0', stops: [{ landmark: 'a rose arch', find: 'a pressed rose', icon: '🌹' }, { landmark: 'a wishing well', find: 'a heart locket', icon: '💗' }, { landmark: 'a love-lock bridge', find: 'a tiny key', icon: '🗝️' }, { landmark: 'a sweet shop', find: 'a sugared heart', icon: '🍬' }], trinket: { name: 'a velvet letter box', icon: '💌' } },
  { name: 'The windy moors', land: '#e3ead2', water: '#b7d0dc', accent: '#9aab6c', stops: [{ landmark: 'a stone circle', find: 'a smooth pebble', icon: '🪨' }, { landmark: 'a kite hill', find: 'a ribbon tail', icon: '🎀' }, { landmark: 'an old windmill', find: 'a flour sack', icon: '🌾' }, { landmark: 'a shepherd’s cottage', find: 'a woolly scarf', icon: '🧣' }], trinket: { name: 'a brass weathervane', icon: '🧭' } },
  { name: 'The blossom valley', land: '#f4e6ef', water: '#bfdcec', accent: '#e3a6c2', stops: [{ landmark: 'a cherry orchard', find: 'a blossom sprig', icon: '🌸' }, { landmark: 'a duck pond', find: 'a painted egg', icon: '🥚' }, { landmark: 'a little bridge', find: 'a robin’s feather', icon: '🪶' }, { landmark: 'a bee garden', find: 'a honey pot', icon: '🍯' }], trinket: { name: 'a porcelain teacup of blossoms', icon: '🫖' } },
  { name: 'The bluebell wood', land: '#e2ecd8', water: '#bcd7ea', accent: '#8f9fe0', stops: [{ landmark: 'a fairy ring', find: 'a bluebell', icon: '🔔' }, { landmark: 'a hollow oak', find: 'an acorn cup', icon: '🌰' }, { landmark: 'a badger sett', find: 'a lost button', icon: '🔘' }, { landmark: 'a mossy stream', find: 'a green glass bead', icon: '🟢' }], trinket: { name: 'a little lantern of fireflies', icon: '🏮' } },
  { name: 'The sunny islands', land: '#f6ecd0', water: '#9fd3e3', accent: '#e6b85c', stops: [{ landmark: 'a palm cove', find: 'a conch shell', icon: '🐚' }, { landmark: 'a lighthouse', find: 'a ship in a bottle', icon: '🍾' }, { landmark: 'a turtle beach', find: 'a sea-glass heart', icon: '💎' }, { landmark: 'a coral reef', find: 'a starfish', icon: '⭐' }], trinket: { name: 'a pirate’s spyglass', icon: '🔭' } },
  { name: 'The meadow of summer', land: '#eef0c8', water: '#b0d6e6', accent: '#e0a24f', stops: [{ landmark: 'a poppy field', find: 'a poppy', icon: '🌺' }, { landmark: 'a picnic spot', find: 'a strawberry', icon: '🍓' }, { landmark: 'a hay barn', find: 'a straw hat', icon: '👒' }, { landmark: 'a sunflower maze', find: 'a sunflower seed', icon: '🌻' }], trinket: { name: 'a jar of summer sunshine', icon: '🫙' } },
  { name: 'The shipwreck shore', land: '#efe4cc', water: '#93c6dc', accent: '#b07d4f', stops: [{ landmark: 'a sea cave', find: 'a gold coin', icon: '🪙' }, { landmark: 'a shipwreck', find: 'a captain’s button', icon: '⚓' }, { landmark: 'a rock pool', find: 'a tiny crab', icon: '🦀' }, { landmark: 'a smugglers’ cove', find: 'an old map scrap', icon: '📜' }], trinket: { name: 'a pearl in a shell', icon: '🦪' } },
  { name: 'The apple hills', land: '#ebe6c6', water: '#b6d2e2', accent: '#c96a4a', stops: [{ landmark: 'an orchard gate', find: 'a red apple', icon: '🍎' }, { landmark: 'a cider press', find: 'a wooden spoon', icon: '🥄' }, { landmark: 'a scarecrow field', find: 'a corn doll', icon: '🌽' }, { landmark: 'a blackberry lane', find: 'a jam jar', icon: '🫐' }], trinket: { name: 'a copper apple', icon: '🍏' } },
  { name: 'The mushroom forest', land: '#ecdcc6', water: '#b9cfdc', accent: '#c46b3c', stops: [{ landmark: 'a toadstool circle', find: 'a spotted cap', icon: '🍄' }, { landmark: 'an owl tree', find: 'an owl feather', icon: '🦉' }, { landmark: 'a fox den', find: 'a golden leaf', icon: '🍂' }, { landmark: 'a witch’s cottage', find: 'a little broom', icon: '🧹' }], trinket: { name: 'a pumpkin lantern', icon: '🎃' } },
  { name: 'The lantern marsh', land: '#e1e3d6', water: '#aec4cf', accent: '#d89a4e', stops: [{ landmark: 'a reed bridge', find: 'a candle stub', icon: '🕯️' }, { landmark: 'a heron’s nest', find: 'a grey feather', icon: '🪶' }, { landmark: 'a boathouse', find: 'a brass compass', icon: '🧭' }, { landmark: 'a misty island', find: 'a moonstone', icon: '🌙' }], trinket: { name: 'a paper lantern', icon: '🏮' } },
  { name: 'The snowy island', land: '#f1f3f7', water: '#a8c4dd', accent: '#c94f4f', stops: [{ landmark: 'a pine grove', find: 'a pine cone', icon: '🌲' }, { landmark: 'a gingerbread hut', find: 'a gingerbread star', icon: '🍪' }, { landmark: 'a frozen lake', find: 'an ice skate', icon: '⛸️' }, { landmark: 'a carol church', find: 'a candy cane', icon: '🍭' }], trinket: { name: 'a music box that plays a carol', icon: '🎁' } },
]

/** The map for a month ("2026-12"). */
export const themeOf = (month: string): MapTheme => THEMES[(Number(month.slice(5, 7)) - 1 + 12) % 12]

/** Her reading days in a month. */
export function stepsIn(days: Iterable<string>, month: string): number {
  let n = 0
  for (const d of days) if (d.startsWith(`${month}-`)) n++
  return n
}

export interface MapState {
  month: string
  theme: MapTheme
  steps: number
  /** how many of the four stops she has reached */
  stops: number
  chest: boolean
  /** reading days after the chest: the trail sparkles */
  sparkle: number
}

export function mapState(days: Iterable<string>, month: string): MapState {
  const steps = stepsIn(days, month)
  return {
    month,
    theme: themeOf(month),
    steps,
    stops: STOP_DAYS.filter((d) => steps >= d).length,
    chest: steps >= STEPS_TO_CHEST,
    sparkle: Math.max(0, steps - STEPS_TO_CHEST),
  }
}

/** A line for under the map. */
export function mapLine(s: MapState): string {
  if (s.chest) return s.sparkle > 0 ? `You dug up the chest! ${s.sparkle} more ${s.sparkle === 1 ? 'day' : 'days'} made the trail sparkle.` : 'You dug up the chest!'
  const next = STOP_DAYS.find((d) => s.steps < d) ?? STEPS_TO_CHEST
  const left = next - s.steps
  const what = next === STEPS_TO_CHEST ? 'the chest' : s.theme.stops[STOP_DAYS.indexOf(next as (typeof STOP_DAYS)[number])].landmark
  return `${s.steps} of ${STEPS_TO_CHEST} steps. ${left} more reading ${left === 1 ? 'day' : 'days'} to ${what}.`
}

/** The months before this one, from the first map on, newest first, with what she found. */
export function pastMaps(days: Iterable<string>, thisMonth: string): MapState[] {
  const list = [...days]
  const out: MapState[] = []
  let [y, m] = [Number(thisMonth.slice(0, 4)), Number(thisMonth.slice(5, 7))]
  for (;;) {
    m -= 1
    if (m === 0) {
      m = 12
      y -= 1
    }
    const month = `${y}-${String(m).padStart(2, '0')}`
    if (month < FIRST_MAP) break
    out.push(mapState(list, month))
  }
  return out
}
