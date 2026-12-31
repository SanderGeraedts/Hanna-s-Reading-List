import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { cleanWalled, layTogether, mergeWalled, newWalled, sameWalled } from '#/lib/walledAreas'
import type { Played, Refused, Walled } from '#/lib/walledAreas'
import { mergeGarden } from '#/lib/walledGarden'
import type { Garden } from '#/lib/walledGarden'
import { loadWalled, saveWalled } from '#/server/games'

/**
 * The walled garden with areas on this device and in her account (T-0301, D-0173).
 *
 * This device has a copy of its own, one localStorage key per account that no older version of the app knows. Every change
 * is made on that copy as it is at that moment, with the old `garden` key laid into it, and goes up when it can; what the
 * account holds is only ever added. The copy is made once the server has confirmed that it keeps the garden, and played on
 * once the old garden of the account has been read too: a new board would otherwise win from one not seen yet.
 *
 * One browser has one session for all its windows, so someone else may have signed in since this one opened. Every load and
 * save names the account its copy belongs to, and the server answers `other` when that isn't who is signed in: nothing is
 * read or written then, and the copy waits here for its own account.
 */

const PREFIX = 'hannas-reading-list:walled-garden:'
const keyOf = (accountId: string | null) => PREFIX + (accountId ?? 'local')

/** `m: 1`: the account's old garden was laid into this copy on this device */
interface Copy {
  m: boolean
  w: Walled
}
const memory = new Map<string, string>()
const cache = new Map<string, { stored: string | null; kept: string | undefined; copy: Copy | null }>()
/** accounts whose server said this visit that it doesn't keep the garden: it stays as it was, for the whole visit */
const old = new Set<string>()
const listeners = new Set<() => void>()
const tell = () => [...listeners].forEach((l) => l())

function parse(text: string | null | undefined): Copy | null {
  try {
    const raw = text ? (JSON.parse(text) as Record<string, unknown>) : null
    const w = cleanWalled(raw?.wg)
    return w ? { m: raw!.m === 1, w } : null
  } catch {
    return null
  }
}
/** What is stored and what this visit holds, added up: a browser that can't store any more loses nothing it was given this visit. */
function readCopy(key: string): Copy | null {
  let stored: string | null = null
  try {
    stored = globalThis.localStorage?.getItem(key) ?? null
  } catch {
    /* storage blocked: what this visit holds */
  }
  const kept = memory.get(key)
  const had = cache.get(key)
  if (had && had.stored === stored && had.kept === kept) return had.copy
  const [x, y] = [parse(stored), stored === kept ? null : parse(kept)]
  const copy = x && y ? { m: x.m || y.m, w: mergeWalled(x.w, y.w) } : (x ?? y)
  cache.set(key, { stored, kept, copy })
  return copy
}
function writeCopy(key: string, copy: Copy) {
  // keys of a later version stay in, as they do on the server
  let more: object = {}
  try {
    const was = JSON.parse(globalThis.localStorage?.getItem(key) ?? 'null') as { wg?: object } | null
    if (was?.wg && typeof was.wg === 'object') more = was.wg
  } catch {
    /* nothing readable there */
  }
  const text = JSON.stringify({ ...(copy.m && { m: 1 }), wg: { ...more, ...copy.w } })
  memory.set(key, text)
  try {
    globalThis.localStorage?.setItem(key, text)
  } catch {
    /* storage blocked or full: this visit's copy holds, and goes up */
  }
  tell()
}
/** Lays something into this device's copy; nothing is written when it changes nothing. */
function lay(key: string, garden: Garden | undefined, account: Walled | null, heard: boolean): Walled {
  const had = readCopy(key)
  const w = layTogether(had?.w, garden, account)
  const m = heard || !!had?.m
  if (!had || had.m !== m || !sameWalled(w, had.w)) writeCopy(key, { m, w })
  return w
}

function subscribe(l: () => void) {
  listeners.add(l)
  const onStorage = (e: StorageEvent) => (e.key === null || e.key.startsWith(PREFIX)) && l()
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(l)
    window.removeEventListener('storage', onStorage)
  }
}

/** a save that waits, per account: one never takes the place of another's */
const timers = new Map<string, ReturnType<typeof setTimeout>>()
/** While it can't be fetched at all, it is tried again this often. */
const AGAIN = 20_000
function pushSoon(accountId: string, wait: number) {
  clearTimeout(timers.get(accountId))
  const timer = setTimeout(() => {
    timers.delete(accountId)
    const key = keyOf(accountId)
    const here = readCopy(key)
    if (!here) return
    saveWalled({ data: { account: accountId, walled: here.w } }).then(
      // what another device saved meanwhile comes in; a change made here since stays
      (a) => 'kept' in a && a.kept && a.walled && lay(key, undefined, a.walled, false),
      () => {
        /* no signal: it goes up at the next load, or when she comes back to the page */
      },
    )
  }, wait)
  timers.set(accountId, timer)
}

