import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { localDay } from '#/lib/library'
import {
  DAY_NAMES,
  DEFAULT_PER_DAY,

  answerOboe,
  fewerCouldComeUp,
  dayNum,
  growthLine,
  homeToday,
  isoOf,
  laundryRows,
  moveTargets,
  moveWash,
  nameKoala,
  oboeCard,
  perDay,
  setPerDay,
  stageOf,
  switchJob,
  tick,
  tickLaundry,
  todayRows,
  undoTick,
  weekday,
} from '#/lib/home/day'
import type { LaundryRow, Row, Undo } from '#/lib/home/day'
import { BIKE, LAUNDRY_JOBS, LEAVES, ROOMS, ROOM_JOBS, SIZE_SPOKEN, SORT, WASH, rhythmLine } from '#/lib/home/jobs'
import type { Job } from '#/lib/home/jobs'
import { MAX_NAME, offSet } from '#/lib/home/store'
import type { Home } from '#/lib/home/store'
import { PlushFelt } from '../PlushFelt'
import { useReducedMotion } from '../creatures/pose'
import { KoalaScene } from './KoalaScene'

/**
 * 🐨 Home (T-0247): a few household jobs a day, and every ticked job grows her named koala and
 * fills its eucalyptus. Saved in one `home` key of the extras entry (D-0143), so the same on her
 * phone and computer. Never sad, never shrinks; skipping costs nothing.
 */
interface Props {
  home: Home | undefined
  /** her saved extras have been read this visit (or she is signed out) */
  heard: boolean
  signedIn: boolean
  /** the last save didn't reach the server */
  notSent?: boolean
  onChange: (change: (h: Home | undefined) => Home | undefined) => void
  /** for tests: today (else the local day) */
  today?: string
}

const UNDO_MS = 10_000

