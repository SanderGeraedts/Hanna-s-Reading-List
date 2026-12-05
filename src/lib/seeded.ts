/**
 * A small seeded random (mulberry32) and a string hash (FNV-1a), shared by the games
 * (Games page, Hanna 5 December 2026): the same seed always gives the same numbers, so a seed
 * packet, a box or a bake looks the same on her phone and her computer.
 */
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** One of `options`, by weight. */
export function pickWeighted<T>(rand: () => number, options: readonly (readonly [T, number])[]): T {
  const total = options.reduce((n, [, w]) => n + w, 0)
  let r = rand() * total
  for (const [v, w] of options) {
    r -= w
    if (r < 0) return v
  }
  return options[options.length - 1][0]
}
