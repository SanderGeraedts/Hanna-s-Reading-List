import { SPECIES, TIERS } from '#/lib/creatures/species'
import type { SpeciesId, Tier } from '#/lib/creatures/species'
import type { Stage } from '#/lib/creatures/creature'

/** Where the pre-rendered still pictures live (T-0030 Design §1), made by `pnpm run render:creatures`. */

export const STILL_SIZE = 192
export const STAGES: readonly Stage[] = ['baby', 'young', 'grown']

/**
 * The pictures' version: the offline worker (public/sw.js) keeps every /creatures/ file for good,
 * so a picture redrawn under the same name never reached a phone that had the old one (Hanna,
 * 5 December 2026: the felt creatures didn't show on her phone). Raise this whenever stills are
 * re-rendered; the new address is fetched once and kept again.
 */
export const STILLS_VERSION = 'felt-2026-12-05'

export const stillFile = (species: SpeciesId, stage: Stage, shiny = false) => `${species}-${stage}${shiny ? '-shiny' : ''}.webp`
export const creatureStill = (species: SpeciesId, stage: Stage, shiny = false) => `/creatures/${stillFile(species, stage, shiny)}?v=${STILLS_VERSION}`
export const eggStill = (tier: Tier) => `/creatures/egg-${tier.replace(' ', '-')}.webp`

/** A shop item's picture (T-0031 Design §10): 192 × 192, transparent; a habitat's 320 × 200, opaque. Eggs reuse egg-<tier>.webp. */
export const shopStill = (id: string) => `/creatures/shop/${id}.webp`
export const HABITAT_STILL = { w: 320, h: 200 }

/** Every picture's file name (without the folder), in a fixed order: 120 creatures and 6 eggs. */
export function stillNames(): string[] {
  const out: string[] = []
  for (const s of SPECIES) for (const stage of STAGES) for (const shiny of [false, true]) out.push(stillFile(s.id, stage, shiny))
  for (const t of TIERS) out.push(eggStill(t).slice('/creatures/'.length))
  return out
}
