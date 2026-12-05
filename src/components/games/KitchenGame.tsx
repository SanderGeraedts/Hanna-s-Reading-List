import { useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react'
import type { Book } from '#/lib/library'
import { MAX_TOPPINGS, TOPPINGS, addBake, bakeColours, bakeName, bakesToMake, recipeBook, recipeFor, stepsFor } from '#/lib/kitchen'
import type { StepKind, Topping, ToppingKind } from '#/lib/kitchen'
import { playChime, playPop } from '../tidy/tidySound'
import { BakeArt } from './KitchenArt'

interface Props {
  books: readonly Book[]
  bakes: string[] | undefined
  onChange: (change: (now: string[] | undefined) => string[] | undefined) => void
  volume: number
  onShowBook?: (id: string) => void
}

/**
 * The kitchen (Hanna, 5 December 2026): the bakes waiting for her (one per finished book), the one
 * she is baking, and her recipe book.
 */
export function KitchenGame({ books, bakes, onChange, volume, onShowBook }: Props) {
  const [baking, setBaking] = useState<string | null>(null)
  const toMake = bakesToMake(books, bakes)
  const done = recipeBook(bakes, books)
  const book = baking ? books.find((b) => b.id === baking) : undefined

  if (book) {
    return (
      <Bake
        key={book.id}
        book={book}
        volume={volume}
        onBack={() => setBaking(null)}
        onDone={(toppings) => onChange((now) => addBake(now, book.id, toppings))}
      />
    )
  }

  return (
    <div className="kt">
      {toMake.length > 0 ? (
        <ul className="kt-list">
          {toMake.map(({ book: b }) => {
            const c = bakeColours(b)
            return (
              <li key={b.id} className="kt-card">
                <svg viewBox="0 0 64 64" className="kt-thumb" aria-hidden>
                  <BakeArt shape={recipeFor(b.id).shape} main={c.main} second={c.second} raw />
                </svg>
                <div className="kt-card-text">
                  <strong>{bakeName(b)}</strong>
                  <button type="button" className="btn small primary" onClick={() => setBaking(b.id)}>
                    Bake it<span className="visually-hidden">: {bakeName(b)}</span>
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="muted small-text">Nothing to bake right now. Every book you finish brings a new bake.</p>
      )}
      <h3 className="kt-book-title">📖 My recipe book</h3>
      {done.length === 0 ? (
        <p className="muted small-text">Your bakes will be written in here, each with its book.</p>
      ) : (
        <ul className="kt-recipes">
          {done.map((d) => (
            <li key={d.book.id} className="kt-recipe">
              <svg viewBox="0 0 64 64" className="kt-thumb" aria-hidden>
                <BakeArt shape={d.recipe.shape} main={d.colours.main} second={d.colours.second} toppings={d.toppings} />
              </svg>
              <div className="kt-card-text">
                <strong>{d.recipe.name}</strong>
                <span className="small-text">
                  for{' '}
                  {onShowBook ? (
                    <button type="button" className="link-btn" onClick={() => onShowBook(d.book.id)}>
                      {d.book.title}
                    </button>
                  ) : (
                    d.book.title
                  )}
                </span>
                <span className="muted small-text">{d.recipe.ingredients.join(', ')}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* ---- baking one bake ---------------------------------------------------------------------------- */

const STEP_TITLE: Record<StepKind, string> = {
  bowl: 'Everything into the bowl',
  stir: 'Stir it round',
  roll: 'Roll out the dough',
  pour: 'Pour it into the tin',
  oven: 'Into the oven',
  decorate: 'Decorate it',
}

/** Stirring: three turns of the spoon. */
const STIR_GOAL = Math.PI * 6

interface BakeProps {
  book: Book
  volume: number
  onBack: () => void
  onDone: (toppings: Topping[]) => void
}

/**
 * One bake (Hanna, 5 December 2026), five calm steps with no fail and no timer: tap (or drag) the
 * ingredients into the bowl; stir in circles (or press 🥄 Stir); roll or pour (drag across, or press
 * the button); into the oven and out again; then decorate it as she likes by tapping a topping and
 * then a spot on the bake. Done: it goes into her recipe book.
 */
export function Bake({ book, volume, onBack, onDone }: BakeProps) {
  const recipe = recipeFor(book.id)
  const steps = stepsFor(recipe)
  const colours = bakeColours(book)
  const [step, setStep] = useState(0)
  const [added, setAdded] = useState<string[]>([])
  const [work, setWork] = useState(0)
  const [baked, setBaked] = useState<'no' | 'in' | 'out'>('no')
  const [topping, setTopping] = useState<ToppingKind>('s')
  const [toppings, setToppings] = useState<Topping[]>([])
  const [finished, setFinished] = useState(false)
  const [said, setSaid] = useState('')
  const gesture = useRef<{ id: number; x: number; y: number; angle: number } | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const kind = steps[step]

  const stepDone = kind === 'bowl' ? added.length === recipe.ingredients.length : kind === 'stir' ? work >= STIR_GOAL : kind === 'roll' || kind === 'pour' ? work >= 1 : kind === 'oven' ? baked === 'out' : true

  const nextStep = () => {
    setStep((s) => Math.min(steps.length - 1, s + 1))
    setWork(0)
    setSaid('')
  }

  const add = (ing: string) => {
    if (added.includes(ing)) return
    const next = [...added, ing]
    setAdded(next)
    playPop(volume)
    setSaid(next.length === recipe.ingredients.length ? `The ${ing} is in. Everything is in the bowl!` : `The ${ing} is in.`)
  }

  const addWork = (by: number) => {
    const goal = kind === 'stir' ? STIR_GOAL : 1
    setWork((w) => {
      const n = Math.min(goal, w + by)
      if (n >= goal && w < goal) {
        playPop(volume)
        setSaid(kind === 'stir' ? 'Nice and smooth.' : kind === 'roll' ? 'The dough is rolled out.' : 'It is in the tin.')
      }
      return n
    })
  }

  const toSvg = (e: { clientX: number; clientY: number }) => {
    const svg = svgRef.current
    const m = svg?.getScreenCTM?.()
    if (!svg || !m) return null
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const p = pt.matrixTransform(m.inverse())
    return { x: p.x, y: p.y }
  }

  // stirring in circles and rolling to and fro, with a mouse or a finger
  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (kind !== 'stir' && kind !== 'roll' && kind !== 'pour') return
    const p = toSvg(e)
    if (!p) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    gesture.current = { id: e.pointerId, x: p.x, y: p.y, angle: Math.atan2(p.y - 32, p.x - 32) }
  }
  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    const p = toSvg(e)
    if (!p) return
    if (kind === 'stir') {
      const angle = Math.atan2(p.y - 32, p.x - 32)
      let d = angle - g.angle
      if (d > Math.PI) d -= 2 * Math.PI
      if (d < -Math.PI) d += 2 * Math.PI
      g.angle = angle
      addWork(Math.abs(d))
    } else {
      addWork(Math.abs(p.x - g.x) / 160)
      g.x = p.x
    }
  }
  const onUp = () => {
    gesture.current = null
  }

  const placeTopping = (x: number, y: number) => {
    if (toppings.length >= MAX_TOPPINGS) {
      setSaid(`That's ${MAX_TOPPINGS}: it looks lovely.`)
      return
    }
    setToppings([...toppings, { kind: topping, x: Math.round(Math.max(4, Math.min(60, x))), y: Math.round(Math.max(10, Math.min(56, y))) }])
    playPop(volume)
    setSaid(`${TOPPINGS.find((t) => t.kind === topping)!.name} on top.`)
  }
  const onBakeClick = (e: ReactMouseEvent<SVGSVGElement>) => {
    if (kind !== 'decorate' || finished) return
    const p = toSvg(e)
    if (p) placeTopping(p.x, p.y)
    else placeTopping(32 + Math.cos(toppings.length * 2.4) * 14, 34 + Math.sin(toppings.length * 2.4) * 10)
  }
  const onBakeKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    if (kind === 'decorate' && !finished) placeTopping(32 + Math.cos(toppings.length * 2.4) * 14, 34 + Math.sin(toppings.length * 2.4) * 10)
    else if (kind === 'stir') addWork(Math.PI / 2)
    else if (kind === 'roll' || kind === 'pour') addWork(0.25)
  }

  const finish = () => {
    setFinished(true)
    playChime(volume)
    setSaid(`${bakeName(book)} is in your recipe book.`)
    onDone(toppings)
  }

  const showBowl = kind === 'bowl' || kind === 'stir' || (kind === 'pour' && work < 1)
  const bakeShown = kind === 'oven' || kind === 'decorate' || kind === 'roll' || (kind === 'pour' && work >= 1)

  return (
    <div className="kt-bake">
      <div className="tidy-play-head">
        <button type="button" className="btn small" onClick={onBack}>
          ← Kitchen
        </button>
        <h2>{bakeName(book)}</h2>
      </div>
      <ol className="kt-steps" aria-label="Steps">
        {steps.map((s, i) => (
          <li key={s} className={i === step ? 'kt-step-now' : i < step ? 'kt-step-done' : ''} aria-current={i === step ? 'step' : undefined}>
            {STEP_TITLE[s]}
          </li>
        ))}
      </ol>
      <p className="kt-step-line">
        <strong>
          Step {step + 1} of {steps.length}: {STEP_TITLE[kind]}
        </strong>
      </p>
      <div className="kt-scene">
        <svg
          ref={svgRef}
          viewBox="0 0 64 64"
          className={`kt-svg kt-svg-${kind}${baked === 'in' ? ' kt-oven-on' : ''}`}
          role={kind === 'decorate' || kind === 'stir' || kind === 'roll' || kind === 'pour' ? 'button' : 'img'}
          tabIndex={kind === 'decorate' || kind === 'stir' || kind === 'roll' || kind === 'pour' ? 0 : undefined}
          aria-label={
            kind === 'decorate'
              ? `${bakeName(book)}: tap to place ${TOPPINGS.find((t) => t.kind === topping)!.name}, ${toppings.length} toppings so far`
              : kind === 'stir'
                ? `The bowl: stir in circles, ${Math.round((work / STIR_GOAL) * 100)}% done`
                : kind === 'roll' || kind === 'pour'
                  ? `${kind === 'roll' ? 'The dough: drag to and fro' : 'The bowl: drag across to pour'}, ${Math.round(work * 100)}% done`
                  : STEP_TITLE[kind]
          }
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onClick={onBakeClick}
          onKeyDown={onBakeKey}
        >
          <rect width={64} height={64} rx={6} fill="#fbeee0" />
          <path d="M0 50 H64 V64 H0 Z" fill="#e8d2b8" />
          {kind === 'oven' && (
            <g>
              <rect x={8} y={6} width={48} height={44} rx={4} fill="#d8d3cf" />
              <rect x={13} y={12} width={38} height={30} rx={3} className="kt-oven-window" />
              {baked === 'in' && (
                <g transform="translate(19 18) scale(0.4)">
                  <BakeArt shape={recipe.shape} main={colours.main} second={colours.second} />
                </g>
              )}
              {[18, 32, 46].map((x) => (
                <circle key={x} cx={x} cy={9} r={1.4} fill="#8a8480" />
              ))}
            </g>
          )}
          {showBowl && (
            <g>
              <path d="M10 30 H54 Q52 52 32 52 Q12 52 10 30 Z" fill="#a8cbf2" />
              <ellipse cx={32} cy={30} rx={22} ry={5} fill="#cfe2f7" />
              {added.map((ing, i) => (
                <circle key={ing} cx={24 + i * 5} cy={30 - (i % 2)} r={kind === 'stir' ? 3 + (work / STIR_GOAL) * 2 : 3} fill={i % 2 ? colours.main : DOUGH_COLOURS[i % DOUGH_COLOURS.length]} opacity={0.9} />
              ))}
              {kind === 'stir' && <path d="M32 30 L46 12" stroke="#c89566" strokeWidth={2.5} strokeLinecap="round" transform={`rotate(${(work * 180) / Math.PI} 32 30)`} />}
            </g>
          )}
          {kind === 'roll' && (
            <g>
              <ellipse cx={32} cy={38} rx={10 + work * 16} ry={6 + work * 6} fill="#f6e8c8" />
              <g transform={`translate(${-14 + work * 28} 0)`}>
                <rect x={22} y={22} width={20} height={6} rx={3} fill="#d9b48c" />
                <rect x={17} y={24} width={5} height={2} fill="#b48a5e" />
                <rect x={42} y={24} width={5} height={2} fill="#b48a5e" />
              </g>
            </g>
          )}
          {bakeShown && kind !== 'oven' && kind !== 'roll' && (
            <BakeArt shape={recipe.shape} main={colours.main} second={colours.second} toppings={toppings} raw={kind !== 'decorate'} />
          )}
          {kind === 'oven' && baked === 'no' && (
            <g transform="translate(20 50) scale(0.38)">
              <BakeArt shape={recipe.shape} main={colours.main} second={colours.second} raw />
            </g>
          )}
        </svg>
      </div>

      <div className="kt-controls">
        {kind === 'bowl' &&
          recipe.ingredients.map((ing) => (
            <button key={ing} type="button" className="btn small" disabled={added.includes(ing)} onClick={() => add(ing)}>
              {added.includes(ing) ? '✓ ' : '+ '}
              {ing}
            </button>
          ))}
        {kind === 'stir' && (
          <button type="button" className="btn small" onClick={() => addWork(Math.PI / 2)} disabled={stepDone}>
            🥄 Stir
          </button>
        )}
        {(kind === 'roll' || kind === 'pour') && (
          <button type="button" className="btn small" onClick={() => addWork(0.25)} disabled={stepDone}>
            {kind === 'roll' ? '🫓 Roll' : '🫗 Pour'}
          </button>
        )}
        {kind === 'oven' && baked === 'no' && (
          <button
            type="button"
            className="btn small primary"
            onClick={() => {
              setBaked('in')
              playPop(volume)
              setSaid('In it goes. The kitchen smells lovely.')
            }}
          >
            Into the oven
          </button>
        )}
        {kind === 'oven' && baked === 'in' && (
          <button
            type="button"
            className="btn small primary"
            onClick={() => {
              setBaked('out')
              playPop(volume)
              setSaid('Golden and warm. Ready to decorate.')
            }}
          >
            🧤 Take it out
          </button>
        )}
        {kind === 'decorate' && !finished && (
          <>
            <div className="kt-toppings" role="radiogroup" aria-label="Toppings">
              {TOPPINGS.map((t) => (
                <button key={t.kind} type="button" role="radio" aria-checked={topping === t.kind} className={`kt-topping${topping === t.kind ? ' kt-topping-on' : ''}`} onClick={() => setTopping(t.kind)}>
                  <svg viewBox="-4 -4 8 8" aria-hidden>
                    <circle r={3.6} fill="#fbeee0" />
                    <ToppingDot kind={t.kind} />
                  </svg>
                  {t.name.replace(/^an? /, '')}
                </button>
              ))}
            </div>
            <button type="button" className="btn small" disabled={!toppings.length} onClick={() => setToppings(toppings.slice(0, -1))}>
              ↶ Take the last one off
            </button>
            <button type="button" className="btn small primary" onClick={finish}>
              ✓ It's ready
            </button>
          </>
        )}
        {kind !== 'decorate' && stepDone && (
          <button type="button" className="btn small primary" onClick={nextStep}>
            Next: {STEP_TITLE[steps[step + 1]].toLowerCase()} ›
          </button>
        )}
      </div>
      <p className="small-text tidy-said" role="status" aria-live="polite">
        {said}
      </p>
      {finished && (
        <div className="tidy-finished">
          <p>
            <strong>Baked!</strong> {bakeName(book)} is in your recipe book.
          </p>
          <div className="chips">
            <button type="button" className="btn small primary" onClick={onBack}>
              ← Kitchen
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const DOUGH_COLOURS = ['#fffaf0', '#f1d9a6', '#fbe3a1']

function ToppingDot({ kind }: { kind: ToppingKind }) {
  const colour = TOPPINGS.find((t) => t.kind === kind)!.colour
  return kind === 'i' ? <circle r={2} fill="none" stroke="#c9b8a8" strokeWidth={0.8} /> : <circle r={2} fill={colour} />
}
