import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { DEFAULT_ROOM, cleanRoom } from '#/lib/room'
import type { Room } from '#/lib/room'
import { MOOD_FILES, moodOf, nextNote, noteGap, WOODWIND_SCALE } from '#/lib/sounds'
import { CalmSounds } from './CalmSounds'
import { RoomPanel } from '../RoomPanel'
import { SoundSettings } from '../settings/SoundSettings'

/** Calm reading sounds (T-0156 Done when 1, 3, 8; D-0128). */

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('the switch', () => {
  it('is off on a fresh device and in an older saved room', () => {
    expect(DEFAULT_ROOM.calmSounds).toBe(false)
    expect(cleanRoom({}).calmSounds).toBe(false)
    expect(cleanRoom({ calmSounds: 'yes' }).calmSounds).toBe(false)
    expect(cleanRoom({ calmSounds: true }).calmSounds).toBe(true)
    expect(cleanRoom({ soundVolume: 7 }).soundVolume).toBe(1)
    expect(cleanRoom({ soundMix: 'loud' }).soundMix).toBe('both')
  })

  it('creates no audio context and fetches nothing while off', () => {
    const made = vi.fn()
    const fetched = vi.fn()
    vi.stubGlobal('AudioContext', class {
      constructor() {
        made()
      }
    })
    vi.stubGlobal('fetch', fetched)
    render(<CalmSounds on={false} mix="both" volume={0.25} />)
    fireEvent.pointerDown(window)
    fireEvent.keyDown(window, { key: 'a' })
    expect(made).not.toHaveBeenCalled()
    expect(fetched).not.toHaveBeenCalled()
  })

  it('shows no Music corner under Your room (it left the room, D-0133) and Calm reading sounds (off) under Sounds, with the iPhone hint', () => {
    function Panel() {
      const [room, setRoom] = useState<Room>(DEFAULT_ROOM)
      return (
        <>
          <RoomPanel room={room} onRoom={setRoom} onClose={() => {}} />
          <SoundSettings room={room} onRoom={setRoom} />
        </>
      )
    }
    render(<Panel />)
    const yours = screen.getByRole('group', { name: 'Your room' })
    expect(within(yours).queryByRole('checkbox', { name: 'Music corner' })).toBeNull()
    const sounds = screen.getByRole('group', { name: 'Sounds' })
    const box = within(sounds).getByRole('checkbox', { name: 'Calm reading sounds' }) as HTMLInputElement
    expect(box.checked).toBe(false)
    expect(document.getElementById(box.getAttribute('aria-describedby')!)!.textContent).toBe('On an iPhone in silent mode it may stay quiet.')
    expect(screen.queryByRole('radiogroup', { name: 'Sounds to play' })).toBeNull()
    fireEvent.click(box)
    expect(screen.getByRole('radiogroup', { name: 'Sounds to play' })).toBeTruthy()
    expect((screen.getByRole('radio', { name: 'Both' }) as HTMLElement).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByRole('slider', { name: 'Volume' })).toBeTruthy()
  })
})

describe('what plays', () => {
  it('follows the room: spring birds, summer birds by day and crickets at night, autumn rain, winter wind', () => {
    expect(moodOf(new Date(2026, 3, 10, 12))).toBe('spring-birds')
    expect(moodOf(new Date(2026, 6, 10, 12))).toBe('spring-birds')
    expect(moodOf(new Date(2026, 6, 10, 22))).toBe('summer-evening')
    expect(moodOf(new Date(2026, 9, 10, 12))).toBe('autumn-rain')
    expect(moodOf(new Date(2026, 11, 10, 12))).toBe('winter-wind')
  })
  it('keeps the woodwinds slow, sparse and inside a calm scale', () => {
    let n = 3
    for (const r of [0, 0.5, 0.85, 0.95, 0.1, 0.1, 0.1, 0.1]) {
      n = nextNote(n, r)
      expect(n).toBeGreaterThanOrEqual(0)
      expect(n).toBeLessThan(WOODWIND_SCALE.length)
    }
    expect(noteGap(0)).toBeGreaterThanOrEqual(2.5)
    expect(noteGap(1)).toBeLessThanOrEqual(6)
  })
})

describe('the bundled recordings (D-0128 §5)', () => {
  const dir = join(process.cwd(), 'public', 'sounds')
  const files = readdirSync(dir).filter((f) => f.endsWith('.wav'))
  const credits = readFileSync(join(dir, 'CREDITS.md'), 'utf8')
  it('lists every recording in the credits with a source, an author and CC0', () => {
    expect(files.length).toBeGreaterThan(0)
    for (const f of files) {
      const row = credits.split('\n').find((l) => l.includes(`\`${f}\``))
      expect(row, f).toBeDefined()
      expect(row).toMatch(/https:\/\//)
      expect(row).toMatch(/CC0 1\.0/)
    }
    for (const path of Object.values(MOOD_FILES)) expect(files).toContain(path!.split('/').pop())
  })
  it('add up to at most 1 MB', () => {
    const total = files.reduce((n, f) => n + statSync(join(dir, f)).size, 0)
    expect(total).toBeLessThanOrEqual(1024 * 1024)
  })
})
