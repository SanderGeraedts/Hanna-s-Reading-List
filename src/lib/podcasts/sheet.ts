import { useSyncExternalStore } from 'react'
import type { Extras } from '../extras'
import type { Podcast } from './store'
import { localDay } from '../library'
import { earnPiece } from './treehouse'
import { addListen, takeListen } from './listening'
import type { Earn } from './treehouse'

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

/**
 * Her extras with the podcasts changed (the key left out when none are left). `earn`: the change
 * was a one-by-one Heard (or +1), or an un-tick of one, so the treehouse gains or loses a piece.
 */
export function withPodcasts(x: Extras, change: (list: Podcast[]) => Podcast[], earn?: Earn, today = localDay()): Extras {
  const list = change(x.podcasts ?? [])
  const next = { ...x }
  if (list.length) next.podcasts = list
  else delete next.podcasts
  if (earn) {
    const tree = earnPiece(x.treehouse, earn, today)
    if (tree) next.treehouse = tree
    else delete next.treehouse
    // the same taps count as listening in darts (5 Dec 2026)
    const listen = 'add' in earn ? addListen(x.listen, earn.add, earn.min, today) : takeListen(x.listen, earn.take)
    if (listen) next.listen = listen
    else delete next.listen
  }
  return next
}

/** A change to her podcasts, with what it earned for the treehouse, if anything. */
export type PodcastsChange = (change: (list: Podcast[]) => Podcast[], earn?: Earn) => void

/** One podcast changed in the list. */
export const changeOne = (list: Podcast[], id: string, change: (p: Podcast) => Podcast) => list.map((p) => (p.i === id ? change(p) : p))
