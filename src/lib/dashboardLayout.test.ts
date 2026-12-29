import { describe, expect, it } from 'vitest'
import {
  BLOCKS,
  DEFAULT_LAYOUT,
  FUN_BLOCKS,
  LAYOUT_VERSION,
  OFF_DASHBOARD,
  SECTION_IDS,
  cleanLayout,
  hideBlock,
  moveBlock,
  placeOf,
  resetLayout,
  showBlock,
  singleColumn,
  toggleFavourite,
  toggleFold,
} from './dashboardLayout'
import type { BlockId, DashboardLayout } from './dashboardLayout'

const everyBlock = (l: DashboardLayout) => [...SECTION_IDS.flatMap((s) => l.sections[s].flat()), ...l.hidden]

describe('dashboard layout with sections', () => {
  it('starts from the default, with every block once', () => {
    expect(cleanLayout(null)).toEqual(DEFAULT_LAYOUT)
    const all = everyBlock(DEFAULT_LAYOUT)
    expect(new Set(all).size).toBe(all.length)
    // every block that is still on the dashboard (T-0121)
    expect([...all].sort()).toEqual((Object.keys(BLOCKS) as BlockId[]).filter((id) => !OFF_DASHBOARD.includes(id)).sort())
  })

  it('moves a layout from before the sections into them, keeping her order and side', () => {
    const old = cleanLayout({
      columns: [
        ['goal', 'count', 'streak', 'monthly', 'fact', 'reading'],
        ['records', 'spice', 'top', 'alphabetAuthors', 'bingo'],
      ],
      hidden: ['lent'],
    })
    // merged blocks (streak, monthly, spice, alphabetAuthors) are gone, and so is everything that
    // moved off the dashboard (T-0121): My year and ratings live on their own pages now
    const all = everyBlock(old)
    for (const id of ['streak', 'myyear', 'top']) expect(all).not.toContain(id)
    // bingo is back as a small fun extra (T-0275), in its own place and not where it stood then
    expect(placeOf(old, 'bingo')?.section).toBe('fun')
    // what stays was all in Today; Reading today and Waiting for you come first (T-0124); the
    // fact, a fun extra, moves on into Fun & extras, on her side (T-0272)
    const today = old.sections.today[0]
    expect(old.sections.fun[0]).toContain('fact')
    expect(today[0]).toBe('readingtoday')
    expect(old.sections.today.flat()).toContain('waiting')
    expect(old.hidden).toEqual(['lent'])
    expect(new Set(all).size).toBe(all.length)
    expect(all.length).toBe(Object.keys(BLOCKS).length - OFF_DASHBOARD.length)
  })

  it('moves a block within its section and to another section', () => {
    const l = moveBlock(DEFAULT_LAYOUT, 'fact', 'today', 0, 0)
    expect(l.sections.today[0][0]).toBe('fact')
    expect(l.sections.today[1]).not.toContain('fact')
    expect(placeOf(l, 'fact')).toEqual({ section: 'today', column: 0, index: 0 })
    const there = moveBlock(DEFAULT_LAYOUT, 'fact', 'fun', 0, 0)
    expect(placeOf(there, 'fact')).toEqual({ section: 'fun', column: 0, index: 0 })
  })

  it('hides a block and brings it back in its own section', () => {
    const moved = moveBlock(DEFAULT_LAYOUT, 'fact', 'today', 1, 0)
    const hidden = hideBlock(moved, 'fact')
    expect(placeOf(hidden, 'fact')).toBeNull()
    expect(hidden.hidden).toEqual(['fact'])
    // the fact's own section is Fun & extras (T-0272); a daily block's is Today
    const back = showBlock(hidden, 'fact')
    expect(placeOf(back, 'fact')?.section).toBe('fun')
    // showing a block opens its section
    expect(back.folded).toEqual([])
    expect(placeOf(showBlock(hideBlock(DEFAULT_LAYOUT, 'night'), 'night'), 'night')?.section).toBe('today')
  })

  it('folds sections, remembered with the layout', () => {
    // Fun & extras starts folded (T-0272); opened, it stays open when loaded again
    expect(DEFAULT_LAYOUT.folded).toEqual(['fun'])
    const l = toggleFold(DEFAULT_LAYOUT, 'fun')
    expect(l.folded).toEqual([])
    expect(cleanLayout(JSON.parse(JSON.stringify(l))).folded).toEqual([])
    expect(toggleFold(l, 'fun').folded).toEqual(['fun'])
  })

  it('takes turns between the columns on a narrow screen', () => {
    expect(singleColumn([['myyear', 'reading'], ['pace', 'next', 'calendar']])).toEqual([
      'myyear',
      'pace',
      'reading',
      'next',
      'calendar',
    ])
  })
})

