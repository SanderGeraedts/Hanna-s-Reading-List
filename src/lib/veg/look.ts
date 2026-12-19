import type { Season } from '../garden/seasons'
import { lookSeason } from '../seasonLook'
import type { Recipe, VegKind } from './catalogue'

/**
 * How the 🥕 Veg patch looks as felt toys (T-0223, Hanna 14 December 2026): what each picked
 * vegetable is kept in on the pantry shelf, what each recipe's dish is served in, and which
 * season's touch the beds wear. Only a look: nothing here is saved.
 */

/** Small things go in a glass jar with a felt lid, the rest in a wooden crate. */
export type Holder = 'jar' | 'crate'

const JARRED = new Set<VegKind['form']>(['berry', 'cluster', 'herb', 'pod', 'mushroom', 'lavender', 'daisy'])

export const holderOf = (kind: Pick<VegKind, 'form'>): Holder => (JARRED.has(kind.form) ? 'jar' : 'crate')

/** What a dish is served in on its recipe card. */
export type Dish = 'bowl' | 'plate' | 'pie' | 'jar' | 'glass' | 'coupe' | 'mug'

/** A recipe's dish, from its name (soups and stews in a bowl, crumbles, pies and tarts in a pie dish, …). */
export function dishOf(recipe: Pick<Recipe, 'name'>): Dish {
  const name = recipe.name.toLowerCase()
  if (/\bjam\b/.test(name)) return 'jar'
  if (/lemonade/.test(name)) return 'glass'
  // the bedtime drinks (T-0225) in a felt mug
  if (/\bmilk\b|\btea\b/.test(name)) return 'mug'
  if (/sorbet|pudding/.test(name)) return 'coupe'
  if (/crumble|\bpie\b|\btart\b/.test(name)) return 'pie'
  if (/soup|stew|chowder|ratatouille/.test(name)) return 'bowl'
  return 'plate'
}

const SEASON_NAMES: readonly Season[] = ['spring', 'summer', 'autumn', 'winter']

/**
 * The season the beds wear: the garden's season of `day` (`lookSeason`), or on the dev server a
 * preview from `?season=spring|summer|autumn|winter`, so each season's touch can be checked.
 */
export function bedSeason(day: string, search = '', preview = false): Season {
  if (preview) {
    const asked = new URLSearchParams(search).get('season')
    const hit = SEASON_NAMES.find((s) => s === asked)
    if (hit) return hit
  }
  return lookSeason(day)
}
