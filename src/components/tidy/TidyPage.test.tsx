import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Book } from '#/lib/library'
import { OLD_PROGRESS_KEY, PROGRESS_KEY, ROOMS, SPECTRUM, hintFor, readProgress, roomById, roomItems } from '#/lib/tidy'
import type { Item, Tidy } from '#/lib/tidy'
import { TidyPage } from './TidyPage'
import { tidyWaitingLine } from './TidyWaiting'

const book = (id: string, finished: string[] = []): Book => ({ id, title: `Book ${id}`, authors: ['A'], color: '#888888', status: 'read', addedAt: 0, finished })
const T = (o: string[], t: string[] = []): Tidy => ({ v: 2, o, t })

/** The page with its own saved rooms and address, like the app's. */
function Page({ start, books = [] }: { start?: Tidy; books?: Book[] }) {
  const [tidy, setTidy] = useState<Tidy | undefined>(start)
  const [room, setRoom] = useState<string | null>(null)
  return (
    <>
      <TidyPage books={books} tidy={tidy} onTidyChange={(f) => setTidy((now) => f(now))} room={room} onRoom={setRoom} />
      <pre data-testid="saved">{JSON.stringify(tidy ?? null)}</pre>
    </>
  )
}

const saved = () => JSON.parse(screen.getByTestId('saved').textContent ?? 'null') as Tidy | null
const zoneButton = (label: string) => screen.getByRole('button', { name: new RegExp(`^${label[0].toUpperCase()}${label.slice(1)}:`) })
const enter = (el: Element) => fireEvent.keyDown(el, { key: 'Enter' })
const said = () => document.querySelector('.tidy-said')?.textContent
const thing = (it: Item) => screen.getAllByRole('button', { name: it.label })[0]

beforeEach(() => {
  localStorage.removeItem(PROGRESS_KEY)
  localStorage.removeItem(OLD_PROGRESS_KEY)
})
afterEach(cleanup)

