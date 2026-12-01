import { useState } from 'react'
import type { Book } from '#/lib/library'
import { analyzeCover } from '#/lib/cover'
import type { RecolourChange } from '#/lib/recolour'
import { recolourPatches, recolourPlan, undoPatches, withCovers } from '#/lib/recolour'
import type { RecolourPatchFields } from '#/lib/recolour'

export type RecolourPatch = [string, RecolourPatchFields]

type Analyse = (url: string) => Promise<{ color: string; main?: string; accent?: string } | null>

/** What she last recoloured, so Undo is still there when she opens the room panel again (until a reload). */
let lastApplied: RecolourChange[] | null = null
/** For tests: forget the last recolouring. */
export const forgetLastRecolour = () => {
  lastApplied = null
}

/** At most this many covers are read at once. */
const AT_ONCE = 4
/** The preview shows this many pairs; the rest are counted. */
const SHOWN = 60

/**
 * "Redo colours from covers" in the room panel (BOOKS A, D-0027): she presses
 * it, sees every book's colours before and after (tapping a pair keeps that
 * book's own colours), then uses the new colours or keeps hers, and can undo.
 * Nothing changes until she says so.
 */
export function RecolourBooks({ books, onRecolour, analyse = analyzeCover }: { books: Book[]; onRecolour: (patches: RecolourPatch[]) => void; analyse?: Analyse }) {
  const [step, setStep] = useState<'idle' | 'reading' | 'preview' | 'done'>(lastApplied ? 'done' : 'idle')
  const [read, setRead] = useState(0)
  const [plan, setPlan] = useState<RecolourChange[]>([])
  const [keep, setKeep] = useState<Set<string>>(new Set())
  const [applied, setApplied] = useState<RecolourChange[] | null>(lastApplied)
  const covered = withCovers(books)

  const start = async () => {
    setStep('reading')
    setRead(0)
    const analyses = new Map<string, Awaited<ReturnType<Analyse>>>()
    let next = 0
    const worker = async () => {
      while (next < covered.length) {
        const b = covered[next++]
        try {
          analyses.set(b.id, await analyse(b.coverUrl!))
        } catch {
          analyses.set(b.id, null)
        }
        setRead((n) => n + 1)
      }
    }
    await Promise.all(Array.from({ length: Math.min(AT_ONCE, covered.length) }, worker))
    setPlan(recolourPlan(books, analyses))
    setKeep(new Set())
    setStep('preview')
  }

  const use = () => {
    const chosen = plan.filter((c) => !keep.has(c.id))
    onRecolour(recolourPatches(plan, keep))
    lastApplied = chosen
    setApplied(chosen)
    setStep('done')
  }

  const undo = () => {
    if (applied) onRecolour(undoPatches(applied))
    lastApplied = null
    setApplied(null)
    setStep('idle')
  }

  const toggle = (id: string) =>
    setKeep((k) => {
      const n = new Set(k)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  if (step === 'reading')
    return (
      <p className="muted small-text recolour-status" role="status">
        Looking at your covers… {read} of {covered.length}
      </p>
    )

  if (step === 'preview') {
    if (plan.length === 0)
      return (
        <div className="recolour">
          <p className="muted small-text" role="status">
            Every book already has its cover's colours.
          </p>
          <button type="button" className="btn small" onClick={() => setStep('idle')}>
            OK
          </button>
        </div>
      )
    const using = plan.length - keep.size
    return (
      <div className="recolour" role="group" aria-label="New colours from the covers">
        <p className="small-text">
          {plan.length === 1 ? '1 book gets' : `${plan.length} books get`} new colours. Tap a book to keep its own colours.
        </p>
        <p className="recolour-legend muted small-text" aria-hidden>
          <span>Now</span> → <span>From the cover</span>
        </p>
        <ul className="recolour-pairs">
          {plan.slice(0, SHOWN).map((c) => {
            const kept = keep.has(c.id)
            return (
              <li key={c.id}>
                <button type="button" className={`recolour-pair${kept ? ' kept' : ''}`} aria-pressed={kept} title={c.title} aria-label={`${c.title}: ${kept ? 'keeps its own colours' : 'gets the new colours'}`} onClick={() => toggle(c.id)}>
                  <Spine look={c.before} />
                  <span aria-hidden className="recolour-arrow">
                    →
                  </span>
                  <Spine look={kept ? c.before : c.after} />
                  {kept && (
                    <span className="recolour-kept" aria-hidden>
                      ✓ kept
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
        {plan.length > SHOWN && <p className="muted small-text">…and {plan.length - SHOWN} more</p>}
        <div className="recolour-actions">
          <button type="button" className="btn small primary" disabled={using === 0} onClick={use}>
            Use the new colours{keep.size ? ` (${using})` : ''}
          </button>
          <button type="button" className="btn small" onClick={() => setStep('idle')}>
            Keep my colours
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="recolour">
      {step === 'done' && applied && (
        <p className="small-text" role="status">
          {applied.length === 1 ? '1 book has' : `${applied.length} books have`} new colours.{' '}
          <button type="button" className="btn small" onClick={undo}>
            Undo
          </button>
        </p>
      )}
      <button type="button" className="btn small" disabled={covered.length === 0} aria-describedby={covered.length === 0 ? 'recolour-none' : undefined} onClick={() => void start()}>
        Redo colours from covers
      </button>
      {covered.length === 0 && (
        <span id="recolour-none" className="muted small-text">
          {' '}
          None of your books has a cover picture yet.
        </span>
      )}
    </div>
  )
}

/** A little spine: the main colour with the two-tone band. */
function Spine({ look }: { look: { color: string; accent?: string } }) {
  return (
    <span className="recolour-spine" style={{ background: look.color }} aria-hidden>
      {look.accent && <span className="recolour-band" style={{ background: look.accent }} />}
    </span>
  )
}
