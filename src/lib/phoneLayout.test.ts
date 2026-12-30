import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PHONE_MAX_WIDTH, PHONE_OR_TOUCH_QUERY, PHONE_QUERY, isPhoneLayout, isPhoneRoom } from './phoneLayout'
import { SHEET_MAX_WIDTH } from '#/components/inspectPlacement'

const css = readFileSync(join(process.cwd(), 'src', 'styles.css'), 'utf8')
const queries = [...css.matchAll(/@media ([^{]+)\{/g)].map((m) => m[1].trim())
const SHORT_TOUCH = '(pointer: coarse) and (max-height: 500px)'

describe('the phone layout starts below 600 px, or on a phone held sideways (T-0270)', () => {
  it('a window of 600 px or wider is no phone, unless it is a short touch screen', () => {
    expect(PHONE_MAX_WIDTH).toBe(599)
    expect(PHONE_QUERY).toBe(`(max-width: 599px), ${SHORT_TOUCH}`)
    expect(PHONE_OR_TOUCH_QUERY).toBe('(max-width: 599px), (pointer: coarse)')
    expect(SHEET_MAX_WIDTH).toBe(PHONE_MAX_WIDTH)
  })

  it('a phone held sideways keeps the phone layout; a computer window does not (UX review, item 1)', () => {
    expect(isPhoneLayout(390, 844, true)).toBe(true)
    expect(isPhoneLayout(667, 375, true)).toBe(true)
    expect(isPhoneLayout(844, 390, true)).toBe(true)
    expect(isPhoneLayout(1000, 700, false)).toBe(false)
    expect(isPhoneLayout(844, 390, false)).toBe(false)
    expect(isPhoneLayout(800, 600, true)).toBe(false)
    expect(isPhoneLayout(599, 900, false)).toBe(true)
    expect(isPhoneLayout(600, 900, false)).toBe(false)
  })

  it('styles.css switches at the same place, and nowhere still at 720 px', () => {
    expect(queries.filter((q) => /max-width: 720px|min-width: 721px/.test(q))).toEqual([])
    const phone = queries.filter((q) => q.startsWith('(max-width: 599px)'))
    expect(phone.filter((q) => q === `(max-width: 599px), ${SHORT_TOUCH}`).length).toBeGreaterThan(30)
    // the computer rules are the exact opposite: 600 px or wider and not a short touch screen
    const computer = queries.filter((q) => q.startsWith('(min-width: 600px)') && q.includes(','))
    expect(computer.length).toBeGreaterThanOrEqual(7)
    for (const q of computer) {
      const parts = q.split(',').map((s) => s.trim())
      expect(parts).toHaveLength(3)
      expect(parts.some((p) => p.endsWith('and (pointer: fine)'))).toBe(true)
      expect(parts.some((p) => p.endsWith('and (pointer: none)'))).toBe(true)
      expect(parts.some((p) => p.endsWith('and (min-height: 501px)'))).toBe(true)
    }
    // the squeezed computer menu: icons with only the open page's word, from 600 to 860 px
    expect(computer.some((q) => q.startsWith('(min-width: 600px) and (max-width: 860px) and'))).toBe(true)
  })

  it('from 600 to 860 px the shelf tools are round icons and the sort box loses its visible word (UX review, item 3)', () => {
    const at = css.indexOf('@media (min-width: 600px) and (max-width: 860px) and (pointer: fine)')
    const block = css.slice(at, css.indexOf('\n}', at))
    expect(block).toMatch(/\.topbar \.toolbar \.btn\.tool-icon \{[^}]*border-radius: 50%/)
    expect(block).toMatch(/\.toolbar \.tool-word,\s*\.toolbar \.sort > span \{\s*display: none/)
  })
})

describe('the 3D room is a phone\'s, without ladder and pile, when upright or on a phone held sideways (D-0160)', () => {
  it('knows the four screens of the task, and an upright tablet', () => {
    expect(isPhoneRoom(390, 844, true)).toBe(true)
    expect(isPhoneRoom(844, 390, true)).toBe(true)
    expect(isPhoneRoom(768, 1024, true)).toBe(true)
    expect(isPhoneRoom(500, 900, false)).toBe(true)
    expect(isPhoneRoom(1280, 800, false)).toBe(false)
    expect(isPhoneRoom(1024, 768, true)).toBe(false)
    expect(isPhoneRoom(1000, 450, false)).toBe(false)
  })
})