describe('favourites on top', async () => {
  const { favouriteColumns, toggleFavourite } = await import('./dashboardLayout')

  it('stars blocks in order, in two columns, and takes the star off again', () => {
    let l = toggleFavourite(DEFAULT_LAYOUT, 'lent')
    l = toggleFavourite(l, 'again')
    l = toggleFavourite(l, 'fact')
    expect(l.favourites).toEqual(['lent', 'again', 'fact'])
    expect(favouriteColumns(l)).toEqual([['lent', 'fact'], ['again']])
    // still in their own sections too
    expect(placeOf(l, 'lent')?.section).toBe('fun')
    expect(toggleFavourite(l, 'again').favourites).toEqual(['lent', 'fact'])
  })

  it('drops a hidden block from the favourites, and keeps favourites when saved', () => {
    const l = hideBlock(toggleFavourite(DEFAULT_LAYOUT, 'fact'), 'fact')
    expect(l.favourites).toEqual([])
    const saved = cleanLayout(JSON.parse(JSON.stringify(toggleFold(toggleFavourite(DEFAULT_LAYOUT, 'lent'), 'favourites'))))
    expect(saved.favourites).toEqual(['lent'])
    expect(saved.folded).toEqual(['fun', 'favourites'])
    expect(cleanLayout({ ...saved, favourites: ['lent', 'nonsense', 'lent'] }).favourites).toEqual(['lent'])
    // a star on a block that moved off the dashboard is dropped (T-0121)
    expect(cleanLayout({ ...saved, favourites: ['wrapped', 'lent'] }).favourites).toEqual(['lent'])
  })

  it('Reset puts the default layout back but leaves the favourites alone (#182)', () => {
    let l = toggleFavourite(toggleFavourite(DEFAULT_LAYOUT, 'lent'), 'calendar')
    l = toggleFold(hideBlock(moveBlock(l, 'pace', 'fun', 1, 0), 'fact'), 'favourites')
    const reset = resetLayout(l)
    expect(reset).toEqual({ ...DEFAULT_LAYOUT, favourites: ['lent', 'calendar'] })
    // a copy: changing it later can't change the default
    reset.sections.today[0].push('fact')
    expect(DEFAULT_LAYOUT.sections.today[0]).not.toContain('fact')
  })
})

