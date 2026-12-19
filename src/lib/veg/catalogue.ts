/**
 * The 🥕 Veg patch's catalogue (Hanna, 10 December 2026, T-0189): every vegetable that can grow
 * in a bed and every recipe in the cookbook. No imports, so the saved state (`store.ts`) and the
 * extras entry stay light.
 *
 * The saved state names vegetables and recipes by their place in these lists, so both lists only
 * ever grow at the end: never reorder or remove an entry. A new recipe added at the end clears the
 * "you cooked every recipe" reminder by itself.
 */

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'

/** How a vegetable is drawn (felt shapes in `VegArt.tsx`), coloured by its own colours. */
export type VegForm =
  | 'root'
  | 'roundroot'
  | 'leaf'
  | 'pod'
  | 'berry'
  | 'herb'
  | 'potato'
  | 'bulb'
  | 'ball'
  | 'long'
  | 'stalk'
  | 'cluster'
  | 'pepper'
  | 'cob'
  | 'sprouts'
  | 'pumpkin'
  | 'melon'
  | 'star'
  | 'mushroom'
  | 'apple'
  | 'lavender'
  | 'daisy'

export interface VegKind {
  id: string
  /** one of them, and more than one ("1 carrot", "3 carrots") */
  one: string
  many: string
  form: VegForm
  /** felt colours: the vegetable, and its leaves or top */
  color: string
  top: string
  /** pages read after sowing until it is ripe */
  pages: number
  /** how many she picks from one bed */
  yield: number
  /** the seasons its surprise seed leans to; rare ones have none */
  seasons: readonly Season[]
  rare?: true
  /** grows only in the moonlit bed, from sleep-read pages (T-0225), never from a surprise seed in the other beds */
  night?: true
}

