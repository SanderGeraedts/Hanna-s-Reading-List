import { useSyncExternalStore } from 'react'
import type { Extras } from '../extras'
import type { Podcast } from './store'

/**
 * Which podcast sheet is open: none, the list (`'list'`), adding one (`'add'`) or one podcast (its
 * id). The cassette player on the shelf and the dashboard block both open it.
 */
export type SheetOpen = null | 'list' | 'add' | { id: string }

let open: SheetOpen = null
const listeners = new Set<() => void>()

export function openPodcasts(to: SheetOpen) {
  open = to
  listeners.forEach((f) => f())
}

export const usePodcastSheet = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f)
      return () => {
        listeners.delete(f)
      }
    },
    () => open,
    () => null,
  )

/** Her extras with the podcasts changed (the key left out when none are left). */
export function withPodcasts(x: Extras, change: (list: Podcast[]) => Podcast[]): Extras {
  const list = change(x.podcasts ?? [])
  const next = { ...x }
  if (list.length) next.podcasts = list
  else delete next.podcasts
  return next
}

/** One podcast changed in the list. */
export const changeOne = (list: Podcast[], id: string, change: (p: Podcast) => Podcast) => list.map((p) => (p.i === id ? change(p) : p))
