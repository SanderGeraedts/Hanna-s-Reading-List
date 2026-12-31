import { useEffect, useRef, useState } from 'react'
import { DEFAULT_ROOM, cleanRoom, isNightNow } from '#/lib/room'
import type { Room } from '#/lib/room'
import type { ShopDecorKind } from '#/lib/shelfLayout'
import { fontHref } from '#/lib/look'
import { ROOM_KEY as KEY, barColour, setBarColour } from '#/lib/firstLook'
import { localDay } from '#/lib/library'
import { lookSeason } from '#/lib/seasonLook'
import { candleOn } from '#/lib/paperLook'
import { candlePreview } from '#/lib/devPreview'
import { lampShare } from '#/lib/daylight'
import { mixHex } from '#/lib/mixHex'
import { dutchSeason } from '#/lib/roomSeason'

const NONE: readonly ShopDecorKind[] = []

/**
 * Her pins (T-0287) have a key of their own: a version of the app from before them writes the whole room
 * without the fields it doesn't know, and would wipe them from the room's own key.
 */
export const PINS_KEY = 'hannas-reading-list:room-pins'

/** What a key holds; null when it is empty, unreadable, or storage is blocked. */
function readKey(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

/** The room as this device has it now; null when nothing is saved. Each key by itself: one that can't be read never costs her the other. */
function savedRoom(owned: readonly ShopDecorKind[]): Room | null {
  const [room, pins] = [readKey(KEY), readKey(PINS_KEY)]
  return room === null && !pins ? null : cleanRoom({ ...(room as object | null), pins }, owned)
}

/** `next` as a change to what is saved: only what she changed since `shown`, so another tab's settings stay. */
export function mergeRoom(saved: Room, shown: Room, next: Room): Room {
  const out: Record<string, unknown> = { ...saved }
  for (const key of new Set([...Object.keys(shown), ...Object.keys(next)]) as Set<keyof Room>) {
    if (JSON.stringify(shown[key]) === JSON.stringify(next[key])) continue
    if (next[key] === undefined) delete out[key]
    else out[key] = next[key]
  }
  return out as unknown as Room
}

/**
 * The season the room is in (T-0287): looked at when she opens the app or comes back to it, never while
 * she is looking, so nothing in the room swaps under her eyes.
 */
export function useOpenedSeason() {
  const [season, setSeason] = useState(() => dutchSeason(new Date()))
  useEffect(() => {
    const back = () => {
      if (document.visibilityState !== 'visible') return
      const now = dutchSeason(new Date())
      setSeason((was) => (was.since === now.since ? was : now))
    }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [])
  return season
}

/**
 * Her room (Make the room yours), remembered on this device. The wallpaper
 * goes on <html data-wallpaper>, so every page's CSS can follow it.
 *
 * `owned`: the decorations she bought in the creature shop (T-0031 §11, from her choices log, so
 * the same on every device). One she hasn't seen here yet joins at the end, switched on; whether
 * it shows stays per device. Reset switches them on again and keeps them.
 */
export function useRoom(owned: readonly ShopDecorKind[] = NONE) {
  const [room, setState] = useState<Room>(() => savedRoom(owned) ?? cleanRoom(DEFAULT_ROOM, owned))
  const ownedKey = owned.join(',')
  // a purchase seen for the first time (here or synced from another device): it joins the room
  useEffect(() => {
    setState((prev) => cleanRoom(prev, owned))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownedKey])
  const ownedRef = useRef(owned)
  ownedRef.current = owned
  // the room changed in another tab or window: shown here too
  useEffect(() => {
    const changed = (e: StorageEvent) => {
      if (e.key !== KEY && e.key !== PINS_KEY) return
      const saved = savedRoom(ownedRef.current)
      if (saved) setState(saved)
    }
    window.addEventListener('storage', changed)
    return () => window.removeEventListener('storage', changed)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.wallpaper = room.wallpaper
  }, [room.wallpaper])
  /**
   * Night mode on the pages (D-0085). With `auto` it follows **the phone's own dark
   * setting**, and follows it live: turn the phone dark and the pages turn with it, without
   * a reload. It goes on <html>, so every page's CSS follows it. The 3D room keeps its own
   * evening by the clock (D-0045).
   */
  const [deviceDark, setDeviceDark] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches === true,
  )
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!m) return
    const on = () => setDeviceDark(m.matches)
    on()
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  // the dev server's ?preview=candle and ?preview=cream (T-0275); a build has no preview
  const [preview] = useState(() => (import.meta.env.DEV ? candlePreview() : null))
  const night = isNightNow(room.night, deviceDark) && preview !== 'cream'
  useEffect(() => {
    document.documentElement.dataset.night = night ? 'on' : 'off'
  }, [night])
  /**
   * Candlelight on the pages (T-0275): sunset to sunrise, and all day in night mode. Looked at once
   * a minute, so a page that is open turns by itself; the first moment works it out for itself
   * (firstLook.ts). The phone's status bar takes the header's colour.
   */
  useEffect(() => {
    const set = () => {
      const lit = candleOn(new Date(), night, preview)
      document.documentElement.dataset.candle = lit ? 'on' : 'off'
      const midnight = room.wallpaper === 'midnight'
      // the shelf's header glides there in the last ten minutes before sunset, with the lamps (T-0286 review)
      const dusk = lit || preview ? 0 : lampShare(new Date())
      if (dusk > 0) {
        document.documentElement.dataset.dusk = 'on'
        document.documentElement.style.setProperty('--dusk', dusk.toFixed(2))
      } else {
        delete document.documentElement.dataset.dusk
        document.documentElement.style.removeProperty('--dusk')
      }
      setBarColour(mixHex(barColour(night, midnight, lit), barColour(night, midnight, true), dusk))
    }
    set()
    const t = setInterval(set, 60_000)
    return () => clearInterval(t)
  }, [night, preview, room.wallpaper])
  /**
   * The pages' font (look.ts) goes on <html data-font>, so every page's CSS follows it. Only the
   * chosen font's stylesheet is fetched; Round titles needs none.
   */
  // the season's soft accent, in the season story (Hanna, 5 December 2026)
  useEffect(() => {
    document.documentElement.dataset.season = lookSeason(localDay())
  }, [])
  useEffect(() => {
    document.documentElement.dataset.font = room.font
    const href = fontHref(room.font)
    if (!href || document.querySelector(`link[data-look-font="${room.font}"]`)) return
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = href
    link.dataset.lookFont = room.font
    document.head.appendChild(link)
  }, [room.font])
  const setRoom = (raw: Room) => {
    const saved = savedRoom(owned)
    const next = cleanRoom(saved ? mergeRoom(saved, room, cleanRoom(raw, owned)) : raw, owned)
    setState(next)
    try {
      const { pins, ...rest } = next
      localStorage.setItem(KEY, JSON.stringify(rest))
      if (pins) localStorage.setItem(PINS_KEY, JSON.stringify(pins))
      else localStorage.removeItem(PINS_KEY)
    } catch {
      /* storage blocked: it still holds for this visit */
    }
  }
  return [room, setRoom] as const
}
