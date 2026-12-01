import type { Book } from '../library'
import { readNextChoices } from '../readNext'

/**
 * The lucky dart of the day (T-0150 Goal 7): one dart lands on a book of her want-to-read pile, by
 * the read-next rules (`readNext.ts`: never book 3 before book 2, never a sleep read). The same
 * book all day: picked from the date, not at random.
 */

const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

export function luckyDart(books: Book[], day: string): Book | null {
  const choices = readNextChoices(books, day).sort((a, b) => a.id.localeCompare(b.id))
  if (!choices.length) return null
  return choices[hash(`lucky:${day}`) % choices.length]
}
