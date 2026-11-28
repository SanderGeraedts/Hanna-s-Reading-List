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
    expect(JSON.parse(sendNotification.mock.calls[0][1])).toEqual({
      title: '📖 Almost done',
      body: '38 pages left in The Hobbit. Finish it tonight?',
      url: '/?book=hob',
    })
    expect(JSON.parse(sendNotification.mock.calls[1][1]).title).toBe('📖 A little reading?')
  })
})
