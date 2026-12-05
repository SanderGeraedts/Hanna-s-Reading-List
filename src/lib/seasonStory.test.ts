import { describe, expect, it } from 'vitest'
import type { Book } from './library'
import { SEASON_STORY_SEEN, seasonFavourite, seasonHolidays, seasonSkyCardShows, seasonStory, seasonStoryDue, seasonStoryLine } from './seasonStory'
import { isSeasonFirstDay, previousSeasonSpan, seasonSpan, seasonSpanLabel, seasonSpanOf } from './garden/seasons'
import { constellationsOf } from './stars/constellations'

/** The season story (Hanna, 5 December 2026: SEASON STARTS AND ENDS). */

const book = (b: Partial<Book> & { id: string }): Book =>
  ({
    title: b.id,
    authors: [],
    status: 'read',
    color: '#000',
    addedAt: 0,
    readCount: 1,
    ...b,
  }) as Book

describe('season spans: spring 1 March, summer 1 June, autumn 1 September, winter 1 December', () => {
  it('gives each day its season from the 1st to the day before the next season', () => {
    expect(seasonSpan('2026-03-01')).toMatchObject({ season: 'spring', from: '2026-03-01', to: '2026-05-31', id: '2026-spring' })
    expect(seasonSpan('2026-05-31')?.season).toBe('spring')
    expect(seasonSpan('2026-06-01')).toMatchObject({ season: 'summer', from: '2026-06-01', to: '2026-08-31' })
    expect(seasonSpan('2026-09-01')).toMatchObject({ season: 'autumn', from: '2026-09-01', to: '2026-11-30' })
    expect(seasonSpan('2026-11-30')?.season).toBe('autumn')
    expect(seasonSpan('2026-12-01')).toMatchObject({ season: 'winter', year: 2026, from: '2026-12-01', to: '2027-02-28', id: '2026-winter' })
  })

  it('puts January and February in the winter that began the December before, 29 February in a leap year', () => {
    expect(seasonSpan('2027-01-15')).toMatchObject({ season: 'winter', year: 2026, id: '2026-winter' })
    expect(seasonSpanOf('winter', 2027).to).toBe('2028-02-29')
    expect(seasonSpan('2028-02-29')?.id).toBe('2027-winter')
    expect(seasonSpan('2027-02-29')).toBeNull()
  })

  it('knows the season just ended', () => {
    expect(previousSeasonSpan('2026-12-05')).toMatchObject({ season: 'autumn', from: '2026-09-01', to: '2026-11-30' })
    expect(previousSeasonSpan('2027-03-01')).toMatchObject({ season: 'winter', from: '2026-12-01', to: '2027-02-28' })
    expect(previousSeasonSpan('2027-06-01')?.season).toBe('spring')
    expect(previousSeasonSpan('2027-09-01')?.season).toBe('summer')
  })

  it('knows the first days and names a winter over New Year by both years', () => {
    for (const d of ['2027-03-01', '2027-06-01', '2027-09-01', '2027-12-01']) expect(isSeasonFirstDay(d), d).toBe(true)
    for (const d of ['2027-01-01', '2027-03-02', '2027-02-28', '2027-12-21']) expect(isSeasonFirstDay(d), d).toBe(false)
    expect(seasonSpanLabel(seasonSpanOf('autumn', 2026))).toBe('Autumn 2026')
    expect(seasonSpanLabel(seasonSpanOf('winter', 2026))).toBe('Winter 2026–27')
  })
})

