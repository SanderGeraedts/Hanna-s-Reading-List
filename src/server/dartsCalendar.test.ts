import { afterEach, describe, expect, it, vi } from 'vitest'
import { MAX_BYTES, readDartsCalendar } from './dartsCalendar'

/**
 * The darts calendar server function (T-0152, D-0118 §2), with a stand-in fetch: nothing leaves
 * the test. Made-up parts only, never a real calendar (G-0026).
 */

const ID = 'c_fakecalendar0000'
const TOKEN = 'madeuptoken1234567890abcdef'
const C = `${ID}/${TOKEN}`
const TODAY = '2026-11-29'

const ics = (...events: string[]) =>
  ['BEGIN:VCALENDAR', 'VERSION:2.0', ...events.flatMap((e) => ['BEGIN:VEVENT', e, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n')

const fetchOk = (body: string, headers: Record<string, string> = {}) =>
  vi.fn(async (_url: URL | RequestInfo, _init?: RequestInit) => new Response(body, { status: 200, headers }))

const consoleSpies = () => (['log', 'info', 'warn', 'error', 'debug'] as const).map((k) => vi.spyOn(console, k).mockImplementation(() => {}))

afterEach(() => vi.restoreAllMocks())

describe('darts calendar server function', () => {
  it('fetches only calendar.google.com, rebuilt from the two parts, with a timeout and no redirects', async () => {
    const f = fetchOk(ics('DTSTART;VALUE=DATE:20261203\r\nSUMMARY:Darts'))
    await readDartsCalendar(C, TODAY, f as unknown as typeof fetch)
    expect(f).toHaveBeenCalledTimes(1)
    const url = new URL(String(f.mock.calls[0][0]))
    expect(url.hostname).toBe('calendar.google.com')
    expect(url.protocol).toBe('https:')
    const init = f.mock.calls[0][1]!
    expect(init.redirect).toBe('manual')
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it('never fetches another host, whatever the client sends', async () => {
    const f = fetchOk('')
    for (const c of ['evil.example.com/x', `${ID}@evil.example.com/${TOKEN}`, 'https://evil.example.com/a.ics', `${ID}/${TOKEN}/../x`, 42, null])
      expect(await readDartsCalendar(c, TODAY, f as unknown as typeof fetch)).toBeNull()
    for (const call of f.mock.calls) expect(new URL(String(call[0])).hostname).toBe('calendar.google.com')
  })

  it('returns only days and windows', async () => {
    const f = fetchOk(
      ics(
        'DTSTART;VALUE=DATE:20261203\r\nDTEND;VALUE=DATE:20261204\r\nSUMMARY:Darts at the club',
        'DTSTART;VALUE=DATE:20261215\r\nSUMMARY:Worlds day 1',
        'DTSTART;VALUE=DATE:20270103\r\nSUMMARY:Worlds final',
      ),
    )
    const answer = await readDartsCalendar(C, TODAY, f as unknown as typeof fetch)
    expect(answer).toEqual({
      days: ['2026-12-03', '2026-12-15', '2027-01-03'],
      windows: [{ code: 'w', start: '2026-12-15', end: '2027-01-03' }],
    })
    expect(Object.keys(answer!).sort()).toEqual(['days', 'windows'])
    expect(JSON.stringify(answer)).not.toMatch(/club|final|Worlds/i)
  })

  it('returns nothing on a timeout, an error, a redirect or an oversize answer', async () => {
    const timeout = vi.fn(async () => {
      throw new DOMException('The operation timed out.', 'TimeoutError')
    })
    expect(await readDartsCalendar(C, TODAY, timeout as unknown as typeof fetch)).toBeNull()
    const down = vi.fn(async () => new Response('nope', { status: 500 }))
    expect(await readDartsCalendar(C, TODAY, down as unknown as typeof fetch)).toBeNull()
    const gone = vi.fn(async () => new Response('', { status: 404 }))
    expect(await readDartsCalendar(C, TODAY, gone as unknown as typeof fetch)).toBeNull()
    const moved = vi.fn(async () => new Response(null, { status: 302, headers: { location: 'https://evil.example.com/' } }))
    expect(await readDartsCalendar(C, TODAY, moved as unknown as typeof fetch)).toBeNull()
    const saysBig = fetchOk('BEGIN:VCALENDAR', { 'content-length': String(MAX_BYTES + 1) })
    expect(await readDartsCalendar(C, TODAY, saysBig as unknown as typeof fetch)).toBeNull()
    const isBig = fetchOk('BEGIN:VCALENDAR\r\n' + 'X'.repeat(MAX_BYTES + 10))
    expect(await readDartsCalendar(C, TODAY, isBig as unknown as typeof fetch)).toBeNull()
  })

  it('a made-up token appears in no result, error or log call', async () => {
    const spies = consoleSpies()
    const seen: string[] = []
    const run = async (f: unknown) => {
      try {
        seen.push(JSON.stringify(await readDartsCalendar(C, TODAY, f as typeof fetch)))
      } catch (e) {
        seen.push(String(e), JSON.stringify(e))
      }
    }
    await run(fetchOk(ics(`DTSTART;VALUE=DATE:20261203\r\nSUMMARY:${TOKEN}`)))
    await run(vi.fn(async () => Promise.reject(new Error(`failed ${TOKEN}`))))
    await run(vi.fn(async () => new Response(TOKEN, { status: 500 })))
    await run(fetchOk('not a calendar ' + TOKEN))
    for (const s of seen) {
      expect(s).not.toContain(TOKEN)
      expect(s).not.toContain(ID)
    }
    for (const spy of spies) expect(spy).not.toHaveBeenCalled()
  })
})
