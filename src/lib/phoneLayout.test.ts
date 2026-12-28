import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PHONE_MAX_WIDTH, PHONE_OR_TOUCH_QUERY, PHONE_QUERY } from './phoneLayout'
import { SHEET_MAX_WIDTH } from '#/components/inspectPlacement'

const css = readFileSync(join(process.cwd(), 'src', 'styles.css'), 'utf8')
const queries = [...css.matchAll(/@media ([^{]+)\{/g)].map((m) => m[1].trim())

describe('the phone layout starts below 600 px (T-0270)', () => {
  it('a window of 600 px or wider is no phone', () => {
    expect(PHONE_MAX_WIDTH).toBe(599)
    expect(PHONE_QUERY).toBe('(max-width: 599px)')
    expect(PHONE_OR_TOUCH_QUERY).toBe('(max-width: 599px), (pointer: coarse)')
    expect(SHEET_MAX_WIDTH).toBe(PHONE_MAX_WIDTH)
  })

  it('styles.css switches to the phone at the same width, and nowhere still at 720 px', () => {
    expect(queries.filter((q) => /max-width: 720px|min-width: 721px/.test(q))).toEqual([])
    expect(queries.filter((q) => q.startsWith('(max-width: 599px)')).length).toBeGreaterThan(30)
    // the squeezed computer menu: icons with only the open page's word, from 600 to 860 px
    expect(queries).toContain('(min-width: 600px) and (max-width: 860px)')
  })
})