export function HomePage({ home, heard, signedIn, notSent = false, onChange, today: todayProp }: Props) {
  const felt = useId().replace(/:/g, '') + 'home-felt'
  const [iso, setIso] = useState(() => todayProp ?? localDay())
  // the day changes while the page is open: on coming back to it, the new day's list
  useEffect(() => {
    if (todayProp) return setIso(todayProp)
    const look = () => document.visibilityState === 'visible' && setIso(localDay())
    document.addEventListener('visibilitychange', look)
    window.addEventListener('focus', look)
    return () => {
      document.removeEventListener('visibilitychange', look)
      window.removeEventListener('focus', look)
    }
  }, [todayProp])
  const n = dayNum(iso)
  const view = useMemo(() => (home ? homeToday(home, n) : undefined), [home, n])
  // bring the saved list to today, once her saved extras are known
  useEffect(() => {
    if (heard && home?.w && home.a !== n) onChange((h) => (h ? homeToday(h, n) : h))
    // onChange is new every render; the day and what is saved say when to look again
  }, [heard, home, n])

  const name = view?.n ?? ''
  const leaves = view?.l ?? 0
  const stage = stageOf(leaves)
  const [say, setSay] = useState('')
  const [grew, setGrew] = useState('')
  const [fresh, setFresh] = useState(0)
  const [bounce, setBounce] = useState(0)
  const reduced = useReducedMotion()
  const [undo, setUndo] = useState<{ u: Undo; leaves: number } | null>(null)
  const undoTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(undoTimer.current), [])
  // Focus goes to what replaces a pressed button, not to the top of the page (T-0247 review):
  // `aim` names the places to try in order (`data-focus`), focused after the next render.
  const card = useRef<HTMLDivElement>(null)
  const aimAt = useRef<string[] | null>(null)
  const [, setAimed] = useState(0)
  const aim = (...keys: string[]) => {
    aimAt.current = keys
    setAimed((x) => x + 1)
  }
  useEffect(() => {
    const keys = aimAt.current
    if (!keys) return
    aimAt.current = null
    for (const k of keys) {
      const el = card.current?.querySelector<HTMLElement>(`[data-focus="${k}"]`)
      if (el) return el.focus()
    }
  })

  const earned = (before: number, u: Undo) => {
    setSay(`+${u.leaves} 🍃 for ${name}`)
    setFresh(u.leaves)
    if (!reduced) setBounce((b) => b + 1)
    const now = stageOf(before + u.leaves)
    if (now !== stageOf(before)) setGrew(now === 'young' ? `${name} grew! Now a young koala.` : `${name} is all grown up!`)
    setUndo({ u, leaves: u.leaves })
    clearTimeout(undoTimer.current)
    undoTimer.current = setTimeout(() => setUndo(null), UNDO_MS)
  }
  /** a tick, made on what is saved now; its leaves said and undoable as this view sees it */
  const tickWith = (make: (h: Home) => [Home, Undo]) => {
    if (!view) return
    const [, u] = make(view)
    onChange((h) => (h ? make(homeToday(h, n))[0] : h))
    earned(leaves, u)
  }
  const tickRow = (p: number) => tickWith((h) => tick(h, p))
  const tickWash = (row: LaundryRow) => tickWith((h) => tickLaundry(h, row))
  const undoLast = () => {
    if (!undo) return
    const { u } = undo
    onChange((h) => (h ? undoTick(h, u) : h))
    setUndo(null)
    setFresh(0)
    setGrew('')
    setSay(`Undone: ${u.leaves} 🍃 taken back.`)
    aim(`tick-${u.p}`)
  }

  if (!heard) {
    return (
      <Shell felt={felt}>
        <div className="home-card">
          <div className="home-scene-wrap home-dim">
            <KoalaScene name="" stage="baby" leaves={0} napping felt={felt} label="A koala napping in a eucalyptus tree" />
          </div>
          <div className="home-day">
            <p className="muted">Getting today's jobs…</p>
          </div>
        </div>
      </Shell>
    )
  }

  const started = !!view?.n && !!view.w
  const rows = view && started ? todayRows(view) : []
  const laundry = view && started ? laundryRows(view) : []
  const restDay = view && started ? perDay(view, n) === 0 : false
  const sceneLabel = name
    ? `${name}, a ${stage === 'grown' ? 'grown-up' : stage} koala, in a eucalyptus tree with ${leaves} ${leaves === 1 ? 'leaf' : 'leaves'}`
    : 'A baby koala in a eucalyptus tree'

  return (
    <Shell felt={felt}>
      <div className="home-card" ref={card}>
        <div className="home-scene-wrap">
          <KoalaScene
            name={name}
            stage={stage}
            leaves={leaves}
            fresh={reduced ? 0 : fresh}
            napping={restDay && rows.length === 0}
            bounceKey={bounce}
            felt={felt}
            label={sceneLabel}
          />
          {name && <p className="home-growth">{growthLine(leaves)}</p>}
          <p className="home-grew" aria-live="polite">
            {grew}
          </p>
        </div>
        <div className="home-day">
          {!view?.n ? (
            <NameKoala onName={(s) => onChange((h) => nameKoala(h, s))} />
          ) : !view.w ? (
            <FirstNumbers
              name={view.n}
              onStart={(w) => {
                onChange((h) => (h ? setPerDay(h, w, n)[0] : h))
                aim('today-h')
              }}
            />
          ) : (
            <>
              <OboeCard home={view} aim={aim} onAnswer={(yes) => onChange((h) => (h ? answerOboe(homeToday(h, n), yes) : h))} />
              <Today
                day={n}
                name={name}
                rows={rows}
                restDay={restDay}
                hasLaundry={laundry.length > 0}
                fewer={fewerCouldComeUp(view)}
                allOff={[...offSet(view.o)].filter((p) => p < ROOM_JOBS.length).length >= ROOM_JOBS.length}
                undoable={undo?.u.p}
                onTick={tickRow}
                onUndo={undoLast}
              />
              {/* right under Today's list, so on a phone it is near the row just ticked */}
              <p className="home-said" role="status" tabIndex={-1} data-focus="said">
                {say}
                {undo && (
                  <>
                    {' '}
                    <button type="button" className="link-btn" onClick={undoLast}>
                      Undo
                    </button>
                  </>
                )}
              </p>
              {laundry.length > 0 && (
                <Laundry
                  home={view}
                  rows={laundry}
                  undoable={undo?.u.p}
                  onTick={tickWash}
                  onUndo={undoLast}
                  aim={aim}
                  onMove={(slot, to) => {
                    onChange((h) => (h ? moveWash(homeToday(h, n), slot, to) : h))
                    setSay(`Moved to ${DAY_NAMES[to]}.`)
                  }}
                />
              )}
              <PerDay home={view} today={n} onChange={onChange} />
              <Jobs home={view} onSwitch={(p, on) => onChange((h) => (h ? switchJob(homeToday(h, n), p, on) : h))} />
            </>
          )}
          {view?.n && !signedIn && <p className="muted small-text">Sign in to keep {view.n} on your phone and computer.</p>}
          {notSent && signedIn && <p className="muted small-text">Couldn't save just now. Your ticks are kept here and saved when you're back online.</p>}
        </div>
      </div>
    </Shell>
  )
}