describe('Tidy up page', () => {
  it('shows her 3 keys and the ten rooms, all closed', () => {
    render(<Page />)
    expect(screen.getByRole('heading', { name: '🧹 Tidy up' })).toBeTruthy()
    expect(screen.getByText('3 keys')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /Open with a key/ })).toHaveLength(ROOMS.length)
  })

  it('a key opens the room she picks, and the room opens to tidy with 32 things', () => {
    render(<Page />)
    fireEvent.click(screen.getByRole('button', { name: /Open with a key.*The kitchen/ }))
    expect(saved()).toEqual(T(['kitchen']))
    expect(screen.getByRole('heading', { name: /The kitchen/ })).toBeTruthy()
    expect(screen.getByText('32 of 32 things still to put away.')).toBeTruthy()
  })

  it('with no key left a closed room says how to get one, and a finished book gives a key', () => {
    render(<Page start={T(['library', 'nook', 'kitchen'])} />)
    expect(screen.getByText('No keys right now.')).toBeTruthy()
    expect(screen.getAllByText('🔒 Closed: finish a book for a key.')).toHaveLength(ROOMS.length - 3)
    cleanup()
    render(<Page start={T(['library', 'nook', 'kitchen'])} books={[book('a', ['2026-12-06'])]} />)
    expect(screen.getByText('1 key')).toBeTruthy()
  })

  it('tells her to ask for new rooms when only 2 are left untidied', () => {
    const ids = ROOMS.map((r) => r.id)
    render(<Page start={T(ids, ids.slice(0, ids.length - 2))} />)
    expect(screen.getByText('Only 2 rooms left to tidy. Time to ask for new rooms!')).toBeTruthy()
  })

  it("starts fresh after the first version: its halfway rooms on this device are gone", () => {
    localStorage.setItem(OLD_PROGRESS_KEY, JSON.stringify({ plays: {}, rooms: { kitchen: { p: 0, n: 12, placed: { 'hooks-0': 0 } } } }))
    render(<Page start={T(['kitchen'])} />)
    expect(screen.queryByRole('button', { name: /Carry on/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Tidy up The kitchen' })).toBeTruthy()
    expect(localStorage.getItem(OLD_PROGRESS_KEY)).toBeNull()
  })
})

describe('Tidying a room (keyboard and taps)', () => {
  it('a thing then its place puts it home; the wrong place slides it back', () => {
    render(<Page start={T(['kitchen'])} />)
    fireEvent.click(screen.getByRole('button', { name: 'Tidy up The kitchen' }))
    const mug = roomItems(roomById('kitchen')!, 32, 0).find((i) => i.zone === 'hooks')!
    enter(thing(mug))
    expect(thing(mug).getAttribute('aria-pressed')).toBe('true')
    enter(zoneButton('the jar shelf'))
    expect(said()).toBe(`The ${mug.label} goes somewhere else.`)
    expect(screen.getByText('32 of 32 things still to put away.')).toBeTruthy()
    fireEvent.click(thing(mug))
    fireEvent.click(zoneButton('the mug hooks'))
    expect(screen.getByText('31 of 32 things still to put away.')).toBeTruthy()
    expect(Object.keys(readProgress().rooms.kitchen.placed)).toHaveLength(1)
  })

  it('"Show outlines" is off at first; switched on, the outlines show, and the room remembers it', () => {
    render(<Page start={T(['kitchen', 'nook'])} />)
    fireEvent.click(screen.getByRole('button', { name: 'Tidy up The kitchen' }))
    const sw = screen.getByRole('switch', { name: 'Show outlines' }) as HTMLInputElement
    expect(sw.checked).toBe(false)
    expect(document.querySelectorAll('.tidy-outline')).toHaveLength(0)
    fireEvent.click(sw)
    expect(document.querySelectorAll('.tidy-outline').length).toBe(32)
    fireEvent.click(screen.getAllByRole('button', { name: '← All rooms' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'Tidy up The kitchen' }))
    expect((screen.getByRole('switch', { name: 'Show outlines' }) as HTMLInputElement).checked).toBe(true)
    fireEvent.click(screen.getAllByRole('button', { name: '← All rooms' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'Tidy up The reading nook' }))
    expect((screen.getByRole('switch', { name: 'Show outlines' }) as HTMLInputElement).checked).toBe(false)
  })

  it('the hint shows one thing and its place (its outline too, with outlines off)', () => {
    render(<Page start={T(['bookshop'])} />)
    fireEvent.click(screen.getByRole('button', { name: 'Tidy up The little bookshop' }))
    fireEvent.click(screen.getByRole('button', { name: '💡 Hint' }))
    const room = roomById('bookshop')!
    const h = hintFor(room, roomItems(room, 32, 0), {}, [], [])
    if (h?.kind !== 'item') throw new Error('expected a thing')
    expect(said()).toBe(`Try the ${h.item.label}: it goes on ${h.zone.label}.`)
    expect(document.querySelectorAll('.tidy-outline')).toHaveLength(1)
  })

  it('things in a row move with the arrow keys', () => {
    render(<Page start={T(['kitchen'])} />)
    fireEvent.click(screen.getByRole('button', { name: 'Tidy up The kitchen' }))
    const [a, b] = roomItems(roomById('kitchen')!, 32, 0).filter((i) => i.zone === 'plates')
    enter(thing(a))
    enter(zoneButton('the plate rack'))
    enter(thing(b))
    enter(zoneButton('the plate rack'))
    const placedB = screen.getByRole('button', { name: `${b.label}, place 2 on the plate rack` })
    fireEvent.keyDown(placedB, { key: 'ArrowLeft' })
    expect(screen.getByRole('button', { name: `${b.label}, place 1 on the plate rack` })).toBeTruthy()
    expect(screen.getByRole('button', { name: `${a.label}, place 2 on the plate rack` })).toBeTruthy()
  })

  it('counts the hidden things left, and opening a hideaway shows them', () => {
    render(<Page start={T(['library'])} />)
    fireEvent.click(screen.getByRole('button', { name: 'Tidy up The cosy library' }))
    expect(screen.getByText(/3 hidden things left/)).toBeTruthy()
    const hidden = roomItems(roomById('library')!, 32, 0).filter((i) => i.hide === 'rug')
    expect(hidden).toHaveLength(2)
    const count = (label: string) => screen.queryAllByRole('button', { name: label }).length
    const before = hidden.map((it) => count(it.label))
    fireEvent.click(screen.getByRole('button', { name: 'Look in the rug' }))
    expect(said()).toBe('You found 2 things in the rug!')
    expect(screen.getByText(/1 hidden thing left/)).toBeTruthy()
    hidden.forEach((it, i) => expect(count(it.label)).toBeGreaterThan(before[i]))
    expect(screen.queryByRole('button', { name: 'Look in the rug' })).toBeNull()
  })

  it('a cleaning job is one tap', () => {
    render(<Page start={T(['library'])} />)
    fireEvent.click(screen.getByRole('button', { name: 'Tidy up The cosy library' }))
    expect(screen.getByText(/3 cleaning jobs left/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Dust the top of the left bookcase' }))
    expect(said()).toBe('Sparkling clean!')
    expect(screen.getByText(/2 cleaning jobs left/)).toBeTruthy()
    expect(readProgress().rooms.library.clean).toEqual(['dust-left'])
  })

  it('the room is done only with every thing home, every row sorted and every job done: then the resident moves in', async () => {
    render(<Page start={T(['bakery'])} />)
    fireEvent.click(screen.getByRole('button', { name: 'Tidy up The bakery' }))
    const room = roomById('bakery')!
    const items = roomItems(room, 32, 0)
    for (const h of room.hideaways) fireEvent.click(screen.getByRole('button', { name: `Look in ${h.label}` }))
    // each thing to the zone it was made for, a row's things in rainbow order
    const rank = (it: Item) => SPECTRUM.indexOf(it.colour)
    const isRow = (it: Item) => room.zones.find((z) => z.id === it.zone)!.style === 'row'
    const ordered = [...items.filter((it) => !isRow(it)), ...items.filter(isRow).sort((x, y) => rank(x) - rank(y))]
    for (const it of ordered) {
      enter(thing(it))
      enter(zoneButton(room.zones.find((z) => z.id === it.zone)!.label))
    }
    expect(screen.getByText('0 of 32 things still to put away.')).toBeTruthy()
    expect(screen.getByText(/Every row in order/)).toBeTruthy()
    expect(document.querySelectorAll('.tidy-sparkle').length).toBe(room.zones.filter((z) => z.style === 'row').length)
    // not done yet: the cleaning jobs
    expect(document.querySelector('.tidy-room.tidy-done')).toBeNull()
    expect(saved()).toEqual(T(['bakery']))
    for (const j of room.jobs) fireEvent.click(screen.getByRole('button', { name: j.label }))
    await act(async () => {})
    expect(screen.getAllByText(/Crumb the mouse has moved in/).length).toBeGreaterThan(0)
    expect(document.querySelector('.tidy-room.tidy-done')).toBeTruthy()
    expect(saved()).toEqual(T(['bakery'], ['bakery']))
    expect(readProgress().plays.bakery).toBe(1)
    expect(readProgress().rooms.bakery).toBeUndefined()
    fireEvent.click(screen.getByRole('button', { name: 'Tidy it again' }))
    expect(screen.getByText('32 of 32 things still to put away.')).toBeTruthy()
  })
})

describe('the dashboard line', () => {
  it('"A new room is waiting" while there is a key and a closed room, and it opens Tidy up', () => {
    let opened = 0
    render(<>{tidyWaitingLine([], undefined, () => opened++)}</>)
    expect(screen.getByText('A new room is waiting')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Pick a room ›' }))
    expect(opened).toBe(1)
  })
  it('nothing without a key', () => {
    expect(tidyWaitingLine([], T(['library', 'nook', 'kitchen']), () => {})).toBeUndefined()
  })
})
