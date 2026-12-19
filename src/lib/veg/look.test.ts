import { describe, expect, it } from 'vitest'
import { KINDS, RECIPES } from './catalogue'
import { bedSeason, dishOf, holderOf } from './look'

const kind = (id: string) => KINDS.find((k) => k.id === id)!

describe('the felt Veg patch look (T-0223)', () => {
  it('keeps small things in jars and the rest in crates', () => {
    expect(holderOf(kind('strawberry'))).toBe('jar')
    expect(holderOf(kind('raspberry'))).toBe('jar')
    expect(holderOf(kind('basil'))).toBe('jar')
    expect(holderOf(kind('peas'))).toBe('jar')
    expect(holderOf(kind('nightshroom'))).toBe('jar')
    expect(holderOf(kind('carrot'))).toBe('crate')
    expect(holderOf(kind('pumpkin'))).toBe('crate')
    expect(holderOf(kind('moonmelon'))).toBe('crate')
  })

  it('serves every recipe in a dish that suits it', () => {
    const by = Object.fromEntries(RECIPES.map((r) => [r.id, dishOf(r)]))
    expect(by.tomatosoup).toBe('bowl')
    expect(by.carrotpeastew).toBe('bowl')
    expect(by.cornchowder).toBe('bowl')
    expect(by.strawberryjam).toBe('jar')
    expect(by.lemonade).toBe('glass')
    expect(by.moonsorbet).toBe('coupe')
    expect(by.rhubarbcrumble).toBe('pie')
    expect(by.wintergreens).toBe('pie')
    expect(by.glasstart).toBe('pie')
    expect(by.gardensalad).toBe('plate')
    expect(by.pesto).toBe('plate')
    // the bedtime recipes (T-0225)
    expect(by.warmmilk).toBe('mug')
    expect(by.chamomiletea).toBe('mug')
    expect(by.moonpudding).toBe('coupe')
    expect(holderOf(kind('lavender'))).toBe('jar')
    expect(holderOf(kind('chamomile'))).toBe('jar')
  })

  it('wears the garden’s season, and on the dev server any season by ?season=', () => {
    expect(bedSeason('2026-12-17')).toBe('winter')
    expect(bedSeason('2026-04-02')).toBe('spring')
    expect(bedSeason('2026-07-02')).toBe('summer')
    expect(bedSeason('2026-10-02')).toBe('autumn')
    expect(bedSeason('2026-12-17', '?demo=1&season=spring', true)).toBe('spring')
    // only as a preview, and only a real season
    expect(bedSeason('2026-12-17', '?season=spring', false)).toBe('winter')
    expect(bedSeason('2026-12-17', '?season=monsoon', true)).toBe('winter')
  })
})
