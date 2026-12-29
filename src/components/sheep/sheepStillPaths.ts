import type { SheepKind } from '#/lib/garden/sheep'

/**
 * Where the toy sheep's pictures live (T-0276, D-0153): rendered from the one model in
 * `sheepToy.ts` by `pnpm run render:creatures -- --sheep` into `public/creatures/sheep/`. No
 * three.js in here: the pages that only show a picture import this file.
 */

export const SHEEP_KINDS: readonly SheepKind[] = ['white', 'lilac', 'starry', 'black', 'pyjamas']
export const NIGHT_POSES = ['stand', 'graze', 'lie', 'sleep'] as const
export const DAY_POSES = ['awake', 'graze'] as const
export type NightPose = (typeof NIGHT_POSES)[number]
export type DayPose = (typeof DAY_POSES)[number]

/**
 * The pictures' version. The offline worker keeps every /creatures/ file for good: raise this
 * whenever the model, its light or a picture changes, or her phone keeps showing the old ones.
 */
export const SHEEP_VERSION = 'toy-2026-12-29'

export const SHEEP_STILL_SIZE = 256
/** In a picture the sheep is this share of the tile wide, its feet's middle this far across and down. */
export const SHEEP_TILE = { width: 0.62, footX: 0.525, footY: 0.885 } as const

const address = (name: string) => `/creatures/sheep/${name}?v=${SHEEP_VERSION}`
export const nightFile = (kind: SheepKind, pose: NightPose) => `night-${kind}-${pose}.webp`
export const dayFile = (kind: SheepKind, pose: DayPose) => `day-${kind}-${pose}.webp`
/** Moonlit, with sleepy eyes: the Night page. */
export const nightSheep = (kind: SheepKind, pose: NightPose) => address(nightFile(kind, pose))
/** In daylight: the albums, the cards and the garden. */
export const daySheep = (kind: SheepKind, pose: DayPose) => address(dayFile(kind, pose))

/** Every file the renderer writes: 20 at night and 10 by day. */
export const sheepStillNames = (): string[] => [
  ...SHEEP_KINDS.flatMap((k) => NIGHT_POSES.map((p) => nightFile(k, p))),
  ...SHEEP_KINDS.flatMap((k) => DAY_POSES.map((p) => dayFile(k, p))),
]
