import type { Episode } from './store'
import { byDate } from './store'

/**
 * Reading a podcast's feed (RSS): its name, its picture and its episodes, oldest first. Plain
 * text work with no XML library, so it runs the same on the server and in the tests; anything it
 * can't read is left out rather than failing the whole feed.
 */

export interface Feed {
  name: string
  art?: string
  episodes: Episode[]
}

/** the newest episodes kept from one feed: plenty for any podcast she follows */
export const MAX_EPISODES = 1500
const MAX_TITLE = 140

/** A short, stable key for an episode: FNV-1a of its guid, in base 36. */
export function episodeKey(id: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(36)
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

export function decodeText(raw: string): string {
  const cdata = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  return cdata
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === '#') {
        const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
        return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''
      }
      return ENTITIES[e.toLowerCase()] ?? m
    })
    .replace(/\s+/g, ' ')
    .trim()
}

const tag = (xml: string, name: string): string | undefined => {
  const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i').exec(xml)
  return m ? m[1] : undefined
}
const attr = (xml: string, name: string, key: string): string | undefined => {
  const m = new RegExp(`<${name}\\s[^>]*?${key}\\s*=\\s*["']([^"']+)["']`, 'i').exec(xml)
  return m ? m[1] : undefined
}

/** "01:02:03", "62:03" or seconds → minutes */
export function minutesOf(raw?: string): number | undefined {
  if (!raw) return undefined
  const s = decodeText(raw)
  const parts = s.split(':').map(Number)
  if (!parts.length || parts.some((n) => !Number.isFinite(n) || n < 0)) return undefined
  const seconds = parts.reduce((a, n) => a * 60 + n, 0)
  const m = Math.round(seconds / 60)
  return m > 0 && m < 10_000 ? m : undefined
}

const httpsOnly = (u?: string) => (u && /^https:\/\//i.test(u.trim()) ? u.trim() : undefined)

/** A feed's text read into its name, picture and episodes (oldest first), or null if it isn't a feed. */
export function parseFeed(xml: string): Feed | null {
  const channel = tag(xml, 'channel')
  if (channel === undefined) return null
  const firstItem = channel.search(/<item[\s>]/i)
  const head = firstItem < 0 ? channel : channel.slice(0, firstItem)
  const name = decodeText(tag(head, 'title') ?? '').slice(0, MAX_TITLE)
  const art = httpsOnly(attr(head, 'itunes:image', 'href') ?? (tag(tag(head, 'image') ?? '', 'url') ? decodeText(tag(tag(head, 'image') ?? '', 'url')!) : undefined))
  const episodes: Episode[] = []
  const seen = new Set<string>()
  const items = channel.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? []
  for (const item of items) {
    const title = decodeText(tag(item, 'title') ?? '').slice(0, MAX_TITLE)
    const date = Date.parse(decodeText(tag(item, 'pubDate') ?? ''))
    if (!Number.isFinite(date)) continue
    const id = decodeText(tag(item, 'guid') ?? '') || attr(item, 'enclosure', 'url') || `${title}|${date}`
    const k = episodeKey(id)
    if (seen.has(k)) continue
    seen.add(k)
    const m = minutesOf(tag(item, 'itunes:duration'))
    episodes.push({ k, t: title || 'Untitled episode', d: Math.floor(date / 1000), ...(m && { m }) })
  }
  return { name, ...(art && { art }), episodes: byDate(episodes).slice(-MAX_EPISODES) }
}
