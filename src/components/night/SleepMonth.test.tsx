import { act, cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('#/server/shelf', () => ({ loadShelf: async () => null, saveShelf: async () => ({ updated: 't' }) }))

const { SleepMonthShelf } = await import('./SleepMonth')
const { demoShelf } = await import('#/lib/devDemo')

afterEach(cleanup)

/** 🌙 Sleep read of the month's shelf (T-0258): the sleeping moon's month in capitals, like the blankets' JAN, FEB. */
describe('the sleep-read shelf', () => {
  it('writes the moon’s month in capitals', () => {
    const today = '2027-08-02'
    const { container } = render(<SleepMonthShelf books={demoShelf(today)} accountId={null} today={today} />)
    const names = [...container.querySelectorAll('.sleep-month-spot.moon .sleep-month-name')].map((n) => n.textContent)
    expect(names.length).toBeGreaterThan(0)
    for (const n of names) expect(n).toMatch(/^[A-Z]{3}$/)
  })

  it('asks for its pictures only once it comes into view, and only for the months shown (T-0304)', () => {
    const asked: string[] = []
    vi.stubGlobal(
      'Image',
      class {
        set src(to: string) {
          asked.push(to.replace(/\?.*/, ''))
        }
      },
    )
    let see = (_: boolean) => {}
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(tell: (e: { isIntersecting: boolean }[]) => void) {
          see = (isIntersecting) => tell([{ isIntersecting }])
        }
        observe() {}
        disconnect() {}
      },
    )
    const today = '2027-08-02'
    const { container } = render(<SleepMonthShelf books={demoShelf(today)} accountId={null} today={today} />)
    act(() => see(false))
    expect(asked).toEqual([])
    // plain blankets with their months until then
    const words = () => [...container.querySelectorAll('.sleep-month-blanket text')].map((t) => t.textContent)
    const before = words()
    expect(before.length).toBeGreaterThan(0)
    act(() => see(true))
    vi.unstubAllGlobals()
    expect(asked.length).toBeGreaterThan(0)
    expect(new Set(asked).size).toBe(asked.length)
    for (const a of asked) expect(a).toMatch(/^\/night\/(blanket-\d+|sleepmoon)\.webp$/)
    expect(asked.filter((a) => a.includes('blanket')).length).toBeLessThanOrEqual(before.length)
    expect(words()).toEqual(before)
  })
})
