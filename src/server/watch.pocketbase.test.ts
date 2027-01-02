// @vitest-environment node
import { createHash, randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'

/**
 * Films and series on the account server (D-0177, T-0318) against a real,
 * local, throwaway PocketBase started with this repo's migrations and hooks
 * (docs/hanna-guardrails.md). Skipped unless PB_TEST_URL is set, so
 * `pnpm test` and CI never need a server:
 *
 *   SIGNUP_EMAILS=w-a@example.com,w-b@example.com,w-c@example.com,w-d@example.com pocketbase serve \
 *     --dir=<empty dir> --migrationsDir=deploy/nas/pb_migrations --hooksDir=deploy/nas/pb_hooks
 *   PB_TEST_URL=http://127.0.0.1:8090 pnpm exec vitest run src/server/watch.pocketbase.test.ts
 *
 * PB_TEST_OLD_URL (optional): a second one with the same hooks but without the
 * watch migration. Only a local address is accepted; never the real server.
 */

const URL_ = process.env.PB_TEST_URL
const OLD_URL = process.env.PB_TEST_OLD_URL
const local = (u: string) => ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(u).hostname)
if (URL_ && !local(URL_)) throw new Error('PB_TEST_URL must be a local throwaway PocketBase')
if (OLD_URL && !local(OLD_URL)) throw new Error('PB_TEST_OLD_URL must be a local throwaway PocketBase')

const PASSWORD = 'watch-test-123'
const ROUTE = '/api/collections/libraries/watch'
const PICTURE = `${ROUTE}/picture`

async function api<T = any>(base: string, path: string, init: { method?: string; token?: string; body?: unknown } = {}) {
  const res = await fetch(base + path, {
    method: init.method ?? 'GET',
    headers: {
      ...(init.body !== undefined && { 'content-type': 'application/json' }),
      ...(init.token && { authorization: init.token }),
    },
    body: init.body === undefined ? undefined : typeof init.body === 'string' ? init.body : JSON.stringify(init.body),
  })
  return { status: res.status, json: (await res.json().catch(() => null)) as T }
}

async function user(base: string, email: string) {
  await api(base, '/api/collections/users/records', {
    method: 'POST',
    body: { email, password: PASSWORD, passwordConfirm: PASSWORD },
  })
  // signing in is limited to two a few seconds
  for (let i = 0; i < 10; i++) {
    const { status, json } = await api(base, '/api/collections/users/auth-with-password', {
      method: 'POST',
      body: { identity: email, password: PASSWORD },
    })
    if (status === 200) return { token: json.token as string, id: json.record.id as string }
    if (status !== 429) throw new Error(`could not sign in ${email} (${status}); is it in SIGNUP_EMAILS?`)
    await new Promise((r) => setTimeout(r, 1000))
  }
  throw new Error(`could not sign in ${email}: too many tries`)
}

type Details = Record<string, string>
type Answer = { titles: { key: string; data: Details; rev: number }[]; refused: string[]; more: boolean }
const send = (token: string, titles: unknown, after: unknown = 0) =>
  api<Answer>(URL_!, ROUTE, { method: 'POST', token, body: { after, titles } })
const one = async (token: string, key: string) =>
  (await send(token, [])).json.titles.find((t) => t.key === key)?.data
const stamp = (n: number) => n.toString(36).padStart(9, '0')
const at = (n: number, value = '') => `${stamp(n)} ${value}`

const jpeg = (bytes: number) =>
  `data:image/jpeg;base64,${Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), randomBytes(bytes - 4)]).toString('base64')}`
const sha = (s: string) => createHash('sha256').update(s).digest('hex')
const picture = (token: string, body: unknown) => api(URL_!, PICTURE, { method: 'POST', token, body })

