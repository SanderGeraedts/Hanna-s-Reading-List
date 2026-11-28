import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useMemo } from 'react'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import type { Pet } from '#/lib/creatures/creature'
import { CREATURES_START } from '#/lib/creatures/numbers'
import { addDays } from '#/lib/creatures/days'

// no server: signed out, every server function mocked like the other creature tests
vi.mock('#/server/shelf', () => ({
  loadShelf: async () => null,
  saveShelf: async () => ({ updated: 't' }),
  loadGoals: async () => ({}),
  saveGoal: async () => ({}),
  loadChallenges: async () => [],
  saveChallenges: async () => [],
}))
vi.mock('#/server/favourites', () => ({ loadFavourites: async () => ({ kept: false }), saveFavourites: async () => ({ kept: false }) }))
vi.mock('#/server/creatures', () => ({ loadCreatures: async () => ({ kept: false }), saveCreatures: async () => ({ kept: false }) }))

/**
 * What the den is given to draw (T-0142). happy-dom has no WebGL, so the page is told it has
 * one and the den is replaced by a stand-in that keeps the props it gets. The real den draws
 * the cushion pet from `shows`, `dress` and `currentPetId` (its id, tap and cookie target) and
 * walks `pets` without `currentPetId`, each dressed by `dressOf` (DenScene.tsx).
 */
type DenProps = {
  shows: { kind: string; species?: string; stage?: string }
  dress?: Record<string, string>
  pets?: readonly Pet[]
  currentPetId?: string | null
  dressOf?: (id: string) => Record<string, string>
  onFeed?: (id: string) => void
  onTap?: (p: Pet) => void
}
const den: { props: DenProps | null } = { props: null }
vi.mock('./creatures/pose', async (importOriginal) => ({ ...(await importOriginal<object>()), webglAvailable: () => true }))
vi.mock('./creatures/DenScene', () => ({
  DenScene: (p: DenProps) => {
    den.props = p
    return null
  },
}))

const { CreaturesPage } = await import('./CreaturesPage')
const { CreaturesProvider, useCreaturesValue } = await import('./creatures/CreaturesContext')
const { useRoom } = await import('./RoomPanel')
const { ownedDecor } = await import('#/lib/creatures/shop')

const TODAY = addDays(CREATURES_START, 2)
const LOG_KEY = 'hannas-reading-list:creatures:local'
const BOOKS: Book[] = [
  { id: 'big', title: 'A Big Book', authors: ['A. Writer'], color: '#333', status: 'reading', addedAt: 0, pages: 1000, readingLog: { [TODAY]: 0.36, [addDays(TODAY, -1)]: 0.36 } },
]
const at = (time: string) => new Date(`${TODAY}T${time}:00`).getTime()

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${TODAY}T12:00:00`))
})
afterAll(() => vi.useRealTimers())
beforeEach(() => {
  localStorage.clear()
  den.props = null
})
afterEach(() => cleanup())

let n = 0
const ev = (e: Record<string, string | number>, time = '08:30') => ({ id: `d-${n++}`, at: at(time), ...e })
const savedLog = (): Array<Record<string, unknown>> => JSON.parse(localStorage.getItem(LOG_KEY) ?? '[]')

function App() {
  const creatures = useCreaturesValue(null)
  const owned = useMemo(() => ownedDecor(creatures.choices.log), [creatures.choices.log])
  const [room, setRoom] = useRoom(owned)
  return (
    <CreaturesProvider value={creatures}>
      <CreaturesPage books={BOOKS} shop="outfits" onShop={() => {}} room={room} onRoom={setRoom} />
    </CreaturesProvider>
  )
}

const status = () => document.querySelector('.creatures-page [role="status"]')!.textContent

describe('the den while she dresses another pet in Outfits (T-0142)', () => {
  /** Biscuit the cat (current, in a big bow) and the hour egg's pet (another species, in a star cape, picked in the Dress row) */
  function dressTheOther() {
    localStorage.setItem(
      LOG_KEY,
      JSON.stringify([
        ev({ kind: 'hatch', egg: 'welcome', species: 'cat' }, '08:00'),
        ev({ kind: 'name', key: 'welcome', name: 'Biscuit' }, '08:01'),
        ev({ kind: 'buy', item: 'big-bow', price: 1 }),
        ev({ kind: 'buy', item: 'star-cape', price: 1 }),
        ev({ kind: 'hatch', egg: 'm:hours-10' }),
        ev({ kind: 'wear', key: 'welcome:head', item: 'big-bow' }),
        ev({ kind: 'wear', key: 'm:hours-10:back', item: 'star-cape' }),
      ]),
    )
    render(<App />)
    const radios = within(screen.getByRole('radiogroup', { name: 'Dress' })).getAllByRole('radio') as HTMLInputElement[]
    expect(radios[0].checked).toBe(true)
    fireEvent.click(radios[1])
    const p = den.props!
    const all = p.pets!
    const current = all.find((x) => x.id === 'welcome')!
    const dressed = all.find((x) => x.id === 'm:hours-10')!
    expect(all.length).toBe(2)
    expect(dressed.species).not.toBe(current.species)
    return { p, all, current, dressed }
  }

  it('shows the dressed pet on the cushion and every other pet walking, each once as itself', () => {
    const { p, all, current, dressed } = dressTheOther()
    // the cushion: the dressed pet, her species, stage, outfit and id
    expect(p.shows).toMatchObject({ kind: 'creature', species: dressed.species, stage: dressed.stage })
    expect(p.dress).toEqual({ back: 'star-cape' })
    expect(p.currentPetId).toBe(dressed.id)
    // walking: every other pet (here the current one), each with its own species, stage and outfit
    const walking = all.filter((x) => x.id !== p.currentPetId)
    expect(walking.map((x) => [x.id, x.species, x.stage])).toEqual([[current.id, current.species, current.stage]])
    expect(p.dressOf!(current.id)).toEqual({ head: 'big-bow' })
    // every pet exactly once: on the cushion or walking, never both
    const drawn = [p.currentPetId, ...walking.map((x) => x.id)]
    expect([...drawn].sort()).toEqual(all.map((x) => x.id).sort())
  })

  it('a tap on the cushion names the dressed pet, and a cookie dropped on it feeds her', () => {
    const { p, dressed } = dressTheOther()
    // the cushion's tap hands the den's onTap the pet with `currentPetId` (DenScene.tsx)
    act(() => p.onTap!(p.pets!.find((x) => x.id === p.currentPetId)!))
    expect(status()).toMatch(new RegExp(`^${dressed.name} `))
    // a cookie dropped on the cushion feeds its `userData.petId`, which is `currentPetId` (DragFeed.tsx)
    act(() => p.onFeed!(p.currentPetId!))
    expect(savedLog().at(-1)).toMatchObject({ kind: 'feed', pet: dressed.id })
    expect(savedLog().some((e) => e.kind === 'current')).toBe(false)
  })
})
