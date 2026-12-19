import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Book } from '#/lib/library'
import { LETTERS } from '#/lib/alphabet'
import { softYarn } from '#/lib/azScarf'
import { AzScarf, scarfSeenKey } from './AzScarf'
import { AzPlanPage } from './AzPlanPage'

/** "Your scarf" on the A–Z plan page (T-0249). */

const TODAY = '2026-12-19'
let n = 0
const read = (title: string, day: string, over: Partial<Book> = {}): Book => ({
  id: `b${++n}`,
  title,
  authors: ['Someone'],
  color: '#7b2d26',
  status: 'read',
  addedAt: 0,
  finished: [day],
  ...over,
})
/** the first `count` letters, one a week from 5 January */
const letters = (count: number) =>
  LETTERS.slice(0, count).map((l, i) => read(`${l}${l.toLowerCase()} tale`, `2026-${String(1 + Math.floor(i / 4)).padStart(2, '0')}-${String(5 + (i % 4) * 7).padStart(2, '0')}`))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-19T10:00:00'))
  localStorage.clear()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('AzScarf', () => {
  it('with nothing finished: the needle and the empty sentence, no picture', () => {
    const { container } = render(<AzScarf books={[]} year={2027} today={TODAY} />)
    expect(screen.getByText('Your scarf starts with your first letter.')).toBeTruthy()
    expect(screen.queryByRole('img')).toBeNull()
    expect(container.querySelector('.azscarf-needle')!.getAttribute('aria-hidden')).not.toBeNull()
  })

  it('knits a stripe per finished letter in finish order, the letter stitched in, with one name for a screen reader', () => {
    const books = [read('Nettle', '2026-03-02'), read('Circe', '2026-03-03', { color: '#1f4e5f' }), read('Amber', '2026-01-09', { color: '' })]
    const { container } = render(<AzScarf books={books} year={2026} today={TODAY} />)
    const img = screen.getByRole('img')
    expect(img.getAttribute('aria-label')).toBe('Your scarf: 3 of 26 letters, knitted in this order: A, N, C.')
    const stripes = [...container.querySelectorAll<HTMLElement>('.azscarf-stripe')]
    expect(stripes.map((s) => s.textContent)).toEqual(['A', 'N', 'C'])
    expect(stripes[1].getAttribute('title')).toBe('N · Nettle · 2 Mar')
    expect(stripes[2].style.getPropertyValue('--yarn')).toBe(softYarn('#1f4e5f'))
    expect(stripes[0].style.getPropertyValue('--yarn')).toBe('#f5efe6')
    // the count line is in the name already
    const count = screen.getByText('3 of 26 letters')
    expect(count.closest('[aria-hidden]')).toBeTruthy()
    expect(container.querySelector('.azscarf-needle')).toBeTruthy()
    expect(container.querySelector('.azscarf-tassels')).toBeNull()
    expect(screen.queryByText('Finished!')).toBeNull()
    // stripes are not buttons and take no focus
    expect(container.querySelector('.azscarf-body button, .azscarf-body [tabindex]')).toBeNull()
  })

  it('at 25 letters: "25 of 26 letters", no tassels', () => {
    const { container } = render(<AzScarf books={letters(25)} year={2026} today={TODAY} />)
    expect(screen.getByText('25 of 26 letters')).toBeTruthy()
    expect(container.querySelector('.azscarf-tassels')).toBeNull()
  })

  it('at 26 letters: tassels on both ends, Finished! with the day, the needle gone', () => {
    const books = letters(26)
    const { container } = render(<AzScarf books={books} year={2026} today={TODAY} />)
    expect(container.querySelectorAll('.azscarf-tassels')).toHaveLength(2)
    expect(container.querySelector('.azscarf-needle')).toBeNull()
    expect(screen.getByText('Finished!').className).toContain('knit-tag-new')
    // the 26th letter, Z, was done on 12 July
    expect(screen.getByText('12 Jul')).toBeTruthy()
    expect(screen.queryByText(/of 26 letters/)).toBeNull()
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      `Your scarf is finished: all 26 letters, knitted in this order: ${LETTERS.join(', ')}, finished 12 July.`,
    )
  })

  it('a stripe new since this device last looked knits in once; on a first visit nothing does', () => {
    const books = letters(3)
    const first = render(<AzScarf books={books} year={2026} today={TODAY} />)
    expect(first.container.querySelectorAll('.azscarf-stripe.new')).toHaveLength(0)
    expect(localStorage.getItem(scarfSeenKey(2026))).toBe('3')
    first.unmount()
    const more = [...books, read('Dd tale', '2026-05-01')]
    const again = render(<AzScarf books={more} year={2026} today={TODAY} />)
    const fresh = [...again.container.querySelectorAll('.azscarf-stripe.new')]
    expect(fresh.map((s) => s.textContent)).toEqual(['D'])
    expect(localStorage.getItem(scarfSeenKey(2026))).toBe('4')
  })

  it('the tassels swing only when the 26th letter is new', () => {
    localStorage.setItem(scarfSeenKey(2026), '25')
    const { container, unmount } = render(<AzScarf books={letters(26)} year={2026} today={TODAY} />)
    expect(container.querySelectorAll('.azscarf-tassels.swing')).toHaveLength(2)
    unmount()
    const again = render(<AzScarf books={letters(26)} year={2026} today={TODAY} />)
    expect(again.container.querySelectorAll('.azscarf-tassels.swing')).toHaveLength(0)
  })
})

describe('the A–Z plan page', () => {
  it('shows "Your scarf" between Letters and Start days, for the year it shows', () => {
    render(
      <AzPlanPage
        books={[read('Ember', '2026-04-01')]}
        year={2026}
        onYear={() => {}}
        onBack={() => {}}
        onShowBook={() => {}}
        onUpdate={() => {}}
        onAddBook={() => {}}
      />,
    )
    const titles = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(titles).toEqual(['Letters', 'Your scarf', 'Start days'])
    expect(screen.getByRole('region', { name: 'Your scarf' })).toBeTruthy()
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Your scarf: 1 of 26 letters, knitted in this order: E.')
  })
})