function Shell({ felt, children }: { felt: string; children: ReactNode }) {
  return (
    <div className="dashboard">
      <div className="home-page">
        <svg className="home-defs" width="0" height="0" aria-hidden="true" focusable="false">
          <defs>
            <PlushFelt id={felt} />
          </defs>
        </svg>
        <header className="challenges-head">
          <h1>🐨 Home</h1>
        </header>
        {children}
      </div>
    </div>
  )
}

// ---- the first visit -----------------------------------------------------------------------

function NameKoala({ onName }: { onName: (name: string) => void }) {
  const [draft, setDraft] = useState('')
  const id = useId()
  const count = Array.from(draft).length
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (draft.trim()) onName(draft)
  }
  return (
    <form className="home-name" onSubmit={submit}>
      <h2 className="home-h">A baby koala has moved in! What shall we call it?</h2>
      <label htmlFor={id}>Koala's name</label>
      <input
        id={id}
        value={draft}
        placeholder="e.g. Gumnut"
        autoComplete="off"
        onChange={(e) => setDraft(Array.from(e.target.value).slice(0, MAX_NAME).join(''))}
      />
      {count >= 15 && (
        <span className="muted small-text">
          {count} of {MAX_NAME}
        </span>
      )}
      <button type="submit" className="btn primary" disabled={!draft.trim()}>
        That's its name
      </button>
    </form>
  )
}

function FirstNumbers({ name, onStart }: { name: string; onStart: (w: string) => void }) {
  const [w, setW] = useState(DEFAULT_PER_DAY)
  const head = useRef<HTMLHeadingElement>(null)
  useEffect(() => head.current?.focus(), [])
  return (
    <div className="home-first">
      <p className="home-welcome">Welcome home, {name}!</p>
      <h2 className="home-h" tabIndex={-1} ref={head}>
        Jobs per day
      </h2>
      <Steppers w={w} onSet={setW} />
      <button type="button" className="btn primary" onClick={() => onStart(w)}>
        Start today
      </button>
    </div>
  )
}

// ---- Today -------------------------------------------------------------------------------------

const fromLine = (day: number, from: number) => {
  if (day - from < 7) return `From ${DAY_NAMES[weekday(from)]}`
  const d = new Date(`${isoOf(from)}T12:00:00`)
  return `From ${d.getDate()} ${d.toLocaleString('en-GB', { month: 'short' })}`
}

function SizePill({ job }: { job: Job }) {
  return (
    <span className={`home-size home-size-${job.size}`}>
      <span aria-hidden="true">{job.size}</span>
      <span className="visually-hidden">{SIZE_SPOKEN[job.size]}</span>
    </span>
  )
}

