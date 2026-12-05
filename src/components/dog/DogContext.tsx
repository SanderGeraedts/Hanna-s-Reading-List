import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import type { Extras } from '#/lib/extras'
import { cleanDog, coloursKey, dogColours, hasMet } from '#/lib/dog/store'
import type { Dog } from '#/lib/dog/store'
import { aboutLine, greetingFor, lifeStage } from '#/lib/dog/about'
import type { About } from '#/lib/dog/about'
import { companionOf, withCompanion } from '#/lib/dog/companion'
import type { Companion } from '#/lib/dog/companion'
import {
  BEST_FRIEND,
  care as careFor,
  isMuddy,
  isShiny,
  levelOf,
  moodOf,
  rainyOn,
  settle,
  tricksKnown,
  walkDays,
} from '#/lib/dog/friendship'
import type { CareAction, CareResult, Mood, Trick } from '#/lib/dog/friendship'
import { paceOf } from '#/lib/dog/friendship'
import { dartsPagesByDay } from '#/lib/darts/pages'
import { byBooks, worldMap } from '#/lib/places'
import { COUNTRIES, bookStops, routeOf } from '#/lib/dog/routes'
import { isToyDay, pickRoute, postcardsOf, toyFound, walkNow, walkView } from '#/lib/dog/walks'
import type { Postcard, WalkView } from '#/lib/dog/walks'
import { door24Opened, earnedOutfits, wornOutfit } from '#/lib/dog/outfits'
import { concertToday } from '#/lib/concerts'
import type { Worn } from '#/lib/dog/outfits'
import { christmasDays } from '#/lib/christmas'
import { readCelebrations, subscribeCelebrations } from '#/lib/celebrationSettings'
import type { StoredCelebrations } from '#/lib/celebrationSettings'

/** No celebration switched off: what the server render sees. */
const NO_CELEBRATIONS: StoredCelebrations = { off: [] }

/**
 * Her dog for the whole app (T-0154, D-0120 to D-0122): the dog key from her extras, brought up
 * to today in memory (walks are counted from her books; nothing is saved until she does
 * something), plus the panel's open state and a little bus that tells the 3D dog in the room
 * what to play. Every save goes through her extras (`saveExtras`), which merges the dog key so
 * nothing that only grows ever goes down.
 */

/** The model's own colours: coat, feathering, nose & eyes (nearly white-gold). */
export const DEFAULT_COLOURS = ['#f6eee2', '#fbf7f0', '#8a5a4e'] as const

export type DogPanel = 'meet' | 'dog' | null

/** What the room's dog is asked to do. */
export type DogPlay =
  | { kind: 'trick'; trick: Trick }
  | { kind: 'care'; action: Exclude<CareAction, 'walk'> }
  | { kind: 'arrive' }
  | { kind: 'level' }

/** Her walks (T-0155, D-0123): worked out from her books and the dog key, never saved one by one. */
export interface DogWalk {
  /** the walk she is on, today included; null before a pick or after a finish */
  view: WalkView | null
  /** every postcard, in the order reached */
  postcards: Postcard[]
  /** postcards not seen on this device yet, newest last */
  unseen: Postcard[]
  /** mark postcards as seen on this device */
  seePostcards: (ids?: string[]) => void
  /** a finished route whose party wasn't seen on this device yet: its letter */
  finishPending: string | null
  seeFinish: () => void
  /** the route letter whose scarf she wears today */
  scarf: string | null
  /** the toy today's walk found (shown today, kept tomorrow) */
  todayToy: string | null
  /** how many countries the books' route would pass now (0: it can't be picked yet) */
  bookCountries: number
  /** she picks a route; false while offline or when it can't be picked */
  pick: (letter: string) => boolean
  /** "Off we go!" on the day a route was picked here */
  startedToday: boolean
}

