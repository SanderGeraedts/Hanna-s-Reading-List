import { useEffect, useMemo, useRef, useState } from 'react'
import type { YearGarden } from '#/lib/garden/garden'
import { inCorners, isWarm, mapGarden, warmCorner } from '#/lib/garden/mapLayout'
import type { GardenMap } from '#/lib/garden/mapLayout'
import type { Corner, LayoutId } from '#/lib/garden/mapShape'
import type { Plant } from '#/lib/garden/garden'
import { hasMark } from '#/lib/garden/path'

/** Which map she sees: tall up to a stage of about 720 px, wide above it; null until the window is known. */
const WIDE = '(min-width: 800px)'
export function useMapLayout(): LayoutId | null {
  const [id, setId] = useState<LayoutId | null>(null)
  useEffect(() => {
    const m = typeof window.matchMedia === 'function' ? window.matchMedia(WIDE) : null
    const set = () => setId(m?.matches ? 'wide' : 'tall')
    set()
    m?.addEventListener('change', set)
    return () => m?.removeEventListener('change', set)
  }, [])
  return id
}

/** at most this long in one go: working out the places never makes the page stutter */
const GO_MS = 8

/**
 * A year's garden on the map, or null while its places are being worked out. The first time that takes
 * a few dozen short goes between the page's own work; after that it is there at once.
 */
export function useGardenMap(id: LayoutId | null, year: YearGarden | null): GardenMap<Plant> | null {
  const [, ready] = useState('')
  const counts = useMemo(() => (year ? inCorners(year).map((l) => l.length) : []), [year])
  const warm = !!id && !!year && counts.every((n, c) => isWarm(id, c as Corner, n))
  const key = `${id} ${counts.join()}`
  useEffect(() => {
    if (!id || warm) return
    let timer = 0
    const go = () => {
      const until = performance.now() + GO_MS
      let done: boolean
      do done = counts.every((n, c) => warmCorner(id, c as Corner, n))
      while (!done && performance.now() < until)
      if (done) ready(key)
      else timer = window.setTimeout(go, 0)
    }
    timer = window.setTimeout(go, 0)
    return () => window.clearTimeout(timer)
  }, [id, warm, counts, key])
  return useMemo(() => {
    if (!warm || !id || !year) return null
    const stones = year.path?.stones ?? []
    return mapGarden(id, { year: year.year, plants: year.plants, days: stones.map((s) => s.day), repaired: new Set(stones.filter((s) => hasMark(s, 'shield')).map((s) => s.day)) })
  }, [warm, id, year])
}

/**
 * The same object for as long as what is in it is the same. Her shelf is a new list whenever a cover or
 * a fact is filled in behind the scenes: that must not paint the whole garden again.
 */
export function useSame<T>(value: T): T {
  const kept = useRef<{ value: T; key: string } | null>(null)
  return useMemo(() => {
    const key = JSON.stringify(value)
    if (kept.current?.key !== key) kept.current = { value, key }
    return kept.current.value
  }, [value])
}
