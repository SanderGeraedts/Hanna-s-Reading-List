import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const { Route } = await import('#/routes/index')
const validate = (search: Record<string, unknown>) => (Route.options.validateSearch as (s: Record<string, unknown>) => { view?: string })(search)
const page = readFileSync(join(process.cwd(), 'src', 'routes', 'index.tsx'), 'utf8')

describe('🎞️ Look back in the address (T-0273)', () => {
  it('?view=lookback opens Look back, and an old ?view=popup link still opens the Pop-up book', () => {
    expect(validate({ view: 'lookback' }).view).toBe('lookback')
    expect(validate({ view: 'popup' }).view).toBe('popup')
  })

  it('the shelf toolbar and the ☰ menu no longer have ▶ Year so far', () => {
    expect(page).not.toMatch(/Year so far\s*</)
    expect(page).not.toContain('Your year starts today')
    expect(page).not.toContain('replayPill')
    // the Pop-up book page has ← Look back, and Look back gets the shelf replay's books and wood
    expect(page).toMatch(/<PopupBookPage[^>]*onBack=\{\(\) => showView\('lookback'\)\}/)
    expect(page).toMatch(/<LookBackPage[\s\S]*?replay=\{\{ books: replayBooksFrom, today: replayToday/)
  })
})