export interface DogApi {
  /** her extras are known (the shelf has loaded) */
  ready: boolean
  dog: Dog
  met: boolean
  name: string
  colours: [string, string, string]
  companion: Companion
  level: number
  mood: Mood
  muddy: boolean
  shiny: boolean
  tricks: Trick[]
  bestFriend: boolean
  today: string
  /** the walk was counted today (a reading day) */
  walked: boolean
  /** a level reached today and not seen in her panel yet */
  newLevel: number | null
  meet: (name: string, colours: Array<string | undefined>) => boolean
  setName: (name: string) => boolean
  setColours: (colours: Array<string | undefined>) => boolean
  setCompanion: (who: Companion) => boolean
  /** About her (3 December 2026): what Hanna told the app; saved in the dog key */
  setAbout: (about: About | undefined) => boolean
  /** the day's line about her: a habit, a quirk, or how she reacts to the book's genre */
  dayLine: string | undefined
  /** a puppy plays more, a senior is calmer (from her age in About her) */
  stage: ReturnType<typeof lifeStage>
  /** a care action: saves, plays it in the room, and says whether friendship grew */
  care: (action: Exclude<CareAction, 'walk'>) => CareResult | null
  /** petting by stroking in the room: one second counts as one petting (within the cap) */
  pet: () => void
  panel: DogPanel
  openPanel: (focusBack?: HTMLElement | null) => void
  closePanel: () => void
  play: (p: DogPlay) => void
  /** the room's dog listens here */
  onPlay: (fn: (p: DogPlay) => void) => () => void
  seenLevel: () => void
  walk: DogWalk
  /** her outfits (3 December 2026): what she has earned, her pick and what she wears now */
  outfits: { earned: string[]; pick?: string; worn: Worn }
  /** she picks an outfit (undefined: None); false while offline or when it isn't earned */
  setOutfit: (letter: string | undefined) => boolean
  /** today is a darts day: the darts bandana, and she sits by the oche */
  dartsDay: boolean
  /** Bookworm matches Hanna has won (null until the darts game is known) */
  dartsWins: number | null
}

const Ctx = createContext<DogApi | null>(null)
export const useDog = () => useContext(Ctx)

const online = () => typeof navigator === 'undefined' || navigator.onLine !== false
const LEVEL_SEEN = 'hannas-reading-list:dog-level-seen'
const CARDS_SEEN = 'hannas-reading-list:dog-postcards-seen'
const FINISH_SEEN = 'hannas-reading-list:dog-finish-seen'
const STARTED = 'hannas-reading-list:dog-walk-started'
const LAST_SEEN = 'hannas-reading-list:dog-last-seen'
const read = <T,>(key: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(key)
    return v === null ? fallback : (JSON.parse(v) as T)
  } catch {
    return fallback
  }
}
const write = (key: string, v: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(v))
  } catch {
    /* storage blocked */
  }
}
/** the country names the books' route knows, for the world map's lookup */
const KNOWN = new Set(Object.keys(COUNTRIES))

export const DogContextProvider = Ctx.Provider

export interface DogStateInput {
  books: Book[]
  extras: Extras
  saveExtras: (x: Extras) => void
  signedIn: boolean
  ready: boolean
  kept?: ReadonlySet<string>
  /** today is one of her darts days (the darts bandana, 3 December 2026) */
  dartsDay?: boolean
  /** 501 matches she has won against The Bookworm, for her dog's happy spin; null: no game */
  dartsWins?: number | null
}

export function DogProvider({ children, ...input }: DogStateInput & { children: ReactNode }) {
  return <Ctx.Provider value={useDogState(input)}>{children}</Ctx.Provider>
}

