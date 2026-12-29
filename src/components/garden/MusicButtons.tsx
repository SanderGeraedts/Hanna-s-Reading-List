import { useState } from 'react'
import type { MusicPlaces } from '#/lib/garden/musicView'
import { MUSICIAN_SIZE } from '#/lib/garden/musicView'
import { seatLabel } from '#/lib/garden/musicSeen'
import type { Place } from './gardenView'

/**
 * The musicians' buttons over either drawing (T-0156 Design B1): tap or click a musician for a
 * small label, "Violin · Pride and Prejudice", her seat "Oboe · your seat" (or Clarinet, T-0281). One group,
 * "Musicians", with one tab stop: the arrow keys step through them, Enter or Space shows the label.
 */
export function MusicButtons({ places, point, px = 36 }: { places: MusicPlaces; point: (p: { x: number; z: number }) => Place; px?: number }) {
  const [open, setOpen] = useState<string | null>(null)
  const [current, setCurrent] = useState(0)
  const seats = places.seats
  if (!seats.length) return null
  const focus = (i: number) => document.querySelector<HTMLButtonElement>(`[data-musician-button="${seats[i].id}"]`)?.focus()
  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    let to = -1
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') to = Math.max(0, i - 1)
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') to = Math.min(seats.length - 1, i + 1)
    else if (e.key === 'Home') to = 0
    else if (e.key === 'End') to = seats.length - 1
    else if (e.key === 'Escape') setOpen(null)
    if (to < 0) return
    e.preventDefault()
    setCurrent(to)
    focus(to)
  }
  return (
    <div className="garden-music-buttons" role="group" aria-label="Musicians">
      {seats.map((s, i) => {
        // the middle of the musician, half its height above its feet
        const at = point({ x: s.x, z: s.z - MUSICIAN_SIZE * 0.3 })
        const label = seatLabel(s)
        return (
          <div key={s.id} className="garden-music-spot" style={{ left: `${at.left}%`, top: `${at.top}%` }}>
            <button
              type="button"
              className="garden-music-button"
              data-musician-button={s.id}
              style={{ width: px, height: px }}
              tabIndex={i === current ? 0 : -1}
              aria-label={label}
              aria-expanded={open === s.id}
              onFocus={() => setCurrent(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              onClick={() => setOpen(open === s.id ? null : s.id)}
            />
            {open === s.id && (
              <span className="garden-music-label small-text" role="status">
                {label}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}