describe('moving within Favourites (T-0020, D-0028)', async () => {
  const { favouriteColumns, favouritePlace, moveFavourite, stepFavourite, toggleFavourite } = await import(
    './dashboardLayout'
  )
  // a, b, c, d, e: columns [a, c, e] / [b, d]
  const [a, b, c, d, e] = ['readingtoday', 'challenge', 'onthisday', 'lent', 'fact'] as BlockId[]
  const five: DashboardLayout = { ...structuredClone(DEFAULT_LAYOUT), favourites: [a, b, c, d, e] }

  it('a drop in column c before row r is list place 2r + c of the others, or the end', () => {
    expect(favouriteColumns(five)).toEqual([
      [a, c, e],
      [b, d],
    ])
    const eFirst = moveFavourite(five, e, 0, 0)
    expect(eFirst.favourites).toEqual([e, a, b, c, d])
    expect(favouriteColumns(eFirst)[0][0]).toBe(e)
    const aRight = moveFavourite(five, a, 1, 1)
    expect(aRight.favourites).toEqual([b, c, d, a, e])
    expect(favouriteColumns(aRight)[1][1]).toBe(a)
    expect(moveFavourite(five, a, 1, 2).favourites).toEqual([b, c, d, e, a])
    expect(moveFavourite(five, a, 1, 9).favourites).toEqual([b, c, d, e, a])
    // the block shows where it was dropped whenever the list is long enough
    for (const id of five.favourites)
      for (const column of [0, 1] as const)
        for (let row = 0; row < 3; row++) {
          if (2 * row + column > 4) continue
          const next = moveFavourite(five, id, column, row)
          expect(favouriteColumns(next)[column][row]).toBe(id)
          expect(favouritePlace(next, id)).toEqual({ index: 2 * row + column, column, row })
        }
  })

  it('with one column the place in the column is the place in the list', () => {
    expect(moveFavourite(five, e, 0, 1, 1).favourites).toEqual([a, e, b, c, d])
    expect(favouritePlace(five, d, 1)).toEqual({ index: 3, column: 0, row: 3 })
  })

  it('keys: Up/Down a row with two columns, a place with one; Left/Right to the other column', () => {
    expect(stepFavourite(five, c, 'ArrowUp').favourites).toEqual([c, a, b, d, e])
    expect(stepFavourite(five, c, 'ArrowDown').favourites).toEqual([a, b, d, e, c])
    expect(stepFavourite(five, d, 'ArrowLeft').favourites).toEqual([a, b, d, c, e])
    expect(stepFavourite(five, c, 'ArrowRight').favourites).toEqual([a, b, d, c, e])
    expect(stepFavourite(five, c, 'ArrowUp', 1).favourites).toEqual([a, c, b, d, e])
    expect(stepFavourite(five, c, 'ArrowDown', 1).favourites).toEqual([a, b, d, c, e])
  })

  it('keys at an edge leave the layout as it is', () => {
    expect(stepFavourite(five, a, 'ArrowUp')).toBe(five)
    expect(stepFavourite(five, b, 'ArrowUp')).toBe(five)
    expect(stepFavourite(five, d, 'ArrowDown')).toBe(five)
    expect(stepFavourite(five, e, 'ArrowDown')).toBe(five)
    expect(stepFavourite(five, a, 'ArrowLeft')).toBe(five) // left column already
    expect(stepFavourite(five, b, 'ArrowRight')).toBe(five) // right column already
    expect(stepFavourite(five, e, 'ArrowRight')).toBe(five) // no room on its row
    expect(stepFavourite(five, a, 'ArrowUp', 1)).toBe(five)
    expect(stepFavourite(five, e, 'ArrowDown', 1)).toBe(five)
    expect(stepFavourite(five, c, 'ArrowLeft', 1)).toBe(five)
    expect(stepFavourite(five, c, 'ArrowRight', 1)).toBe(five)
    const one = { ...five, favourites: [a] }
    for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] as const) expect(stepFavourite(one, a, k)).toBe(one)
    // two side by side: Left/Right swaps them, Up/Down do nothing; one column: Up/Down swaps
    const two = { ...five, favourites: [a, b] }
    expect(stepFavourite(two, a, 'ArrowRight').favourites).toEqual([b, a])
    expect(stepFavourite(two, a, 'ArrowDown')).toBe(two)
    expect(stepFavourite(two, a, 'ArrowDown', 1).favourites).toEqual([b, a])
    // not a favourite: nothing
    expect(stepFavourite(five, 'again', 'ArrowUp')).toBe(five)
    expect(moveFavourite(five, 'again', 0, 0)).toBe(five)
  })

  it('a favourites move changes only their order; a section move never changes it', () => {
    const arranged = toggleFold(hideBlock(moveBlock(five, 'again', 'today', 1, 0), 'recent'), 'favourites')
    const moved = [
      moveFavourite(arranged, e, 0, 0),
      moveFavourite(arranged, a, 0, 2, 1),
      stepFavourite(arranged, d, 'ArrowLeft'),
    ]
    for (const next of moved) {
      expect(next.sections).toEqual(arranged.sections)
      expect(next.hidden).toEqual(arranged.hidden)
      expect(next.folded).toEqual(arranged.folded)
      expect([...next.favourites].sort()).toEqual([...arranged.favourites].sort())
      expect(next.favourites).not.toEqual(arranged.favourites)
    }
    expect(moveBlock(five, c, 'fun', 0, 0).favourites).toEqual(five.favourites)
    expect(moveBlock(five, e, 'today', 1, 2).favourites).toEqual(five.favourites)
    // a new star still goes to the end; Reset keeps the order
    const ordered = moveFavourite(five, e, 0, 0)
    expect(toggleFavourite(ordered, 'again').favourites).toEqual([e, a, b, c, d, 'again'])
    expect(resetLayout(ordered).favourites).toEqual([e, a, b, c, d])
  })

  it('cleanLayout keeps the favourites in her order (saved and loaded again)', () => {
    const ordered = moveFavourite(five, a, 1, 1)
    expect(cleanLayout(JSON.parse(JSON.stringify(ordered))).favourites).toEqual([b, c, d, a, e])
  })
})

