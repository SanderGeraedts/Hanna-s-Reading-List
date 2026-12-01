import { useState } from 'react'
import type { Book } from '#/lib/library'
import { birthdayOf, daysInMonth, writeBirthday } from '#/lib/birthday'
import { CELEBRATIONS, isOn } from '#/lib/celebrations'
import { setCelebrationOn, writeCelebrations } from '#/lib/celebrationSettings'
import { monthName } from './common'
import { useBirthday } from './NewBlocks'
import { useCelebrationSettings, useStoredCelebrations } from './useCelebrations'
import { CelebrationsCollection } from './CelebrationsCollection'

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1)

/** A day and a month (`MM-DD`, never a year), saved as soon as both are picked; Clear forgets it. */
function DayMonth({ label, value, onChange }: { label: string; value: string | undefined; onChange: (v: string | undefined) => void }) {
  const [day, setDay] = useState(value ? String(Number(value.slice(3))) : '')
  const [month, setMonth] = useState(value ? value.slice(0, 2) : '')
  const save = (d: string, m: string) => {
    if (d && m && Number(d) <= daysInMonth(Number(m))) onChange(birthdayOf(Number(d), Number(m)))
  }
  return (
    <div className="birthday-controls">
      <span className="small-text">{label}</span>
      <select
        className="input"
        aria-label={`${label}: day`}
        value={day}
        onChange={(e) => {
          setDay(e.target.value)
          save(e.target.value, month)
        }}
      >
        <option value="">Day</option>
        {DAYS.map((d) => (
          <option key={d} value={String(d)}>
            {d}
          </option>
        ))}
      </select>
      <select
        className="input"
        aria-label={`${label}: month`}
        value={month}
        onChange={(e) => {
          setMonth(e.target.value)
          save(day, e.target.value)
        }}
      >
        <option value="">Month</option>
        {MONTHS.map((m) => (
          <option key={m} value={String(m).padStart(2, '0')}>
            {monthName(m)}
          </option>
        ))}
      </select>
      {value && (
        <button
          type="button"
          className="btn small"
          onClick={() => {
            setDay('')
            setMonth('')
            onChange(undefined)
          }}
        >
          Clear
        </button>
      )}
    </div>
  )
}

/**
 * The Celebrations group in 🎨 (Hanna, 29 November 2026): a switch for each celebration, all on
 * by default; her birthday (the same one the Birthday book badge uses) and her dog's birthday;
 * and the way into the Celebrations collection. Everything here stays on this device.
 */
export function CelebrationsSettings({ books }: { books?: Book[] }) {
  const birthday = useBirthday()
  const stored = useStoredCelebrations()
  const settings = useCelebrationSettings()
  const [open, setOpen] = useState(false)
  return (
    <div className="room-row" role="group" aria-label="Celebrations">
      <span className="muted small-text">Celebrations</span>
      {books && (
        <button type="button" className="link-btn small-text xmas-link" onClick={() => setOpen(true)}>
          Celebrations collection ›
        </button>
      )}
      <DayMonth label="Your birthday" value={birthday} onChange={(v) => writeBirthday(v)} />
      <DayMonth label="Your dog's birthday" value={stored.dog} onChange={(v) => writeCelebrations({ ...stored, dog: v })} />
      <details className="celebration-switches" aria-label="Celebration switches">
        <summary className="small-text">Switch celebrations on or off</summary>
        {CELEBRATIONS.map((c) => (
          <label key={c.id} className="room-toggle">
            <input type="checkbox" checked={isOn(c.id, settings)} onChange={(e) => writeCelebrations(setCelebrationOn(stored, c.id, e.target.checked))} />
            <span>
              <span aria-hidden>{c.emoji} </span>
              {c.name}
            </span>
          </label>
        ))}
      </details>
      <p className="muted small-text room-hint">Kept on this device only.</p>
      {open && books && <CelebrationsCollection books={books} settings={settings} onClose={() => setOpen(false)} />}
    </div>
  )
}
