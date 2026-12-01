import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { recolourPatches, recolourPlan, undoPatches, withCovers } from './recolour'

const book = (id: string, over: Partial<Book> = {}): Book => ({ id, title: `Book ${id}`, authors: [], color: '#111111', status: 'want', addedAt: 0, ...over })

describe('redo colours from covers (BOOKS A, D-0027)', () => {
  const books = [
    book('a', { coverUrl: '/a' }),
    book('b', { coverUrl: '/b', color: '#222222', accent: '#333333' }),
    book('c'), // no cover: nothing to take colours from
    book('d', { coverUrl: '/d' }), // cover couldn't be read
  ]
  const analyses = new Map([
    ['a', { color: '#aaaaaa', main: '#a00000', accent: '#00a000' }],
    ['b', { color: '#999999', main: '#222222', accent: '#333333' }], // already its colours
    ['c', { color: '#cccccc', main: '#c00000' }],
    ['d', null],
  ])

  it('only books with a cover, whose cover was read, and whose colours would change', () => {
    expect(withCovers(books).map((b) => b.id)).toEqual(['a', 'b', 'd'])
    const plan = recolourPlan(books, analyses)
    expect(plan).toEqual([{ id: 'a', title: 'Book a', before: { color: '#111111' }, after: { color: '#a00000', accent: '#00a000' } }])
  })

  it('gives the main colour and the second colour, leaving out books she keeps', () => {
    const plan = recolourPlan([...books, book('e', { coverUrl: '/e' })], new Map([...analyses, ['e', { color: '#eeeeee', main: '#e00000' }]]))
    expect(recolourPatches(plan)).toEqual([
      ['a', { color: '#a00000', accent: '#00a000' }],
      ['e', { color: '#e00000', accent: undefined }],
    ])
    expect(recolourPatches(plan, new Set(['a']))).toEqual([['e', { color: '#e00000', accent: undefined }]])
  })

  it('undo puts every book back exactly, clearing a band it did not have', () => {
    const plan = recolourPlan(books, analyses)
    expect(undoPatches(plan)).toEqual([['a', { color: '#111111', accent: undefined }]])
    const withBand = recolourPlan([book('x', { coverUrl: '/x', color: '#123456', accent: '#654321' })], new Map([['x', { color: '#000000', main: '#abcdef' }]]))
    expect(undoPatches(withBand)).toEqual([['x', { color: '#123456', accent: '#654321' }]])
  })

  it('a colour that differs only in upper or lower case is no change', () => {
    expect(recolourPlan([book('u', { coverUrl: '/u', color: '#ABCDEF' })], new Map([['u', { color: '#000000', main: '#abcdef' }]]))).toEqual([])
  })
})

describe('Redo colours never earns the Rainbow badge by itself (BOOKS A)', () => {
  it('a finished book keeps counting its old colour; an unread one counts its colour when she finishes it', async () => {
    const { badges } = await import('./badges')
    const colours = ['#e5484d', '#f2843a', '#f5c842', '#4fb365', '#3d8fe0', '#5b5bd6', '#a35bd0']
    // seven finished books, all with a dull brown spine: no rainbow
    const shelf = colours.map((_, i) => book(`r${i}`, { coverUrl: `/r${i}`, color: '#5a4632', status: 'read', finished: [`2026-0${i + 1}-01`] }))
    const rainbow = (list: Book[]) => badges(list, '2026-11-20').find((b) => b.id === 'rainbow')!.earned
    expect(rainbow(shelf)).toBe(false)
    const plan = recolourPlan(shelf, new Map(colours.map((c, i) => [`r${i}`, { color: c, main: c }])))
    const patches = new Map(recolourPatches(plan))
    expect(patches.get('r0')).toEqual({ color: '#e5484d', accent: undefined, badgeColor: '#5a4632' })
    const after = shelf.map((b) => ({ ...b, ...patches.get(b.id) }))
    expect(rainbow(after)).toBe(false)
    // undo clears it again
    const undone = new Map(undoPatches(plan))
    expect(undone.get('r0')).toEqual({ color: '#5a4632', accent: undefined, badgeColor: undefined })
    // an unread book gets no badge colour: finished later, it counts its new colour
    const unread = recolourPlan([book('u', { coverUrl: '/u' })], new Map([['u', { color: '#e5484d', main: '#e5484d' }]]))
    expect(recolourPatches(unread)[0][1].badgeColor).toBeUndefined()
  })
})