describe('the Creatures, Garden and Bookshop blocks (T-0029, T-0124)', () => {
  it('are off the dashboard (Today in your world, which held them, left too: T-0141), and a saved layout or star that names them loads without them', () => {
    const today = DEFAULT_LAYOUT.sections.today.flat()
    for (const id of ['creatures', 'garden', 'bookshop'] as const) expect(today).not.toContain(id)
    expect(today).not.toContain('yourworld')
    const before = structuredClone(DEFAULT_LAYOUT)
    before.sections.today[1] = ['creatures', ...before.sections.today[1]]
    before.favourites = ['creatures', 'challenge']
    const loaded = cleanLayout(JSON.parse(JSON.stringify(before)))
    expect(loaded.sections.today.flat()).not.toContain('creatures')
    expect(loaded.favourites).toEqual(['challenge'])
  })
})

describe('the blocks that moved to the Stats page (T-0080, D-0060)', async () => {
  const { MERGED_INTO, favouriteColumns } = await import('./dashboardLayout')
  const MOVED = ['count', 'goal', 'heatmap', 'months', 'flower', 'rhythm', 'breakdown', 'records'] as const

  /** a layout as it was saved before the move: the old default, with her own tweak */
  const savedBefore = (extra: Record<string, unknown> = {}) => ({
    sections: {
      today: [
        ['waiting', 'reading', 'pace', 'lent', 'again'],
        ['challenge', 'creatures', 'garden', 'next', 'newforyou', 'recent'],
      ],
      challenges: [['goal', 'alphabet'], ['bingo']],
      stats: [
        ['count', 'heatmap', 'breakdown', 'flower', 'authors'],
        ['calendar', 'months', 'records', 'rhythm', 'series', 'pile'],
      ],
      fun: [
        ['badges', 'tropes', 'fact', 'wrapped'],
        ['covers', 'world', 'top', 'onthisday'],
      ],
    },
    hidden: [],
    folded: [],
    favourites: [],
    ...extra,
  })

  it('every moved block has somewhere to go, and none of them is a block any more', () => {
    for (const id of MOVED) {
      expect(MERGED_INTO[id]).toBe('myyear')
      expect(Object.keys(BLOCKS)).not.toContain(id)
    }
    expect(BLOCKS.myyear).toBe('My year')
  })

  it('a layout saved before either move loads with only the blocks still on the dashboard (T-0121)', () => {
    const l = cleanLayout(savedBefore({ favourites: ['heatmap', 'records', 'lent', 'flower'] }))
    const all = everyBlock(l)
    expect(new Set(all).size).toBe(all.length)
    expect([...all].sort()).toEqual((Object.keys(BLOCKS) as BlockId[]).filter((id) => !OFF_DASHBOARD.includes(id)).sort())
    // stars on blocks that now live on the Stats page are dropped, the rest kept
    expect(l.favourites).toEqual(['lent'])
    expect(favouriteColumns(l)).toEqual([['lent'], []])
  })

  it('a block she really hid stays hidden', () => {
    const before = savedBefore()
    for (const s of SECTION_IDS) before.sections[s] = before.sections[s].map((col) => col.filter((id) => id !== 'lent')) as never
    const l = cleanLayout({ ...before, hidden: ['heatmap', 'lent'] })
    expect(l.hidden).toEqual(['lent'])
  })
})

