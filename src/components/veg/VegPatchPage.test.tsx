import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useState } from 'react'
import type { Book } from '#/lib/library'
import { KINDS, RECIPES, kindIndex } from '#/lib/veg/catalogue'
import type { Veg } from '#/lib/veg/store'
import { VegPatchPage } from './VegPatchPage'
import { vegAllCookedLine } from './VegWaiting'

afterEach(cleanup)

const TODAY = '2026-12-10'
const book = (id: string, extra: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#cc4466', status: 'reading', addedAt: 0, ...extra })
/** a book with `pages` read in all */
const readPages = (pages: number) => book('r', { pages: 1000, readingLog: { [TODAY]: pages / 1000 } })

/** The page with its state kept, as the app keeps it in the extras. */
function Harness({ books, start, canSave = true }: { books: Book[]; start?: Veg; canSave?: boolean }) {
  const [veg, setVeg] = useState<Veg | undefined>(start)
  return (
    <>
      <VegPatchPage books={books} veg={veg} onChange={(f) => setVeg((now) => f(now))} canSave={canSave} today={TODAY} />
      <output data-testid="saved">{JSON.stringify(veg ?? null)}</output>
    </>
  )
}
const saved = (): Veg | null => JSON.parse(screen.getByTestId('saved').textContent ?? 'null')
const beds = () => [...document.querySelectorAll<HTMLElement>('.veg-bed:not(.veg-locked):not(.veg-moon)')]

describe('the 🥕 Veg patch page (T-0189)', () => {
  it('shows 3 bare beds and the sprout line before any reading', () => {
    render(<Harness books={[]} />)
    expect(screen.getByRole('heading', { name: '🥕 Veg patch' })).toBeTruthy()
    expect(screen.getByText('Read a few pages and something will sprout.')).toBeTruthy()
    expect(beds()).toHaveLength(3)
    expect(document.querySelectorAll('.veg-bare:not(.veg-moon)')).toHaveLength(3)
    expect(screen.getByText(/Cook 3 more recipes to open this bed/)).toBeTruthy()
    expect(screen.getByText(/Empty for now/)).toBeTruthy()
  })

  it('a ripe bed sparkles; a tap picks it into the pantry and sows a surprise seed', () => {
    render(<Harness books={[readPages(70)]} />)
    // radishes (50 pages) and lettuce (60) and basil (50) are ripe after 70 pages
    expect(document.querySelectorAll('.veg-ripe')).toHaveLength(3)
    expect(document.querySelectorAll('.veg-sparkles').length).toBe(3)
    fireEvent.click(screen.getByRole('button', { name: 'Pick the radishes' }))
    expect(document.querySelector('.veg-said')!.textContent).toContain('You picked 3 radishes!')
    expect(within(document.querySelector('.veg-pantry')!).getByText('3 radishes')).toBeTruthy()
    expect(saved()!.g![kindIndex('radish')]).toBe(3)
    expect(saved()!.b![0]![0]).toBe(70)
    expect(beds()[0].className).toContain('veg-bare')
  })

  it('cooks a recipe when the pantry has enough: uses it up and adds a felt card; the button stays off otherwise', () => {
    const g = Array(KINDS.length).fill(0)
    g[kindIndex('lettuce')] = 2
    g[kindIndex('radish')] = 3
    render(<Harness books={[]} start={{ g }} />)
    const salad = document.querySelector<HTMLElement>('[data-recipe="gardensalad"]')!
    const jam = document.querySelector<HTMLElement>('[data-recipe="strawberryjam"]')!
    const off = within(jam).getByRole('button', { name: 'Cook' })
    expect(off.getAttribute('aria-disabled')).toBe('true')
    expect(within(jam).getByText('Not yet: 0/6 strawberries').id).toBe(off.getAttribute('aria-describedby'))
    fireEvent.click(off)
    expect(saved()!.c).toBeUndefined()
    fireEvent.click(within(salad).getByRole('button', { name: 'Cook' }))
    expect(salad.className).toContain('cooked')
    expect(within(salad).getByText('cooked')).toBeTruthy()
    expect(saved()!.c).toEqual([1])
    expect(screen.getByText(/Empty for now/)).toBeTruthy()
    // the rare seeds can turn up now
    expect(screen.getByText(/Rare seeds can turn up now/)).toBeTruthy()
    expect(within(salad).queryByRole('button', { name: 'Cook again' })).toBeNull()
  })

  it('a double tap on Cook makes the dish once, also with enough for two (T-0296)', () => {
    const g = Array(KINDS.length).fill(0)
    g[kindIndex('strawberry')] = 12
    render(<Harness books={[]} start={{ g }} />)
    const jam = document.querySelector<HTMLElement>('[data-recipe="strawberryjam"]')!
    const button = () => within(jam).getByRole('button', { name: /^Cook/ })
    expect(button().className).toContain('primary')
    fireEvent.click(button(), { detail: 1, clientX: 50, clientY: 50 })
    fireEvent.click(button(), { detail: 2, clientX: 50, clientY: 50 })
    expect(saved()!.c![1]).toBe(1)
    fireEvent.click(button())
    expect(saved()!.c![1]).toBe(2)
  })

  it('opens a 4th bed after 3 recipes', () => {
    render(<Harness books={[]} start={{ c: [1, 1, 1] }} />)
    expect(beds()).toHaveLength(4)
    expect(screen.getByText(/4 beds and the moonlit bed · cook 3 more recipes for another bed/)).toBeTruthy()
  })

  it('the moonlit bed (T-0225) grows only from sleep reads; a tap picks it and sows a night seed', () => {
    const awake = readPages(500)
    const { unmount } = render(<Harness books={[awake]} />)
    const moon = () => document.querySelector<HTMLElement>('.veg-moon')!
    expect(moon().className).toContain('veg-bare')
    expect(within(moon()).getByText('🌙 The moonlit bed')).toBeTruthy()
    expect(within(moon()).getByText('A night seed: sleep reads grow it')).toBeTruthy()
    unmount()
    // 25 sleep-read pages: the first sprig of lavender (20) is ripe
    const sleepy = book('s', { pages: 100, sleepRead: true, readingLog: { [TODAY]: 0.25 } })
    render(<Harness books={[sleepy]} />)
    expect(moon().className).toContain('veg-ripe')
    expect(moon().querySelector('.veg-moon-sky')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Pick the sprigs of lavender' }))
    expect(document.querySelector('.veg-said')!.textContent).toContain('You picked 3 sprigs of lavender under the moon!')
    expect(saved()!.m![0]).toBe(25)
    expect(saved()!.g![kindIndex('lavender')]).toBe(3)
    // the bedtime recipes are in the cookbook, and warm milk can be cooked now
    const milk = document.querySelector<HTMLElement>('[data-recipe="warmmilk"]')!
    expect(within(milk).getByText('🌙 Bedtime recipe')).toBeTruthy()
    fireEvent.click(within(milk).getByRole('button', { name: 'Cook' }))
    expect(saved()!.c![RECIPES.findIndex((r) => r.id === 'warmmilk')]).toBe(1)
  })

  it('celebrates every recipe once, and keeps the note to ask Claude for more', () => {
    render(<Harness books={[]} start={{ c: RECIPES.map(() => 1) }} />)
    expect(beds()).toHaveLength(9)
    expect(screen.getByText('🎉 You cooked every recipe!')).toBeTruthy()
    expect(screen.getByText(/Ask Claude for new recipes/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Hooray!' }))
    expect(screen.queryByText('🎉 You cooked every recipe!')).toBeNull()
    expect(saved()!.h).toBe(RECIPES.length)
    expect(screen.getByText(/Ask Claude for new recipes/)).toBeTruthy()
  })

  it('draws felt toys (T-0223): the season’s touch on every bed, crates and jars on the pantry shelf, a dish on every recipe card', () => {
    const g = Array(KINDS.length).fill(0)
    g[kindIndex('carrot')] = 3
    g[kindIndex('strawberry')] = 2
    render(<Harness books={[]} start={{ g }} />)
    // 10 December is winter in the garden: frost on all three beds
    expect(document.querySelectorAll('.veg-bed-svg [data-touch="frost"]')).toHaveLength(3)
    const shelf = document.querySelector('.veg-shelf')!
    expect(shelf.querySelectorAll('.veg-pantry-svg')).toHaveLength(2)
    expect(within(shelf as HTMLElement).getByText('3 carrots')).toBeTruthy()
    expect(document.querySelectorAll('.veg-dish-svg')).toHaveLength(RECIPES.length)
    // the felt filter is defined once, and every piece uses it
    const id = document.querySelector('.veg-defs filter')!.id
    expect(document.querySelectorAll('.veg-defs filter')).toHaveLength(1)
    expect(document.querySelector(`.veg-pantry-svg [filter="url(#${id})"]`)).toBeTruthy()
  })

  it('does not pick or cook before her saved veg patch is read', () => {
    render(<Harness books={[readPages(70)]} canSave={false} />)
    expect((screen.getByRole('button', { name: 'Pick the radishes' }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText('Loading your veg patch…')).toBeTruthy()
  })
})

describe('the dashboard line when every recipe is cooked (T-0189)', () => {
  it('shows only with every recipe in the cookbook cooked, with a way to the page', () => {
    expect(vegAllCookedLine(undefined, () => {})).toBeUndefined()
    expect(vegAllCookedLine({ c: RECIPES.slice(1).map(() => 1) }, () => {})).toBeUndefined()
    let opened = 0
    render(<>{vegAllCookedLine({ c: RECIPES.map(() => 1), h: RECIPES.length }, () => opened++)}</>)
    expect(screen.getByText(/You cooked every recipe in your Veg patch cookbook/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Open the Veg patch' }))
    expect(opened).toBe(1)
  })
})
