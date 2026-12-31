import type { Book } from './library'
import { FORMAT_LABELS, STATUS_LABELS, formatsOf } from './library'
import { languageName, nativeLanguageName } from './languages'
import type { SeriesInfo } from './series'
import { tropesOf } from './tropes'
import { charactersOf } from './characters'

export interface SearchHit {
  book: Book
  /** why it matched, when that isn't obvious from the title and author */
  hint?: string
}

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')

/**
 * Books matching every word of the query, in any of: title (also the original
 * one), author, series, genre, language, how she has it, who it's lent to,
 * reading status and the back text (what the book is about). Title matches
 * come first; a match only in the back text shows the words around it.
 */
export function searchShelf(books: Book[], query: string, detected?: ReadonlyMap<string, SeriesInfo>): SearchHit[] {
  const terms = fold(query).split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  const hits: Array<SearchHit & { score: number }> = []

  for (const book of books) {
    const series = book.series ?? detected?.get(book.id)?.name
    const formats = formatsOf(book).map((f) => FORMAT_LABELS[f])
    const fields: Array<{ text: string; weight: number; hint?: string; hintFor?: (term: string) => string }> = [
      { text: book.title, weight: 4 },
      { text: book.originalTitle ?? '', weight: 3, hint: `Was “${book.originalTitle}”` },
      { text: book.authors.join(' '), weight: 3 },
      { text: series ?? '', weight: 2, hint: `Series: ${series}` },
      { text: (book.genres ?? []).join(' '), weight: 2, hint: book.genres?.join(', ') },
      {
        text: tropesOf(book).join(' · '),
        weight: 2,
        hintFor: (term) => tropesOf(book).find((t) => fold(t).includes(term)) ?? tropesOf(book).join(', '),
      },
      {
        text: charactersOf(book)
          .map((c) => c.name)
          .join(' · '),
        weight: 1.5,
        hintFor: (term) => {
          const found = charactersOf(book).find((c) => fold(c.name).includes(term))
          return found ? `Character: ${found.name}` : ''
        },
      },
      {
        text: book.language ? `${languageName(book.language)} ${nativeLanguageName(book.language)}` : '',
        weight: 1,
        hint: book.language && languageName(book.language),
      },
      { text: formats.join(' '), weight: 1, hint: formats.join(', ') },
      {
        text: book.lent ? `lent ${book.lent.to}` : '',
        weight: 1,
        hint: book.lent && `Lent to ${book.lent.to || 'a friend'}`,
      },
      // "dnf" is what Hanna calls a book she didn't finish (#187)
      { text: `${STATUS_LABELS[book.status]}${book.status === 'dnf' ? ' dnf' : ''}`, weight: 1, hint: STATUS_LABELS[book.status] },
      { text: book.description ?? '', weight: 0.5, hintFor: (term) => snippet(book.description ?? '', term) },
    ]
    const folded = fields.map((f) => fold(f.text))
    let score = 0
    let hint: string | undefined
    const ok = terms.every((term) => {
      let best = -1
      folded.forEach((text, i) => {
        if (!text.includes(term)) return
        // a match at the start of a word counts a little more
        const w = fields[i].weight + (new RegExp(`(^|\\s)${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(text) ? 0.5 : 0)
        if (best === -1 || w > fields[best].weight) best = i
        score += w
      })
      if (best === -1) return false
      if (fields[best].weight < 3 && !hint) hint = fields[best].hintFor?.(term) ?? fields[best].hint
      return true
    })
    if (ok) hits.push({ book, hint, score })
  }

  return hits.sort((a, b) => b.score - a.score || a.book.title.localeCompare(b.book.title))
}

/** A few words of `text` around the first place `term` is found: "…a dragon rider who…". */
export function snippet(text: string, term: string, around = 32) {
  const at = fold(text).indexOf(term)
  if (at < 0) return ''
  let start = Math.max(0, at - around)
  let end = Math.min(text.length, at + term.length + around)
  // whole words only
  if (start > 0) start = text.indexOf(' ', start) + 1 || start
  if (end < text.length) end = text.lastIndexOf(' ', end) > at ? text.lastIndexOf(' ', end) : end
  return `${start > 0 ? '…' : ''}${text.slice(start, end).replace(/\s+/g, ' ').trim()}${end < text.length ? '…' : ''}`
}