describe('the Wishlist block is gone (D-0074 §6)', () => {
  it('is no longer a block at all', () => {
    expect(Object.hasOwn(BLOCKS, 'wishlist')).toBe(false)
    expect(SECTION_IDS.flatMap((s) => DEFAULT_LAYOUT.sections[s].flat())).not.toContain('wishlist')
  })

  it('leaves a layout that still names it working, with everything else of hers kept', () => {
    const saved = structuredClone(DEFAULT_LAYOUT) as unknown as { sections: Record<string, string[][]>; hidden: string[]; favourites: string[] }
    saved.sections.today[1] = ['onthisday', 'wishlist', 'challenge']
    // hidden means out of its section too, as hideBlock leaves it (T-0080)
    saved.sections.fun = saved.sections.fun.map((col) => col.filter((id) => id !== 'fact' && id !== 'onthisday'))
    saved.hidden = ['fact', 'wishlist']
    saved.favourites = ['wishlist', 'lent']
    const loaded = cleanLayout(JSON.parse(JSON.stringify(saved)))
    const all = SECTION_IDS.flatMap((s) => loaded.sections[s].flat())
    expect(all).not.toContain('wishlist')
    expect(loaded.hidden).not.toContain('wishlist')
    expect(loaded.favourites).toEqual(['lent'])
    expect(loaded.hidden).toContain('fact')
    // both still on the dashboard, once each (Today's columns changed in T-0124)
    expect(all.filter((id) => ['onthisday', 'challenge'].includes(id)).sort()).toEqual(['challenge', 'onthisday'])
  })
})

describe('a layout saved before the dashboard was about today (T-0121)', () => {
  it('moves what is left in the other sections into Today, same column, and the fun extras on into Fun & extras (T-0272)', () => {
    const saved = {
      sections: {
        today: [['waiting', 'lent'], ['challenge']],
        challenges: [[], []],
        stats: [['myyear'], ['onthisday', 'pile']],
        fun: [['fact', 'badges'], []],
      },
      hidden: [],
      folded: ['stats', 'fun', 'today'],
      favourites: [],
    }
    const l = cleanLayout(JSON.parse(JSON.stringify(saved)))
    expect(SECTION_IDS).toEqual(['today', 'fun'])
    const [left, right] = l.sections.today
    expect(left[0]).toBe('readingtoday')
    expect(left).toContain('waiting')
    expect(right.indexOf('pile')).toBeGreaterThan(right.indexOf('challenge'))
    const [funLeft, funRight] = l.sections.fun
    expect(funLeft.indexOf('fact')).toBeGreaterThan(funLeft.indexOf('lent'))
    expect(funRight[0]).toBe('onthisday')
    // the old sections' folds are dropped; Fun & extras starts folded
    expect(l.folded).toEqual(['fun'])
  })
})

