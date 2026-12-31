import type { Book } from './library'

/**
 * 🍬 The Sweet shop's dev previews (T-0265, dev server only): made-up books, lent from the address,
 * never the real shelf and never saved.
 *
 * - `sweets`: this year full of jars (every size, a sleep read, an audiobook, a book without a
 *   cover colour), and a few jars in the two years before.
 * - `sweets-empty`: nothing finished this year yet (the empty shop and its sign), jars before.
 * - `sweets-many`: a hundred books this year, with very dark, very pale, grey and bright covers (T-0279).
 */
export const SWEET_PREVIEWS = ['sweets', 'sweets-empty', 'sweets-many'] as const
export type SweetPreview = (typeof SWEET_PREVIEWS)[number]
export const isSweetPreview = (x: unknown): x is SweetPreview => typeof x === 'string' && (SWEET_PREVIEWS as readonly string[]).includes(x)

const COVERS = ['#b5838d', '#4f7cac', '#6a994e', '#e09f3e', '#7b2cbf', '#2a9d8f', '#d1495b', '#8d6e63']

let n = 0
const book = (title: string, author: string, day: string, extra: Partial<Book> = {}): Book => {
  n++
  return {
    id: `demo-sweets-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    title,
    authors: [author],
    color: COVERS[n % COVERS.length],
    status: 'read',
    addedAt: 1,
    editedAt: 1,
    finished: [day],
    ...extra,
  }
}

function thisYear(y: number): Book[] {
  return [
    book('Small Things Like These', 'Claire Keegan', `${y}-01-09`, { pages: 116, rating: 4.5 }),
    book('The Night Circus', 'Erin Morgenstern', `${y}-02-03`, { pages: 387, rating: 5 }),
    book('Goodnight Moon Tales', 'A. Sleepy', `${y}-02-21`, { pages: 140, sleepRead: true }),
    book('Project Hail Mary', 'Andy Weir', `${y}-03-12`, { minutes: 970, formats: ['audiobook'], rating: 4 }),
    book('Middlemarch', 'George Eliot', `${y}-04-30`, { pages: 880, rating: 3.5 }),
    book('A Book Without a Colour', 'N. Cover', `${y}-05-18`, { pages: 240, color: '' }),
    book('Circe', 'Madeline Miller', `${y}-06-02`, { pages: 393, rating: 4.5 }),
    book('The Hobbit', 'J.R.R. Tolkien', `${y}-07-14`, { pages: 310, rating: 4 }),
    book('Starry Bedtime Stories', 'A. Sleepy', `${y}-08-08`, { sleepRead: true }),
    book('Piranesi', 'Susanna Clarke', `${y}-09-01`, { pages: 272, rating: 5 }),
    book('The Secret History', 'Donna Tartt', `${y}-10-10`, { pages: 559 }),
    book('Anxious People', 'Fredrik Backman', `${y}-11-05`, { minutes: 560, formats: ['storytel'], rating: 4 }),
  ]
}

function before(y: number): Book[] {
  return [
    book('Klara and the Sun', 'Kazuo Ishiguro', `${y - 1}-03-03`, { pages: 307, rating: 4 }),
    book('Little Women', 'Louisa May Alcott', `${y - 1}-06-20`, { pages: 449, rating: 4.5 }),
    book('Sleepy Seas', 'A. Sleepy', `${y - 1}-09-09`, { pages: 90, sleepRead: true }),
    book('The Midnight Library', 'Matt Haig', `${y - 2}-11-11`, { pages: 288, rating: 3.5 }),
  ]
}

const HARD = ['#050505', '#ffffff', '#808080', '#0a0a2a', '#fff7d6', '#ff0000', '#ffee00', '#00c853', '#1a120b', '#c0c0c0', '#f5e4dc', '#ff4fa3', '#003b2f']
function many(y: number): Book[] {
  return Array.from({ length: 100 }, (_, i) => {
    const day = new Date(Date.UTC(y, 0, 2 + i * 3)).toISOString().slice(0, 10)
    return book(`Made-up Book ${i + 1}`, 'N. Obody', day, { pages: [120, 260, 410, 640, 330][(i * 7) % 5], ...(i % 2 ? {} : { color: HARD[(i / 2) % HARD.length] }), ...(i % 9 === 4 ? { sleepRead: true } : {}) })
  })
}

export function sweetDemoBooks(p: SweetPreview, year: number): Book[] {
  n = 0
  return [...(p === 'sweets' ? thisYear(year) : p === 'sweets-many' ? many(year) : []), ...before(year)]
}
