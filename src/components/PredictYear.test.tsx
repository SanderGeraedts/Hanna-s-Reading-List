import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { demoGuess } from '#/lib/predictYear'
import { GuessReveal, usePredictWaiting } from './PredictYear'

vi.mock('#/server/games', () => ({ loadRoom: vi.fn(() => Promise.resolve({ kept: false })), saveRoom: vi.fn(() => Promise.resolve({ kept: false })) }))

function Waiting({ today }: { today: string }) {
  return <div>{usePredictWaiting([], 'acc-test', today, true) ?? 'nothing'}</div>
}

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('🔮 Predict your year (T-0253)', () => {
  it('takes four guesses one at a time, keeps each on the device, and seals them', () => {
    render(<Waiting today="2027-01-03" />)
    expect(screen.getByText('Predict your 2027')).toBeTruthy()
    expect(screen.getByText(/step 1 of 4/)).toBeTruthy()
    expect(screen.getByText('Four guesses, just for fun. Sneak peek in July, answers on 31 December.')).toBeTruthy()
    const field = screen.getByLabelText('How many sleep reads will you finish?')
    expect(screen.getByRole('button', { name: 'Guess' })).toHaveProperty('disabled', true)
    fireEvent.change(field, { target: { value: '25' } })
    fireEvent.submit(field.closest('form')!)
    // focus moves to the next question
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Which month will you read the most pages?' }))
    expect(screen.getByText('Guessed so far: Sleep reads 25')).toBeTruthy()
    const months = screen.getByRole('group', { name: 'Which month will you read the most pages?' })
    expect(within(months).getAllByRole('button')).toHaveLength(12)
    fireEvent.click(within(months).getByRole('button', { name: 'March' }))
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    fireEvent.change(screen.getByLabelText('How big will your pile be on 31 December?'), { target: { value: '40' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guess' }))
    // the check screen
    expect(screen.getByText('Sleep reads: 25')).toBeTruthy()
    expect(screen.getByText('Best month: March')).toBeTruthy()
    expect(screen.getByText('skipped')).toBeTruthy()
    const saved = JSON.parse(localStorage.getItem('hannas-reading-list:guess:acc-test')!)
    expect(saved['2027']).toMatchObject({ s: 25, m: 3, f: null, p: 40 })
    expect(saved['2027'].sealed).toBeUndefined()
    fireEvent.click(screen.getByRole('button', { name: 'Seal them' }))
    expect(screen.getByText(/Sealed! You'll see how you did in your 2027 story on 31 December/)).toBeTruthy()
    expect(JSON.parse(localStorage.getItem('hannas-reading-list:guess:acc-test')!)['2027'].sealed).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'OK' }))
    expect(screen.getByText('nothing')).toBeTruthy()
  })

  it('opens at the next step after leaving halfway; all four skipped saves the year as no guesses', () => {
    localStorage.setItem('hannas-reading-list:guess:acc-test', JSON.stringify({ 2027: { s: null, m: 4, at: 5 } }))
    render(<Waiting today="2027-01-14" />)
    expect(screen.getByText(/step 3 of 4/)).toBeTruthy()
    expect(screen.getByText('Guessed so far: Best month April')).toBeTruthy()
    act(() => {
      localStorage.setItem('hannas-reading-list:guess:acc-test', JSON.stringify({ 2027: { s: null, m: null, f: null, at: 6 } }))
    })
    cleanup()
    render(<Waiting today="2027-01-14" />)
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(screen.getByText("No guesses this year. That's fine!")).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'OK' }))
    expect(screen.getByText('nothing')).toBeTruthy()
    expect(JSON.parse(localStorage.getItem('hannas-reading-list:guess:acc-test')!)['2027'].sealed).toBeGreaterThan(0)
  })

  it('is gone after 14 January, sealed or not', () => {
    render(<Waiting today="2027-01-15" />)
    expect(screen.getByText('nothing')).toBeTruthy()
  })

  it('the July sneak peek shows the guesses without verdicts, once', () => {
    localStorage.setItem('hannas-reading-list:guess:acc-test', JSON.stringify({ 2027: demoGuess(2027) }))
    render(<Waiting today="2027-07-01" />)
    expect(screen.getByText('Sneak peek: halfway through 2027')).toBeTruthy()
    expect(screen.getByText('Sleep reads · you guessed 25 · so far 0')).toBeTruthy()
    expect(screen.queryByText(/Spot on|Close|Not even close/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Back in the envelope' }))
    expect(screen.getByText('nothing')).toBeTruthy()
    cleanup()
    render(<Waiting today="2027-07-02" />)
    expect(screen.getByText('nothing')).toBeTruthy()
  })

  it('the reveal: one row per guess with a verdict in words, read as one sentence', () => {
    render(<GuessReveal books={[]} year={2027} guess={{ s: 0, m: 3, f: null, p: 2, sealed: 1, at: 1 }} />)
    const rows = screen.getAllByRole('listitem')
    expect(rows).toHaveLength(3)
    expect(rows[0].textContent).toContain('Sleep reads: you guessed 0, it was 0. Spot on.')
    expect(rows[0].textContent).toContain('Spot on! 🎯')
    expect(rows[1].textContent).toContain('You guessed March · It was no pages read')
    expect(rows[1].textContent).toContain('Not even close 🙈')
    expect(rows[2].textContent).toContain('Close 👌')
    expect(screen.getByText('Good guessing!')).toBeTruthy()
  })
})
