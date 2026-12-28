import { useEffect, useState } from 'react'
import { DEFAULT_ROOM, cleanRoom, isNightNow } from '#/lib/room'
import type { Room } from '#/lib/room'
import type { ShopDecorKind } from '#/lib/shelfLayout'
import { fontHref, paletteFor } from '#/lib/look'
import { localDay } from '#/lib/library'
import { lookSeason } from '#/lib/seasonLook'

const KEY = 'hannas-reading-list:room'
const NONE: readonly ShopDecorKind[] = []

/**
 * Her room (Make the room yours), remembered on this device. The wallpaper
 * goes on <html data-wallpaper>, so every page's CSS can follow it.
 *
 * `owned`: the decorations she bought in the creature shop (T-0031 §11, from her choices log, so
 * the same on every device). One she hasn't seen here yet joins at the end, switched on; whether
 * it shows stays per device. Reset switches them on again and keeps them.
 */
export function useRoom(owned: readonly ShopDecorKind[] = NONE) {
  const read = () => {
    try {
      return cleanRoom(JSON.parse(localStorage.getItem(KEY) ?? 'null'), owned)
    } catch {
      return cleanRoom(DEFAULT_ROOM, owned)
    }
  }
  const [room, setState] = useState<Room>(read)
  const ownedKey = owned.join(',')
  // a purchase seen for the first time (here or synced from another device): it joins the room
  useEffect(() => {
    setState((prev) => cleanRoom(prev, owned))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownedKey])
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
  useEffect(() => {
    document.documentElement.dataset.night = isNightNow(room.night, deviceDark) ? 'on' : 'off'
  }, [room.night, deviceDark])
  /**
   * The pages' theme and font (look.ts) go on <html data-theme> and <html data-font>, so every
   * page's CSS follows them. Seasonal is worked out from today's date when the app opens. Only
   * the chosen font's stylesheet is fetched; Clean & simple needs none.
   */
  useEffect(() => {
    document.documentElement.dataset.theme = paletteFor(room.theme, localDay())
  }, [room.theme])
  // the season's soft accent on the dashboard (Hanna, 5 December 2026), from the season's first day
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
    const next = cleanRoom(raw, owned)
    setState(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* storage blocked: it still holds for this visit */
    }
  }
  return [room, setRoom] as const
}
