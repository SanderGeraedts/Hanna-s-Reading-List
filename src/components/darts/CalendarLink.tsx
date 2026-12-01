import { useEffect, useId, useRef, useState } from 'react'
import { parseCalendarLink } from '#/lib/darts/calendarLink'

/**
 * Her darts calendar link (T-0152 Design §1, D-0118 §1): a short guide, a field for the secret
 * iCal address and "Link". Once linked only "Linked ✓" shows, with Replace and Remove; the
 * address, or any part of it, is never shown again (not in the field, a title, a label or an error).
 */

export const GUIDE = [
  'On a computer, open calendar.google.com.',
  'Next to “Other calendars”, tap + and “Create new calendar”. Call it “Darts”.',
  'Add your darts nights to it. Put the tournament in the name, like “Premier League”.',
  'Open the Darts calendar’s “Settings and sharing”.',
  'Under “Integrate calendar”, copy “Secret address in iCal format”.',
  'Paste it here.',
]

export const WRONG = 'That doesn’t look like the secret iCal address'

interface Props {
  linked: boolean
  /** a valid address's two parts; returns false when it couldn't be saved */
  onLink: (c: string) => boolean | void
  onRemove: () => void
  /** undo a Remove within a few seconds */
  onUndo?: () => void
  /** the guide starts open (the kick-off) or closed (settings) */
  guideOpen?: boolean
}

export function CalendarLink({ linked, onLink, onRemove, onUndo, guideOpen = false }: Props) {
  const id = useId()
  const [replacing, setReplacing] = useState(false)
  const [value, setValue] = useState('')
  const [wrong, setWrong] = useState(false)
  const [removed, setRemoved] = useState(false)
  const [failed, setFailed] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const link = () => {
    const c = parseCalendarLink(value)
    if (!c) {
      setWrong(true)
      return
    }
    if (onLink(c) === false) {
      setFailed(true)
      return
    }
    setValue('')
    setWrong(false)
    setFailed(false)
    setReplacing(false)
  }
  const remove = () => {
    onRemove()
    setRemoved(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setRemoved(false), 5000)
  }

  if (linked && !replacing)
    return (
      <div className="darts-cal">
        <p className="darts-cal-linked">
          <strong>Linked ✓</strong>
        </p>
        <div className="chips">
          <button type="button" className="btn small" onClick={() => setReplacing(true)}>
            Replace
          </button>
          <button type="button" className="btn small" onClick={remove}>
            Remove
          </button>
        </div>
        <p className="muted small-text">Your link stays private.</p>
      </div>
    )

  return (
    <div className="darts-cal">
      {removed && onUndo && (
        <p className="small-text" role="status">
          Removed ·{' '}
          <button
            type="button"
            className="link-btn small-text"
            onClick={() => {
              setRemoved(false)
              onUndo()
            }}
          >
            Undo
          </button>
        </p>
      )}
      <p className="small-text">Put your darts nights in their own Google calendar. The app reads only that one.</p>
      <details className="darts-cal-guide" open={guideOpen}>
        <summary>How do I get it?</summary>
        <ol className="small-text">
          {GUIDE.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </details>
      <div className="darts-field">
        <label className="darts-field-label" htmlFor={`${id}-ical`}>
          Secret iCal address
        </label>
        <div className="darts-cal-row">
          <input
            id={`${id}-ical`}
            className="input"
            type="text"
            inputMode="url"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            value={value}
            aria-invalid={wrong || undefined}
            aria-describedby={wrong ? `${id}-wrong` : undefined}
            onChange={(e) => {
              setValue(e.target.value)
              setWrong(false)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                link()
              }
            }}
          />
          <button type="button" className="btn primary" onClick={link}>
            Link
          </button>
        </div>
        {wrong && (
          <p id={`${id}-wrong`} className="small-text darts-note" role="alert">
            {WRONG}
          </p>
        )}
        {failed && (
          <p className="small-text darts-note" role="status">
            Couldn't save. Try again when you're online.
          </p>
        )}
      </div>
      {replacing && (
        <button
          type="button"
          className="link-btn small-text"
          onClick={() => {
            setReplacing(false)
            setValue('')
            setWrong(false)
          }}
        >
          Cancel
        </button>
      )}
    </div>
  )
}