describe('a calmer dashboard (T-0141, D-0109)', () => {
  const GONE = ['recent', 'pick', 'yourworld'] as const

  it('DEFAULT_LAYOUT holds none of Added today, Pick of the day and Today in your world', () => {
    const all = [...SECTION_IDS.flatMap((s) => DEFAULT_LAYOUT.sections[s].flat()), ...DEFAULT_LAYOUT.hidden, ...DEFAULT_LAYOUT.favourites]
    for (const id of GONE) {
      expect(all).not.toContain(id)
      expect(OFF_DASHBOARD).toContain(id)
    }
  })

  it('a saved layout with recent, pick and yourworld in its sections, hidden and favourites loads without them, every other block where it was', () => {
    const saved = {
      sections: {
        today: [
          ['readingtoday', 'recent', 'challenge', 'pick', 'onthisday'],
          ['waiting', 'yourworld', 'fact'],
        ],
        challenges: [[], []],
        stats: [[], []],
        fun: [[], []],
      },
      hidden: ['lent', 'recent'],
      folded: [],
      favourites: ['pick', 'fact', 'yourworld', 'challenge'],
    }
    const loaded = cleanLayout(JSON.parse(JSON.stringify(saved)))
    const everywhere = [...everyBlock(loaded), ...loaded.favourites]
    for (const id of GONE) expect(everywhere).not.toContain(id)
    // Your week (T-0137) joins an old layout straight after Reading today, after Up next (1 Dec 2026)
    // Podcasts (5 Dec 2026) joins after Up next, Night (6 Dec 2026) after the treehouse; then
    // the fun extras are lifted out into Fun & extras, each in its column and order (T-0272)
    expect(loaded.sections.today).toEqual([
      ['readingtoday', 'todaysgames', 'upnext', 'night', 'yourweek', 'challenge'],
      // the Advent calendar (T-0146) joins a saved layout after Waiting for you
      // …and the celebration days card too, and the pile block (back on 2 December 2026)
      ['waiting', 'monthgoal', 'pile'],
    ])
    expect(loaded.sections.fun).toEqual([
      // bingo and A–Z joined on 28 December 2026 (T-0275)
      ['podcasts', 'treehouse', 'onthisday', 'bingo'],
      ['village', 'celebration', 'advent', 'fact', 'alphabet'],
    ])
    expect(loaded.hidden).toEqual(['lent'])
    expect(loaded.favourites).toEqual(['fact', 'challenge'])
  })
})

