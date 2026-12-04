import { describe, expect, it } from 'vitest'
import { constellationsOf } from './stars/constellations'
import { litLines } from './stars/starSky'
import { fullSky, nightSkyPreviewOf } from './devPreview'

describe('?preview=fullsky (Night page, 4 Dec 2026)', () => {
  it('is read from the address only', () => {
    expect(nightSkyPreviewOf('?demo=1&view=night&preview=fullsky')).toBe('season')
    expect(nightSkyPreviewOf('?view=night&preview=fullsky-all')).toBe('all')
    expect(nightSkyPreviewOf('?view=night')).toBeNull()
    expect(nightSkyPreviewOf('?preview=darts-night')).toBeNull()
  })

  it('lights every star, so every line is drawn and every constellation is finished', () => {
    const sky = fullSky(constellationsOf('winter'), '2026-12-04')
    for (const l of sky) {
      expect(l.nights).toHaveLength(l.c.stars.length)
      expect(l.doneOn).toBe('2026-12-04')
      expect(litLines(l)).toEqual(l.c.lines)
    }
  })
})
