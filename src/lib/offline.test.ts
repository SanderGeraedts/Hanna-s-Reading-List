import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'
import { canKeepApp, keepAppOnThisDevice } from './offline'

/** Keeping the app on her phone (D-0089). */

describe('registering the worker', () => {
  it('asks for the one service worker the app has', async () => {
    const register = vi.fn().mockResolvedValue({})
    expect(await keepAppOnThisDevice({ serviceWorker: { register } } as unknown as Navigator)).toBe('kept')
    expect(register).toHaveBeenCalledWith('/sw.js')
  })

  it('carries on when the browser has none, or refuses', async () => {
    expect(await keepAppOnThisDevice({} as unknown as Navigator)).toBe('unsupported')
    expect(await keepAppOnThisDevice(undefined)).toBe('unsupported')
    const register = vi.fn().mockRejectedValue(new Error('blocked in a private window'))
    expect(await keepAppOnThisDevice({ serviceWorker: { register } } as unknown as Navigator)).toBe('refused')
  })

  it('says whether this browser can keep it at all', () => {
    expect(typeof canKeepApp()).toBe('boolean')
  })
})

/**
 * The worker itself is plain JavaScript served as a file, so it is read and
 * checked here rather than run: these are the promises its comment makes.
 */
describe('what the worker caches, and what it never does', () => {
  const sw = readFileSync(join(process.cwd(), 'public', 'sw.js'), 'utf8')

  it('never caches her shelf, her account or the reminder', () => {
    expect(sw).toContain("url.pathname.startsWith('/_serverFn/')")
    expect(sw).toContain("url.pathname.startsWith('/api/')")
    // the guard runs before anything is answered from a cache
    expect(sw.indexOf('isLiveData(url)')).toBeLessThan(sw.indexOf('caches.match'))
  })

  it('fetches the page from the network first, so a new version is never held back', () => {
    const nav = sw.slice(sw.indexOf("request.mode === 'navigate'"), sw.indexOf('isBuiltFile(url)'))
    expect(nav.indexOf('await fetch(request)')).toBeLessThan(nav.indexOf('caches.match'))
  })

  it('keeps only files whose name carries their contents', () => {
    expect(sw).toContain("url.pathname.startsWith('/assets/')")
    expect(sw).toContain("url.pathname.startsWith('/icons/')")
    expect(sw).toContain("url.pathname.startsWith('/creatures/')")
    // the garden's pictures, whose address changes with every new render (T-0288)
    expect(sw).toContain("url.pathname.startsWith('/garden/')")
  })

  it('answers only its own origin, and only GETs', () => {
    expect(sw).toContain("request.method !== 'GET'")
    expect(sw).toContain('url.origin !== self.location.origin')
  })

  it('throws away what an older version kept', () => {
    expect(sw).toContain('caches.delete')
    expect(sw).toContain('KEEP.includes')
  })

  it('still does the reading reminder it was made for (#163)', () => {
    expect(sw).toContain("addEventListener('push'")
    expect(sw).toContain("addEventListener('notificationclick'")
    expect(sw).toContain('showNotification')
  })
})

/**
 * Tapping the reminder (T-0133): the worker is run here in a sandbox, with a fake list of
 * windows, to show it goes to the notification's address (`/?book=<id>`) in a window that is
 * already open, and opens a new one there when none is.
 */
describe('tapping the reminder', () => {
  const sw = readFileSync(join(process.cwd(), 'public', 'sw.js'), 'utf8')

  function tap(windows: Array<Record<string, unknown>>, url: string | undefined) {
    const handlers: Record<string, (e: unknown) => void> = {}
    const openWindow = vi.fn().mockResolvedValue({})
    const self = {
      addEventListener: (type: string, fn: (e: unknown) => void) => (handlers[type] = fn),
      clients: { matchAll: vi.fn().mockResolvedValue(windows), openWindow, claim: vi.fn() },
      location: { origin: 'https://example.test' },
    }
    runInNewContext(sw, { self, caches: {}, URL, fetch: vi.fn() })
    let done: Promise<unknown> = Promise.resolve()
    const close = vi.fn()
    handlers.notificationclick({ notification: { close, data: url ? { url } : undefined }, waitUntil: (p: Promise<unknown>) => (done = p) })
    return { done, openWindow, close }
  }

  it("goes to the notification's address in a window that is already open", async () => {
    const win = { focus: vi.fn(), navigate: vi.fn().mockResolvedValue({}) }
    win.focus.mockResolvedValue(win)
    const { done, openWindow, close } = tap([win], '/?book=hob')
    await done
    expect(close).toHaveBeenCalled()
    expect(win.focus).toHaveBeenCalled()
    expect(win.navigate).toHaveBeenCalledWith('/?book=hob')
    expect(openWindow).not.toHaveBeenCalled()
  })

  it('opens a new window at the address when none is open', async () => {
    const { done, openWindow } = tap([], '/?book=hob')
    await done
    expect(openWindow).toHaveBeenCalledWith('/?book=hob')
  })

  it('opens the address in a new window when the open one cannot be sent there', async () => {
    const win = { focus: vi.fn(), navigate: vi.fn().mockRejectedValue(new TypeError('not controlled')) }
    win.focus.mockResolvedValue(win)
    const { done, openWindow } = tap([win], '/?book=hob')
    await done
    expect(openWindow).toHaveBeenCalledWith('/?book=hob')
  })

  it('the friendly text, without an address, goes to the shelf', async () => {
    const win = { focus: vi.fn(), navigate: vi.fn().mockResolvedValue({}) }
    win.focus.mockResolvedValue(win)
    const { done } = tap([win], undefined)
    await done
    expect(win.navigate).toHaveBeenCalledWith('/')
  })
})
