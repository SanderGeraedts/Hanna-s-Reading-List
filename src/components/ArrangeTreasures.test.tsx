import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { ArrangeTreasures } from './ArrangeTreasures'
import { arrangeShelf } from '#/lib/shelfArrange'
import { placeTreasure, treasureToCollection } from '#/lib/arrangeStore'
import type { Arrangement } from '#/lib/arrangeStore'
import type { Treasure } from '#/lib/shelfTreasures'

/** Arrange treasures (Hanna, 5 December 2026): the tray. */

afterEach(cleanup)

const sword: Treasure = { key: 'keepsake:a', group: 'keepsake', kind: 'sword', emoji: '⚔️', label: 'A sword from A', bookIds: ['a'], day: '2026-11-01' }
const letter: Treasure = { key: 'celebration:sinterklaas:2026', group: 'celebration', kind: 'choc-letter', emoji: '🍫', label: 'A chocolate letter H from Sinterklaas 2026', bookIds: ['b'], day: '2026-12-01', until: '2026-12-20' }

function Tray({ onDone = () => {} }: { onDone?: () => void }) {
  const [a, setA] = useState<Arrangement | undefined>()
  const [picked, setPicked] = useState<string | null>(null)
  const arranged = arrangeShelf([letter, sword], a, '2026-12-05')
  return (
    <>
      <ArrangeTreasures
        arranged={arranged}
        picked={picked}
        onPick={setPicked}
        onToCollection={(k) => {
          setA((x) => treasureToCollection(x, k, 2))
          setPicked(null)
        }}
        onReset={() => setA(undefined)}
        canReset={!!a}
        onDone={onDone}
      />
      {/* stands in for a tap on a book on the 3D shelf */}
      <button type="button" onClick={() => picked && (setA((x) => placeTreasure(x, picked, 'z', 3)), setPicked(null))}>
        book z
      </button>
    </>
  )
}

describe('the Arrange treasures tray', () => {
  it('a press picks a treasure up; the hint says to tap a book; a book puts it there, marked as hers', () => {
    render(<Tray />)
    expect(screen.getByText(/On your shelf · 2/)).toBeTruthy()
    const chip = screen.getByRole('button', { name: /A sword from A/ })
    fireEvent.pointerDown(chip, { button: 0 })
    expect(chip.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText(/now tap the book it should stand next to/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'book z' }))
    expect(screen.getByRole('button', { name: /A sword from A/ }).getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByLabelText('placed by you')).toBeTruthy()
  })

  it('Back to the collection takes the picked one off the shelf; Let the shelf choose undoes it', () => {
    render(<Tray />)
    const back = screen.getByRole('button', { name: 'Back to the collection' }) as HTMLButtonElement
    expect(back.disabled).toBe(true)
    fireEvent.pointerDown(screen.getByRole('button', { name: /chocolate letter/ }), { button: 0 })
    expect(back.disabled).toBe(false)
    fireEvent.pointerUp(back)
    expect(screen.getByText(/On your shelf · 1/)).toBeTruthy()
    expect(screen.getByText(/In the collection · 1/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Let the shelf choose' }))
    expect(screen.getByText(/On your shelf · 2/)).toBeTruthy()
  })

  it('from the keyboard: Enter picks it up; Esc puts it down, then closes', () => {
    const onDone = vi.fn()
    render(<Tray onDone={onDone} />)
    const chip = screen.getByRole('button', { name: /A sword from A/ })
    fireEvent.click(chip, { detail: 0 })
    expect(chip.getAttribute('aria-pressed')).toBe('true')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(chip.getAttribute('aria-pressed')).toBe('false')
    expect(onDone).not.toHaveBeenCalled()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onDone).toHaveBeenCalled()
  })
})
