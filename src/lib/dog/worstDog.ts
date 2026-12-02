import type { Dog } from './store'

/** The fullest dog key D-0120 allows, for the budget tests (made-up name). */
export const WORST_DOG: Dog = {
  n: '🐶'.repeat(20),
  c: 'f1e2c4f8efdc2a1f1a',
  m: 1,
  r: 'c',
  b: 'NLBEFRDEESITPTGBIEUSCAJPAUNZBRMX',
  s: '2026-11-28',
  w: 99_999,
  f: 'abcdabcdabcdabcd',
  y: 'abcdefghijklmnop',
  p: 99_999,
  d: '2026-11-29',
  a: '131122',
  // About her (3 December 2026): every field full, two quirks of 40 letters (emoji quirks are trimmed to fit)
  h: { t: 'a', e: 'b', z: 'c', k: 'abcd', g: 25, q: ['x'.repeat(40), 'y'.repeat(40)] },
}
