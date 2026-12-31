// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Garden, Packet } from '#/lib/walledGarden'
import type { AreaId, Played, Walled } from '#/lib/walledAreas'

/**
 * The walled garden with areas on the server (T-0301, D-0173): the save itself, what an older version does with it, and
 * many random histories of three devices with old and new versions mixed. The server is a stand-in for PocketBase's
 * answers; the cleaning, merging and saving are the app's own. Made-up data only.
 */

interface Row {
  id: string
  books?: unknown
  challenges?: unknown
  games?: Record<string, unknown> | null
}
let row: Row | null = null
let patches: unknown[] = []
/** the field as it was before the last save, for a read that comes too early */
let before: Row | null = null
let early = false
let onPatch: ((body: Partial<Row>) => Partial<Row>) | null = null
/** who is signed in in this browser: what the token says */
let signedIn = 'u1'
class PocketBaseError extends Error {
  constructor(readonly status: number) {
    super(`refused ${status}`)
  }
}
vi.mock('./pocketbase', () => ({
  PocketBaseError,
  tokenUserId: () => signedIn,
  pb: async (_path: string, init: { method?: string; body?: Partial<Row> } = {}) => {
    if (init.method === 'PATCH') {
      patches.push(init.body)
      const body = structuredClone(init.body!)
      before = structuredClone(row)
      row = { ...row!, ...(onPatch ? onPatch(body) : body) }
      return row
    }
    if (early && before) {
      early = false
      return { items: [structuredClone(before)] }
    }
    return { items: row ? [structuredClone(row)] : [] }
  },
}))
const { readWalled, writePredict, writeRoom, writeWalled } = await import('./gamesStore')
const { cleanChallenges } = await import('#/lib/ownChallenges')
const { extrasEntry, extrasOf } = await import('#/lib/extras')
const W = await import('#/lib/walledGarden')
const A = await import('#/lib/walledAreas')

const NOW = Date.UTC(2026, 11, 31, 12)
const listOf = (garden: Garden | undefined) => (garden ? cleanChallenges([extrasEntry({ garden }, 2026)]) : [])
const gardenOf = (list: unknown) => extrasOf(cleanChallenges(list)).garden
const old: Garden = { s: NOW - 100, o: 9, g: 'b1' + '--'.repeat(29), p: ['b1@10,20', 'e2@30,40'] }
const start = () => A.layTogether(undefined, old)
const wg = () => row!.games!.wg as Walled

beforeEach(() => {
  row = { id: 'r1', books: [{ id: 'b1' }], games: {} }
  patches = []
  before = null
  early = false
  onPatch = null
  signedIn = 'u1'
})

describe('saving the garden with areas', () => {
  it('kept: false without the field or without a shelf, and nothing is written', async () => {
    for (const r of [{ id: 'r1' }, null]) {
      row = r
      expect(await readWalled('t', 'u1')).toEqual({ kept: false })
      expect(await writeWalled('t', 'u1', start())).toEqual({ kept: false })
    }
    expect(patches).toHaveLength(0)
  })

  it('writes only `games`, keeps the other games and unknown keys, and the same garden twice writes once', async () => {
    row!.games = { predict: { at: 5 }, nook: { x: 1 }, wg: { later: 'key' } }
    expect(await readWalled('t', 'u1')).toMatchObject({ kept: true })
    const a = await writeWalled('t', 'u1', start())
    expect(a).toEqual({ kept: true, walled: start() })
    expect(row!.games).toEqual({ predict: { at: 5 }, nook: { x: 1 }, wg: { later: 'key', ...start() } })
    expect(patches.every((p) => Object.keys(p as object).join() === 'games')).toBe(true)
    await writeWalled('t', 'u1', start())
    expect(patches).toHaveLength(1)
    expect(await readWalled('t', 'u1')).toEqual(a)
  })

  it('reads it back: put away by another save that began earlier, it is written again, and the other’s things stay', async () => {
    const other = A.moveThing(start(), '01e2', 'w', 77, 78, NOW) as Walled
    onPatch = () => {
      // the other device's save, started before ours, lands right after it
      onPatch = null
      return { games: { nook: 'new', wg: other } }
    }
    const mine = A.moveThing(start(), '00b1', 'w', 55, 56, NOW) as Walled
    const a = await writeWalled('t', 'u1', mine)
    expect(patches).toHaveLength(2)
    expect('kept' in a && a.kept && a.walled).toEqual(A.mergeWalled(mine, other))
    expect(wg()).toEqual(A.mergeWalled(mine, other))
    expect(row!.games!.nook).toBe('new')
  })

  it('a server that drops the new key: the answer is that it isn’t kept', async () => {
    onPatch = ({ games }) => ({ games: Object.fromEntries(Object.entries(games!).filter(([k]) => k !== 'wg')) })
    expect(await writeWalled('t', 'u1', start())).toEqual({ kept: false })
    expect(patches.length).toBeLessThanOrEqual(2)
  })
})