describe('daily blocks first, the fun extras in one folded section (T-0272)', () => {
  /** the default Today before T-0272: every block in Today */
  const OLD_DEFAULT = [
    ['readingtoday', 'todaysgames', 'upnext', 'podcasts', 'treehouse', 'night', 'yourweek', 'challenge', 'onthisday'],
    ['waiting', 'monthgoal', 'pile', 'village', 'celebration', 'advent', 'fact', 'lent'],
  ]
  const old = (today: string[][], extra: Record<string, unknown> = {}) =>
    JSON.parse(
      JSON.stringify({
        sections: { today, challenges: [[], []], stats: [[], []], fun: [[], []] },
        hidden: [],
        folded: [],
        favourites: [],
        ...extra,
      }),
    )
  const reload = (l: DashboardLayout) => cleanLayout(JSON.parse(JSON.stringify(l)))

  it('two sections; on a phone the daily blocks and the fun extras run in her order', () => {
    expect(SECTION_IDS).toEqual(['today', 'fun'])
    expect(singleColumn(DEFAULT_LAYOUT.sections.today)).toEqual([
      'readingtoday', 'upnext', 'monthgoal', 'waiting', 'yourweek', 'todaysgames', 'pile', 'challenge', 'night',
    ])
    expect(singleColumn(DEFAULT_LAYOUT.sections.fun)).toEqual([
      'village', 'podcasts', 'treehouse', 'celebration', 'advent', 'fact', 'onthisday', 'lent', 'bingo', 'alphabet',
    ])
    expect([...DEFAULT_LAYOUT.sections.fun.flat()].sort()).toEqual([...FUN_BLOCKS].sort())
  })

  it('an untouched old layout becomes the new default, folded', () => {
    const l = cleanLayout(old(OLD_DEFAULT))
    expect(l).toEqual(DEFAULT_LAYOUT)
    // also one saved before Village, Night and Podcasts existed
    const older = OLD_DEFAULT.map((col) => col.filter((id) => !['village', 'night', 'podcasts'].includes(id)))
    expect(cleanLayout(old(older)).sections).toEqual(DEFAULT_LAYOUT.sections)
  })

  it('an arranged old layout keeps her order, the fun blocks lifted out in their column; favourites and hidden unchanged', () => {
    const hers = [
      ['fact', 'readingtoday', 'village', 'upnext', 'night', 'yourweek', 'challenge', 'onthisday', 'todaysgames'],
      ['lent', 'waiting', 'pile', 'treehouse', 'monthgoal', 'celebration', 'advent', 'podcasts'],
    ]
    const l = cleanLayout(old(hers, { favourites: ['lent', 'night'], hidden: [], folded: ['favourites', 'stats', 'today'] }))
    expect(l.sections.today).toEqual([
      ['readingtoday', 'upnext', 'night', 'yourweek', 'challenge', 'todaysgames'],
      ['waiting', 'pile', 'monthgoal'],
    ])
    expect(l.sections.fun).toEqual([
      ['fact', 'village', 'onthisday', 'bingo'],
      ['lent', 'alphabet', 'treehouse', 'celebration', 'advent', 'podcasts'],
    ])
    expect(l.favourites).toEqual(['lent', 'night'])
    expect(l.folded).toEqual(['favourites', 'fun'])
    expect(l.v).toBe(LAYOUT_VERSION)
  })

  it('bingo and A–Z join a layout she arranged since T-0272, and nothing else moves (T-0275)', () => {
    const without = (l: DashboardLayout) => ({ ...l, sections: { today: l.sections.today, fun: l.sections.fun.map((c) => c.filter((id) => id !== 'bingo' && id !== 'alphabet')) } })
    const hers = without({ ...hideBlock(moveBlock(DEFAULT_LAYOUT, 'fact', 'today', 0, 1), 'advent'), folded: [], favourites: ['night'] })
    const l = cleanLayout(JSON.parse(JSON.stringify(hers)))
    expect(without(l)).toEqual(hers)
    expect(l.sections.fun.flat()).toEqual(expect.arrayContaining(['bingo', 'alphabet']))
    // hers to hide, star and move from then on
    const starred = toggleFavourite(hideBlock(l, 'bingo'), 'alphabet')
    expect(reload(starred)).toEqual(starred)
  })

  it('an old place, star or hiding of bingo from before T-0121 does not make a dashboard arranged', () => {
    const raw = old(OLD_DEFAULT, { hidden: ['alphabet'], favourites: ['bingo'] })
    raw.sections.challenges = [['bingo'], []]
    expect(cleanLayout(raw)).toEqual(DEFAULT_LAYOUT)
  })

  it('a hidden block stays hidden through the mapping, a hidden fun block too', () => {
    const hers = OLD_DEFAULT.map((col) => col.filter((id) => id !== 'advent' && id !== 'night'))
    const l = cleanLayout(old(hers, { hidden: ['advent', 'night'], favourites: ['fact'] }))
    expect(l.hidden).toEqual(['advent', 'night'])
    expect(everyBlock(l).filter((id) => id === 'advent' || id === 'night')).toEqual(['advent', 'night'])
    expect(l.favourites).toEqual(['fact'])
    expect(reload(l).hidden).toEqual(['advent', 'night'])
  })

  it('the mapping happens once: opened stays open, and a fun block moved into Today stays there', () => {
    const mapped = cleanLayout(old(OLD_DEFAULT))
    const opened = toggleFold(mapped, 'fun')
    expect(reload(opened).folded).toEqual([])
    const moved = moveBlock(opened, 'fact', 'today', 0, 1)
    const again = reload(reload(moved))
    expect(placeOf(again, 'fact')).toEqual({ section: 'today', column: 0, index: 1 })
    expect(again.sections.fun.flat()).not.toContain('fact')
    // and a daily block moved into Fun & extras stays there
    expect(placeOf(reload(moveBlock(mapped, 'night', 'fun', 1, 0)), 'night')).toEqual({ section: 'fun', column: 1, index: 0 })
  })

  it('Reset: the default order, Fun & extras folded, nothing hidden, favourites kept', () => {
    const l = hideBlock(toggleFold(toggleFavourite(moveBlock(DEFAULT_LAYOUT, 'fact', 'today', 0, 0), 'night'), 'fun'), 'lent')
    expect(resetLayout(l)).toEqual({ ...DEFAULT_LAYOUT, favourites: ['night'] })
  })
})
