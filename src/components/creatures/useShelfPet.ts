import { useEffect, useState } from 'react'
import type { Book } from '#/lib/library'
import { deriveCreatures } from '#/lib/creatures/creature'
import { cheerKey, finishedToday, shouldWave, waveKey } from '#/lib/creatures/shelfPet'
import { welcomeKind } from '#/lib/welcomeBack'
import { useKeptDays } from '../KeptDaysContext'
import type { CreaturesApi } from './CreaturesContext'
import type { ShelfPetShows } from './ShelfPet'
import { SLEEPY_FROM, SLEEPY_UNTIL } from '#/lib/creatures/numbers'
import { addDays } from '#/lib/creatures/days'
import { deriveOrders, openOrder } from '#/lib/bookshop/orders'
import { fillCheered, markFillCheered, markNoteBrought, noteBrought } from '../bookshop/orderNote'

const PARTY_CHEER = 'hannas-reading-list:pet-party'

/** The finishing party (T-0134): the shelf pet hops, if she has one on the shelf. */
export function cheerShelfPet(big = false) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(PARTY_CHEER, { detail: { big } }))
}

/** The finishing party has ended (T-0154): her dog then brings the next book. */
export const PARTY_ENDED = 'hannas-reading-list:party-ended'
export const PARTY_CHEER_EVENT = PARTY_CHEER

/** Days read in a row up to and including today, or 0. */
function currentStreak(days: ReadonlyMap<string, unknown>, today: string): number {
  let n = 0
  let day = today
  while (days.has(day)) {
    n++
    day = addDays(day, -1)
  }
  return n
}

/**
 * The shelf pet right now (T-0033 Design §8): nothing saved on the shelf, just
 * what she sees. Reads `shelfPetId` from the derived creatures, looks up the
 * pet and composes the one ShelfPetShows the scene renders.
 */
export function useShelfPet(books: Book[], api: CreaturesApi): ShelfPetShows | null {
  // re-run every minute so the night mode flips at 22:30
  const [now, setNow] = useState(() => new Date())
  // her kept days count for the welcome wave too (T-0143, D-0110)
  const kept = useKeptDays()
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(t)
  }, [])
  // every finishing party is one more cheer
  const [party, setParty] = useState(0)
  useEffect(() => {
    const on = () => setParty((n) => n + 1)
    window.addEventListener(PARTY_CHEER, on)
    return () => window.removeEventListener(PARTY_CHEER, on)
  }, [])
  const c = deriveCreatures(books, api.choices.log, now, { forceShiny: api.forceShiny, challenges: api.challenges, tree: api.tree })
  const id = c.shelfPetId
  if (!id) return null
  const pet = c.pets.find((p) => p.id === id)
  if (!pet) return null
  const minutes = now.getHours() * 60 + now.getMinutes()
  // shelf night: 22:30 – 07:00 (SLEEPY_UNTIL + 1 h, T-0033 §8c)
  const night = minutes >= SLEEPY_FROM || minutes < SLEEPY_UNTIL + 60
  const today = c.today
  let alreadyCheered = false
  try {
    alreadyCheered = typeof localStorage !== 'undefined' && localStorage.getItem(cheerKey(today)) === '1'
  } catch {
    /* no storage */
  }
  // customer orders (T-0136 Design §1): it holds the note while an order is open, hops once when
  // it brings a new one, and cheers once when one is filled; one hop when they come together
  let orders: ReturnType<typeof deriveOrders> = []
  try {
    orders = deriveOrders(books, today)
  } catch {
    /* no orders: no note */
  }
  const open = openOrder(orders)
  const lastFill = orders.filter((o) => o.filled).at(-1) ?? null
  const bring = !!open && !noteBrought(open)
  const fillCheer = !!lastFill && !fillCheered(lastFill)
  const cheer = (!alreadyCheered && finishedToday(books, today)) || bring || fillCheer
  // the welcome wave (T-0137, D-0105 §7): once on a day after days without reading, awake
  let alreadyWaved = false
  try {
    alreadyWaved = typeof localStorage !== 'undefined' && localStorage.getItem(waveKey(today)) === '1'
  } catch {
    /* no storage */
  }
  const wave = shouldWave(welcomeKind(books, today, kept) !== 'none', night, alreadyWaved)
  const streak = currentStreak(c.days, today)
  const reading = books.filter((b) => b.status === 'reading')
  return {
    species: pet.species,
    stage: pet.stage,
    shiny: pet.shiny,
    name: pet.name,
    night,
    cheer,
    party,
    streak,
    note: !!open,
    pointAt: reading.length > 0,
    wave,
    onWaved: () => {
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(waveKey(today), '1')
      } catch {
        /* no storage */
      }
    },
    onCheered: () => {
      if (open && bring) markNoteBrought(open)
      if (lastFill && fillCheer) markFillCheered(lastFill)
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(cheerKey(today), '1')
      } catch {
        /* no storage */
      }
    },
  }
}
