import { describe, expect, it } from 'vitest'
import { previewClockScript, previewWorldCup, WORLDS_PREVIEW_KEY, worldsPreviewOf } from './devPreview'
import { dartsDays } from './darts/store'
import { HER, decodeWindows, runningOn } from './darts/tournaments'
import { WORLDS_SEEN_KEYS } from './darts/worldsFinal'

/** The dev-only previews of the Worlds final and the World Cup with her dog (3 Dec 2026). */

const today = '2026-12-03'

describe('?worlds= on the dev server', () => {
  it('shows her final night, her win or a rival champion today; anything else keeps the real final', () => {
    expect(worldsPreviewOf('final', null, today)).toMatchObject({ bigNight: true, days: [today], result: null })
    expect(worldsPreviewOf('won', null, today)).toMatchObject({ celebrate: true, replay: true, result: { champion: HER } })
    const rival = worldsPreviewOf('rival', null, today)!
    expect(rival.replay).toBe(true)
    expect(rival.celebrate).toBe(false)
    expect(rival.result!.champion).not.toBe(HER)
    expect(worldsPreviewOf(null, null, today)).toBeNull()
  })

  it('is kept by the page script, which also lets the big walk-on show again', () => {
    const s = previewClockScript()
    expect(s).toContain(WORLDS_PREVIEW_KEY)
    for (const k of WORLDS_SEEN_KEYS) expect(s).toContain(k)
  })
})

describe('?preview=world-cup on the dev server', () => {
  it('runs a World Cup window today, every day of it a darts day, with a kick-off before it', () => {
    const d = previewWorldCup({ t: { '2026': 'u0a5' } }, today)
    const windows = decodeWindows(d.t)
    expect(runningOn(windows, today)?.code).toBe('c')
    // her other windows stay
    expect(windows.some((w) => w.code === 'u')).toBe(true)
    expect(dartsDays(d).has(today)).toBe(true)
    expect(d.k! < today).toBe(true)
  })
})
