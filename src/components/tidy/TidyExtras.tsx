import { hideRect, jobRect } from '#/lib/tidy'
import type { Hideaway, Job } from '#/lib/tidy'

/**
 * Tidy up v2 (Hanna, 5 December 2026): the hideaways (a drawer that slides out, a rug that rolls
 * up, a curtain that pulls aside, a cushion that moves) and the tap-only cleaning jobs (dust,
 * a crumpled cloth to fold, a droopy plant to water), drawn in the rooms' flat pastel style. The
 * moves are CSS transitions, none with reduced motion.
 */

const LINE = 'rgba(80, 56, 72, 0.35)'
const WOOD = '#c49a74'
const WOOD_DARK = '#a87b5a'

/** A hideaway, closed or open. */
export function HideawayArt({ h, open }: { h: Hideaway; open: boolean }) {
  const r = hideRect(h)
  const cls = `tidy-hideaway tidy-hide-${h.kind}${open ? ' tidy-open' : ''}`
  switch (h.kind) {
    case 'drawer':
      return (
        <g className={cls}>
          <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={3} fill="#e6cfb3" stroke={WOOD_DARK} strokeWidth={1.4} />
          <rect x={r.x + 4} y={r.y + 4} width={r.w - 8} height={r.h - 8} rx={2} fill="#6b4a42" />
          <g className="tidy-hide-move">
            <rect x={r.x + 4} y={r.y + 4} width={r.w - 8} height={r.h - 8} rx={2} fill={WOOD} stroke={WOOD_DARK} strokeWidth={1} />
            <rect x={r.x + r.w / 2 - 20} y={r.y + 8} width={40} height={11} rx={2} fill="#fffaf0" stroke={WOOD_DARK} strokeWidth={0.6} />
            {h.sign && (
              <text x={r.x + r.w / 2} y={r.y + 16} textAnchor="middle" className="tidy-sign tidy-sign-small">
                {h.sign}
              </text>
            )}
            <circle cx={r.x + r.w / 2} cy={r.y + r.h - 9} r={2.4} fill={WOOD_DARK} />
          </g>
        </g>
      )
    case 'rug':
      return (
        <g className={cls}>
          <g className="tidy-hide-move">
            <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={6} fill="#e9b8c8" stroke="#c98ea3" strokeWidth={1.4} />
            <rect x={r.x + 5} y={r.y + 5} width={r.w - 10} height={r.h - 10} rx={4} fill="none" stroke="#fff3f7" strokeWidth={1.4} strokeDasharray="4 3" />
            <path d={`M${r.x} ${r.y + 4} h-4 M${r.x} ${r.y + r.h / 2} h-4 M${r.x} ${r.y + r.h - 4} h-4 M${r.x + r.w} ${r.y + 4} h4 M${r.x + r.w} ${r.y + r.h / 2} h4 M${r.x + r.w} ${r.y + r.h - 4} h4`} stroke="#c98ea3" strokeWidth={1.2} />
          </g>
        </g>
      )
    case 'curtain':
      return (
        <g className={cls}>
          <rect x={r.x - 4} y={r.y + r.h - 6} width={r.w + 8} height={6} rx={2} fill="#fff8ee" stroke={WOOD} strokeWidth={0.8} />
          <rect x={r.x - 6} y={r.y - 3} width={r.w + 12} height={4} rx={2} fill={WOOD_DARK} />
          <g className="tidy-hide-move">
            <path d={`M${r.x} ${r.y} h${r.w} v${r.h - 8} q-${r.w / 4} 6 -${r.w / 2} 0 q-${r.w / 4} -6 -${r.w / 2} 0z`} fill="#f4c9d8" stroke={LINE} strokeWidth={0.8} />
            <path d={`M${r.x + 12} ${r.y} v${r.h - 10} M${r.x + 30} ${r.y} v${r.h - 8} M${r.x + 48} ${r.y} v${r.h - 10}`} stroke="rgba(150,90,120,0.25)" strokeWidth={1.4} />
          </g>
        </g>
      )
    case 'cushion':
      return (
        <g className={cls}>
          <g className="tidy-hide-move">
            <path d={`M${r.x} ${r.y + 3} q${r.w / 2} -6 ${r.w} 0 q4 ${r.h / 2 - 3} 0 ${r.h - 6} q-${r.w / 2} 6 -${r.w} 0 q-4 -${r.h / 2 - 3} 0 -${r.h - 6}z`} fill="#b9d7ee" stroke={LINE} strokeWidth={1} />
            <circle cx={r.x + r.w / 2} cy={r.y + r.h / 2} r={2} fill="rgba(70,90,120,0.35)" />
          </g>
        </g>
      )
  }
}

