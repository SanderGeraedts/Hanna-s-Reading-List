import { useState } from 'react'
import type { FormEvent } from 'react'
import { MAX_CONCERT_NAME, concertIn, concertTickets, concertWhen, concertsOf, isConcertDay, isConcertTime, nextConcert, withConcert, withoutConcert } from '#/lib/concerts'
import type { Concert } from '#/lib/concerts'

/** A change to her concerts: from the list as it is now to the new one. */
export type ConcertsChange = (change: (list: Concert[] | undefined) => Concert[] | undefined) => void

/**
 * Her concerts on the 🎻 Orchestra page (Hanna, 5 December 2026): the next one, the ones after it,
 * "+ Add a concert" (a name, a date and a time) and Change or Delete on each. Deleting asks first.
 * Concerts that have been stay as tickets in her Celebrations album.
 */
export function ConcertsCard({ concerts, today, onChange }: { concerts?: Concert[]; today: string; onChange?: ConcertsChange }) {
  const next = nextConcert(concerts, today)
  const later = concertsOf(concerts).filter((c) => c.d >= today && c.i !== next?.i)
  const tickets = concertTickets(concerts, today).length
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const editingConcert = editing && editing !== 'new' ? concertsOf(concerts).find((c) => c.i === editing) : undefined

  const row = (c: Concert, big = false) =>
    editing === c.i ? (
      <li key={c.i} className="concert-row">
        <ConcertForm concert={c} onCancel={() => setEditing(null)} onSave={(v) => save({ ...v, id: c.i })} />
      </li>
    ) : (
      <li key={c.i} className={`concert-row${big ? ' next' : ''}`}>
        <span className="concert-what">
          <strong>{c.n}</strong>
          <br />
          <span className="small-text">{concertWhen(c)}</span> <span className="muted small-text">· {concertIn(c, today)}</span>
        </span>
        {onChange &&
          (deleting === c.i ? (
            <span className="concert-actions" role="group" aria-label={`Delete ${c.n}?`}>
              <span className="small-text">Delete it?</span>
              <button
                type="button"
                className="btn small"
                onClick={() => {
                  onChange((list) => withoutConcert(list, c.i))
                  setDeleting(null)
                }}
              >
                Yes, delete
              </button>
              <button type="button" className="btn small" onClick={() => setDeleting(null)}>
                Keep it
              </button>
            </span>
          ) : (
            <span className="concert-actions">
              <button type="button" className="btn small" aria-label={`Change ${c.n}`} onClick={() => setEditing(c.i)}>
                Change
              </button>
              <button type="button" className="btn small" aria-label={`Delete ${c.n}`} onClick={() => setDeleting(c.i)}>
                Delete
              </button>
            </span>
          ))}
      </li>
    )

  function save(v: { id?: string; day: string; time: string; name: string }) {
    onChange?.((list) => withConcert(list, { id: v.id, day: v.day, time: v.time || undefined, name: v.name }))
    setEditing(null)
  }

  return (
    <section className="dash-card orchestra-concerts" aria-labelledby="orchestra-concerts-title">
      <div className="dash-card-head">
        <h2 id="orchestra-concerts-title">{next ? 'Next concert' : 'Your concerts'}</h2>
        {tickets > 0 && (
          <span className="muted small-text">
            🎟️ {tickets} {tickets === 1 ? 'ticket' : 'tickets'} in your Celebrations album
          </span>
        )}
      </div>
      {next ? (
        <ul className="concert-list">{row(next, true)}</ul>
      ) : (
        editing !== 'new' && <p className="muted small-text">Add your next concert: a countdown on your dashboard, a 🎼 on the calendar and a gala here on the day.</p>
      )}
      {later.length > 0 && (
        <>
          <h3 className="small-text concert-later">After that</h3>
          <ul className="concert-list">{later.map((c) => row(c))}</ul>
        </>
      )}
      {onChange &&
        (editing === 'new' ? (
          <ConcertForm onCancel={() => setEditing(null)} onSave={save} />
        ) : (
          !editingConcert && (
            <button type="button" className="btn small concert-add" onClick={() => setEditing('new')}>
              + Add a concert
            </button>
          )
        ))}
    </section>
  )
}

/** The little form: name, date and time; Save only once the name and the date are there. */
function ConcertForm({ concert, onSave, onCancel }: { concert?: Concert; onSave: (v: { day: string; time: string; name: string }) => void; onCancel: () => void }) {
  const [name, setName] = useState(concert?.n ?? '')
  const [day, setDay] = useState(concert?.d ?? '')
  // a new concert starts at 20:00; changing one without a time keeps it without one
  const [time, setTime] = useState(concert ? (concert.t ?? '') : '20:00')
  const ok = name.trim().length > 0 && isConcertDay(day) && (time === '' || isConcertTime(time))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (ok) onSave({ day, time, name: name.trim() })
  }
  return (
    <form className="concert-form" onSubmit={submit} aria-label={concert ? `Change ${concert.n}` : 'Add a concert'}>
      <label className="small-text">
        Name
        <input className="input" type="text" value={name} maxLength={MAX_CONCERT_NAME} placeholder="Winter concert" onChange={(e) => setName(e.target.value)} autoFocus />
      </label>
      <label className="small-text">
        Date
        <input className="input" type="date" value={day} onChange={(e) => setDay(e.target.value)} />
      </label>
      <label className="small-text">
        Time
        <input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      </label>
      <span className="concert-form-buttons">
        <button type="submit" className="btn small primary" disabled={!ok}>
          Save
        </button>
        <button type="button" className="btn small" onClick={onCancel}>
          Cancel
        </button>
      </span>
    </form>
  )
}