function JobRow({
  job,
  chip,
  ticked,
  from,
  canUndo,
  onTick,
  onUndo,
  extra,
  focusKey,
}: {
  focusKey: string
  job: Job
  chip: string
  ticked: boolean
  from?: string
  canUndo: boolean
  onTick: () => void
  onUndo: () => void
  extra?: ReactNode
}) {
  const id = useId()
  return (
    <li className={`home-row${ticked ? ' home-done' : ''}`}>
      <input
        id={id}
        type="checkbox"
        className="home-tick"
        data-focus={focusKey}
        checked={ticked}
        disabled={ticked && !canUndo}
        onChange={() => (ticked ? onUndo() : onTick())}
      />
      <label htmlFor={id} className="home-row-text">
        <span className="home-row-top">
          <span className="home-chip">{chip}</span>
          <SizePill job={job} />
          <span className="home-earn">+{LEAVES[job.size]} 🍃</span>
          {from && <span className="home-from">{from}</span>}
        </span>
        <span className="home-job">{job.text}</span>
      </label>
      {extra}
    </li>
  )
}

const LONG_DAY = (n: number) => {
  const d = new Date(`${isoOf(n)}T12:00:00`)
  return `${DAY_NAMES[weekday(n)]} ${d.getDate()} ${d.toLocaleString('en-GB', { month: 'long' })}`
}

function Today({
  day,
  name,
  rows,
  restDay,
  hasLaundry,
  fewer,
  allOff,
  undoable,
  onTick,
  onUndo,
}: {
  day: number
  name: string
  rows: Row[]
  restDay: boolean
  hasLaundry: boolean
  fewer: boolean
  allOff: boolean
  undoable?: number
  onTick: (p: number) => void
  onUndo: () => void
}) {
  const head = useRef<HTMLHeadingElement>(null)
  const done = rows.length > 0 && rows.every((r) => r.ticked)
  return (
    <section className="home-today" aria-labelledby="home-today-h">
      <h2 className="home-h" id="home-today-h" tabIndex={-1} ref={head} data-focus="today-h">
        Today, {LONG_DAY(day)}
      </h2>
      {restDay && rows.length === 0 ? (
        <p className="home-rest">
          Koala rest day. {name} is napping in the tree, and you can too.
          {hasLaundry && <> Just the laundry today.</>}
        </p>
      ) : (
        <>
          <p className="muted small-text home-count">
            {rows.length} {rows.length === 1 ? 'job' : 'jobs'} today
          </p>
          {allOff && rows.length === 0 ? (
            <p className="muted">All jobs are switched off. Switch some back on under Jobs.</p>
          ) : (
            fewer && <p className="muted small-text">Only {rows.length} {rows.length === 1 ? 'job' : 'jobs'} could come up today.</p>
          )}
          <ul className="home-list">
            {rows.map((r) => (
              <JobRow
                key={r.p}
                focusKey={`tick-${r.p}`}
                job={r.job}
                chip={r.p === BIKE ? 'Oboe' : r.job.room}
                ticked={r.ticked}
                from={r.from !== undefined ? fromLine(day, r.from) : undefined}
                canUndo={undoable === r.p}
                onTick={() => onTick(r.p)}
                onUndo={onUndo}
              />
            ))}
          </ul>
          {done && <p className="home-alldone">All done for today! {name} is munching on fresh leaves.</p>}
        </>
      )}
    </section>
  )
}

// ---- 🧺 Laundry ---------------------------------------------------------------------------------

