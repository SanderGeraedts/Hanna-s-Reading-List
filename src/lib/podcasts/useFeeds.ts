import { useEffect, useState } from 'react'
import type { Feed } from './feed'
import type { Podcast } from './store'
import { kindOf } from './store'
import { podcastEpisodes } from '#/server/podcasts'

/**
 * Her podcasts' episode lists, read when the app opens (never in the background) and kept for an
 * hour on this device, so the dashboard block, the cassette player and the sheet ask once. A feed
 * that can't be read is 'failed': her ticks stay, only the list shows a short note.
 */

export type FeedState = { status: 'loading' } | { status: 'ok'; feed: Feed } | { status: 'failed' }

const HOUR = 60 * 60 * 1000
const STORE = 'podcast-feeds-v1'
const feedKey = (p: Pick<Podcast, 'a' | 'u'>) => (p.a ? `a:${p.a}` : p.u ? `u:${p.u}` : '')

const memory = new Map<string, { at: number; state: FeedState; job?: Promise<void> }>()
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((f) => f())

function readStore(): Record<string, { at: number; feed: Feed }> {
  try {
    const raw = localStorage.getItem(STORE)
    return raw ? (JSON.parse(raw) as Record<string, { at: number; feed: Feed }>) : {}
  } catch {
    return {}
  }
}
function writeStore(key: string, feed: Feed) {
  try {
    const all = readStore()
    all[key] = { at: Date.now(), feed }
    // only fresh ones, at most 8 feeds
    const kept = Object.entries(all)
      .filter(([, v]) => Date.now() - v.at < HOUR)
      .sort((a, b) => b[1].at - a[1].at)
      .slice(0, 8)
    localStorage.setItem(STORE, JSON.stringify(Object.fromEntries(kept)))
  } catch {
    // a full or blocked store: the lists are simply read again next time
  }
}

function load(p: Pick<Podcast, 'a' | 'u'>, force = false) {
  const key = feedKey(p)
  if (!key) return
  const known = memory.get(key)
  if (known && !force && (known.job || (known.state.status === 'ok' && Date.now() - known.at < HOUR))) return
  if (!known && !force) {
    const stored = readStore()[key]
    if (stored && Date.now() - stored.at < HOUR) {
      memory.set(key, { at: stored.at, state: { status: 'ok', feed: stored.feed } })
      return
    }
  }
  const job = podcastEpisodes({ data: p.a ? { a: p.a } : { u: p.u } })
    .then((feed) => {
      if (feed) writeStore(key, feed)
      memory.set(key, { at: Date.now(), state: feed ? { status: 'ok', feed } : { status: 'failed' } })
    })
    .catch(() => {
      memory.set(key, { at: Date.now(), state: { status: 'failed' } })
    })
    .finally(tell)
  memory.set(key, { at: Date.now(), state: known?.state.status === 'ok' ? known.state : { status: 'loading' }, job })
  tell()
}

/** Read a podcast's list again now (the sheet's "Try again"). */
export const reloadFeed = (p: Pick<Podcast, 'a' | 'u'>) => load(p, true)

/** The episode lists of her podcasts, by podcast id. A hand counter has none. */
export function useFeeds(podcasts: readonly Podcast[] | undefined): Map<string, FeedState> {
  const [, bump] = useState(0)
  useEffect(() => {
    const f = () => bump((n) => n + 1)
    listeners.add(f)
    return () => {
      listeners.delete(f)
    }
  }, [])
  const want = (podcasts ?? []).filter((p) => kindOf(p) !== 'counter').map(feedKey).join('|')
  useEffect(() => {
    for (const p of podcasts ?? []) if (kindOf(p) !== 'counter') load(p)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [want])
  const out = new Map<string, FeedState>()
  for (const p of podcasts ?? []) {
    if (kindOf(p) === 'counter') continue
    out.set(p.i, memory.get(feedKey(p))?.state ?? { status: 'loading' })
  }
  return out
}

/** The episodes of a podcast as far as they are known now (none while loading or failed). */
export const episodesOf = (feeds: Map<string, FeedState>, p: Pick<Podcast, 'i'>) => {
  const s = feeds.get(p.i)
  return s?.status === 'ok' ? s.feed.episodes : []
}
