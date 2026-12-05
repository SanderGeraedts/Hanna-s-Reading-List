import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SEASON_ACCENT, lookSeason, windowSeason } from './seasonLook'
import { seasonOf as roomSeason } from './roomExtras'
import { SEASONS } from './garden/seasons'

/** The season's look switches on its first day (Hanna, 5 December 2026: SEASON STARTS AND ENDS). */

describe('the look switches on the first day of the season', () => {
  it('the book room’s decorations change overnight on 1 March, 1 June, 1 September and 1 December', () => {
    expect(roomSeason(new Date(2027, 1, 28, 23, 59))).toBe('tree')
    expect(roomSeason(new Date(2027, 2, 1, 0, 1))).toBe('flowers')
    expect(roomSeason(new Date(2027, 4, 31, 23, 0))).toBe('flowers')
    expect(roomSeason(new Date(2027, 5, 1, 8, 0))).toBe('sunflowers')
    expect(roomSeason(new Date(2027, 7, 31, 22, 0))).toBe('sunflowers')
    expect(roomSeason(new Date(2027, 8, 1, 7, 0))).toBe('pumpkins')
    expect(roomSeason(new Date(2027, 10, 30, 23, 0))).toBe('pumpkins')
    expect(roomSeason(new Date(2027, 11, 1, 0, 0))).toBe('tree')
  })

  it('follows the garden’s seasons, the one source of truth', () => {
    expect(lookSeason('2027-03-01')).toBe('spring')
    expect(lookSeason('2027-02-28')).toBe('winter')
    expect(lookSeason('nonsense')).toBe('winter')
  })
})

describe('the room’s window', () => {
  const day = { sky: 'clear', night: false }
  it('spring: blossom falls; autumn: leaves fall, in any weather', () => {
    expect(windowSeason('spring', day).falling).toBe('petals')
    expect(windowSeason('spring', { sky: 'rain', night: false }).falling).toBe('petals')
    expect(windowSeason('autumn', { sky: 'cloudy', night: true }).falling).toBe('leaves')
  })

  it('summer: a sun by day (not in rain or fog), fireflies at night', () => {
    expect(windowSeason('summer', day)).toMatchObject({ sun: true, fireflies: false, falling: null })
    expect(windowSeason('summer', { sky: 'cloudy', night: false }).sun).toBe(true)
    expect(windowSeason('summer', { sky: 'rain', night: false }).sun).toBe(false)
    expect(windowSeason('summer', { sky: 'fog', night: false }).sun).toBe(false)
    expect(windowSeason('summer', { sky: 'clear', night: true })).toMatchObject({ sun: false, fireflies: true })
  })

  it('winter: snow falls unless it is raining', () => {
    expect(windowSeason('winter', day).falling).toBe('flakes')
    expect(windowSeason('winter', { sky: 'rain', night: true }).falling).toBeNull()
  })

  it('dims what falls at night, like the rest of the glass', () => {
    expect(windowSeason('spring', { sky: 'clear', night: true }).colours).not.toEqual(windowSeason('spring', day).colours)
    for (const s of SEASONS) for (const c of windowSeason(s, day).colours) expect(c).toMatch(/^#[0-9a-f]{6}$/)
  })
})

describe('the dashboard’s soft accent', () => {
  const css = readFileSync(join(process.cwd(), 'src', 'styles.css'), 'utf8').replace(/\r\n/g, '\n')
  it('is mint, butter, peach and ice-blue, the same colours in styles.css', () => {
    for (const s of SEASONS) expect(css).toContain(`html[data-season='${s}'] {\n  --season-accent: ${SEASON_ACCENT[s]};`)
  })

  it('is only ever a line or a glow, never the colour of text, so every theme stays readable', () => {
    const uses = [...css.matchAll(/([a-z-]+):[^;]*var\(--season-accent/g)].map((m) => m[1])
    expect(uses.length).toBeGreaterThan(0)
    for (const prop of uses) expect(['box-shadow', 'background', 'border-color']).toContain(prop)
  })
})