/** Her dog's state, for the route that holds her extras (it provides it with DogContextProvider). */
export function useDogState({
  books,
  extras,
  saveExtras,
  signedIn,
  ready,
  kept,
  dartsDay = false,
  dartsWins = null,
}: DogStateInput): DogApi {
  const [today, setToday] = useState(() => localDay())
  useEffect(() => {
    const t = window.setInterval(() => setToday(localDay()), 60_000)
    return () => window.clearInterval(t)
  }, [])
  // the celebration switches (this device): a Piet cap on 5 December only while Sinterklaas is on
  const celebrationsOff = useSyncExternalStore(subscribeCelebrations, readCelebrations, () => NO_CELEBRATIONS).off
  const days = useMemo(() => walkDays(books), [books])
  const stored = extras.dog
  const met = hasMet(stored)
  // with the sleep reads kept apart: a night with one adds the evening stroll to the walk
  const byDay = useMemo(() => dartsPagesByDay(books, { sleep: true }), [books])
  // friendship first (the pace comes from her level), then the walk, settled with that pace;
  // muddy follows the garden's weather until her town's real weather is on this branch (T-0144 hook: rainyOn's townWeather)
  const dog = useMemo(() => {
    if (!met) return stored ?? {}
    const friends = settle(stored ?? {}, days, today)
    return walkNow(friends, byDay, today, paceOf(levelOf(friends.p)))
  }, [met, stored, days, byDay, today])
  const level = levelOf(dog.p)
  const pace = paceOf(level)
  const view = useMemo(() => (met ? walkView(dog, byDay, today, pace) : null), [met, dog, byDay, today, pace])
  const postcards = useMemo(() => postcardsOf(dog, view?.walked), [dog, view])
  const [cardsSeen, setCardsSeen] = useState<string[]>(() => read<string[]>(CARDS_SEEN, []))
  const [finishSeen, setFinishSeen] = useState<{ n: number; day?: string; letter?: string } | null>(() => read(FINISH_SEEN, null))
  const [started, setStarted] = useState<{ day: string; letter: string } | null>(() => read(STARTED, null))
  const finished = dog.f ?? ''
  // the first time on a device: routes finished before are not "new"
  useEffect(() => {
    if (met && finishSeen === null) {
      const s = { n: finished.length }
      setFinishSeen(s)
      write(FINISH_SEEN, s)
    }
  }, [met, finishSeen, finished.length])
  const bookCountries = useMemo(() => {
    const names = byBooks(worldMap(books, KNOWN).countries).map(([c]) => c)
    const b = bookStops(names)
    return { names, n: b ? b.length / 2 - 1 : 0 }
  }, [books])
  // her outfits: earned from what is saved already (level, finished routes, Advent door 24)
  const door24 = useMemo(() => door24Opened(christmasDays(books, kept ?? []), today), [books, kept, today])
  const [panel, setPanel] = useState<DogPanel>(null)
  const back = useRef<HTMLElement | null>(null)
  const listeners = useRef(new Set<(p: DogPlay) => void>())
  const play = useCallback((p: DogPlay) => listeners.current.forEach((fn) => fn(p)), [])
  const onPlay = useCallback((fn: (p: DogPlay) => void) => {
    listeners.current.add(fn)
    return () => {
      listeners.current.delete(fn)
    }
  }, [])
  // the level she has seen in her panel, on this device
  const [seen, setSeen] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(LEVEL_SEEN)) || 0
    } catch {
      return 0
    }
  })
  const seenLevel = useCallback(() => {
    setSeen(level)
    try {
      localStorage.setItem(LEVEL_SEEN, String(level))
    } catch {
      /* storage blocked */
    }
  }, [level])
  // the first time on a device: the level she has is not "new"
  useEffect(() => {
    if (met && seen === 0) seenLevel()
  }, [met, seen, seenLevel])

  // her greeting when Hanna comes back (3 December 2026): by the time away, kept on this device only
  useEffect(() => {
    if (!met) return
    let away = 0
    try {
      const last = Number(localStorage.getItem(LAST_SEEN) ?? '')
      if (last > 0) away = (Date.now() - last) / 3_600_000
      localStorage.setItem(LAST_SEEN, String(Date.now()))
    } catch {
      /* storage blocked: no greeting */
    }
    const kind = greetingFor(away)
    if (kind === 'none') return
    // after the room has its dog: a wag (a wave of the paw), a trot over, or jumps, spins and a dance
    const steps: DogPlay[] =
      kind === 'wag' ? [{ kind: 'trick', trick: 'wave' }] : kind === 'trot' ? [{ kind: 'arrive' }] : [{ kind: 'arrive' }, { kind: 'trick', trick: 'spin' }, { kind: 'trick', trick: 'dance' }]
    const timers = steps.map((p, i) => window.setTimeout(() => play(p), 2500 + i * 2200))
    return () => timers.forEach((t) => window.clearTimeout(t))
    // once per visit, when her dog is known
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [met])

  const latest = useRef({ extras, dog })
  latest.current = { extras, dog }
  const save = useCallback(
    (next: Dog): boolean => {
      if (signedIn && !online()) return false
      const clean = cleanDog(next)
      const x = { ...latest.current.extras }
      if (clean) x.dog = clean
      else delete x.dog
      saveExtras(x)
      return true
    },
    [saveExtras, signedIn],
  )

  const api = useMemo<DogApi>(() => {
    const [c0, c1, c2] = dogColours(dog)
    const earned = earnedOutfits({ level, routesFinished: finished.length, door24 })
    // a rainy walk: a reading day with rain, as for muddy paws (a bath doesn't take the coat off)
    // on 5 December a little Piet cap (Hanna, 5 December 2026), unless Sinterklaas is switched off
    const sinterklaasEve = today.slice(5) === '12-05' && !celebrationsOff.includes('sinterklaas')
    // on her concert days a little bow tie (Hanna, 5 December 2026)
    const concertDay = concertToday(extras.concerts, today)
    const worn = met ? wornOutfit({ pick: dog.o, earned, rainyWalk: days.has(today) && rainyOn(today), dartsDay, sinterklaasEve, concertDay }) : {}
    const colours: [string, string, string] = [c0 ?? DEFAULT_COLOURS[0], c1 ?? DEFAULT_COLOURS[1], c2 ?? DEFAULT_COLOURS[2]]
    return {
      ready,
      dog,
      met,
      name: dog.n ?? '',
      colours,
      companion: companionOf(dog),
      level,
      mood: moodOf(books, today, kept),
      muddy: met && isMuddy(dog, days, today),
      shiny: met && isShiny(dog, today),
      tricks: tricksKnown(level, dog.f?.length ?? 0),
      bestFriend: level >= BEST_FRIEND,
      today,
      walked: days.has(today),
      newLevel: met && seen > 0 && level > seen ? level : null,
      meet: (name, cols) => {
        const c = coloursKey(cols, DEFAULT_COLOURS)
        const ok = save({ ...latest.current.dog, n: name, ...(c ? { c } : {}), d: today })
        if (ok) {
          play({ kind: 'arrive' })
          setPanel('dog')
        }
        return ok
      },
      setName: (name) => save({ ...latest.current.dog, n: name }),
      setColours: (cols) => {
        const next = { ...latest.current.dog }
        const c = coloursKey(cols, DEFAULT_COLOURS)
        if (c) next.c = c
        else delete next.c
        return save(next)
      },
      setCompanion: (who) => save(withCompanion(latest.current.dog, who)),
      setAbout: (about) => {
        const next = { ...latest.current.dog }
        if (about && Object.keys(about).length) next.h = about
        else delete next.h
        return save(next)
      },
      dayLine: met
        ? aboutLine(
            dog.h,
            dog.n ?? '',
            books.filter((b) => b.status === 'reading').flatMap((b) => b.genres ?? []),
            today,
          )
        : undefined,
      stage: lifeStage(dog.h),
      care: (action) => {
        const r = careFor(latest.current.dog, action, days, today)
        play({ kind: 'care', action })
        if (!save(r.dog)) return null
        return r
      },
      pet: () => {
        const r = careFor(latest.current.dog, 'pet', days, today)
        if (r.grew) save(r.dog)
      },
      panel,
      openPanel: (focusBack) => {
        back.current = focusBack ?? (document.activeElement as HTMLElement | null)
        setPanel(met ? 'dog' : 'meet')
      },
      closePanel: () => {
        setPanel(null)
        const el = back.current
        back.current = null
        if (el && document.contains(el)) window.setTimeout(() => el.focus(), 0)
      },
      play,
      onPlay,
      seenLevel,
      outfits: { earned, pick: dog.o, worn },
      setOutfit: (letter) => {
        if (letter && !earned.includes(letter)) return false
        const next = { ...latest.current.dog }
        if (letter) next.o = letter
        else delete next.o
        return save(next)
      },
      dartsDay,
      dartsWins,
      walk: {
        view,
        postcards,
        unseen: postcards.filter((c) => !cardsSeen.includes(c.id)),
        seePostcards: (ids) => {
          const next = [...new Set([...cardsSeen, ...(ids ?? postcards.map((c) => c.id))])].slice(-400)
          setCardsSeen(next)
          write(CARDS_SEEN, next)
        },
        finishPending: finishSeen && finished.length > finishSeen.n ? finished.slice(-1) : null,
        seeFinish: () => {
          const s = { n: finished.length, day: today, letter: finished.slice(-1) }
          setFinishSeen(s)
          write(FINISH_SEEN, s)
          // the party is over: the next walk's "Where next?" picker is what she sees
        },
        scarf:
          finishSeen && finished.length > finishSeen.n
            ? finished.slice(-1)
            : finishSeen?.day === today && finishSeen.letter
              ? finishSeen.letter
              : null,
        todayToy: view && view.today > 0 && isToyDay(today) ? toyFound(today, dog.y ?? '') : null,
        bookCountries: bookCountries.n,
        pick: (letter) => {
          const next = pickRoute(latest.current.dog, letter, today, bookCountries.names)
          if (!next || !save(next)) return false
          const s = { day: today, letter }
          setStarted(s)
          write(STARTED, s)
          play({ kind: 'trick', trick: 'spin' })
          return true
        },
        startedToday: !!started && started.day === today && started.letter === dog.r && !!routeOf(dog.r, dog.b),
      },
    }
  }, [ready, dog, met, level, books, today, kept, days, seen, panel, save, play, onPlay, seenLevel, view, postcards, cardsSeen, finishSeen, finished, bookCountries, started, door24, dartsDay, dartsWins, celebrationsOff, extras.concerts])

  return api
}
