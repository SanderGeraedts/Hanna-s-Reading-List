import { describe, expect, it } from 'vitest'
import type { Book } from '../library'
import { villagerOf } from '../surprise'
import { LEANS } from './catalog'
import { CODES, friendsArrived, unpackPostcard } from './store'
import type { Post } from './store'
import {
  choicesFor,
  fillBoard,
  fittingBooks,
  fitsWish,
  makeWish,
  nameFriend,
  postcardMessage,
  seasonPapers,
  senderOf,
  sendersOf,
  sendParcel,
  swapWish,
  unpackWish,
  villagerCode,
  wishCtx,
  wishOptions,
  wishPhrase,
  wishText,
} from './wishes'

const TODAY = '2026-12-05'
const book = (id: string, more: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: ['A. Author'], color: '#88aacc', status: 'read', addedAt: Date.UTC(2026, 5, 1), finished: ['2026-07-10'], ...more })

const SHELF: Book[] = [
  book('short', { pages: 180, genres: ['Mystery'], rating: 5, spice: 0, formats: ['paperback'] }),
  book('fat', { authors: ['C. Other'], pages: 640, genres: ['Fantasy'], tropes: ['Dragons'], rating: 4, spice: 3, formats: ['audiobook'], finished: ['2026-01-20'] }),
  book('s1', { title: 'Moon (Moon Saga, #1)', authors: ['B. Writer'], pages: 300, spice: 1, finished: ['2026-04-02'] }),
  book('s2', { title: 'Sun (Moon Saga, #2)', authors: ['B. Writer'], pages: 320, finished: ['2026-10-02'], addedAt: Date.UTC(2025, 0, 1) }),
  // not finished: never offered
  book('want', { status: 'want', finished: undefined, genres: ['Romance'], pages: 100 }),
  // a wish on her wishlist: never offered
  book('wish', { wish: true, status: 'want', finished: undefined, genres: ['Horror'] }),
]
const named = (n: number): Post => ({ n: 0, f: Array.from({ length: n }, (_, i) => `F${i}`) })

describe('wishes only when a book fits (Hanna, 5 Dec 2026)', () => {
  const ctx = wishCtx(SHELF, TODAY)
  it('counts only her finished books', () => {
    expect(ctx.finished.map((b) => b.id).sort()).toEqual(['fat', 's1', 's2', 'short'])
  })
  it('each kind is built from her own data and offers only fitting books', () => {
    const ids = (w: Parameters<typeof fittingBooks>[0]) => fittingBooks(w, ctx).map((b) => b.id).sort()
    expect(ids({ kind: 'g', arg: 'Mystery' })).toEqual(['short'])
    expect(ids({ kind: 't', arg: 'dragons' })).toEqual(['fat'])
    expect(ids({ kind: '5' })).toEqual(['short'])
    expect(ids({ kind: '4' })).toEqual(['fat', 'short'])
    expect(ids({ kind: 'n' })).toEqual(['short'])
    expect(ids({ kind: 'l' })).toEqual(['s1'])
    expect(ids({ kind: 'h' })).toEqual(['fat'])
    expect(ids({ kind: 's' })).toEqual(['short'])
    expect(ids({ kind: 'b' })).toEqual(['fat'])
    expect(ids({ kind: 'a' })).toEqual(['fat'])
    expect(ids({ kind: 'p' })).toEqual(['short'])
    expect(ids({ kind: 'w', arg: 'summer' })).toEqual(['short'])
    expect(ids({ kind: 'w', arg: 'winter' })).toEqual(['fat'])
    expect(ids({ kind: 'u' })).toEqual(['s1', 's2'])
    expect(ids({ kind: 'f' })).toEqual(['s1'])
    expect(ids({ kind: 'r' })).toEqual(['s1', 's2'])
    expect(ids({ kind: 'o' })).toEqual(['s2'])
    expect(ids({ kind: 'x' })).toEqual(['fat', 's1', 's2', 'short'])
    expect(ids({ kind: 'g', arg: 'Romance' })).toEqual([])
  })
  it('makes only wishes at least one finished book fits', () => {
    expect(wishOptions('romance', ctx)).toEqual([])
    expect(wishOptions('mystery', ctx)).toEqual([{ kind: 'g', arg: 'Mystery' }])
    expect(wishOptions('fantasy', ctx)).toEqual([{ kind: 'g', arg: 'Fantasy' }])
    expect(wishOptions('ebook', ctx)).toEqual([])
    const senders = sendersOf(named(4), [])
    for (let seed = 1; seed <= 200; seed++) {
      const w = unpackWish(makeWish(seed, senders, ctx)!)!
      expect(ctx.finished.some((b) => fitsWish(b, w, ctx))).toBe(true)
    }
  })
  it('no finished books, no wishes', () => {
    const none = wishCtx([book('x', { status: 'want', finished: undefined })], TODAY)
    expect(makeWish(1, sendersOf(named(4), []), none)).toBeUndefined()
    expect(fillBoard(named(4), sendersOf(named(4), []), none)).toEqual(named(4))
  })
  it('a friend mostly asks for their favourite kind', () => {
    const fox = sendersOf(named(1), [])
    const kinds = Array.from({ length: 100 }, (_, i) => unpackWish(makeWish(i + 1, fox, ctx)!)!)
    const mystery = kinds.filter((w) => w.kind === 'g' && w.arg === 'Mystery').length
    expect(mystery).toBeGreaterThan(55)
    expect(mystery).toBeLessThan(100)
  })
  it('every lean has words', () => {
    for (const lean of LEANS) for (const o of wishOptions(lean, wishCtx(SHELF, TODAY))) expect(wishPhrase(o).length).toBeGreaterThan(3)
  })
})

