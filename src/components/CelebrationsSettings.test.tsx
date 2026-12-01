import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { CELEBRATIONS_KEY, readCelebrations } from '#/lib/celebrationSettings'
import { CelebrationsSettings } from './CelebrationsSettings'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('the Celebrations group in 🎨', () => {
  it('has every celebration switched on by default, and switches one off on this device', () => {
    render(<CelebrationsSettings books={[]} />)
    const halloween = screen.getByRole('checkbox', { name: /Halloween/ }) as HTMLInputElement
    expect(halloween.checked).toBe(true)
    fireEvent.click(halloween)
    expect(readCelebrations().off).toEqual(['halloween'])
    expect((screen.getByRole('checkbox', { name: /Halloween/ }) as HTMLInputElement).checked).toBe(false)
  })
  it("keeps her dog's birthday as a day and a month on this device", () => {
    render(<CelebrationsSettings />)
    fireEvent.change(screen.getByLabelText("Your dog's birthday: day"), { target: { value: '3' } })
    fireEvent.change(screen.getByLabelText("Your dog's birthday: month"), { target: { value: '09' } })
    expect(JSON.parse(localStorage.getItem(CELEBRATIONS_KEY)!)).toEqual({ off: [], dog: '09-03' })
  })
})
