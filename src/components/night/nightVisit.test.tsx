import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addDays } from '#/lib/creatures/days'
import type { Book } from '#/lib/library'
import { PHONE_OR_TOUCH_QUERY } from '#/lib/phoneLayout'

/** What one visit to 🌙 Night asks for (D-0167 point 8): counted on the requests, not on a list of files. */

vi.mock('../dog/DogContext', async (load) => {
  const own = await load<typeof import('../dog/DogContext')>()
  return { ...own, useDog: () => ({ met: true, colours: own.DEFAULT_COLOURS, name: 'Biscuit' }) }
})

let asked: { src: string; onload?: () => void }[] = []
beforeEach(() => {
  vi.resetModules()
  asked = []
  vi.stubGlobal(
    'Image',
    class {
      src = ''
      onload?: () => void
      constructor() {
        asked.push(this)
      }
    },
  )
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
})

const files = () => [...new Set(asked.map((i) => i.src).filter((s) => s.startsWith('/night/')))].map((s) => s.replace(/^\/night\/|\?.*$/g, ''))
const kB = (file: string) => statSync(join(__dirname, '..', '..', '..', 'public', 'night', file)).size / 1000

async function visit(phone: boolean, today: string, n = 20) {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: phone && q === PHONE_OR_TOUCH_QUERY, addEventListener() {}, removeEventListener() {} }))
  const { NightPage } = await import('./NightPage')
  const book: Book = { id: 'a', title: 'Sleep a', authors: [], color: '#335', status: 'reading', addedAt: 0, sleepRead: true, readingLog: Object.fromEntries(Array.from({ length: n }, (_, i) => [addDays(today, -i), 0.1])) }
  return render(<NightPage books={[book]} today={today} />)
}

describe('a visit to the Night page', () => {
  it.each([true, false].flatMap((phone) => [['winter', '2026-12-28'], ['spring', '2026-04-28'], ['summer', '2026-07-28'], ['autumn', '2026-10-28']].map(([season, day]) => [phone ? 'phone' : 'wide', season, day] as const)))(
    '%s, %s: one hill only, and at most 150 kB',
    async (layout, season, day) => {
      await visit(layout === 'phone', day)
      expect(files().filter((f) => f.startsWith('hill-'))).toEqual([`hill-${layout}-${season}.webp`])
      for (const f of ['star.webp', 'dog.webp', 'cloud-2.webp', `tuft-${season}.webp`]) expect(files()).toContain(f)
      // the "+N" board too, for a flock that doesn't fit
      expect([...files(), 'sign.webp'].reduce((sum, f) => sum + kB(f), 0)).toBeLessThanOrEqual(150)
    },
  )

  it('has the round stars in the share copy too, and golden ones in the sky and on a constellation’s card once they came', async () => {
    const { container } = await visit(false, '2026-12-05', 4)
    const all = (at: string, what: string) => container.querySelectorAll(`${at} ${what}`).length
    const star = 'image[href*="/night/star.webp"]'
    const lit = all('.night-stage-wrap', '.night-star-lit')
    expect(lit).toBeGreaterThan(1)
    expect(all('.night-stage-wrap', '.night-star-plain')).toBe(lit)
    expect(all('.night-share-scene', '.night-star-lit > .night-star-plain + image[data-src*="/night/star.webp"]')).toBe(lit)
    fireEvent.click(screen.getByRole('button', { name: 'Canis Minor: finished' }))
    expect(all('.night-card', '.night-star-plain')).toBe(2)
    act(() => asked.filter((i) => i.src.includes('/night/star.webp')).forEach((i) => i.onload!()))
    expect(all('.night-card', star)).toBe(2)
    expect(all('.night-card', 'circle')).toBe(0)
    expect(all('.night-stage-wrap', '.night-star-plain')).toBe(0)
  })

  it('calls it a shelf, not a felt one', () => {
    expect(readFileSync(join(__dirname, 'SleepMonth.tsx'), 'utf8')).not.toMatch(/felt/i)
  })
})
