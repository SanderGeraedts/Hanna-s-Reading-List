import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { Book } from '#/lib/library'
import { localDay } from '#/lib/library'
import { pileProgress } from '#/lib/moreGoals'
import {
  GUESS_KEYS,
  GUESS_LABELS,
  MAX_GUESS,
  MONTHS_LONG,
  MONTHS_SHORT,
  VERDICT_WORDS,
  guessStep,
  guessedSoFar,
  hasGuesses,
  monthNames,
  peekDue,
  peekRows,
  revealDue,
  revealLine,
  revealRows,
  yearReal,
} from '#/lib/predictYear'
import type { GuessKey, YearGuess } from '#/lib/predictYear'
import { DialogFoot } from './Dialog'
import { usePredictYear } from './usePredictYear'

const QUESTIONS: Record<GuessKey, string> = {
  s: 'How many sleep reads will you finish?',
  m: 'Which month will you read the most pages?',
  f: 'How many series will you finish?',
  p: 'How big will your pile be on 31 December?',
}

const num = (n: number) => n.toLocaleString('en-GB')

/**
 * 🔮 "Predict your <year>" in Waiting for you (Hanna, 24 December 2026, T-0253): 1–14 January, four
 * guesses one at a time (each can be skipped), a check screen, then Seal them. Each answer is saved
 * straight away, so leaving halfway opens the next step on the next visit.
 */
export function PredictYearCard({
  books,
  year,
  guess,
  today,
  onChange,
  onKeep,
  bare = false,
}: {
  books: Book[]
  year: number
  guess: YearGuess | undefined
  today: string
  onChange: (change: (now: YearGuess | undefined) => Omit<YearGuess, 'at'>) => void
  /** keeps the card up after sealing, until OK */
  onKeep: (keep: boolean) => void
  /** inside a pop-up with its own title: no "Predict your <year>" line of its own */
  bare?: boolean
}) {
  const step = guessStep(guess)
  const [draft, setDraft] = useState('')
  const [done, setDone] = useState<'sealed' | null>(null)
  const [gone, setGone] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const formId = useId()
  const first = useRef(true)
  useEffect(() => {
    // focus follows each answer, not the first look at the card
    if (first.current) {
      first.current = false
      return
    }
    heading.current?.focus()
  }, [step, done])

  const hints = useMemo(() => {
    const last = yearReal(books, year - 1, `${year - 1}-12-31`)
    return {
      s: last.s > 0 ? `${year - 1}: ${num(last.s)}` : null,
      m: last.m.length ? `${year - 1}: ${monthNames(last.m)} (${num(last.mPages)} pages)` : null,
      f: last.f > 0 ? `${year - 1}: ${num(last.f)}` : null,
      p: `Your pile today: ${num(pileProgress(books, year, today).now)}`,
    } satisfies Record<GuessKey, string | null>
  }, [books, year, today])

  if (gone) return null
  const set = (key: GuessKey, v: number | null) => {
    setDraft('')
    onChange((now) => ({ ...now, [key]: v }))
  }
  const n = Number(draft)
  const ok = draft.trim() !== '' && Number.isInteger(n) && n >= 0 && n <= MAX_GUESS

  const head = bare ? (
    // in Look back's pop-up the pop-up's own title says "Predict your <year>" (T-0273)
    step < GUESS_KEYS.length && !done && (
      <p className="waiting-title muted small-text">
        Step {step + 1} of {GUESS_KEYS.length}
      </p>
    )
  ) : (
    <p className="waiting-title">
      <strong>Predict your {year}</strong>
      {step < GUESS_KEYS.length && !done && (
        <span className="muted small-text">
          {' '}
          · step {step + 1} of {GUESS_KEYS.length}
        </span>
      )}
    </p>
  )

  let body
  if (done === 'sealed') {
    body = (
      <>
        <h3 className="fresh-start-step" tabIndex={-1} ref={heading}>
          🔒 Sealed! You'll see how you did in your {year} story on 31 December.
        </h3>
        <DialogFoot inline="chips">
          <button type="button" className="btn small primary tall" onClick={() => {
              setGone(true)
              onKeep(false)
            }}
          >
            OK
          </button>
        </DialogFoot>
      </>
    )
  } else if (step >= GUESS_KEYS.length) {
    const none = !hasGuesses(guess)
    body = none ? (
      <>
        <h3 className="fresh-start-step" tabIndex={-1} ref={heading}>
          No guesses this year. That's fine!
        </h3>
        <DialogFoot inline="chips">
          <button
            type="button"
            className="btn small primary tall"
            onClick={() => {
              onChange((now) => ({ ...now, sealed: Date.now(), made: localDay() }))
              setGone(true)
            }}
          >
            OK
          </button>
        </DialogFoot>
      </>
    ) : (
      <>
        <h3 className="fresh-start-step" tabIndex={-1} ref={heading}>
          Your guesses
        </h3>
        <ul className="predict-check">
          {GUESS_KEYS.map((k) => {
            const v = guess?.[k]
            return (
              <li key={k}>
                {GUESS_LABELS[k]}: {typeof v === 'number' ? (k === 'm' ? MONTHS_LONG[v - 1] : num(v)) : <span className="muted">skipped</span>}
              </li>
            )
          })}
        </ul>
        <DialogFoot inline="chips main-first">
          <button type="button" className="btn small tall" onClick={() => onChange(() => ({}))}>
            Start again
          </button>
          <button
            type="button"
            className="btn small primary tall"
            onClick={() => {
              onKeep(true)
              onChange((now) => ({ ...now, sealed: Date.now(), made: localDay() }))
              setDone('sealed')
            }}
          >
            Seal them
          </button>
        </DialogFoot>
      </>
    )
  } else {
    const key = GUESS_KEYS[step]
    const hint = hints[key]
    body = (
      <>
        <h3 className="fresh-start-step" id="predict-q" tabIndex={-1} ref={heading}>
          {QUESTIONS[key]}
        </h3>
        {hint && <p className="muted small-text">{hint}</p>}
        {key === 'm' ? (
          <div className="predict-months-row">
            <div className="predict-months" role="group" aria-labelledby="predict-q">
              {MONTHS_SHORT.map((m, i) => (
                <button key={m} type="button" className="btn small tall" aria-label={MONTHS_LONG[i]} onClick={() => set('m', i + 1)}>
                  {m}
                </button>
              ))}
            </div>
            <DialogFoot>
              <button type="button" className="btn small tall" onClick={() => set('m', null)}>
                Skip
              </button>
            </DialogFoot>
          </div>
        ) : (
          <form
            id={formId}
            className="fresh-start-own"
            onSubmit={(e) => {
              e.preventDefault()
              if (ok) set(key, n)
            }}
          >
            <label>
              <span className="visually-hidden">{QUESTIONS[key]}</span>
              <input className="input" data-autofocus type="number" min={0} max={MAX_GUESS} inputMode="numeric" value={draft} onChange={(e) => setDraft(e.target.value)} />
            </label>
            <DialogFoot inline="chips main-first">
              <button type="button" className="btn small tall" onClick={() => set(key, null)}>
                Skip
              </button>
              <button className="btn small primary tall" form={formId} disabled={!ok}>
                Guess
              </button>
            </DialogFoot>
          </form>
        )}
      </>
    )
  }

  const soFar = step < GUESS_KEYS.length && !done ? guessedSoFar(guess) : null
  return (
    <ul className="waiting-list fresh-start predict-card">
      <li>
        <span className="fresh-start-icon" aria-hidden>
          🔮
        </span>
        <div className="waiting-info">
          {head}
          {step === 0 && !done && <p className="muted small-text">Four guesses, just for fun. Sneak peek in July, answers on 31 December.</p>}
          {body}
          {soFar && <p className="muted small-text">{soFar}</p>}
        </div>
      </li>
    </ul>
  )
}