/** The account's old garden was read, or there is a board of the new one: nothing unseen can be overruled by playing. */
const playable = (copy: Copy | null) => !!copy && (copy.m || copy.w.b.n === 1)

export interface WalledPlay {
  /**
   * `areas`: the garden with areas. `waiting`: her account's garden hasn't been read on this device yet, so it can be
   * looked at only. `old`: her server doesn't keep it, and the game is as it was before the areas.
   */
  state: 'areas' | 'waiting' | 'old'
  w: Walled
  /** still `waiting`, and the last try to read it didn't get through */
  cut?: boolean
  /** a change made on the garden as it is now; answers why when nothing was changed */
  change: (change: (now: Walled) => Played) => Refused | null
}

/** How many packets are opened, for what waits: undefined while the old garden counts, null while it isn't known yet. */
export const openedIn = ({ state, w }: WalledPlay): number | null | undefined => (state === 'old' ? undefined : state === 'waiting' ? null : w.b.o)

/**
 * `garden`: the old key as it is in her extras now. `heard`: the account's saved list has been read this visit, or there
 * is no account; `asked`: it answered, or couldn't be read (both from useOwnChallenges).
 */
export function useWalledGarden(accountId: string | null, garden: Garden | undefined, heard: boolean, asked: boolean): WalledPlay {
  const key = keyOf(accountId)
  const copy = useSyncExternalStore(
    subscribe,
    () => readCopy(key),
    () => null,
  )
  const isOld = useSyncExternalStore(
    subscribe,
    () => old.has(key),
    () => false,
  )
  const [cut, setCut] = useState(false)
  const latest = useRef({ garden, heard })
  latest.current = { garden, heard }

  // the account: on every load and return to the page
  useEffect(() => {
    if (!accountId || !asked) return
    let live = true
    let again: ReturnType<typeof setTimeout> | undefined
    /** the first time on this device: with the account's old garden, so there is something to play on */
    const first = () => !old.has(key) && !playable(readCopy(key))
    const meet = async () => {
      const withOld = first()
      const a = await loadWalled({ data: { account: accountId, old: withOld } })
      if (!live) return
      if ('other' in a) return missed()
      // never met on this device, and the server doesn't keep it: the game stays as it was
      if (!a.kept) {
        if (!readCopy(key)) {
          old.add(key)
          tell()
        }
        return
      }
      if (old.has(key)) return
      // read with it, from this same account: as good as heard. The newest of the two, as always with the old one
      const seen = () => (a.garden ? mergeGarden(a.garden, latest.current.garden) : latest.current.garden)
      const heardIt = withOld || latest.current.heard
      if (!a.walled && !readCopy(key)) {
        // the first time for this account: only once the server has shown that it keeps the garden is there a copy here
        const saved = await saveWalled({ data: { account: accountId, walled: layTogether(undefined, seen()) } })
        if (!live) return
        if ('other' in saved) return missed()
        if (!saved.kept || !saved.walled) {
          old.add(key)
          tell()
        } else lay(key, seen(), saved.walled, heardIt)
        return
      }
      const w = lay(key, seen(), a.walled, heardIt)
      if (!a.walled || !sameWalled(w, a.walled)) pushSoon(accountId, 0)
    }
    // no signal, or not signed in on the server: nothing changes. While she waits she hears it, and it is tried again
    const missed = () => {
      if (!live || !first()) return
      setCut(true)
      clearTimeout(again)
      again = setTimeout(() => (document.visibilityState === 'visible' ? quietly() : missed()), AGAIN)
    }
    const quietly = () => void meet().catch(missed)
    quietly()
    const onVisible = () => document.visibilityState === 'visible' && quietly()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', quietly)
    return () => {
      live = false
      clearTimeout(again)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', quietly)
    }
  }, [accountId, key, asked])

  // the old key: what an older version put there comes in. Without an account there is a copy once there is something in it
  useEffect(() => {
    if (accountId ? !readCopy(key) : !garden) return
    const was = readCopy(key)?.w
    const w = lay(key, garden, null, heard)
    if (accountId && was && !sameWalled(w, was)) pushSoon(accountId, 800)
  }, [accountId, key, garden, heard])

  const state = isOld ? 'old' : !accountId || playable(copy) ? 'areas' : 'waiting'
  const change = useCallback(
    (f: (now: Walled) => Played): Refused | null => {
      if (state !== 'areas') return 'gone'
      const now = layTogether(readCopy(key)?.w, latest.current.garden)
      const next = f(now)
      if (typeof next === 'string') return next
      if (sameWalled(next, now)) return null
      writeCopy(key, { m: latest.current.heard || !!readCopy(key)?.m, w: next })
      if (accountId) pushSoon(accountId, 800)
      return null
    },
    [accountId, key, state],
  )

  return useMemo(() => ({ state, cut: state === 'waiting' && cut, w: copy?.w ?? (garden ? layTogether(undefined, garden) : newWalled()), change }), [state, cut, copy, garden, change])
}