describe('refused, or of someone else', () => {
  it.each([400, 403, 413, 500])('an error %i for a save: it isn’t kept, so the game goes on as before', async (status) => {
    onPatch = () => {
      throw new PocketBaseError(status)
    }
    expect(await writeWalled('t', 'u1', start())).toEqual({ kept: false })
    expect(row!.games).toEqual({})
  })

  it.each([401, 429])('an error %i passes: no answer about the garden', async (status) => {
    onPatch = () => {
      throw new PocketBaseError(status)
    }
    await expect(writeWalled('t', 'u1', start())).rejects.toThrow()
  })

  it('someone else is signed in by now: nothing is read and nothing written', async () => {
    row!.games = { wg: start() }
    signedIn = 'u2'
    expect(await readWalled('t', 'u1', true)).toEqual({ other: true })
    expect(await writeWalled('t', 'u1', A.moveThing(start(), '00b1', 'w', 1, 1, NOW) as Walled)).toEqual({ other: true })
    expect(patches).toHaveLength(0)
    expect(wg()).toEqual(start())
  })

  it('the first time it comes with the same account’s old garden, and otherwise without', async () => {
    row!.challenges = listOf(old)
    expect(await readWalled('t', 'u1', true)).toEqual({ kept: true, walled: null, garden: old })
    expect(await readWalled('t', 'u1')).toEqual({ kept: true, walled: null })
    row!.challenges = null
    expect(await readWalled('t', 'u1', true)).toEqual({ kept: true, walled: null })
  })
})

describe('an older version of the app', () => {
  it('leaves `wg` alone when it saves its own games, and never sees it in the extras', async () => {
    row!.games = { wg: { any: 'thing' } }
    await writeRoom('t', { nook: { at: 5, y: { '2027': '0|0-----------' } } } as never)
    await writePredict('t', { at: 9 } as never)
    expect(row!.games).toMatchObject({ wg: { any: 'thing' } })
    expect(Object.keys(row!.games!).sort()).toEqual(['nook', 'predict', 'wg'])
  })

  it('would drop areas inside the old key: the reason nothing new is ever written there', () => {
    const g = { ...old, areas: { o: ['b1@1,1'] }, p: [...old.p, 'b2@o12,40'] } as Garden
    expect(gardenOf([extrasEntry({ garden: g }, 2026)])).toEqual(old)
  })
})

/* ---- random histories ------------------------------------------------------------------------ */

const randomOf = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const earned: Packet[] = W.packetsEarned(Array.from({ length: 200 }, (_, i) => new Date(Date.UTC(2026, 11, 5 + i)).toISOString().slice(0, 10)), [])
const stamps = (w: Walled) => Object.entries(w.t).filter(([, r]) => r[0] !== 'o' || r[8] === '.')

