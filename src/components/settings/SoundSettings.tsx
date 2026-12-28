import type { Room } from '#/lib/room'
import { SOUNDS_HINT, SOUND_MIXES } from '#/lib/sounds'
import { SoundCredits } from '../music/SoundCredits'
import { Kept, SettingsGroup } from './parts'

/** Calm reading sounds (T-0156 Design C1, D-0128): off on a fresh device. On the ⚙️ Settings page since T-0274. */
export function SoundSettings({ room, onRoom }: { room: Room; onRoom: (room: Room) => void }) {
  return (
    <SettingsGroup label="Sounds">
      <label className="room-toggle">
        <input type="checkbox" checked={room.calmSounds} aria-describedby="calm-sounds-hint" onChange={() => onRoom({ ...room, calmSounds: !room.calmSounds })} />
        <span>Calm reading sounds</span>
      </label>
      <p id="calm-sounds-hint" className="muted small-text room-hint">
        {SOUNDS_HINT}
      </p>
      {room.calmSounds && (
        <>
          <div className="room-choices" role="radiogroup" aria-label="Sounds to play">
            {SOUND_MIXES.map(({ id, label }) => (
              <button key={id} type="button" role="radio" aria-checked={room.soundMix === id} className={room.soundMix === id ? 'room-choice active' : 'room-choice'} onClick={() => onRoom({ ...room, soundMix: id })}>
                {label}
              </button>
            ))}
          </div>
          <label className="room-toggle room-volume">
            <span>Volume</span>
            <input type="range" min={0} max={1} step={0.05} value={room.soundVolume} aria-label="Volume" onChange={(e) => onRoom({ ...room, soundVolume: Number(e.target.value) })} />
          </label>
        </>
      )}
      <SoundCredits />
      <Kept />
    </SettingsGroup>
  )
}
