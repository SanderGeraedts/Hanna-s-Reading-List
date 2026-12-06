import { useEffect, useRef, useState } from 'react'
import { DEFAULT_OPPONENT } from '#/lib/darts/store'
import type { Darts } from '#/lib/darts/store'
import { NameField } from './Kickoff'
import { LookSetting } from './LookSetting'
import { CalendarSetting } from './CalendarSetting'
import { PredictSettings } from './predict/PredictSettings'
import type { DartsSlotProps } from './slots'

/**
 * Darts settings (T-0150 Design §3.6): folded under "Darts settings". Nickname, opponent's name and
 * flights, the kick-off's rules; saved when she leaves a field, with a quiet "Saved" for 2 s. Part 2's
 * look switch and part 3's calendar link come after.
 */
export function Settings(props: DartsSlotProps) {
  const { state } = props
  const [open, setOpen] = useState(false)
  const [nick, setNick] = useState(state.darts.n ?? '')
  const [worm, setWorm] = useState(state.darts.o ?? DEFAULT_OPPONENT)
  const [note, setNote] = useState<'' | 'saved' | 'failed'>('')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const save = (next: Darts) => {
    if (JSON.stringify(next) === JSON.stringify(state.darts)) return
    const ok = state.save(next)
    setNote(ok ? 'saved' : 'failed')
    clearTimeout(timer.current)
    if (ok) timer.current = setTimeout(() => setNote(''), 2000)
  }
  return (
    <section className="dash-card darts-wide" aria-labelledby="darts-settings-title">
      <h2 id="darts-settings-title">Settings</h2>
      <button type="button" className="btn darts-settings-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        Darts settings
      </button>
      {open && (
        <div className="darts-settings">
          <NameField
            id="darts-settings-nick"
            label="Nickname"
            value={nick}
            placeholder="The Reading Queen"
            helper="The caller says this."
            onChange={setNick}
            onBlur={() => save({ ...state.darts, n: nick })}
          />
          <NameField
            id="darts-settings-opponent"
            label="Opponent's name"
            value={worm}
            onChange={setWorm}
            onBlur={() => {
              const o = worm.trim() || DEFAULT_OPPONENT
              setWorm(o)
              save({ ...state.darts, o })
            }}
          />
          {/* Flights and barrels: part 2 (T-0151) in LookSetting, with every earned flight */}
          <LookSetting {...props} />
          <CalendarSetting {...props} />
          {/* prediction brackets around real tournaments (T-0170) */}
          <PredictSettings today={state.today} />
        </div>
      )}
      <p role="status" className="small-text muted darts-saved">
        {note === 'saved' ? 'Saved' : note === 'failed' ? "Couldn't save. Try again when you're online." : ''}
      </p>
    </section>
  )
}
