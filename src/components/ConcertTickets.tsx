import type { Concert } from '#/lib/concerts'
import { concertWhen } from '#/lib/concerts'

/**
 * Her concert tickets (Hanna, 5 December 2026): the morning after each concert a ticket joins the
 * Concerts page of her Celebrations album, with the concert's name and date, newest first. Worked
 * out from her concerts; nothing more is saved.
 */
export function ConcertTickets({ tickets }: { tickets: readonly Concert[] }) {
  if (!tickets.length) return <p className="xmas-empty">The morning after a concert, its ticket is kept here.</p>
  return (
    <ul className="concert-tickets" aria-label="Concert tickets">
      {tickets.map((c) => (
        <li key={c.i} className="concert-ticket">
          <span className="concert-ticket-stub" aria-hidden>
            🎼
          </span>
          <span className="concert-ticket-body">
            <span className="concert-ticket-kind">Admit one · Oboe</span>
            <strong className="concert-ticket-name">{c.n}</strong>
            <span className="concert-ticket-when">{concertWhen(c)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