/** A cleaning job: dust, a crumpled cloth or a droopy plant, and how it looks once done. */
export function JobArt({ job, done }: { job: Job; done: boolean }) {
  const { x, y } = job
  const cls = `tidy-job tidy-job-${job.kind}${done ? ' tidy-job-done' : ''}`
  switch (job.kind) {
    case 'dust':
      return (
        <g className={cls}>
          <g className="tidy-job-before">
            <circle cx={x - 6} cy={y + 2} r={5} fill="#cfc8cf" />
            <circle cx={x + 1} cy={y - 2} r={6} fill="#d9d3d9" />
            <circle cx={x + 7} cy={y + 3} r={4.5} fill="#c9c1c9" />
            <path d={`M${x - 11} ${y + 7} h22`} stroke="#bdb4bd" strokeWidth={1.4} strokeLinecap="round" />
          </g>
          <path className="tidy-job-after" d={`M${x} ${y - 7} l1.8 5 5 1.8 -5 1.8 -1.8 5 -1.8 -5 -5 -1.8 5 -1.8z`} fill="#fff2b8" stroke="#e8c86a" strokeWidth={0.8} />
        </g>
      )
    case 'fold':
      return (
        <g className={cls}>
          <path className="tidy-job-before" d={`M${x - 11} ${y + 4} q-2 -9 5 -10 q4 -6 10 -1 q7 -1 7 6 q4 6 -3 9 q-6 4 -11 0 q-7 2 -8 -4z`} fill="#c8b1ee" stroke={LINE} strokeWidth={0.8} />
          <g className="tidy-job-after">
            <rect x={x - 11} y={y + 1} width={22} height={7} rx={1.5} fill="#c8b1ee" stroke={LINE} strokeWidth={0.8} />
            <rect x={x - 10} y={y - 5} width={20} height={6} rx={1.5} fill="#d9c8f3" stroke={LINE} strokeWidth={0.8} />
          </g>
        </g>
      )
    case 'water':
      return (
        <g className={cls}>
          <path d={`M${x - 7} ${y + 1} h14 l-2 12 h-10z`} fill="#f7c09c" stroke={LINE} strokeWidth={0.8} />
          <path className="tidy-job-before" d={`M${x} ${y + 1} q-2 -8 -9 -6 M${x} ${y + 1} q3 -9 9 -5 M${x} ${y + 1} q0 -8 -4 -10`} fill="none" stroke="#b5b98a" strokeWidth={2.4} strokeLinecap="round" />
          <g className="tidy-job-after">
            <path d={`M${x} ${y + 1} q-8 -8 -5 -15 M${x} ${y + 1} q7 -9 4 -16 M${x} ${y + 1} q1 -11 -1 -18`} fill="none" stroke="#8fb987" strokeWidth={2.6} strokeLinecap="round" />
            <circle cx={x - 3} cy={y - 16} r={2.4} fill="#f4b6cf" />
          </g>
        </g>
      )
  }
}

/** The whole tap area of a job (a little larger than its drawing). */
export const jobHit = (job: Job) => jobRect(job)