/** Append-only (see above). The first six are the seed box she starts with. */
export const KINDS: readonly VegKind[] = [
  { id: 'radish', one: 'radish', many: 'radishes', form: 'roundroot', color: '#f28fa6', top: '#8cc98a', pages: 50, yield: 3, seasons: ['spring'] },
  { id: 'lettuce', one: 'lettuce', many: 'lettuces', form: 'leaf', color: '#b5e08f', top: '#8cc98a', pages: 60, yield: 2, seasons: ['spring', 'summer'] },
  { id: 'carrot', one: 'carrot', many: 'carrots', form: 'root', color: '#f6a55c', top: '#8cc98a', pages: 100, yield: 3, seasons: ['spring', 'autumn'] },
  { id: 'peas', one: 'pea pod', many: 'pea pods', form: 'pod', color: '#9fd884', top: '#7fbf78', pages: 90, yield: 4, seasons: ['spring'] },
  { id: 'strawberry', one: 'strawberry', many: 'strawberries', form: 'berry', color: '#f06f7f', top: '#8cc98a', pages: 80, yield: 4, seasons: ['spring', 'summer'] },
  { id: 'basil', one: 'bunch of basil', many: 'bunches of basil', form: 'herb', color: '#7fcf87', top: '#5fb36c', pages: 50, yield: 3, seasons: ['summer'] },
  { id: 'chives', one: 'bunch of chives', many: 'bunches of chives', form: 'stalk', color: '#8fd08a', top: '#d9a6e8', pages: 50, yield: 3, seasons: ['spring'] },
  { id: 'potato', one: 'potato', many: 'potatoes', form: 'potato', color: '#e2bf8a', top: '#8cc98a', pages: 150, yield: 4, seasons: ['summer', 'autumn'] },
  { id: 'rhubarb', one: 'rhubarb stalk', many: 'rhubarb stalks', form: 'stalk', color: '#ee7b8f', top: '#8cc98a', pages: 160, yield: 3, seasons: ['spring'] },
  { id: 'onion', one: 'onion', many: 'onions', form: 'bulb', color: '#f1c98f', top: '#8cc98a', pages: 120, yield: 3, seasons: ['summer', 'autumn'] },
  { id: 'tomato', one: 'tomato', many: 'tomatoes', form: 'ball', color: '#f2766b', top: '#7fbf78', pages: 140, yield: 4, seasons: ['summer'] },
  { id: 'mint', one: 'bunch of mint', many: 'bunches of mint', form: 'herb', color: '#9ee0b4', top: '#6cc49a', pages: 60, yield: 3, seasons: ['summer'] },
  { id: 'courgette', one: 'courgette', many: 'courgettes', form: 'long', color: '#7fbf6a', top: '#f6d36b', pages: 130, yield: 2, seasons: ['summer'] },
  { id: 'leek', one: 'leek', many: 'leeks', form: 'stalk', color: '#e8f2cf', top: '#7fbf78', pages: 180, yield: 2, seasons: ['autumn', 'winter'] },
  { id: 'raspberry', one: 'punnet of raspberries', many: 'punnets of raspberries', form: 'cluster', color: '#ec6f92', top: '#8cc98a', pages: 140, yield: 4, seasons: ['summer'] },
  { id: 'greenbean', one: 'green bean', many: 'green beans', form: 'pod', color: '#7cc66a', top: '#6aab62', pages: 110, yield: 4, seasons: ['summer'] },
  { id: 'pepper', one: 'pepper', many: 'peppers', form: 'pepper', color: '#f59a4f', top: '#7fbf78', pages: 170, yield: 2, seasons: ['summer'] },
  { id: 'cucumber', one: 'cucumber', many: 'cucumbers', form: 'long', color: '#6fb47a', top: '#f6d36b', pages: 120, yield: 2, seasons: ['summer'] },
  { id: 'sweetcorn', one: 'corn cob', many: 'corn cobs', form: 'cob', color: '#f7d66b', top: '#9fd08a', pages: 200, yield: 2, seasons: ['summer'] },
  { id: 'beetroot', one: 'beetroot', many: 'beetroots', form: 'roundroot', color: '#b4507a', top: '#8cc98a', pages: 130, yield: 3, seasons: ['autumn'] },
  { id: 'kale', one: 'bunch of kale', many: 'bunches of kale', form: 'leaf', color: '#5f9e7a', top: '#4f8a68', pages: 150, yield: 3, seasons: ['winter'] },
  { id: 'cabbage', one: 'cabbage', many: 'cabbages', form: 'leaf', color: '#a9d6a0', top: '#86c08c', pages: 220, yield: 1, seasons: ['autumn', 'winter'] },
  { id: 'parsnip', one: 'parsnip', many: 'parsnips', form: 'root', color: '#f3e3b8', top: '#8cc98a', pages: 250, yield: 2, seasons: ['autumn', 'winter'] },
  { id: 'sprouts', one: 'Brussels sprout', many: 'Brussels sprouts', form: 'sprouts', color: '#8cc47c', top: '#6aab62', pages: 280, yield: 5, seasons: ['winter'] },
  { id: 'pumpkin', one: 'pumpkin', many: 'pumpkins', form: 'pumpkin', color: '#f5a04a', top: '#7fbf78', pages: 300, yield: 1, seasons: ['autumn'] },
  // the rare ones (about 1 seed in 20, only after her first recipe): fairy-tale and book-themed
  { id: 'glassberry', one: 'glass strawberry', many: 'glass strawberries', form: 'berry', color: '#cfe9f7', top: '#a6dcd0', pages: 120, yield: 2, seasons: [], rare: true },
  { id: 'moonmelon', one: 'moon melon', many: 'moon melons', form: 'melon', color: '#e9e6f9', top: '#b7b0e3', pages: 200, yield: 1, seasons: [], rare: true },
  { id: 'starcourgette', one: 'star-shaped courgette', many: 'star-shaped courgettes', form: 'star', color: '#f6d36b', top: '#7fbf6a', pages: 150, yield: 1, seasons: [], rare: true },
  { id: 'nightshroom', one: 'glowing night mushroom', many: 'glowing night mushrooms', form: 'mushroom', color: '#a9c4ef', top: '#f3f0ff', pages: 100, yield: 2, seasons: [], rare: true },
  { id: 'bookwormapple', one: 'bookworm apple', many: 'bookworm apples', form: 'apple', color: '#ef7d7d', top: '#8cc98a', pages: 150, yield: 2, seasons: [], rare: true },
  { id: 'bookmarkpumpkin', one: 'pumpkin with a bookmark leaf', many: 'pumpkins with a bookmark leaf', form: 'pumpkin', color: '#f7b86a', top: '#c9a6e8', pages: 250, yield: 1, seasons: [], rare: true },
  { id: 'letterradish', one: 'letter-shaped radish', many: 'letter-shaped radishes', form: 'roundroot', color: '#f6a7c8', top: '#8cc98a', pages: 80, yield: 3, seasons: [], rare: true },
  // the night ones (T-0225, Hanna 14 December 2026): only the moonlit bed grows them, from sleep reads
  { id: 'lavender', one: 'sprig of lavender', many: 'sprigs of lavender', form: 'lavender', color: '#b9a3e3', top: '#8fae8a', pages: 60, yield: 3, seasons: [], night: true },
  { id: 'chamomile', one: 'chamomile flower', many: 'chamomile flowers', form: 'daisy', color: '#fbf6e6', top: '#f2cf63', pages: 75, yield: 4, seasons: [], night: true },
]

