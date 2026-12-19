import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HomePage } from './HomePage'
import type { Home } from '#/lib/home/store'
import { emptyDone } from '#/lib/home/store'

afterEach(cleanup)

let saved: Home | undefined
function Harness({ start, today, heard = true }: { start?: Home; today: string; heard?: boolean }) {
  const [home, setHome] = useState<Home | undefined>(start)
  return (
    <HomePage
      home={home}
      heard={heard}
      signedIn
      today={today}
      onChange={(change) =>
        setHome((h) => {
          saved = change(h)
          return saved
        })
      }
    />
  )
}

describe('🐨 Home (T-0247)', () => {
  it('first visit: names the koala, sets the numbers, starts today', () => {
    render(<Harness today="2026-12-19" />)
    expect(screen.getByText('A baby koala has moved in! What shall we call it?')).toBeTruthy()
    const button = screen.getByRole('button', { name: "That's its name" }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText("Koala's name"), { target: { value: 'Gumnut' } })
    fireEvent.click(button)
    expect(screen.getByText('Welcome home, Gumnut!')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Jobs per day' }))
    fireEvent.click(screen.getByRole('button', { name: 'One more on Saturday' }))
    fireEvent.click(screen.getByRole('button', { name: 'Start today' }))
    expect(screen.getByRole('heading', { name: 'Today, Saturday 19 December' })).toBeTruthy()
    expect(screen.getByText('4 jobs today')).toBeTruthy()
    expect(saved?.w).toBe('2222141')
    expect(screen.getByRole('img', { name: 'Gumnut, a baby koala, in a eucalyptus tree with 0 leaves' })).toBeTruthy()
  })

  it('a tick says the leaves, grows the tree, and Undo takes them back', () => {
    vi.useFakeTimers()
    render(<Harness today="2026-12-21" start={{ n: 'Gumnut', w: '2222131', d: emptyDone() }} />)
    const list = screen.getByRole('heading', { name: /^Today/ }).closest('section')!
    const boxes = within(list).getAllByRole('checkbox')
    expect(boxes).toHaveLength(2)
    fireEvent.click(boxes[0])
    const status = screen.getByRole('status')
    expect(status.textContent).toMatch(/^\+[12] 🍃 for Gumnut/)
    expect(saved?.l).toBeGreaterThan(0)
    fireEvent.click(within(status).getByRole('button', { name: 'Undo' }))
    expect(saved?.l).toBeUndefined()
    // after 10 seconds the tick stays
    fireEvent.click(boxes[0])
    act(() => vi.advanceTimersByTime(10_001))
    expect(within(status).queryByRole('button', { name: 'Undo' })).toBeNull()
    expect((within(list).getAllByRole('checkbox')[0] as HTMLInputElement).disabled).toBe(true)
    vi.useRealTimers()
  })

  it('a switched-off job leaves today’s list at once', () => {
    render(<Harness today="2026-12-21" start={{ n: 'Gumnut', w: '2222131', d: emptyDone() }} />)
    const list = () => screen.getByRole('heading', { name: /^Today/ }).closest('section')!
    const first = within(list()).getAllByRole('checkbox')[0]
    const text = document.querySelector(`label[for="${first.id}"] .home-job`)!.textContent!
    fireEvent.click(screen.getByRole('button', { name: '🧹 Jobs' }))
    const room = document.querySelector(`label[for="${first.id}"] .home-chip`)!.textContent!
    const group = screen.getByRole('heading', { name: room, level: 3 }).parentElement!
    fireEvent.click(within(group).getByRole('switch', { name: new RegExp(text) }))
    expect(within(list()).getAllByRole('checkbox')).toHaveLength(1)
    expect(screen.getByText('1 job switched off')).toBeTruthy()
  })

  it('Saturday asks about the oboe; yes puts the bike battery on Tuesday', () => {
    const { unmount } = render(<Harness today="2026-12-19" start={{ n: 'Gumnut', w: '2222131', d: emptyDone() }} />)
    expect(screen.getByText('🎵 Do you have an oboe lesson in the morning next week?')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Yes' }))
    expect(screen.getByText("Got it. 'Charge the bike battery' will be on Tuesday's list.")).toBeTruthy()
    const afterSat = saved!
    unmount()
    render(<Harness today="2026-12-22" start={afterSat} />)
    expect(screen.getByText('Charge the bike battery')).toBeTruthy()
    expect(screen.getByText('Oboe')).toBeTruthy()
  })

  it('a rest day shows the rest-day line and the koala naps', () => {
    render(<Harness today="2026-12-20" start={{ n: 'Gumnut', w: '2222130', d: emptyDone() }} />)
    expect(screen.getByText(/Koala rest day\. Gumnut is napping in the tree, and you can too\./)).toBeTruthy()
  })

  it('waits for her saved extras before drawing anything', () => {
    render(<Harness today="2026-12-21" heard={false} />)
    expect(screen.getByText("Getting today's jobs…")).toBeTruthy()
  })
})

describe('🐨 Home focus goes to what replaces the pressed button (T-0247 review)', () => {
  const start = (): Home => ({ n: 'Gumnut', w: '2222131', d: emptyDone() })

  it('Start today: focus on Today’s heading', () => {
    render(<Harness today="2026-12-19" start={{ n: 'Gumnut', d: emptyDone() }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Start today' }))
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Today, Saturday 19 December' }))
  })

  it('Undo: focus on the job’s own checkbox', () => {
    render(<Harness today="2026-12-21" start={start()} />)
    const list = screen.getByRole('heading', { name: /^Today/ }).closest('section')!
    const second = within(list).getAllByRole('checkbox')[1]
    fireEvent.click(second)
    const status = screen.getByRole('status')
    // the leaves line sits right under Today's list, above Laundry
    expect(list.nextElementSibling).toBe(status)
    fireEvent.click(within(status).getByRole('button', { name: 'Undo' }))
    expect(document.activeElement).toBe(second)
    expect((second as HTMLInputElement).checked).toBe(false)
  })

  it('oboe Yes or No: focus on the answer line, which is read out; Change: back on the question', () => {
    render(<Harness today="2026-12-19" start={start()} />)
    fireEvent.click(screen.getByRole('button', { name: 'No' }))
    expect(document.activeElement?.textContent).toMatch(/^Got it, no bike battery this week\./)
    fireEvent.click(screen.getByRole('button', { name: 'Change' }))
    expect(document.activeElement?.textContent).toBe('🎵 Do you have an oboe lesson in the morning next week?')
    fireEvent.click(screen.getByRole('button', { name: 'Yes' }))
    expect(document.activeElement?.textContent).toMatch(/^Got it\. 'Charge the bike battery' will be on Tuesday's list\./)
  })

  it('Move this wash: the choice gets focus; Cancel back on Move this wash; Move on what is left', () => {
    render(<Harness today="2026-12-21" start={start()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Move this wash' }))
    expect((document.activeElement as HTMLInputElement).type).toBe('radio')
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Move this wash' }))
    fireEvent.click(screen.getByRole('button', { name: 'Move this wash' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Wednesday' }))
    fireEvent.click(screen.getByRole('button', { name: 'Move' }))
    expect(screen.queryByRole('button', { name: 'Move this wash' })).toBeNull()
    // the wash left today: focus on the line that says where it went
    expect(document.activeElement).toBe(screen.getByRole('status'))
    expect(screen.getByRole('status').textContent).toBe('Moved to Wednesday.')
  })
})
