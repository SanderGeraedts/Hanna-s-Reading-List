import { useEffect, useState } from 'react'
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