function Laundry({
  home,
  rows,
  undoable,
  onTick,
  onUndo,
  onMove,
  aim,
}: {
  aim: (...keys: string[]) => void
  home: Home
  rows: LaundryRow[]
  undoable?: number
  onTick: (row: LaundryRow) => void
  onUndo: () => void
  onMove: (slot: number, to: number) => void
}) {
  const [moving, setMoving] = useState<number | null>(null)
  const [to, setTo] = useState<number | null>(null)
  const day = home.a!
  return (
    <section className="home-laundry" aria-labelledby="home-laundry-h">
      <h2 className="home-h" id="home-laundry-h" tabIndex={-1} data-focus="laundry-h">
        🧺 Laundry
      </h2>
      <ul className="home-list">
        {rows.map((r) => {
          const targets = r.p === WASH && !r.ticked && r.slot !== undefined ? moveTargets(home, r.slot).filter((x) => x !== weekday(day)) : []
          return (
            <JobRow
              key={`${r.p}-${r.slot ?? ''}`}
              focusKey={`tick-${r.p}`}
              job={r.job}
              chip="Laundry"
              ticked={r.ticked}
              from={r.from !== undefined ? fromLine(day, r.from) : undefined}
              canUndo={undoable === r.p}
              onTick={() => onTick(r)}
              onUndo={onUndo}
              extra={
                targets.length > 0 &&
                (moving === r.slot ? (
                  <fieldset className="home-move">
                    <legend>Move this wash to</legend>
                    {targets.map((x, i) => (
                      <label key={x}>
                        <input type="radio" name="home-move" data-focus={i === 0 ? 'move-first' : undefined} checked={to === x} onChange={() => setTo(x)} /> {DAY_NAMES[x]}
                      </label>
                    ))}
                    <span className="home-move-btns">
                      <button
                        type="button"
                        className="btn small primary"
                        disabled={to === null}
                        onClick={() => {
                          if (to !== null) onMove(r.slot!, to)
                          setMoving(null)
                          setTo(null)
                          // the wash may have left today: then the Laundry heading, or the "Moved to" line
                          aim('move-open', 'laundry-h', 'said')
                        }}
                      >
                        Move
                      </button>
                      <button
                        type="button"
                        className="btn small"
                        onClick={() => {
                          setMoving(null)
                          setTo(null)
                          aim('move-open')
                        }}
                      >
                        Cancel
                      </button>
                    </span>
                  </fieldset>
                ) : (
                  <button
                    type="button"
                    className="link-btn home-move-open"
                    data-focus="move-open"
                    onClick={() => {
                      setMoving(r.slot!)
                      aim('move-first')
                    }}
                  >
                    Move this wash
                  </button>
                ))
              }
            />
          )
        })}
      </ul>
    </section>
  )
}

// ---- 🎵 the oboe question ------------------------------------------------------------------------

function OboeCard({ home, onAnswer, aim }: { home: Home; onAnswer: (yes: boolean) => void; aim: (...keys: string[]) => void }) {
  const card = oboeCard(home)
  const [changing, setChanging] = useState(false)
  if (!card) return null
  const asking = !card.answer || changing
  return (
    <section className="home-oboe" aria-label="Oboe lesson">
      {asking ? (
        <>
          <p className="home-oboe-q" tabIndex={-1} data-focus="oboe-q">
            🎵 Do you have an oboe lesson in the morning next week?</p>
          <span className="home-oboe-btns">
            {[true, false].map((yes) => (
              <button
                key={String(yes)}
                type="button"
                className="btn small"
                onClick={() => {
                  onAnswer(yes)
                  setChanging(false)
                  aim('oboe-answer')
                }}
              >
                {yes ? 'Yes' : 'No'}
              </button>
            ))}
          </span>
        </>
      ) : (
        <p className="home-oboe-q" tabIndex={-1} data-focus="oboe-answer">
          {card.answer === 'y' ? "Got it. 'Charge the bike battery' will be on Tuesday's list." : 'Got it, no bike battery this week.'}{' '}
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setChanging(true)
              aim('oboe-q')
            }}
          >
            Change
          </button>
        </p>
      )}
    </section>
  )
}

// ---- ⚙ Jobs per day ------------------------------------------------------------------------------