describe('the season story waits in Waiting for you', () => {
  it('from the new season’s first day through its first month, never before', () => {
    expect(seasonStoryDue('2026-12-01', null)?.id).toBe('2026-autumn')
    expect(seasonStoryDue('2026-12-31', null)?.id).toBe('2026-autumn')
    expect(seasonStoryDue('2027-01-01', null)).toBeNull()
    expect(seasonStoryDue('2026-11-30', null)).toBeNull()
    expect(seasonStoryDue('2027-03-01', null)?.id).toBe('2026-winter')
    expect(seasonStoryDue('2027-06-10', null)?.id).toBe('2027-spring')
  })

  it('until it has been seen on this device', () => {
    expect(seasonStoryDue('2026-12-02', '2026-autumn')).toBeNull()
    // last season's mark doesn't hide this season's story
    expect(seasonStoryDue('2027-03-01', '2026-autumn')?.id).toBe('2026-winter')
    expect(SEASON_STORY_SEEN).toMatch(/^hannas-reading-list:/)
  })

  it('says so in one line', () => {
    expect(seasonStoryLine(seasonSpanOf('autumn', 2026))).toBe('🍂 Your autumn story is ready')
  })
})

describe('the favourite of the season', () => {
  const autumn = seasonSpanOf('autumn', 2026)
  it('is her highest-rated finish of the season', () => {
    const books = [
      book({ id: 'a', rating: 4, finished: ['2026-09-10'] }),
      book({ id: 'b', rating: 5, finished: ['2026-10-10'] }),
      book({ id: 'c', rating: 5, finished: ['2026-08-31'] }), // summer: not this season
    ]
    expect(seasonFavourite(books, autumn.from, autumn.to)?.id).toBe('b')
  })

  it('between equal stars, or none, the one she read most', () => {
    const books = [book({ id: 'once', finished: ['2026-09-10'] }), book({ id: 'twice', finished: ['2026-09-12', '2026-11-01'], readCount: 2 })]
    expect(seasonFavourite(books, autumn.from, autumn.to)?.id).toBe('twice')
  })

  it('without a finish, the book with the most reading days', () => {
    const books = [
      book({ id: 'few', status: 'reading', readCount: 0, readingLog: { '2026-09-01': 0.1 } }),
      book({ id: 'many', status: 'reading', readCount: 0, readingLog: { '2026-09-01': 0.1, '2026-09-02': 0.1, '2026-10-02': 0.1 } }),
    ]
    expect(seasonFavourite(books, autumn.from, autumn.to)?.id).toBe('many')
    expect(seasonFavourite([], autumn.from, autumn.to)).toBeUndefined()
  })
})

describe('the holidays of the season', () => {
  it('winter: Christmas with its Advent doors, carols and December books, and Sinterklaas', () => {
    const winter = seasonSpanOf('winter', 2026)
    const books = [
      book({ id: 'x', finished: ['2026-12-03'], readingLog: { '2026-11-20': 0.2, '2026-12-01': 0.2, '2026-12-02': 0.3, '2026-12-03': 0.5 } }),
      book({ id: 'y', finished: ['2026-12-20'] }),
    ]
    // her shoe was out on the intocht's evening (14 November): the morning after brought a liedje
    const list = seasonHolidays(books, winter, '2027-03-01', {}, { y: 2026, e: 1 })
    expect(list[0].id).toBe('christmas')
    expect(list[0].lines).toEqual(['20 Advent doors opened', '20 carols unlocked', '2 books read in December'])
    const sint = list.find((h) => h.id === 'sinterklaas')!
    expect(sint.lines[0]).toBe('4 reading days · 1 book finished')
    expect(sint.lines.some((l) => /Sinterklaas songs? learned/.test(l))).toBe(true)
    // a celebration she didn't read on isn't named, unless it is one of her main ones
    expect(list.some((h) => h.id === 'valentine')).toBe(false)
  })

  it('autumn: Halloween always, quiet or not; spring Easter and King’s Day; summer the start of summer and the holiday', () => {
    const halloween = seasonHolidays([], seasonSpanOf('autumn', 2026), '2026-12-01')
    expect(halloween.map((h) => h.id)).toEqual(['halloween'])
    expect(halloween[0].lines).toEqual(['A quiet one this time'])
    expect(seasonHolidays([], seasonSpanOf('spring', 2027), '2027-06-01').map((h) => h.id)).toEqual(['easter', 'kings-day'])
    expect(seasonHolidays([], seasonSpanOf('summer', 2027), '2027-09-01').map((h) => h.id)).toEqual(['summer-start', 'summer-holiday'])
  })

  it('names a celebration she read on, and leaves out one she switched off and her birthday', () => {
    const books = [book({ id: 'k', finished: ['2026-10-10'] })]
    const on = seasonHolidays(books, seasonSpanOf('autumn', 2026), '2026-12-01', { birthday: '10-10' })
    expect(on.map((h) => h.id)).toEqual(['halloween', 'kinderboekenweek'])
    const off = seasonHolidays(books, seasonSpanOf('autumn', 2026), '2026-12-01', { off: ['halloween', 'kinderboekenweek'] })
    expect(off).toEqual([])
  })
})

