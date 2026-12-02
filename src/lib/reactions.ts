import type { Book } from './library'

/**
 * Reaction stickers (Hanna, 29 November 2026): a fixed set of ten, tapped on a book in its panel
 * or on the rating step after finishing it, several per book. Saved on the book as the optional
 * `reactions` (D-0002). One year-story slide shows her most-used sticker of the year; later the
 * award night uses them to suggest nominees. Not a shelf filter.
 */
export const REACTIONS = [
  { id: 'cried', emoji: '😭', label: 'cried', made: 'made you cry', year: 'Your year in tears' },
  { id: 'funny', emoji: '😂', label: 'funny', made: 'made you laugh', year: 'Your year in laughs' },
  { id: 'twist', emoji: '🤯', label: 'twist', made: 'had a twist', year: 'Your year in twists' },
  { id: 'heartbreak', emoji: '💔', label: 'heartbreak', made: 'broke your heart', year: 'Your year in heartbreak' },
  { id: 'unputdownable', emoji: '🔥', label: "couldn't stop", made: "you couldn't put down", year: "Your year of couldn't-stop" },
  { id: 'swoon', emoji: '🥰', label: 'swoon', made: 'made you swoon', year: 'Your year in swoons' },
  { id: 'scary', emoji: '😱', label: 'scary', made: 'scared you', year: 'Your year in scares' },
  { id: 'slow', emoji: '🥱', label: 'slow', made: 'felt slow', year: 'Your year in yawns' },
  { id: 'think', emoji: '🧠', label: 'made me think', made: 'made you think', year: 'Your year in big thoughts' },
  { id: 'cosy', emoji: '🍵', label: 'cosy', made: 'felt cosy', year: 'Your year in cosy' },
] as const

export type ReactionId = (typeof REACTIONS)[number]['id']
const KNOWN = new Set<string>(REACTIONS.map((r) => r.id))

/** Her stickers on a book, known ones only, in the set's order. */
export function reactionsOf(book: Pick<Book, 'reactions'>): ReactionId[] {
  const on = new Set(book.reactions ?? [])
  return REACTIONS.filter((r) => on.has(r.id)).map((r) => r.id)
}

/** The patch that adds or removes one sticker; the field is left out when none are left. */
export function toggleReaction(book: Pick<Book, 'reactions'>, id: ReactionId): Pick<Book, 'reactions'> {
  const now = reactionsOf(book)
  const next = now.includes(id) ? now.filter((r) => r !== id) : REACTIONS.map((r) => r.id).filter((r) => r === id || now.includes(r))
  return { reactions: next.length ? next : undefined }
}

/**
 * The year's most-used sticker among the given books (the year's finished books): the one on the
 * most books, ties to the set's order. Nothing when no book has a sticker.
 */
export function topReaction(books: Pick<Book, 'reactions'>[]): { reaction: (typeof REACTIONS)[number]; count: number } | undefined {
  let best: { reaction: (typeof REACTIONS)[number]; count: number } | undefined
  for (const r of REACTIONS) {
    const count = books.filter((b) => b.reactions?.includes(r.id) && KNOWN.has(r.id)).length
    if (count > 0 && (!best || count > best.count)) best = { reaction: r, count }
  }
  return best
}