describe('who wishes', () => {
  it('her named friends and her villagers, each with a code that round-trips', () => {
    const basil = villagerOf('postoffice', 0)
    const ivy = villagerOf('library', 1)
    const s = sendersOf({ n: 3, f: ['Rusty', 'Dot'] }, [basil, ivy])
    expect(s.map((x) => x.name)).toEqual(['Rusty the fox', 'Dot the duck', 'Basil the badger', 'Ivy the owl'])
    expect(senderOf(villagerCode(basil), undefined)?.lean).toBe('author')
    expect(senderOf(villagerCode(ivy), undefined)?.name).toBe('Ivy the owl')
    expect(senderOf(CODES[0], undefined)?.name).toBe('Rusty the fox')
  })
  it('villagers wish by their taste: Hazel short, Milo series, Basil an author she loves', () => {
    expect(senderOf(villagerCode(villagerOf('bakery', 0)), undefined)?.lean).toBe('short')
    expect(senderOf(villagerCode(villagerOf('windmill', 0)), undefined)?.lean).toBe('series')
    expect(senderOf(villagerCode(villagerOf('library', 0)), undefined)?.lean).toBe('pile')
    expect(senderOf(villagerCode(villagerOf('flowershop', 0)), undefined)?.lean).toBe('suits')
    expect(senderOf(villagerCode(villagerOf('lighthouse', 0)), undefined)?.lean).toBe('any')
  })
  it('wish cards speak in the sender’s voice', () => {
    const otter = senderOf(CODES[9], undefined)!
    expect(wishText({ kind: 'a' }, otter)).toBe('Could I have an audiobook for my swims? Splish!')
    expect(wishText({ kind: 'g', arg: 'Mystery' }, senderOf(CODES[0], undefined)!)).toBe('Psst… could you find me a mystery book? I do love a good puzzle.')
  })
})

