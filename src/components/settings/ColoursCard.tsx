import { FONTS, SEASON_LOOK, THEMES } from '#/lib/look'
import { localDay } from '#/lib/library'
import { seasonOf } from '#/lib/garden/seasons'
import type { Room } from '#/lib/room'
import { Kept, SettingsCard } from './parts'

/**
 * 🌈 Colours and font (T-0274; look.ts, 2 Dec 2026; in 🎨 before): the pages' colours and font. The 3D
 * room keeps its own wood and wallpaper. In a file of its own that only the Settings page uses, so
 * the card can go in one go when the new look replaces it (T-0290).
 */
export function ColoursCard({ room, onRoom }: { room: Room; onRoom: (room: Room) => void }) {
  return (
    <SettingsCard id="colours" emoji="🌈" title="Colours and font">
      <div className="room-row" role="group" aria-label="Colours">
        <span className="muted small-text">Colours (every page)</span>
        <div className="room-choices">
          {THEMES.map(({ id, label, swatch }) => (
            <button key={id} type="button" className={`room-choice${room.theme === id ? ' active' : ''}`} aria-pressed={room.theme === id} onClick={() => onRoom({ ...room, theme: id })}>
              <span className="look-swatch" aria-hidden>
                {swatch.map((c, i) => (
                  <span key={i} style={{ background: c }} />
                ))}
              </span>
              {label}
            </button>
          ))}
        </div>
        {room.theme === 'seasonal' && (
          <span className="muted small-text">Changes by itself with the season. Now: {SEASON_LOOK[seasonOf(localDay()) ?? 'winter']}</span>
        )}
      </div>
      <div className="room-row" role="group" aria-label="Font">
        <span className="muted small-text">Font</span>
        <div className="room-choices">
          {FONTS.map(({ id, label, sample }) => (
            <button key={id} type="button" className={`room-choice look-font-choice${room.font === id ? ' active' : ''}`} aria-pressed={room.font === id} onClick={() => onRoom({ ...room, font: id })}>
              <span style={{ fontFamily: sample }}>{label}</span>
            </button>
          ))}
        </div>
      </div>
      <Kept />
    </SettingsCard>
  )
}
