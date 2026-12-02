import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * T-0133: the 20:00 run sends the words worked out from each person's books, never touching a
 * real account server: `pb` and web-push are fakes here (G-0019).
 */

const sendNotification = vi.fn().mockResolvedValue({})
vi.mock('web-push', () => ({ default: { setVapidDetails: vi.fn(), sendNotification: (...a: unknown[]) => sendNotification(...a) } }))
const pb = vi.fn()
vi.mock('./pocketbase', () => ({ pb: (...a: unknown[]) => pb(...a), pocketbaseUrl: () => 'http://fake.invalid' }))

const { runReadingReminders } = await import('./reminders')
const { addKeptDays } = await import('#/lib/keptDays')
const { reminderMessage } = await import('#/lib/reminder')
type Book = import('#/lib/library').Book

const KEYS = { p256dh: 'p', auth: 'a' }
const reading = { id: 'hob', title: 'The Hobbit', authors: [], color: '#888', status: 'reading', addedAt: 0, pages: 190, progress: 0.8 }

beforeEach(() => {
  vi.stubEnv('VAPID_PUBLIC_KEY', 'pub')
  vi.stubEnv('VAPID_PRIVATE_KEY', 'priv')
  vi.stubEnv('VAPID_SUBJECT', 'mailto:someone@example.com')
})
afterEach(() => {
  vi.unstubAllEnvs()
  sendNotification.mockClear()
  pb.mockReset()
})

describe('sending the reminder (T-0133)', () => {
  it("sends each device the words from its owner's books", async () => {
    pb.mockResolvedValue({
      items: [
        { id: '1', endpoint: 'https://push.example/1', keys: KEYS, books: [reading] },
        { id: '2', endpoint: 'https://push.example/2', keys: KEYS, books: [] },
      ],
    })
    // 19:00 UTC on 28 November is 20:00 in Amsterdam
    const result = await runReadingReminders('secret', new Date(Date.UTC(2026, 10, 28, 19, 0)))
    expect(result.sent).toBe(2)
    // the words of that day (they change day to day, 2 December 2026)
    const sent = JSON.parse(sendNotification.mock.calls[0][1])
    expect(sent).toEqual(reminderMessage([reading as Book], '2026-11-28'))
    expect(sent.url).toBe('/?book=hob')
    expect(sent.body).toMatch(/38 pages.*The Hobbit/)
    expect(JSON.parse(sendNotification.mock.calls[1][1])).toEqual(reminderMessage([], '2026-11-28'))
  })
})

describe('kept days on the nightly route (T-0149, D-0115)', () => {
  // 19:00 UTC on 28 November is 20:00 in Amsterdam
  const NOW = new Date(Date.UTC(2026, 10, 28, 19, 0))
  const LOG = { '2026-11-22': 0.05, '2026-11-23': 0.05, '2026-11-24': 0.05, '2026-11-25': 0.05, '2026-11-27': 0.05 }
  const streaky = { ...reading, progress: 0.3, readingLog: LOG }
  const item = (extra: Record<string, unknown>) => ({ id: '1', endpoint: 'https://push.example/1', keys: KEYS, books: [streaky], ...extra })

  it('a kept day on today counts as read: nothing is sent and readToday goes up', async () => {
    pb.mockResolvedValue({ items: [item({ kept: addKeptDays(undefined, ['2026-11-28']) })] })
    const result = await runReadingReminders('secret', NOW)
    expect(result).toMatchObject({ devices: 1, sent: 0, readToday: 1, errors: [] })
    expect(sendNotification).not.toHaveBeenCalled()
  })

  it('a kept day in the streak gives the full streak in the words', async () => {
    pb.mockResolvedValue({ items: [item({ kept: addKeptDays(undefined, ['2026-11-26']) })] })
    const result = await runReadingReminders('secret', NOW)
    expect(result.sent).toBe(1)
    expect(JSON.parse(sendNotification.mock.calls[0][1]).title).toMatch(/(^|\D)6(\D|$)/) // the words change by day (2 Dec); the number is the full streak
  })

  it.each([
    ['null', { kept: null }],
    ['missing (a route from before T-0149)', {}],
    ['rubbish', { kept: { '2026': 'not base64 at all', 'x': 5, '1999': 'AAAA' } }],
    ['an array', { kept: ['2026-11-26', '2026-11-28'] }],
    ['a string', { kept: '2026-11-28' }],
  ])('kept %s behaves as today', async (_, extra) => {
    pb.mockResolvedValue({ items: [item(extra)] })
    const result = await runReadingReminders('secret', NOW)
    expect(result).toMatchObject({ devices: 1, sent: 1, readToday: 0, errors: [] })
    expect(JSON.parse(sendNotification.mock.calls[0][1]).title).not.toMatch(/(^|\D)6(\D|$)/)
  })
})