describe('the board, swapping and posting', () => {
  const ctx = wishCtx(SHELF, TODAY)
  const start = named(4)
  const senders = sendersOf(start, [])
  const board = fillBoard(start, senders, ctx)!

  it('three cards from three different senders', () => {
    expect(board.w).toHaveLength(3)
    expect(new Set(board.w!.map((w) => w[0])).size).toBe(3)
    // filling again changes nothing
    expect(fillBoard(board, senders, ctx)).toBe(board)
  })

  it('a card whose sender is gone is replaced', () => {
    const gone = { ...board, w: [CODES[40] + 'x', ...board.w!.slice(1)] }
    const fixed = fillBoard(gone, senders, ctx)!
    expect(fixed.w).toHaveLength(3)
    expect(fixed.w![0][0]).not.toBe(CODES[40])
  })

  it('swap a wish once a day', () => {
    const swapped = swapWish(board, 1, senders, ctx, TODAY)!
    expect(swapped.s).toBe(TODAY)
    expect(swapped.w![1]).not.toBe(board.w![1])
    expect(swapped.w![0]).toBe(board.w![0])
    expect(swapWish(swapped, 0, senders, ctx, TODAY)).toBe(swapped)
    expect(swapWish(swapped, 0, senders, ctx, '2026-12-06')!.w![0]).not.toBe(swapped.w![0])
  })

  it('posting brings a postcard back and puts a new wish in the card’s place', () => {
    const wish = unpackWish(board.w![0])!
    const fit = fittingBooks(wish, ctx)[0]
    const sent = sendParcel(board, 0, fit, { paper: 2, ribbon: 0, stamp: 3, seal: 1 }, senders, ctx, TODAY)!
    expect(sent.post.n).toBe(1)
    expect(sent.post.c).toHaveLength(1)
    expect(unpackPostcard(sent.post.c![0])).toMatchObject({ who: wish.who, paper: 2, stamp: 3, seal: 1, day: TODAY, book: fit.id.slice(0, 8) })
    expect(sent.post.w).toHaveLength(3)
    expect(sent.post.w![1]).toBe(board.w![1])
    expect(sent.unlock).toBeNull()
    expect(sent.newFriend).toBeNull()
  })

  it('the second parcel unlocks a stamp, the third brings a new friend to name', () => {
    let p: Post = board
    const results = []
    for (let i = 0; i < 3; i++) {
      const w = unpackWish(p.w![0])!
      const r = sendParcel(p, 0, fittingBooks(w, ctx)[0], { paper: 0, ribbon: 0, stamp: 0, seal: 0 }, senders, ctx, TODAY)!
      results.push(r)
      p = r.post
    }
    expect(results[1].unlock).toEqual({ kind: 'stamp', index: 4 })
    expect(results[2].newFriend).toBe(4)
    expect(friendsArrived(p.n)).toBe(5)
    const after = nameFriend(p, '  Pip  ')!
    expect(after.f).toEqual(['F0', 'F1', 'F2', 'F3', 'Pip'])
    // nobody else waits for a name
    expect(nameFriend(after, 'Another')).toBe(after)
  })

  it('a postcard message mixes her book and their day, in their voice', () => {
    const duck = senderOf(CODES[1], { n: 0, f: ['Rusty', 'Dot'] })!
    const texts = new Set(Array.from({ length: 40 }, (_, i) => postcardMessage(`1x${i}`, duck, 'The Night Circus')))
    expect([...texts].some((t) => t.startsWith('Dot loved The Night Circus!'))).toBe(true)
    expect([...texts].every((t) => t.includes('The Night Circus'))).toBe(true)
  })
})

describe('the season’s paper', () => {
  it('always one, with Sinterklaas and Christmas papers in their weeks', () => {
    expect(seasonPapers('2026-07-01')).toEqual([12])
    expect(seasonPapers('2026-04-01')).toEqual([11])
    expect(seasonPapers('2026-10-01')).toEqual([13])
    expect(seasonPapers('2026-02-01')).toEqual([10])
    expect(seasonPapers('2026-12-05')).toEqual([10, 14, 15])
    expect(seasonPapers('2026-12-20')).toEqual([10, 15])
    expect(seasonPapers('2026-11-20')).toContain(14)
  })
  it('what she can wrap with at the start: kraft and 2 papers (plus the season’s), twine, 4 stamps, every wax colour', () => {
    const c = choicesFor(undefined, '2026-07-01')
    expect(c.papers).toEqual([0, 1, 2, 12])
    expect(c.ribbons).toEqual([0])
    expect(c.stamps).toEqual([0, 1, 2, 3])
    expect(c.seals).toHaveLength(6)
  })
})