/** 👀 The 1 July sneak peek (T-0253): the guesses next to the year so far, no verdicts; once. */
export function PredictPeekCard({ books, year, guess, today, onSeen, bare = false }: { books: Book[]; year: number; guess: YearGuess; today: string; onSeen: () => void; bare?: boolean }) {
  const rows = useMemo(() => peekRows(guess, yearReal(books, year, today)), [books, year, guess, today])
  return (
    <ul className="waiting-list fresh-start predict-card">
      <li>
        <span className="fresh-start-icon" aria-hidden>
          👀
        </span>
        <div className="waiting-info">
          {!bare && (
            <p className="waiting-title">
              <strong>Sneak peek: halfway through {year}</strong>
            </p>
          )}
          <ul className="predict-check">
            {rows.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <DialogFoot inline="chips">
            <button type="button" className="btn small tall" onClick={onSeen}>
              Back in the envelope
            </button>
          </DialogFoot>
        </div>
      </li>
    </ul>
  )
}

/** The January card or the July peek, whichever is due today (or nothing). */
export function usePredictWaiting(books: Book[], accountId: string | null, today: string, heard: boolean) {
  const { guesses, change } = usePredictYear(accountId)
  const [keep, setKeep] = useState(false)
  const year = Number(today.slice(0, 4))
  const g = guesses?.[year]
  if (!heard) return null
  const jan = today.slice(5, 7) === '01' && Number(today.slice(8, 10)) <= 14 && (!g?.sealed || keep)
  if (jan) return <PredictYearCard books={books} year={year} guess={g} today={today} onChange={(f) => change(year, f)} onKeep={setKeep} />
  if (g && peekDue(g, year, today)) return <PredictPeekCard books={books} year={year} guess={g} today={today} onSeen={() => change(year, (now) => ({ ...now, peek: Date.now() }))} />
  return null
}

/** The year story's "Your <year> guesses" slide (T-0253): one entry, or none. */
export function useGuessSlide(year: number, accountId: string | null) {
  const { guesses } = usePredictYear(accountId)
  const g = guesses?.[year]
  return useMemo(() => {
    const today = localDay()
    if (!g || !revealDue(g, year, today)) return []
    const made = g.made ? new Date(`${g.made}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : null
    return [{ id: 'guess' as const, kind: 'guess' as const, title: `Your ${year} guesses`, label: made ? `Made on ${made}` : undefined, guess: g }]
  }, [g, year])
}

/** The reveal rows, one after another (150 ms each; at once with reduced motion). */
export function GuessReveal({ books, year, guess }: { books: Book[]; year: number; guess: YearGuess }) {
  const rows = useMemo(() => revealRows(guess, yearReal(books, year, `${year}-12-31`)), [books, year, guess])
  return (
    <div className="story-summary">
      <ul className="predict-reveal">
        {rows.map((r, i) => (
          <li key={r.key} style={{ ['--i' as string]: i }}>
            <span className="visually-hidden">{r.sentence}</span>
            <span className="predict-reveal-label" aria-hidden>
              {r.label}
            </span>
            <span className="predict-reveal-nums" aria-hidden>
              You guessed {r.guessed} · It was {r.real}
            </span>
            <span className={`predict-pill ${r.verdict}`} aria-hidden>
              {VERDICT_WORDS[r.verdict].text} {VERDICT_WORDS[r.verdict].emoji}
            </span>
          </li>
        ))}
      </ul>
      <p className="story-line end">{revealLine(rows)}</p>
    </div>
  )
}
