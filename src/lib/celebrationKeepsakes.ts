import type { CelebrationId } from './celebrations'

/**
 * The keepsakes (Hanna, 29 November 2026): one small keepsake per celebration per year, so she
 * never gets the same one twice for the same celebration. Each year is a batch, like the Christmas
 * batches: add a new year below, never change or remove an old one (her collection is worked out
 * from these). A celebration whose next year has no keepsake yet asks for a new batch about a
 * month before (`keepsakeAskLine`).
 *
 * Her birthday's keepsake is her present: a different surprise each year.
 */

export interface Keepsake {
  emoji: string
  name: string
}

/** The celebration days started on this day: nothing before it is in her collection. */
export const KEEPSAKES_SINCE = '2026-11-30'

export const KEEPSAKES: Readonly<Record<CelebrationId, Readonly<Record<number, Keepsake>>>> = {
  birthday: {
    2026: { emoji: '🥚', name: 'A rare birthday egg' },
    2027: { emoji: '🎯', name: 'A golden flight' },
  },
  'dog-birthday': {
    2026: { emoji: '🦴', name: 'A birthday bone' },
    2027: { emoji: '🎾', name: 'A sparkly tennis ball' },
  },
  valentine: { 2027: { emoji: '💌', name: 'A little love letter' } },
  'book-week': { 2027: { emoji: '🔖', name: 'A Book Week bookmark' } },
  easter: { 2027: { emoji: '🥚', name: 'A painted Easter egg' } },
  'world-book-day': { 2027: { emoji: '📜', name: 'A paper book garland' } },
  'kings-day': { 2027: { emoji: '🧡', name: 'An orange ribbon' } },
  'mothers-day': { 2027: { emoji: '🌷', name: 'A pressed tulip' } },
  'fathers-day': { 2027: { emoji: '🎩', name: 'A tiny top hat' } },
  pride: { 2027: { emoji: '🏳️‍🌈', name: 'A rainbow pin' } },
  'summer-start': { 2027: { emoji: '👒', name: 'A straw sun hat' } },
  'summer-holiday': { 2027: { emoji: '🐚', name: 'A sea shell' } },
  kinderboekenweek: { 2027: { emoji: '🪁', name: 'A paper kite' } },
  'autumn-cosy': { 2027: { emoji: '🧣', name: 'A knitted scarf' } },
  halloween: { 2027: { emoji: '🎃', name: 'A little pumpkin' } },
  sinterklaas: {
    2026: { emoji: '🍫', name: 'A chocolate letter H' },
    2027: { emoji: '🐷', name: 'A marzipan pig' },
  },
  'winter-start': {
    2026: { emoji: '🕯️', name: 'A winter candle' },
    2027: { emoji: '⛄', name: 'A tiny snowman' },
  },
  'new-year': {
    2026: { emoji: '🍩', name: 'An oliebol' },
    2027: { emoji: '🎇', name: 'A sparkler' },
  },
}