function Steppers({ w, onSet }: { w: string; onSet: (w: string) => void }) {
  const set = (i: number, v: number) => onSet(w.slice(0, i) + String(Math.max(0, Math.min(9, v))) + w.slice(i + 1))
  return (
    <>
      <ul className="home-steppers">
        {DAY_NAMES.map((d, i) => (
          <li key={d}>
            <span className="home-step-day">{d}</span>
            <button type="button" className="btn small" aria-label={`One fewer on ${d}`} disabled={w[i] === '0'} onClick={() => set(i, +w[i] - 1)}>
              −
            </button>
            <output aria-live="polite" aria-label={`${d}: ${w[i]}`}>
              {w[i]}
            </output>
            <button type="button" className="btn small" aria-label={`One more on ${d}`} disabled={w[i] === '9'} onClick={() => set(i, +w[i] + 1)}>
              +
            </button>
          </li>
        ))}
      </ul>
      <p className="muted small-text">0 is a koala rest day. Big jobs only come up on Saturday and Sunday.</p>
    </>
  )
}

function PerDay({ home, today, onChange }: { home: Home; today: number; onChange: Props['onChange'] }) {
  const [open, setOpen] = useState(false)
  const [line, setLine] = useState('')
  const [name, setName] = useState(home.n ?? '')
  const nameId = useId()
  return (
    <section className="home-settings">
      <button type="button" className="btn small" aria-expanded={open} onClick={() => setOpen(!open)}>
        ⚙ Jobs per day
      </button>
      {open && (
        <div className="home-panel">
          <Steppers
            w={home.w ?? DEFAULT_PER_DAY}
            onSet={(w) => {
              const [, said] = setPerDay(home, w, today)
              onChange((h) => (h ? setPerDay(homeToday(h, today), w, today)[0] : h))
              setLine(said === 'redrawn' ? "Saved. Today's list is updated." : 'Saved. Counts from tomorrow.')
            }}
          />
          <form
            className="home-rename"
            onSubmit={(e) => {
              e.preventDefault()
              if (!name.trim()) return
              onChange((h) => nameKoala(h, name))
              setLine('Saved.')
            }}
          >
            <label htmlFor={nameId}>Koala's name</label>
            <input id={nameId} value={name} autoComplete="off" onChange={(e) => setName(Array.from(e.target.value).slice(0, MAX_NAME).join(''))} />
            <button type="submit" className="btn small" disabled={!name.trim() || name.trim() === home.n}>
              Save
            </button>
          </form>
          <p className="muted small-text" role="status">
            {line}
          </p>
        </div>
      )}
    </section>
  )
}

// ---- 🧹 Jobs (switching off) ---------------------------------------------------------------------

function Jobs({ home, onSwitch }: { home: Home; onSwitch: (p: number, on: boolean) => void }) {
  const [open, setOpen] = useState(false)
  const off = offSet(home.o)
  const groups: [string, [number, Job][]][] = [
    ...ROOMS.map((room) => [room, ROOM_JOBS.map((j, p) => [p, j] as [number, Job]).filter(([, j]) => j.room === room)] as [string, [number, Job][]]),
    ['Laundry', LAUNDRY_JOBS.map((j, i) => [SORT + i, j] as [number, Job])],
  ]
  return (
    <section className="home-settings">
      <button type="button" className="btn small" aria-expanded={open} onClick={() => setOpen(!open)}>
        🧹 Jobs
      </button>
      {open && (
        <div className="home-panel">
          <p className="muted small-text">{off.size ? `${off.size} ${off.size === 1 ? 'job' : 'jobs'} switched off` : 'Every job is on.'}</p>
          {groups.map(([room, jobs]) => (
            <div key={room} className="home-room">
              <h3 className="home-room-h">{room}</h3>
              <ul className="home-switches">
                {jobs.map(([p, j]) => (
                  <li key={p}>
                    <button type="button" role="switch" aria-checked={!off.has(p)} className="home-switch" onClick={() => onSwitch(p, off.has(p))}>
                      <span className="home-switch-knob" aria-hidden="true" />
                      <span className="home-switch-text">
                        {j.text} <SizePill job={j} /> <span className="muted small-text">{rhythmLine(j)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
