// Written by scripts/render-games.mjs (`pnpm run render:games`). Don't edit it by hand.

/** Changes with every new render: the pictures are kept for good on her device, so a new one needs a new address. */
export const GAMES_ART = '054a121091'

/** How wide and high each of the walled garden's things is in its picture, in the garden's units, and how far down it its feet are (0 to 1). */
export const WALLED_SIZES: Record<string, [w: number, h: number, feet: number]> = {
  f0: [1.05, 1.15, 0.765],
  f1: [1.05, 1.15, 0.765],
  f2: [1.05, 1.15, 0.765],
  f3: [1.15, 1.35, 0.789],
  f4: [1.15, 1.4, 0.791],
  f5: [1.9, 2.2, 0.789],
  s0: [1.05, 1.15, 0.765],
  s1: [1.05, 1.15, 0.765],
  s2: [1.05, 1.15, 0.765],
  s3: [1.05, 1.15, 0.765],
  s4: [1.9, 2.1, 0.775],
  t0: [1.05, 1.15, 0.765],
  t1: [1.05, 1.15, 0.765],
  t2: [1.2, 1.35, 0.814],
  t3: [1.3, 1.45, 0.804],
  t4: [2.3, 2.3, 0.729],
  e0: [1.05, 1.15, 0.765],
  e1: [1.05, 1.15, 0.765],
  e2: [1.2, 1.3, 0.748],
  b0: [1.05, 1.15, 0.765],
  b1: [1.4, 1.5, 0.754],
  b2: [2.3, 2.5, 0.788],
  e3: [2.5, 2.4, 0.765],
  s5: [2.7, 2.1, 0.67],
  t5: [2.6, 3.5, 0.827],
  f6: [2.8, 2.4, 0.776],
}