export const kindIndex = (id: string): number => KINDS.findIndex((k) => k.id === id)
const k = kindIndex

/** The seed box she starts with: radish, lettuce, carrot, peas, strawberries, basil. */
export const STARTER_KINDS: readonly number[] = [k('radish'), k('lettuce'), k('carrot'), k('peas'), k('strawberry'), k('basil')]

export interface Recipe {
  id: string
  name: string
  emoji: string
  /** what it uses up: vegetable (its place in KINDS) → how many */
  needs: ReadonlyArray<readonly [number, number]>
  /** the seed kinds cooking it adds to her seed box (1–2 for everyday ones) */
  unlocks: readonly number[]
  /** a special recipe: needs a rare vegetable */
  special?: true
  /** a felt card colour */
  card: string
  /** a bedtime recipe (T-0225): made from what the moonlit bed grows */
  night?: true
}

/**
 * Append-only too. Each everyday recipe only needs the starter kinds and kinds an earlier recipe
 * unlocks, so every recipe can be reached (the tests check this): the first ones from the starter
 * box alone.
 */
export const RECIPES: readonly Recipe[] = [
  { id: 'gardensalad', name: 'Garden salad', emoji: '🥗', needs: [[k('lettuce'), 2], [k('radish'), 3]], unlocks: [k('chives'), k('potato')], card: '#dff3d0' },
  { id: 'strawberryjam', name: 'Strawberry jam', emoji: '🍓', needs: [[k('strawberry'), 6]], unlocks: [k('rhubarb')], card: '#fbd9df' },
  { id: 'carrotpeastew', name: 'Carrot and pea stew', emoji: '🍲', needs: [[k('carrot'), 3], [k('peas'), 4]], unlocks: [k('onion')], card: '#fde2c6' },
  { id: 'pesto', name: 'Basil pesto pasta', emoji: '🍝', needs: [[k('basil'), 6]], unlocks: [k('tomato'), k('mint')], card: '#d9efd6' },
  { id: 'tomatosoup', name: 'Tomato soup', emoji: '🍅', needs: [[k('tomato'), 4], [k('onion'), 1], [k('basil'), 2]], unlocks: [k('courgette')], card: '#fbd4cf' },
  { id: 'potatosalad', name: 'Potato salad with chives', emoji: '🥔', needs: [[k('potato'), 4], [k('chives'), 3]], unlocks: [k('leek')], card: '#f5e6c9' },
  { id: 'rhubarbcrumble', name: 'Rhubarb crumble', emoji: '🥧', needs: [[k('rhubarb'), 3], [k('strawberry'), 2]], unlocks: [k('raspberry')], card: '#f8d6e0' },
  { id: 'leeksoup', name: 'Leek and potato soup', emoji: '🥣', needs: [[k('leek'), 2], [k('potato'), 4], [k('onion'), 1]], unlocks: [k('greenbean')], card: '#ecf2d9' },
  { id: 'ratatouille', name: 'Summer ratatouille', emoji: '🫕', needs: [[k('courgette'), 2], [k('tomato'), 4], [k('onion'), 1]], unlocks: [k('pepper'), k('cucumber')], card: '#fcdcc8' },
  { id: 'lemonade', name: 'Raspberry and mint lemonade', emoji: '🍹', needs: [[k('raspberry'), 4], [k('mint'), 3]], unlocks: [k('sweetcorn')], card: '#fad3e2' },
  { id: 'cucumbersalad', name: 'Crunchy cucumber salad', emoji: '🥒', needs: [[k('cucumber'), 2], [k('mint'), 2], [k('radish'), 3]], unlocks: [k('beetroot')], card: '#d7efe0' },
  { id: 'stirfry', name: 'Green bean and pepper stir-fry', emoji: '🥘', needs: [[k('greenbean'), 4], [k('pepper'), 2], [k('carrot'), 3]], unlocks: [k('kale')], card: '#e3f1cf' },
  { id: 'cornchowder', name: 'Sweetcorn chowder', emoji: '🌽', needs: [[k('sweetcorn'), 2], [k('potato'), 3], [k('onion'), 1]], unlocks: [k('cabbage'), k('parsnip')], card: '#fbefc4' },
  { id: 'roastedroots', name: 'Roasted roots', emoji: '🍠', needs: [[k('beetroot'), 3], [k('parsnip'), 2], [k('carrot'), 3]], unlocks: [k('sprouts')], card: '#f0d7e2' },
  { id: 'wintergreens', name: 'Winter greens pie', emoji: '🥬', needs: [[k('kale'), 3], [k('cabbage'), 1], [k('sprouts'), 5], [k('leek'), 1]], unlocks: [k('pumpkin')], card: '#d6ead9' },
  // the special ones, each needing a rare vegetable
  { id: 'moonsorbet', name: 'Moon melon sorbet', emoji: '🌙', needs: [[k('moonmelon'), 1], [k('mint'), 2]], unlocks: [], special: true, card: '#e6e2fb' },
  { id: 'bookwormcrumble', name: 'Bookworm apple crumble', emoji: '🍎', needs: [[k('bookwormapple'), 2], [k('rhubarb'), 2]], unlocks: [], special: true, card: '#fbdcd6' },
  { id: 'glasstart', name: 'Glass strawberry tart', emoji: '✨', needs: [[k('glassberry'), 2], [k('strawberry'), 3]], unlocks: [], special: true, card: '#ddeff8' },
  { id: 'fairysoup', name: 'Fairy-tale star soup', emoji: '⭐', needs: [[k('starcourgette'), 1], [k('nightshroom'), 2], [k('onion'), 1]], unlocks: [], special: true, card: '#fbf0c8' },
  { id: 'alphabetpie', name: 'Story-time alphabet pie', emoji: '📖', needs: [[k('letterradish'), 3], [k('bookmarkpumpkin'), 1], [k('pumpkin'), 1]], unlocks: [], special: true, card: '#efe0f8' },
  // the bedtime ones (T-0225), from the moonlit bed
  { id: 'warmmilk', name: 'Warm milk with honey and lavender', emoji: '🥛', needs: [[k('lavender'), 3]], unlocks: [], night: true, card: '#e7e1f6' },
  { id: 'chamomiletea', name: 'Chamomile bedtime tea', emoji: '🍵', needs: [[k('chamomile'), 4]], unlocks: [], night: true, card: '#f6efd2' },
  { id: 'moonpudding', name: 'Moon melon dream pudding', emoji: '🍮', needs: [[k('moonmelon'), 1], [k('lavender'), 2]], unlocks: [], night: true, card: '#dfe2f6' },
]

/**
 * The moonlit bed (T-0225, Hanna 14 December 2026): a tenth bed under the moon, grown only by
 * sleep-read pages. It grows the two night kinds and the two rare night ones (glowing mushroom,
 * moon melon), a sprig of lavender first. Sleep reads are a few pages a night, so it needs a third
 * of a kind's pages.
 */
export const MOON_KINDS: readonly number[] = [k('lavender'), k('chamomile'), k('nightshroom'), k('moonmelon')]
export const MOON_FIRST = k('lavender')
export const MOON_PACE = 3

/** Beds: 3 to start, one more for every 3 recipes cooked, up to 9. */
export const START_BEDS = 3
export const MAX_BEDS = 9
export const RECIPES_PER_BED = 3

/** About 1 seed in 20 is rare; after a day with 100+ pages about 1 in 8. */
export const RARE_CHANCE = 0.05
export const RARE_CHANCE_BIG_DAY = 0.125
export const BIG_DAY_PAGES = 100
/** How often a surprise seed keeps to the season (when something in her box suits it). */
export const SEASON_LEAN = 0.7
