import { cleanup, render } from '@testing-library/react'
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
})