describe('the hook and the migration for films and series keep away from the books (D-0177)', () => {
  it.each(['pb_hooks/watch.pb.js', 'pb_migrations/1798848000_watch.js'])('%s', (file) => {
    const source = readFileSync(new URL(`../../deploy/nas/${file}`, import.meta.url), 'utf8')
    const code = source
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
      .replaceAll("'/api/collections/libraries/watch", "'")
    expect(code).toContain('watch_titles')
    expect(code).not.toMatch(/libraries|books|library_versions/)
  })
})

describe.skipIf(!URL_)('films and series on a local PocketBase (T-0318)', () => {
  let a: { token: string; id: string }
  let b: { token: string; id: string }
  let c: { token: string; id: string }
  let d: { token: string; id: string }
  let shelfBefore: string
  const shelf = async () =>
    (await fetch(`${URL_}/api/collections/libraries/records?perPage=1`, { headers: { authorization: a.token } })).text()

  beforeAll(async () => {
    a = await user(URL_!, 'w-a@example.com')
    b = await user(URL_!, 'w-b@example.com')
    c = await user(URL_!, 'w-c@example.com')
    d = await user(URL_!, 'w-d@example.com')
    await api(URL_!, '/api/collections/libraries/records', {
      method: 'POST',
      token: a.token,
      body: { owner: a.id, books: [{ id: 'a', title: 'A' }], arrangement: 'title' },
    })
    shelfBefore = await shelf()
  }, 60_000)

  it('signed out: 401 on both routes', async () => {
    expect((await api(URL_!, ROUTE, { method: 'POST', body: { after: 0, titles: [] } })).status).toBe(401)
    expect((await api(URL_!, PICTURE, { method: 'POST', body: { key: 'a'.repeat(64) } })).status).toBe(401)
    expect((await send('not-a-token', [])).status).toBe(401)
  })

  it('keeps a title and answers only what is newer than `after`', async () => {
    const first = await send(a.token, [
      { key: 'film:one', data: { t: at(10, 'One'), 'r1.s': at(10, 'want') } },
      { key: 'series:tm1', data: { 'e1.1x1': at(10, '2027-01-02') } },
    ])
    expect(first.status).toBe(200)
    expect(first.json).toEqual({
      titles: [
        { key: 'film:one', data: { t: at(10, 'One'), 'r1.s': at(10, 'want') }, rev: 1 },
        { key: 'series:tm1', data: { 'e1.1x1': at(10, '2027-01-02') }, rev: 2 },
      ],
      refused: [],
      more: false,
    })
    expect((await send(a.token, [], 1)).json.titles.map((t) => t.key)).toEqual(['series:tm1'])
    expect((await send(a.token, [], 2)).json.titles).toEqual([])
    // the same again changes nothing, not even `rev`
    expect((await send(a.token, [{ key: 'film:one', data: { t: at(10, 'One') } }], 2)).json.titles).toEqual([])
    // one change: only that title, with the next `rev`
    const next = (await send(a.token, [{ key: 'film:one', data: { m: at(11, 'Lovely') } }], 2)).json.titles
    expect(next).toEqual([
      { key: 'film:one', data: { t: at(10, 'One'), 'r1.s': at(10, 'want'), m: at(11, 'Lovely') }, rev: 3 },
    ])
  })

  it('a device that knows more than the server (put back to an earlier day) gets everything again', async () => {
    expect((await send(a.token, [], 999)).json.titles).toHaveLength(2)
  })

  it('another person sees and changes nothing of it', async () => {
    expect((await send(b.token, [])).json.titles).toEqual([])
    await send(b.token, [{ key: 'film:one', data: { t: at(99, 'Not hers') } }])
    expect((await one(a.token, 'film:one'))!.t).toBe(at(10, 'One'))
    const p = jpeg(1000)
    expect((await picture(a.token, { key: sha(p), data: p })).status).toBe(200)
    expect((await picture(b.token, { key: sha(p) })).json).toEqual({ key: sha(p), data: null })
  })

  it('the collections themselves are closed, for the owner too', async () => {
    for (const name of ['watch_titles', 'watch_pictures']) {
      const path = `/api/collections/${name}/records`
      for (const token of [undefined, a.token, b.token]) {
        const body = { owner: a.id, key: 'film:direct', data: 'x', rev: 9 }
        expect((await api(URL_!, path, { token })).status).toBe(403)
        expect((await api(URL_!, path, { method: 'POST', token, body })).status).toBe(403)
        expect((await api(URL_!, `${path}/abc`, { token })).status).toBe(403)
        expect((await api(URL_!, `${path}/abc`, { method: 'PATCH', token, body })).status).toBe(403)
        expect((await api(URL_!, `${path}/abc`, { method: 'DELETE', token })).status).toBe(403)
      }
      // nor by the way round through her account
      const own = await api(URL_!, `/api/collections/users/records/${a.id}?expand=${name}_via_owner`, { token: a.token })
      expect(JSON.stringify(own.json)).not.toContain(name)
    }
  })

  it('ticks sent at the same moment from several devices are all kept', async () => {
    for (let round = 1; round <= 20; round++) {
      const answers = await Promise.all(
        [1, 2, 3, 4].map((n) =>
          send(a.token, [{ key: 'series:tm2', data: { [`e1.${round}x${n}`]: at(100 + round, '1') } }], 1e9),
        ),
      )
      expect(answers.map((r) => r.status)).toEqual([200, 200, 200, 200])
    }
    expect(Object.keys((await one(a.token, 'series:tm2'))!)).toHaveLength(80)
  }, 60_000)

  it('the newest stamp wins, in whatever order it arrives', async () => {
    const changes = [
      { t: at(5, 'Old'), 'e1.1x1': at(5, '1') },
      { t: at(7, 'New'), 'e1.1x1': at(6, '') },
      { t: at(6, 'Middle'), x: at(6, '1') },
    ]
    for (const data of changes) await send(a.token, [{ key: 'film:order1', data }])
    for (const data of [...changes].reverse()) await send(a.token, [{ key: 'film:order2', data }])
    const want = { t: at(7, 'New'), 'e1.1x1': at(6, ''), x: at(6, '1') }
    expect(await one(a.token, 'film:order1')).toEqual(want)
    expect(await one(a.token, 'film:order2')).toEqual(want)
  })

  it('a removed title stays removed after an old copy is sent, and keeps what she had', async () => {
    const old = { t: at(20, 'Gone'), 'r1.q': at(20, '4.5') }
    await send(a.token, [{ key: 'film:gone', data: old }])
    await send(a.token, [{ key: 'film:gone', data: { x: at(30, '1') } }])
    await send(a.token, [{ key: 'film:gone', data: { ...old, x: at(19, '') } }])
    expect(await one(a.token, 'film:gone')).toEqual({ ...old, x: at(30, '1') })
    // a later tick elsewhere is newer than the removal: the app shows it again
    await send(a.token, [{ key: 'film:gone', data: { 'e1.1x1': at(31, '1') } }])
    const now = (await one(a.token, 'film:gone'))!
    expect(now['e1.1x1'].slice(0, 9) > now.x.slice(0, 9)).toBe(true)
    expect(now['r1.q']).toBe(at(20, '4.5'))
  })

  it('a wrong detail is dropped, the good ones in the same title are kept', async () => {
    const r = await send(a.token, [
      {
        key: 'film:mixed',
        data: {
          t: at(1, '"Zoë" <&> 😀 \u2028'),
          m: at(1, 'n'.repeat(2000)),
          constructor: at(1, 'fine'),
          x: at(1, 'n'.repeat(2001)),
          T: at(1, 'capital'),
          __proto__x: at(1),
          'a b': at(1),
          y: '2027',
          len: 90,
          c: null,
          a: { nested: at(1) },
          ['n'.repeat(25)]: at(1),
          'i.t': `${stamp(1)}x`,
          'i.y': `${stamp(1).toUpperCase().slice(1)}A 1`,
        },
      },
    ])
    expect(r.json.refused).toEqual([])
    expect(await one(a.token, 'film:mixed')).toEqual({
      t: at(1, '"Zoë" <&> 😀 \u2028'),
      m: at(1, 'n'.repeat(2000)),
      constructor: at(1, 'fine'),
    })
  })

  it('bad input never changes what is stored and never gives a server error', async () => {
    const before = (await send(a.token, [])).json.titles
    const badKeys = ['film:', 'book:1', 'film:a b', `film:${'x'.repeat(41)}`, '__proto__', 'film:x\n']
    const r = await send(a.token, badKeys.map((key) => ({ key, data: { t: at(1, 'x') } })))
    expect(r.status).toBe(200)
    expect(r.json.refused).toEqual(badKeys)
    expect((await send(a.token, [{ key: 'film:one', data: {} }, { key: 'film:new', data: { t: 'x' } }])).json.refused).toEqual(
      ['film:one', 'film:new'],
    )
    for (const titles of [null, 'x', 5, {}, [null, 1, 'x', [], { key: 5 }, {}]]) {
      expect((await send(a.token, titles)).status).toBe(200)
    }
    for (const data of [null, 'x', [], 5]) expect((await send(a.token, [{ key: 'film:one', data }])).status).toBe(200)
    for (const after of [-1, 'x', null, {}, 1.5]) expect((await send(a.token, [], after)).status).toBe(200)
    for (const body of ['', '[]', 'null', '5', '{"titles":', 'plain text']) {
      const { status } = await api(URL_!, ROUTE, { method: 'POST', token: a.token, body })
      expect([200, 400], `${body} gave ${status}`).toContain(status)
    }
    expect((await send(a.token, [])).json.titles).toEqual(before)
  })

  it('a title that would pass 900 kB is refused, the stored one stays and the others in the call are kept', async () => {
    // 440 details of 2,000 two-byte letters would be 1.8 MB, though under 900,000 characters
    const many = (n: number, letter: string) =>
      Object.fromEntries(Array.from({ length: n }, (_, i) => [`e1.1x${i}`, at(1, letter.repeat(2000))]))
    expect((await send(c.token, [{ key: 'series:big', data: many(440, 'a') }])).json.refused).toEqual([])
    const r = await send(c.token, [
      { key: 'series:big', data: { 'e2.1x1': at(1, 'b'.repeat(2000)), ...many(460, 'b') } },
      { key: 'series:wide', data: many(440, 'é') },
      { key: 'film:small', data: { t: at(1, 'Small') } },
    ])
    expect(r.json.refused).toEqual(['series:big', 'series:wide'])
    expect(await one(c.token, 'series:big')).toEqual(many(440, 'a'))
    expect(await one(c.token, 'film:small')).toEqual({ t: at(1, 'Small') })
  })

  it('more than 3 MB comes in parts, and the parts together are everything', async () => {
    const data = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`e1.1x${i}`, at(1, 'm'.repeat(2000))]))
    for (let n = 0; n < 20; n++) await send(c.token, [{ key: `series:part${n}`, data }], 1e9)
    const seen: string[] = []
    let after = 0
    let calls = 0
    for (let more = true; more; calls++) {
      const { json } = await send(c.token, [], after)
      expect(JSON.stringify(json).length).toBeLessThan(3_100_000)
      seen.push(...json.titles.map((t) => t.key))
      after = json.titles.at(-1)!.rev
      more = json.more
    }
    expect(calls).toBeGreaterThan(2)
    expect(seen).toHaveLength(22)
    expect(new Set(seen).size).toBe(22)
  }, 60_000)

  it('at most 5,000 titles: the next one is refused, a change to a stored one still lands', async () => {
    const titles = Array.from({ length: 5001 }, (_, i) => ({ key: `film:f${i}`, data: { t: at(1, `Film ${i}`) } }))
    const r = await send(d.token, titles)
    expect(r.json.refused).toEqual(['film:f5000'])
    expect(r.json.titles).toHaveLength(5000)
    const again = await send(d.token, [{ key: 'film:f7', data: { m: at(2, 'note') } }], 5000)
    expect(again.json.refused).toEqual([])
    expect(again.json.titles[0].data).toEqual({ t: at(1, 'Film 7'), m: at(2, 'note') })
  }, 120_000)

  it('a picture comes back as sent, and is never changed once written', async () => {
    const p = jpeg(60_000)
    expect(await picture(a.token, { key: sha(p), data: p })).toEqual({ status: 200, json: { key: sha(p) } })
    expect((await picture(a.token, { key: sha(p) })).json.data).toBe(p)
    // the same key with something else, also at the same moment
    const same = await Promise.all([1, 2, 3].map(() => picture(a.token, { key: sha(p), data: jpeg(900) })))
    expect(same.map((r) => r.status)).toEqual([200, 200, 200])
    expect((await picture(a.token, { key: sha(p) })).json.data).toBe(p)
    expect((await picture(a.token, { key: '0'.repeat(64) })).json).toEqual({ key: '0'.repeat(64), data: null })
  })

  it('a picture of exactly 200,000 characters or less is kept, a larger one refused', async () => {
    const fits = jpeg(149_982)
    expect(fits.length).toBeLessThanOrEqual(200_000)
    expect(fits.length).toBeGreaterThan(199_990)
    expect((await picture(a.token, { key: sha(fits), data: fits })).status).toBe(200)
    expect((await picture(a.token, { key: sha(fits) })).json.data).toBe(fits)
    const over = jpeg(149_985)
    expect(over.length).toBeGreaterThan(200_000)
    expect((await picture(a.token, { key: sha(over), data: over })).status).toBe(400)
    expect((await picture(a.token, { key: sha(over) })).json.data).toBeNull()
  })

  it('anything that is not a JPEG, and a wrong key, is refused and not kept', async () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0]).toString('base64')
    const key = 'b'.repeat(64)
    const good = jpeg(900)
    const bad = [
      `data:image/png;base64,${png}`,
      `data:image/jpeg;base64,${png}`, // a PNG that says it is a JPEG
      `data:image/svg+xml;base64,${Buffer.from('<svg onload="x()"/>').toString('base64')}`,
      `data:text/html;base64,${Buffer.from('<script>x()</script>').toString('base64')}`,
      'data:image/jpeg;base64,',
      'https://example.com/cover.jpg',
      `${good.slice(0, 100)}<script>${good.slice(108)}`,
      `${good}\n`,
      good.slice(0, -1),
      '',
      null,
      5,
      {},
    ]
    for (const data of bad) expect((await picture(a.token, { key, data })).status, String(data).slice(0, 60)).toBe(400)
    expect((await picture(a.token, { key })).json.data).toBeNull()
    for (const wrong of ['', 'A'.repeat(64), 'a'.repeat(63), '../x', 5, null, undefined]) {
      expect((await picture(a.token, { key: wrong, data: good })).status).toBe(400)
    }
  })

  it('her shelf is byte for byte what it was before all of this', async () => {
    expect(await shelf()).toBe(shelfBefore)
  })
})

describe.skipIf(!OLD_URL)('films and series on a local PocketBase without the collections (T-0318)', () => {
  it('answers 404 on both routes', async () => {
    const a = await user(OLD_URL!, 'w-a@example.com')
    const body = { after: 0, titles: [{ key: 'film:one', data: { t: at(1, 'x') } }] }
    expect((await api(OLD_URL!, ROUTE, { method: 'POST', token: a.token, body })).status).toBe(404)
    expect((await api(OLD_URL!, PICTURE, { method: 'POST', token: a.token, body: { key: 'a'.repeat(64) } })).status).toBe(404)
  })
})
