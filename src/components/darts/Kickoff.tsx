import { useState } from 'react'
import type { Darts } from '#/lib/darts/store'
import { DEFAULT_OPPONENT, NAME_MAX } from '#/lib/darts/store'
import { Bookworm } from './Bookworm'
import { Flights } from './Flights'
import { CALENDAR_STEPS } from './CalendarStep'
import type { KickoffStep } from './slots'

/**
 * The kick-off (T-0150 Design §2): the walk-on setup in the page, one step at a time. Nothing is
 * saved until Game on!; leaving mid-way and coming back starts at step 1 again.
 */
export function Kickoff({ today, onGameOn }: { today: string; onGameOn: (d: Darts) => boolean }) {
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState<Darts>({})
  const [failed, setFailed] = useState(false)
  const steps: KickoffStep[] = [
    { id: 'name', title: 'Your name on the board', render: (p) => <NameStep {...p} /> },
    { id: 'flights', title: 'Your darts', render: () => <FlightsStep /> },
    { id: 'opponent', title: 'Meet your opponent', render: (p) => <OpponentStep {...p} /> },
    ...CALENDAR_STEPS,
  ]
  const last = step === steps.length - 1
  const current = steps[step]
  const gameOn = () => {
    const ok = onGameOn({ ...draft, k: today })
    setFailed(!ok)
  }
  return (
    <section className="dash-card darts-kickoff" aria-labelledby="darts-kickoff-title">
      <h2 id="darts-kickoff-title">Walk-on</h2>
      <p className="muted small-text">
        Step {step + 1} of {steps.length}
      </p>
      <h3 className="darts-step-title">{current.title}</h3>
      {current.render({ draft, onDraft: setDraft })}
      <div className="darts-step-buttons">
        {step > 0 && (
          <button type="button" className="btn" onClick={() => setStep(step - 1)}>
            Back
          </button>
        )}
        {!last && (
          <button type="button" className="btn primary" onClick={() => setStep(step + 1)}>
            Next
          </button>
        )}
      </div>
      {last && (
        <div className="darts-game-on">
          <button type="button" className="btn primary darts-game-on-button" onClick={gameOn}>
            Game on! 🎯
          </button>
          {failed && <p className="small-text darts-note" role="status">Couldn't save. Try again when you're online.</p>}
        </div>
      )}
    </section>
  )
}

/** A name field with a counter from 25 characters on. */
export function NameField({
  id,
  label,
  value,
  placeholder,
  helper,
  onChange,
  onBlur,
}: {
  id: string
  label: string
  value: string
  placeholder?: string
  helper?: string
  onChange: (v: string) => void
  onBlur?: () => void
}) {
  const n = Array.from(value).length
  return (
    <div className="darts-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className="input"
        type="text"
        value={value}
        placeholder={placeholder}
        maxLength={NAME_MAX * 2}
        onChange={(e) => onChange(Array.from(e.target.value).slice(0, NAME_MAX).join(''))}
        onBlur={onBlur}
        aria-describedby={helper ? `${id}-help` : undefined}
      />
      <div className="darts-field-foot small-text">
        {helper && (
          <span id={`${id}-help`} className="muted">
            {helper}
          </span>
        )}
        {n >= 25 && (
          <span className="muted darts-counter" aria-live="polite">
            {n}/{NAME_MAX}
          </span>
        )}
      </div>
    </div>
  )
}

function NameStep({ draft, onDraft }: { draft: Darts; onDraft: (d: Darts) => void }) {
  return (
    <NameField
      id="darts-nick"
      label="Nickname"
      value={draft.n ?? ''}
      placeholder="The Reading Queen"
      helper="The caller says this."
      onChange={(n) => onDraft({ ...draft, n })}
    />
  )
}

/** The flights to pick from: only the pastel rainbow until part 2 adds earned ones. */
export function FlightsChoice() {
  return (
    <div role="radiogroup" aria-label="Flights" className="darts-flight-choices">
      <div role="radio" aria-checked="true" tabIndex={0} className="darts-flight-choice chosen">
        <Flights size={44} />
        <span>
          Pastel rainbow <span aria-hidden>✓</span>
        </span>
      </div>
    </div>
  )
}

function FlightsStep() {
  return (
    <>
      <FlightsChoice />
      <p className="muted small-text">More flights come as you win.</p>
    </>
  )
}

function OpponentStep({ draft, onDraft }: { draft: Darts; onDraft: (d: Darts) => void }) {
  return (
    <div className="darts-opponent">
      <Bookworm size={160} label="The Bookworm: a cute worm with round glasses and a darts shirt" />
      <p className="darts-worm-says">"Hi! I read a bit every day. Let's see who checks out first."</p>
      <NameField
        id="darts-opponent"
        label="Opponent's name"
        value={draft.o ?? DEFAULT_OPPONENT}
        onChange={(o) => onDraft({ ...draft, o })}
        onBlur={() => !draft.o?.trim() && onDraft({ ...draft, o: DEFAULT_OPPONENT })}
      />
    </div>
  )
}
