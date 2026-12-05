import { createServerFn } from '@tanstack/react-start'
import { parseFeed } from '#/lib/podcasts/feed'
import type { Feed } from '#/lib/podcasts/feed'
import { feedUrlOk } from '#/lib/podcasts/store'

/**
 * Her podcasts (Hanna, 5 December 2026): finding a podcast in Apple's free podcast directory
 * (the iTunes Search API, https://performance-partners.apple.com/search-api: free, no key, no
 * account) and reading a podcast's public feed for its episodes. Everything fails quietly: a
 * search that doesn't answer finds nothing, a feed that can't be read gives null, and the app
 * keeps her podcasts and ticks as they are.
 */

const HEADERS = { 'User-Agent': 'HannasReadingList/0.1 (personal reading list app)' }
const TIMEOUT_MS = 10_000
/** a feed bigger than this is cut off (the newest episodes come first in nearly every feed) */
const MAX_FEED_BYTES = 12 * 1024 * 1024

export interface PodcastHit {
  /** Apple's id */
  id: number
  name: string
  by?: string
  art?: string
}

const httpsArt = (u: unknown) => (typeof u === 'string' && u.startsWith('https://') ? u : undefined)

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!res.ok) return null
  return res.json()
}

/** Podcasts in Apple's directory whose name matches what she typed (at most 8). */
export const searchPodcasts = createServerFn({ method: 'GET' })
  .validator((input: { term: string }) => {
    const term = typeof input?.term === 'string' ? input.term.trim().slice(0, 80) : ''
    return { term }
  })
  .handler(async ({ data }): Promise<PodcastHit[]> => {
    if (data.term.length < 2) return []
    try {
      const q = new URLSearchParams({ media: 'podcast', entity: 'podcast', limit: '8', term: data.term })
      const json = (await getJson(`https://itunes.apple.com/search?${q}`)) as { results?: Array<Record<string, unknown>> } | null
      return (json?.results ?? [])
        .filter((r) => typeof r.collectionId === 'number' && typeof r.collectionName === 'string' && typeof r.feedUrl === 'string')
        .map((r) => ({
          id: r.collectionId as number,
          name: (r.collectionName as string).slice(0, 120),
          ...(typeof r.artistName === 'string' && { by: r.artistName.slice(0, 120) }),
          ...(httpsArt(r.artworkUrl600 ?? r.artworkUrl100) && { art: httpsArt(r.artworkUrl600 ?? r.artworkUrl100) }),
        }))
    } catch {
      return []
    }
  })

/** A feed's address for one of Apple's podcasts. */
async function appleFeed(id: number): Promise<{ url: string; art?: string } | null> {
  const json = (await getJson(`https://itunes.apple.com/lookup?id=${id}&entity=podcast`)) as { results?: Array<Record<string, unknown>> } | null
  const r = json?.results?.find((x) => x.collectionId === id)
  const url = typeof r?.feedUrl === 'string' ? r.feedUrl : undefined
  if (!url) return null
  const art = httpsArt(r?.artworkUrl600 ?? r?.artworkUrl100)
  return { url, ...(art && { art }) }
}

/** The feed's text, following at most 3 redirects, each to a host a feed may live on. */
async function fetchFeed(start: string): Promise<string | null> {
  let url = start
  for (let hop = 0; hop < 4; hop++) {
    // Apple's directory still lists some feeds by http: those are asked for by https
    if (url.startsWith('http://')) url = `https://${url.slice(7)}`
    if (!feedUrlOk(url)) return null
    const res = await fetch(url, { headers: { ...HEADERS, Accept: 'application/rss+xml, application/xml, text/xml, */*' }, redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (res.status >= 300 && res.status < 400) {
      const to = res.headers.get('location')
      if (!to) return null
      url = new URL(to, url).toString()
      continue
    }
    if (!res.ok || !res.body) return null
    const reader = res.body.getReader()
    const parts: Uint8Array[] = []
    let size = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      parts.push(value)
      size += value.length
      if (size > MAX_FEED_BYTES) {
        await reader.cancel()
        break
      }
    }
    const all = new Uint8Array(size)
    let at = 0
    for (const p of parts) {
      all.set(p.subarray(0, Math.min(p.length, size - at)), at)
      at += p.length
      if (at >= size) break
    }
    return new TextDecoder().decode(all)
  }
  return null
}

/** One podcast's name, picture and episodes (oldest first), or null when it can't be read now. */
export const podcastEpisodes = createServerFn({ method: 'GET' })
  .validator((input: { a?: number; u?: string }) => {
    const a = typeof input?.a === 'number' && Number.isInteger(input.a) && input.a > 0 ? input.a : undefined
    const u = !a && typeof input?.u === 'string' && feedUrlOk(input.u) ? input.u : undefined
    return { a, u }
  })
  .handler(async ({ data }): Promise<Feed | null> => {
    try {
      const apple = data.a ? await appleFeed(data.a) : null
      const url = apple?.url ?? data.u
      if (!url) return null
      const xml = await fetchFeed(url)
      const feed = xml ? parseFeed(xml) : null
      if (!feed) return null
      const art = feed.art ?? apple?.art
      return { ...feed, ...(art && { art }) }
    } catch {
      return null
    }
  })
