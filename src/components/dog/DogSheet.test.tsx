import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useEffect, useState } from 'react'
import type { Extras } from '#/lib/extras'
import { DogContextProvider, useDogState } from './DogContext'
import type { DogApi } from './DogContext'
import { DogSheet } from './DogSheet'

/** Her dog's panels (T-0154 Design §4, §5, §7). Made-up names only. */
afterEach(() => {
  cleanup()
  localStorage.clear()
})

let api: DogApi
function Harness({ start = {}, onSave }: { start?: Extras; onSave: (x: Extras) => void }) {
  const [extras, setExtras] = useState<Extras>(start)
  const dog = useDogState({
    books: [],
    extras,
    saveExtras: (x) => {
      onSave(x)
      setExtras(x)
    },
    signedIn: false,
    ready: true,
  })
  api = dog
  useEffect(() => {}, [dog])
  return (
    <DogContextProvider value={dog}>
      <DogSheet />
    </DogContextProvider>
  )
}

describe('Meet your dog', () => {
  it('saves nothing before Done; closing leaves her not met', () => {
    const save = vi.fn()
    render(<Harness onSave={save} />)
    act(() => api.openPanel(null))
    expect(screen.getByRole('dialog', { name: 'Meet your dog' })).toBeTruthy()
    const done = screen.getByRole('button', { name: 'Done' }) as HTMLButtonElement
    expect(done.disabled).toBe(true)
    fireEvent.change(screen.getByPlaceholderText('Her name'), { target: { value: 'Pip' } })
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(save).not.toHaveBeenCalled()
  })

  it('takes at most 20 characters, and Done saves her and opens "<name> and you"', () => {
    const save = vi.fn()
    render(<Harness onSave={save} />)
    act(() => api.openPanel(null))
    const field = screen.getByPlaceholderText('Her name') as HTMLInputElement
    fireEvent.change(field, { target: { value: 'b'.repeat(25) } })
    expect(field.value).toBe('b'.repeat(20))
    fireEvent.change(field, { target: { value: 'Pip' } })
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(save.mock.calls.at(-1)![0].dog.n).toBe('Pip')
    expect(screen.getByRole('dialog', { name: 'Pip and you' })).toBeTruthy()
  })
})

describe('"<name> and you"', () => {
  it('shows the mood, level, Next line, six care tiles and kind cap line; no points', () => {
    render(<Harness start={{ dog: { n: 'Pip', d: '2026-01-01' } }} onSave={() => {}} />)
    act(() => api.openPanel(null))
    expect(screen.getByText('A bit sleepy today')).toBeTruthy()
    expect(screen.getByText('New friends')).toBeTruthy()
    expect(screen.getByText('Next: Getting to know you')).toBeTruthy()
    expect(screen.getByRole('img', { name: /Friendship: New friends, level 1 of 10\. Just started to Getting to know you\./ })).toBeTruthy()
    for (const w of ['Walk', 'Pet', 'Bath', 'Brush', 'Biscuit', 'Fetch']) expect(screen.getAllByText(w).length).toBeGreaterThan(0)
    expect(screen.queryByText('Treat')).toBeNull()
    expect(screen.getByText('Clean ✓')).toBeTruthy()
    const pet = () => screen.getByRole('button', { name: /^Pet, \d of 3 today$/ })
    fireEvent.click(pet())
    expect(screen.getByText('She loves it!')).toBeTruthy()
    fireEvent.click(pet())
    fireEvent.click(pet())
    fireEvent.click(pet())
    expect(screen.getByText('She loves it! Friendship grows again tomorrow.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Sit' })).toBeTruthy()
    expect(screen.getByText('Learns at Sniff buddies')).toBeTruthy()
    expect(screen.getByText('A secret for Best friends')).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/points?\b/i)
  })
})
