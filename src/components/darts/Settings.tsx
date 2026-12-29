import { useEffect, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { DEFAULT_OPPONENT, cleanName, nickOf, opponentOf } from '#/lib/darts/store'
import type { Darts } from '#/lib/darts/store'
import { Fold, Kept, savedLine } from '../settings/parts'
import { NameField } from './Kickoff'
import { LookSetting } from './LookSetting'
import { CalendarSetting } from './CalendarSetting'
import { PredictSettings } from './predict/PredictSettings'
import type { DartsState } from './useDarts'

/**
 * The darts settings on ⚙️ Settings (T-0274; Darts › More before, T-0150 Design §3.6): her nickname,
 * the opponent's name, the Darts look, flights and barrels, the darts calendar and the prediction
 * brackets. Saved when she leaves a field, with one quiet line for every control here: "Saved" for
 * 2 s, or that it couldn't be saved.
 */
export function DartsSettings({ books, state, look, signedIn }: { books: Book[]; state: DartsState; look: { note: string | null } | null; signedIn: boolean }) {
  // only what she typed: until then the names follow the saved ones, which may come in later
  const [nick, setNick] = useState<string | null>(null)
  const [worm, setWorm] = useState<string | null>(null)
  const [note, setNote] = useState<'' | 'saved' | 'failed'>('')
  /** something was changed here this visit (the server may still not have it) */
  const [changed, setChanged] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const save = (next: Darts): boolean => {
    const ok = state.save(next)
    setNote(ok ? 'saved' : 'failed')
    if (ok) setChanged(true)
    clearTimeout(timer.current)
    if (ok) timer.current = setTimeout(() => setNote(''), 2000)
    return ok
  }
  /** Leaving a name field: nothing typed or nothing different saves nothing; a failed save keeps the text. */
  const leave = (key: 'n' | 'o', typed: string | null, clear: () => void) => {
    if (typed === null) return
    const name = cleanName(typed)
    const next = key === 'o' && name === DEFAULT_OPPONENT ? undefined : name
    if (next === state.darts[key] || save({ ...state.darts, [key]: next })) clear()
  }
  const slot = { books, state: { ...state, save }, nick: nickOf(state.darts), worm: opponentOf(state.darts) }
  // refused, so nothing was saved; or kept on this device until it can go to her account (T-0297)
  const status = note === 'failed' ? "Couldn't save. Try again when you're online." : changed && state.notSent ? savedLine('challenge-not-sent') : note === 'saved' ? 'Saved' : ''
  return (
    <div className="darts-settings">
      <NameField
        id="darts-settings-nick"
        label="Nickname"
        value={nick ?? state.darts.n ?? ''}
        placeholder="The Reading Queen"
        helper="The caller says this."
        onChange={setNick}
        onBlur={() => leave('n', nick, () => setNick(null))}
      />
      <NameField
        id="darts-settings-opponent"
        label="Opponent's name"
        value={worm ?? state.darts.o ?? DEFAULT_OPPONENT}
        onChange={setWorm}
        onBlur={() => leave('o', worm, () => setWorm(null))}
      />
      {/* the darts look outside tournaments (D-0119): only after the kick-off */}
      {look && (
        <div className="room-row" role="group" aria-label="Darts look">
          <label className="room-toggle">
            <input type="checkbox" checked={state.darts.l === 1} onChange={() => save({ ...state.darts, l: state.darts.l === 1 ? undefined : 1 })} />
            <span>Darts look</span>
          </label>
          {look.note && <span className="muted small-text">{look.note}</span>}
        </div>
      )}
      {/* built only while open: it takes the "New" dot off her flights and works out the season */}
      <Fold title="Flights and barrels">
        <LookSetting {...slot} />
      </Fold>
      <CalendarSetting {...slot} />
      {/* prediction brackets around real tournaments (T-0170) */}
      <Fold title="Prediction brackets">
        <PredictSettings today={state.today} />
      </Fold>
      <Kept everywhere={signedIn} />
      <p role="status" className="small-text muted darts-saved">
        {status}
      </p>
    </div>
  )
}
