import { describe, expect, it } from 'vitest'
import { DOG_BUDGET, cleanDog, coloursKey, dogColours, dogToSaveBack, hasMet, mergeDog } from './store'
import { WORST_DOG } from './worstDog'

/** Her dog's key (T-0154, D-0120). Made-up names only. */

const bytes = (x: unknown) => new TextEncoder().encode(JSON.stringify(x)).length


describe('cleanDog', () => {
  it('round-trips every key of the table', () => {
    expect(cleanDog(WORST_DOG)).toEqual(WORST_DOG)
    expect(cleanDog(JSON.parse(JSON.stringify(WORST_DOG)))).toEqual(WORST_DOG)
  })

  it('drops unknown keys and bad values', () => {
    expect(
      cleanDog({
        breed: 'poodle',
        n: '  ',
        c: 'zzzzzz',
        m: 2,
        r: 'AB',
        b: 'NLX',
        s: '2026-13-45',
        w: -1,
        f: 'A1',
        y: 'x'.repeat(17),
        p: 'lots',
        d: 'yesterday',
        a: '999999',
      }),
    ).toBeUndefined()
    expect(cleanDog({ p: 12, a: '100000' })).toEqual({ p: 12 })
    // a count past its cap makes the counts none
    expect(cleanDog({ d: '2026-11-29', a: '140000' })).toEqual({ d: '2026-11-29' })
    expect(cleanDog(null)).toBeUndefined()
    expect(cleanDog([])).toBeUndefined()
  })

  it('trims the name to 20 characters without cutting an emoji', () => {
    expect(cleanDog({ n: '  Biscuit   Mae ' })!.n).toBe('Biscuit Mae')
    expect(cleanDog({ n: 'a'.repeat(30) })!.n).toBe('a'.repeat(20))
    const family = '👩‍👩‍👧'
    const n = cleanDog({ n: 'x'.repeat(19) + family + family })!.n!
    expect(n).toBe('x'.repeat(19) + family)
  })

  it('never lowers p', () => {
    expect(cleanDog({ p: 640 })!.p).toBe(640)
    expect(cleanDog({ p: 640.5 })).toBeUndefined()
    expect(cleanDog({ p: 200_000 })!.p).toBe(99_999)
  })

  it('stays under its budget (600 bytes) for the worst case', () => {
    expect(bytes(cleanDog(WORST_DOG))).toBeLessThan(DOG_BUDGET)
    // even a name of 20 long joined emoji
    const big = cleanDog({ ...WORST_DOG, n: '👩‍👩‍👧‍👦'.repeat(20) })!
    expect(bytes(big)).toBeLessThanOrEqual(DOG_BUDGET)
    expect(big.p).toBe(99_999)
  })
})

describe('mergeDog: only grows when two copies meet', () => {
  it('takes the larger p', () => {
    expect(mergeDog({ p: 300 }, { p: 120 })!.p).toBe(300)
    expect(mergeDog({ p: 120 }, { p: 300 })!.p).toBe(300)
  })
  it('takes the larger w and s for the same route, the newer route otherwise', () => {
    expect(mergeDog({ r: 'a', w: 500, s: '2026-11-20' }, { r: 'a', w: 300, s: '2026-11-25' })).toMatchObject({ r: 'a', w: 500, s: '2026-11-25' })
    expect(mergeDog({ r: 'a', w: 500, s: '2026-11-20' }, { r: 'b', w: 10, s: '2026-11-25' })).toMatchObject({ r: 'b', w: 10, s: '2026-11-25' })
  })
  it('takes the longer f and y', () => {
    expect(mergeDog({ f: 'ab', y: 'a' }, { f: 'a', y: 'abc' })).toMatchObject({ f: 'ab', y: 'abc' })
  })
  it('takes the larger digit of a for the same d, the later day otherwise', () => {
    expect(mergeDog({ d: '2026-11-29', a: '120100' }, { d: '2026-11-29', a: '101002' })!.a).toBe('121102')
    expect(mergeDog({ d: '2026-11-28', a: '131122' }, { d: '2026-11-29', a: '100000' })).toMatchObject({ d: '2026-11-29', a: '100000' })
  })
  it('keeps the newer copy’s name, colours and companion', () => {
    expect(mergeDog({ n: 'Pip', m: 1, p: 9 }, { n: 'Pippa' })).toEqual({ n: 'Pippa', p: 9 })
  })
})

describe('colours', () => {
  const DEF = ['#f1e2c4', '#f8efdc', '#2a1f1a']
  it('stores only what differs from the model’s own, trailing defaults left out', () => {
    expect(coloursKey([undefined, undefined, undefined], DEF)).toBeUndefined()
    expect(coloursKey(['#FFEEDD'], DEF)).toBe('ffeedd')
    expect(coloursKey([undefined, undefined, '#000000'], DEF)).toBe('f1e2c4f8efdc000000')
    expect(dogColours({ c: 'ffeedd' })).toEqual(['#ffeedd', undefined, undefined])
  })
  it('has met her dog once a name is saved', () => {
    expect(hasMet(undefined)).toBe(false)
    expect(hasMet({ p: 3 })).toBe(false)
    expect(hasMet({ n: 'Pip' })).toBe(true)
  })
})

describe('dogToSaveBack', () => {
  it('saves back progress the server lacks, keeping the server’s name', () => {
    expect(dogToSaveBack({ n: 'Pip', p: 40 }, { n: 'Old', p: 46, d: '2026-11-29', a: '120000' })).toEqual({ n: 'Pip', p: 46, d: '2026-11-29', a: '120000' })
    expect(dogToSaveBack({ n: 'Pip', p: 40, d: '2026-11-29', a: '100000' }, { n: 'Pip', p: 40, d: '2026-11-29', a: '100000' })).toBeUndefined()
    expect(dogToSaveBack({ n: 'Pip', p: 50 }, { p: 46 })).toBeUndefined()
    expect(dogToSaveBack(undefined, { n: 'Pip', p: 3 })).toEqual({ n: 'Pip', p: 3 })
  })
})

describe('About her (3 December 2026)', () => {
  it('keeps known picks, at most 4 habits and 2 quirks of 40 characters, and drops the rest', () => {
    const d = cleanDog({ n: 'X', h: { t: 'c', e: 'z', z: 'b', k: 'aabcdeh', g: 4, q: ['steals the remote', 'x'.repeat(60), 'third'], zz: 1 } })!
    expect(d.h).toEqual({ t: 'c', z: 'b', k: 'abcd', g: 4, q: ['steals the remote', 'x'.repeat(40)] })
    expect(cleanDog({ n: 'X', h: { g: 40, t: 'q' } })!.h).toBeUndefined()
  })
  it('takes About her from the newer copy', () => {
    expect(mergeDog({ n: 'X', h: { g: 3 } }, { n: 'X', h: { g: 4 } })!.h).toEqual({ g: 4 })
  })
})
