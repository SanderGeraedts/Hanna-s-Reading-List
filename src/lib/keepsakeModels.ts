import type { CelebrationId } from './celebrations'

/**
 * What each holiday keepsake looks like on the shelf (Hanna, 5 December 2026: keepsakes join the
 * shelf as little felt toys on a wooden plinth). One model per keepsake in `KEEPSAKES`
 * (celebrationKeepsakes.ts); a keepsake added later without a model of its own stands as a little
 * wrapped present (`gift`) until it gets one. Add the new year's models here with its batch.
 * No run-time imports.
 */
export type KeepsakeModel =
  | 'birthday-egg'
  | 'dart'
  | 'bone'
  | 'tennis-ball'
  | 'love-letter'
  | 'bookmark'
  | 'easter-egg'
  | 'garland'
  | 'ribbon'
  | 'tulip'
  | 'top-hat'
  | 'rainbow-pin'
  | 'sun-hat'
  | 'sea-shell'
  | 'kite'
  | 'scarf'
  | 'pumpkin'
  | 'choc-letter'
  | 'marzipan-pig'
  | 'candle'
  | 'snowman'
  | 'oliebol'
  | 'sparkler'
  | 'gift'

export const KEEPSAKE_MODELS: Readonly<Partial<Record<CelebrationId, Readonly<Record<number, KeepsakeModel>>>>> = {
  birthday: { 2026: 'birthday-egg', 2027: 'dart' },
  'dog-birthday': { 2026: 'bone', 2027: 'tennis-ball' },
  valentine: { 2027: 'love-letter' },
  'book-week': { 2027: 'bookmark' },
  easter: { 2027: 'easter-egg' },
  'world-book-day': { 2027: 'garland' },
  'kings-day': { 2027: 'ribbon' },
  'mothers-day': { 2027: 'tulip' },
  'fathers-day': { 2027: 'top-hat' },
  pride: { 2027: 'rainbow-pin' },
  'summer-start': { 2027: 'sun-hat' },
  'summer-holiday': { 2027: 'sea-shell' },
  kinderboekenweek: { 2027: 'kite' },
  'autumn-cosy': { 2027: 'scarf' },
  halloween: { 2027: 'pumpkin' },
  sinterklaas: { 2026: 'choc-letter', 2027: 'marzipan-pig' },
  'winter-start': { 2026: 'candle', 2027: 'snowman' },
  'new-year': { 2026: 'oliebol', 2027: 'sparkler' },
}

/** A keepsake's shelf model: its own, or the little present. */
export const keepsakeModel = (id: CelebrationId, year: number): KeepsakeModel => KEEPSAKE_MODELS[id]?.[year] ?? 'gift'
