import { afterEach, describe, expect, it } from 'vitest'
import { CELEBRATION_PREVIEWS, PREVIEW_KEY, previewClockScript } from './devPreview'
import { celebrationsOn } from './celebrations'
import type { CelebrationId } from './celebrations'

/** The celebration days' previews on the dev server (Hanna, 29 November 2026). */

const RealDate = Date
afterEach(() => {
  window.Date = RealDate
  localStorage.clear()
  history.replaceState(null, '', '/')
  delete (window as unknown as Record<string, unknown>).__hrlPreviewBirthday
  delete (window as unknown as Record<string, unknown>).__hrlPreviewDogBirthday
})

const run = (search: string) => {
  history.replaceState(null, '', `/${search}`)
  new Function(previewClockScript())()
}
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

describe('celebration previews', () => {
  it('each dated preview lands on its own celebration', () => {
    for (const [name, p] of Object.entries(CELEBRATION_PREVIEWS)) {
      // award night (year awards), the New Year goal card, Predict your year (T-0253), the nook, the night quilt and the seasons' first days are date previews, not celebrations
      if (!p.at || name === 'award-night' || name === 'fresh-start' || name.startsWith('predict-') || name.startsWith('sleep-month') || name.startsWith('nook') || name.startsWith('night-quilt') || name.startsWith('passport') || name.startsWith('season-')) continue
      const day = `${p.at[0]}-${String(p.at[1]).padStart(2, '0')}-${String(p.at[2]).padStart(2, '0')}`
      const id = (name.startsWith('sinterklaas') ? 'sinterklaas' : name === 'new-years-eve' || name === 'nye' ? 'new-year' : name) as CelebrationId
      expect(celebrationsOn(day).map((o) => o.id), name).toContain(id)
    }
  })
  it("sets the page's clock to King's Day and keeps it until ?preview=off", () => {
    run('?preview=kings-day')
    expect(ymd(new Date())).toBe('2027-04-27')
    expect(localStorage.getItem(PREVIEW_KEY)).toBe('kings-day')
    window.Date = RealDate
    run('')
    expect(ymd(new Date())).toBe('2027-04-27')
    window.Date = RealDate
    run('?preview=off')
    expect(new Date().getFullYear()).toBe(new RealDate().getFullYear())
  })
  it('lends a birthday for today without changing the clock or her settings', () => {
    run('?preview=birthday')
    const today = new RealDate()
    expect((window as unknown as Record<string, unknown>).__hrlPreviewBirthday).toBe(ymd(today).slice(5))
    expect(localStorage.getItem('hannas-reading-list:birthday')).toBeNull()
  })
  it('?preview=evening keeps today but sets the clock to 20:00 (the evening dashboard)', () => {
    const today = ymd(new RealDate())
    run('?preview=evening')
    expect(ymd(new Date())).toBe(today)
    expect(new Date().getHours()).toBe(20)
    window.Date = RealDate
    run('?preview=morning')
    expect(new Date().getHours()).toBe(8)
  })
  it('still knows the darts night', () => {
    run('?preview=darts-night')
    expect(ymd(new Date())).toBe('2026-10-15')
  })
})
