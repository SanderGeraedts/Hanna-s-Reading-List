import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { JobId } from '#/lib/garden/gardenJobs'
import type { MapShape } from '#/lib/garden/mapShape'
import { boxOf } from '#/lib/garden/mapThings'
import type { MapThing } from '#/lib/garden/mapThings'
import { gardenPicture } from '#/lib/garden/gardenPictures'
import type { Season } from '#/lib/garden/seasons'
import { useWalk } from './useWalk'

/**
 * Today's small jobs, in the garden itself (T-0289 Design §2, D-0156): each is the thing it is about, in a
 * soft light, and one tap does it. They are the top layer of the map and its first stop for the
 * keyboard. A job that is done is gone: nothing counts, ticks or reminds, in words or in pictures.
 */

export interface GardenJob {
  id: JobId
  /** what a screen reader calls it */
  name: string
  /** the middle of it, px of the stage */
  x: number
  y: number
  /** what shows it, or the small icon of the hidden find */
  thing?: MapThing
  icon?: string
}

/** how long a job's own small move takes */
const MOVE_MS = 850
/** a second tap this soon after a job is the same tap */
const TWICE_MS = 450

const pct = (v: number, of: number) => `${(v / of) * 100}%`

/** the thing itself, or the find half behind a tuft of grass */
function Piece({ job, m, season, className }: { job: GardenJob; m: MapShape; season: Season; className: string }) {
  const { thing, icon } = job
  if (thing) {
    const b = boxOf(thing)
    const pic = gardenPicture(thing.name, thing.season)
    if (!b || !pic) return null
    return <img className={className} data-piece={thing.name} src={pic.src} alt="" decoding="async" draggable={false} style={{ left: pct(b.x0, m.W), top: pct(b.y0, m.H), width: pct(b.x1 - b.x0, m.W) }} />
  }
  const tuft = gardenPicture('tussock', season)
  return (
    <span className={`${className} find`} style={{ left: pct(job.x, m.W), top: pct(job.y, m.H) }}>
      <span>{icon}</span>
      {!className.includes('going') && tuft && <img src={tuft.src} alt="" />}
    </span>
  )
}

export function GardenJobs({ jobs, m, season, night, onDo }: { jobs: readonly GardenJob[]; m: MapShape; season: Season; night: boolean; onDo: (id: JobId) => void }) {
  const list = useRef<HTMLDivElement>(null)
  const end = useRef<HTMLSpanElement>(null)
  const { stop, setAt, onKeyDown } = useWalk(jobs.length, 0, (i) => buttons()[i]?.focus())
  const buttons = () => [...(list.current?.querySelectorAll('button') ?? [])]
  const last = useRef(-Infinity)
  /** the job she has just done, still making its small move */
  const [going, setGoing] = useState<{ job: GardenJob; n: number } | null>(null)
  useEffect(() => {
    if (!going) return
    const t = window.setTimeout(() => setGoing(null), MOVE_MS)
    return () => window.clearTimeout(t)
  }, [going])

  // after a job the focus goes on to the one that takes its place in the row, else past the group's end
  const next = useRef<number | null>(null)
  const ids = jobs.map((j) => j.id).join()
  useLayoutEffect(() => {
    if (next.current === null) return
    const all = buttons()
    const to = Math.min(next.current, all.length - 1)
    next.current = null
    if (all[to]) {
      setAt(to)
      all[to].focus({ preventScroll: true })
    } else end.current?.focus({ preventScroll: true })
  }, [ids, setAt])

  const go = (job: GardenJob, i: number) => {
    const now = performance.now()
    if (now - last.current < TWICE_MS) return
    last.current = now
    next.current = i
    setGoing((g) => ({ job, n: (g?.n ?? 0) + 1 }))
    onDo(job.id)
  }

  return (
    <div className={`garden-jobs${night ? ' night' : ''}${season === 'winter' ? ' snow' : ''}`}>
      {jobs.length > 0 && (
        <div ref={list} role="group" aria-label="Today in the garden" aria-describedby="garden-jobs-words">
          <p id="garden-jobs-words" className="visually-hidden">
            There are small things you can do here, if you like.
          </p>
          {jobs.map((job, i) => (
            <span key={job.id}>
              {job.thing && <span className="garden-job-glow" aria-hidden="true" style={{ left: pct(job.x, m.W), top: pct(job.y, m.H) }} />}
              <span aria-hidden="true">
                <Piece job={job} m={m} season={season} className="garden-job-piece" />
              </span>
              <button
                type="button"
                className="garden-job"
                data-job={job.id}
                style={{ left: pct(job.x, m.W), top: pct(job.y, m.H) }}
                tabIndex={i === stop ? 0 : -1}
                aria-label={job.name}
                onFocus={() => setAt(i)}
                onKeyDown={(e) => {
                  // a key held down is one job, not all of them
                  if (e.repeat && (e.key === 'Enter' || e.key === ' ')) return e.preventDefault()
                  onKeyDown(e, i)
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  go(job, i)
                }}
              />
            </span>
          ))}
        </div>
      )}
      <span ref={end} tabIndex={-1} className="visually-hidden" data-jobs-end="" />
      {going && (
        <span key={going.n} aria-hidden="true" className="garden-job-going" data-going={going.job.id} onClick={(e) => e.stopPropagation()}>
          {going.job.id !== 'seed' && <Piece job={going.job} m={m} season={season} className={`garden-job-piece going ${going.job.id} ${going.job.thing?.name ?? ''}`} />}
          <span className="garden-job-shield" style={{ left: pct(going.job.x, m.W), top: pct(going.job.y, m.H) }} />
        </span>
      )}
    </div>
  )
}