describe('the season story', () => {
  const autumn = seasonSpanOf('autumn', 2026)
  const books = [
    book({ id: 'Piranesi', pages: 272, rating: 5, finished: ['2026-10-02'] }),
    book({ id: 'Circe', pages: 400, rating: 4, finished: ['2026-11-12'] }),
    book({ id: 'Summer', pages: 100, rating: 5, finished: ['2026-08-12'] }),
  ]

  it('opens on the season, counts its books and pages, names the favourite and ends with a welcome', () => {
    const s = seasonStory(books, autumn, '2026-12-01')
    expect(s.label).toBe('Autumn 2026')
    expect(s.next).toBe('winter')
    expect(s.slides.map((x) => x.id)).toEqual(['open', 'books', 'pages', 'favourite', 'holiday', 'welcome'])
    expect(s.slides[1]).toMatchObject({ value: '2', label: 'books finished this autumn' })
    expect(s.slides[2].value).toBe('672')
    expect(s.slides[3].book?.id).toBe('Piranesi')
    const welcome = s.slides.at(-1)!
    expect(welcome.title).toBe('Welcome to winter')
    expect(welcome.names).toEqual(constellationsOf('winter').map((c) => c.name))
  })

  it('adds the star sky, the garden picture, the sheep and darts when there is something to show', () => {
    const sleep = book({ id: 'z', sleepRead: true, status: 'reading', readCount: 0, readingLog: { '2026-10-01': 0.1, '2026-10-02': 0.1 } })
    const s = seasonStory([...books, sleep], autumn, '2026-12-01', {
      sky: { stars: 2, finished: 0, constellations: 5 },
      garden: { line: '2 books · 5 reading days' },
      darts: { rows: [['Legs won', '3']] },
    })
    expect(s.slides.map((x) => x.id)).toEqual(['open', 'books', 'pages', 'favourite', 'sky', 'garden', 'sheep', 'darts', 'holiday', 'welcome'])
    expect(s.slides.find((x) => x.id === 'sky')).toMatchObject({ value: '2 ★', label: '0 of 5 constellations finished' })
    expect(s.slides.find((x) => x.id === 'sheep')?.value).toBe('2 🐑')
  })

  it('leaves out a sky without stars and is kind about a quiet season', () => {
    const s = seasonStory([], autumn, '2026-12-01', { sky: { stars: 0, finished: 0, constellations: 5 }, darts: null, garden: null })
    expect(s.slides.map((x) => x.id)).toEqual(['open', 'books', 'holiday', 'welcome'])
    expect(s.slides[1].label).toBe('A quiet autumn: the next book is waiting')
  })
})

describe('the first of a season shows only the season story (Hanna, 5 December 2026)', () => {
  it('hides "Your <season> sky" on the days the story is there for', () => {
    expect(seasonSkyCardShows('2026-12-01')).toBe(false)
    expect(seasonSkyCardShows('2027-03-01')).toBe(false)
    expect(seasonSkyCardShows('2026-11-30')).toBe(true)
  })
})
