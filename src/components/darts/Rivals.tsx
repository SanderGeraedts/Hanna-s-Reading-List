import { createContext, useContext } from 'react'
import type { RivalProfile } from '#/lib/darts/rivals'
import { isRival, nicknameOf } from '#/lib/darts/rivals'
import { playerName } from '#/lib/darts/tournaments'
import { Dialog } from '../Dialog'
import { HattedFace, useChristmasDarts } from './ChristmasHat'

/**
 * Recurring rivals on the Darts tab (Hanna, 29 November): tap a rival's name in a bracket or a
 * table to see their profile card. The Darts tab's tournaments slot gives the "open" function;
 * anywhere else (the year in darts, a test) a name stays plain text.
 */
export const RivalContext = createContext<((p: number) => void) | null>(null)

/** A player's name: a button that opens the rival's card for one of the 63 regulars. */
export function RivalName({ p, nick }: { p: number; nick: string }) {
  const open = useContext(RivalContext)
  const name = playerName(p, nick)
  if (!open || !isRival(p)) return <>{name}</>
  return (
    <button type="button" className="link-btn darts-rival-btn" aria-haspopup="dialog" title={nicknameOf(p)} onClick={() => open(p)}>
      {name}
    </button>
  )
}

/** The rival's profile card: nickname, creature, Order of Merit place, titles and her record against them. */
export function RivalCard({ profile, onClose }: { profile: RivalProfile; onClose: () => void }) {
  const { hats } = useChristmasDarts()
  const { won, lost } = profile.record
  return (
    <Dialog title={profile.nickname} size="small" accent="coral" onClose={onClose}>
      <div className="darts-rival-who">
        <span className="darts-rival-face" aria-hidden>
          <HattedFace face={profile.emoji} hat={hats} />
        </span>
        <div>
          <p>{profile.name}</p>
          <p className="muted small-text">{profile.creature}</p>
        </div>
      </div>
      <dl className="darts-facts">
        <div>
          <dt>Order of Merit</dt>
          <dd>{profile.place ? `#${profile.place} · ${profile.points} ${profile.points === 1 ? 'point' : 'points'}` : '–'}</dd>
        </div>
        <div>
          <dt>You against them</dt>
          <dd>{won + lost ? `${won} won · ${lost} lost` : "You haven't met yet"}</dd>
        </div>
        <div>
          <dt>Titles</dt>
          <dd>
            {profile.titles.length ? (
              <ul className="darts-rival-titles">
                {profile.titles.map((t, i) => (
                  <li key={`${t}-${i}`}>🏆 {t}</li>
                ))}
              </ul>
            ) : (
              'None yet'
            )}
          </dd>
        </div>
      </dl>
    </Dialog>
  )
}