interface Rules {
  lay: typeof A.layTogether
  write: (w: Walled) => Promise<Walled>
}
const REAL: Rules = {
  lay: A.layTogether,
  write: async (w) => {
    const a = await writeWalled('t', 'u1', w)
    if (!('kept' in a) || !a.kept || !a.walled) throw new Error('not kept')
    return a.walled
  },
}
/** Today's rule for the whole garden: the copy with the newest change wins. */
const newestWins = (x: Walled, y: Walled) => {
  const last = (w: Walled) => Math.max(w.b.s, ...stamps(w).map(([, r]) => parseInt(r.slice(0, 8), 36)), 0)
  return last(x) >= last(y) ? x : y
}
const NEWEST: Rules = {
  lay: (here, garden, account) => {
    const w = here ?? A.fromOld(garden)
    return account ? newestWins(w, account) : w
  },
  write: async (w) => {
    const was = A.cleanWalled(row!.games!.wg)
    const next = was ? newestWins(was, w) : w
    row = { ...row!, games: { ...row!.games, wg: next } }
    return next
  },
}

async function history(seed: number, rules: Rules, stats: Record<string, number>) {
  const r = randomOf(seed)
  const pick = (n: number) => Math.floor(r() * n)
  let now = NOW
  const tick = () => (now += 1 + pick(5000))
  const oldBoard = (g: Garden | undefined) => {
    const c = W.cellsOf(g)
    for (let a = 0; a < 30; a++) for (let b = a + 1; b < 30; b++) if (W.mergeOf(c[a], c[b])) return W.moveCell(g, a, b, tick())
    return W.openPacket(g, earned, tick())
  }
  const oldMove = (g: Garden | undefined) => {
    const top = W.cellsOf(g).findIndex((c) => c && W.isTop(c))
    const k = r()
    if (top >= 0 && k < 0.5) return W.plant(g, top, pick(101), pick(101), tick())
    if (g?.p.length && k < 0.6) return W.movePlaced(g, pick(g.p.length), pick(101), pick(101), tick())
    return oldBoard(g)
  }
  let first: Garden | undefined
  // a third of them with a garden that has more areas open
  for (let i = pick(seed % 3 ? 120 : 900); i > 0; i--) first = oldMove(first)
  before = null
  row = { id: 'r1', books: [{ id: 'b1' }], challenges: listOf(first), games: { predict: { at: 1 } } }
  const books = JSON.stringify(row.books)
  const devices = Array.from({ length: 3 }, () => ({ list: listOf(first) as unknown, copy: undefined as Walled | undefined, met: false }))
  type Device = (typeof devices)[number]
  /** what a version with areas did last to each thing, and everything it ever saw */
  const mine = new Map<string, string>()
  const seen = new Set<string>()
  let gates = 1

  const lay = (d: Device, account?: Walled) => {
    d.copy = rules.lay(d.copy, gardenOf(d.list), account)
    Object.keys(d.copy.t).forEach((id) => seen.add(id))
    gates = Math.max(gates, d.copy.a)
  }
  const loadOld = (d: Device) => {
    const back = W.gardenToSaveBack(gardenOf(row!.challenges), gardenOf(d.list))
    d.list = back ? listOf(back) : row!.challenges
    if (back) row = { ...row!, challenges: d.list }
  }
  const loadNew = async (d: Device) => {
    loadOld(d)
    lay(d, A.cleanWalled(row!.games!.wg))
    lay(d, await rules.write(d.copy!))
    d.met = true
  }
  const act = async (d: Device, online: boolean) => {
    if (!d.met) return
    lay(d)
    const w = d.copy!
    const things = A.thingsOf(w)
    const cells = A.boardCells(w)
    const top = cells.findIndex((c) => c && W.isCode(c) && W.isTop(c))
    const area = 'wopm'[pick(w.a)] as AreaId
    const twins = things.flatMap((a, i) => things.slice(i + 1).flatMap((b) => (a.code === b.code && A.grownOf(a.code) ? [[a, b]] : [])))
    const k = r()
    let next: Played
    if (k < 0.2 && twins.length) {
      const [a, b] = twins[pick(twins.length)]
      next = A.growTogether(w, { id: a.id }, b.id, tick())
      stats.grown++
    } else if (k < 0.45 && things.length) {
      next = A.moveThing(w, things[pick(things.length)].id, area, pick(101), pick(101), tick())
      stats.moved++
    } else if (top >= 0) {
      const at = tick()
      next = A.placeThing(w, top, cells[top]!, area, pick(101), pick(101), at, `n${at.toString(36)}${'abg'[pick(3)]}g${pick(10)}`)
      stats.placed++
    } else {
      let two: [number, number] | null = null
      cells.forEach((c, a) => cells.forEach((e, b) => (two ??= a < b && c && W.isCode(c) && W.mergeOf(c, e) ? [a, b] : null)))
      next = two ? A.moveOnBoard(w, two[0], two[1], cells[two[0]]!, tick()) : A.openNext(w, earned, w.b.o, tick())
    }
    if (typeof next === 'string') return
    for (const [id, rec] of Object.entries(next.t)) if (w.t[id] !== rec) mine.set(id, rec)
    d.copy = next
    lay(d)
    if (online) lay(d, await rules.write(d.copy))
  }

  for (let i = 0; i < 120; i++) {
    const d = devices[pick(3)]
    const online = r() < 0.6
    early = r() < 0.15
    const k = r()
    if (k < 0.12 && online) loadOld(d)
    else if (k < 0.3 && online) await loadNew(d)
    else if (k < 0.45) {
      d.list = listOf(oldMove(gardenOf(d.list)))
      if (online) row = { ...row!, challenges: d.list }
      stats.old++
    } else if (k < 0.47) row = { ...row!, challenges: [] }
    else if (k < 0.52) await writePredict('t', { at: now } as never)
    else if (k < 0.55) await writeRoom('t', { nook: { at: now, y: { '2027': '0|0-----------' } } } as never)
    else await act(d, online)
    early = false
  }
  for (let j = 0; j < 3; j++) for (const d of devices) await loadNew(d)

  const end = wg()
  for (const d of devices) expect(d.copy, `${seed}: all devices the same`).toEqual(end)
  const used = new Set(Object.keys(end.t).flatMap((id) => (id[0] === 'g' ? id.slice(1).split('+') : [])))
  for (const id of [...mine.keys(), ...seen]) expect(!!end.t[id] || used.has(id), `${seed}: ${id} is lost`).toBe(true)
  for (const [id, rec] of mine) if (!used.has(id)) expect(end.t[id], `${seed}: ${id} moved by itself`).toBe(rec)
  for (const id of used) expect(end.t[id], `${seed}: ${id} was used up`).toBeUndefined()
  // nothing grew by itself either
  for (const id of Object.keys(end.t)) if (id[0] === 'g') expect(mine.has(id)).toBe(true)
  expect(end.a).toBeGreaterThanOrEqual(gates)
  stats.gates += end.a > 1 ? 1 : 0
  expect(JSON.stringify(row!.books)).toBe(books)
  expect((row!.games!.predict as { at: number }).at).toBeGreaterThan(0)
}

describe('three devices, old and new versions mixed, no signal, late and overlapping saves', () => {
  it('600 random histories: nothing placed or grown is lost or moved, and all devices end the same', async () => {
    const stats = { placed: 0, moved: 0, grown: 0, old: 0, gates: 0 }
    for (let i = 1; i <= 600; i++) await history(i, REAL, stats)
    // the histories do play: otherwise this proves nothing
    expect(Math.min(...Object.values(stats)), JSON.stringify(stats)).toBeGreaterThan(50)
  }, 120_000)

  it('the same histories fail when the newest garden wins as a whole', async () => {
    let failed = 0
    for (let i = 1; i <= 30; i++) await history(i, NEWEST, {}).catch(() => failed++)
    expect(failed).toBeGreaterThan(20)
  }, 60_000)
})
