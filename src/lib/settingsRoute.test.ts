import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const { Route } = await import('#/routes/index')
const validate = (search: Record<string, unknown>) => (Route.options.validateSearch as (s: Record<string, unknown>) => Record<string, unknown>)(search)
const page = readFileSync(join(process.cwd(), 'src', 'routes', 'index.tsx'), 'utf8')

describe('⚙️ Settings in the address (T-0274)', () => {
  it('?view=settings opens it, &section= at a card; an unknown section is ignored', () => {
    expect(validate({ view: 'settings' })).toEqual({ view: 'settings' })
    expect(validate({ view: 'settings', section: 'darts' })).toEqual({ view: 'settings', section: 'darts' })
    expect(validate({ view: 'settings', section: 'nope' })).toEqual({ view: 'settings' })
    expect(validate({ view: 'dashboard', section: 'darts' })).toEqual({ view: 'dashboard' })
    // the router keeps the raw value beside the checked one, so the page gets it checked again
    expect(page).toContain('section={isSettingsSection(search.section) ? search.section : undefined}')
  })

  it('the router leaves the scroll of Settings alone, and restores it on the other pages (UX review)', async () => {
    const { getRouter } = await import('#/router')
    const restores = getRouter().options.scrollRestoration as (o: { location: unknown }) => boolean
    expect(restores({ location: { state: {}, search: { view: 'settings' } } })).toBe(false)
    expect(restores({ location: { state: {}, search: { view: 'settings', section: 'darts' } } })).toBe(false)
    for (const search of [{}, { view: 'dashboard' }, { view: 'darts' }]) expect(restores({ location: { state: {}, search } })).toBe(true)
  })

  it('the old links still open their pages', () => {
    for (const view of ['bracket', 'albums', 'calendar', 'challenges', 'garden', 'popup']) expect(validate({ view })).toEqual({ view })
  })

  it('the page gets the app’s own room and darts, and makes no copy of its own', () => {
    const settings = readFileSync(join(process.cwd(), 'src', 'components', 'settings', 'SettingsPage.tsx'), 'utf8')
    expect(settings).not.toMatch(/useRoom\(|useDarts\(|useOwnChallenges\(/)
    expect(page).toMatch(/<SettingsPage[\s\S]*?room=\{room\}[\s\S]*?darts=\{dartsState\}/)
  })
})
