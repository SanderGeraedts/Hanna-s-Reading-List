import { useId } from 'react'
import { FISH_NAMES } from '#/lib/aquarium'
import { nightLine } from '#/lib/museum'
import type { NightCreature } from '#/lib/museum'
import { FishArt } from './AquariumFish'
import { PlushFelt, THREAD, THREAD_DARK, stitch } from './PlushFelt'

/**
 * The museum's Night room (Hanna, 14 December 2026, T-0225): one cosy glass display case on a
 * navy felt wall. Its top shelf holds a bedside lamp with a warm glow, a plump pillow and a cup of
 * tea; below rest the night creatures of her sleep reads, the same round toys that glow in her
 * aquarium (T-0277). The case is felt like the Veg patch (the shared `PlushFelt` filter); the lamp's
 * glow is still and the creatures don't move, so reduced motion changes nothing.
 */
export function NightRoom({ creatures }: { creatures: readonly NightCreature[] }) {
  const felt = `mu-night-felt-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <section className="dash-card mu-hall mu-night" aria-label="Night room">
      <svg className="mu-night-defs" width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          <PlushFelt id={felt} />
        </defs>
      </svg>
      <div className="mu-hall-sign">
        <h2>🌙 Night room</h2>
        <span className="small-text mu-night-line">{nightLine(creatures.length)}</span>
      </div>
      <div className="mu-case">
        <div className="mu-case-shelf mu-case-cosy" aria-label="A bedside lamp, a pillow and a cup of tea" role="img">
          <LampArt felt={felt} />
          <PillowArt felt={felt} />
          <TeaArt felt={felt} />
        </div>
        <ul className="mu-case-shelf mu-case-creatures" aria-label="Night creatures from your sleep reads">
          {creatures.map((c) => (
            <li key={c.bookId} className="mu-night-creature" title={c.title}>
              <span className="mu-night-fish">
                <FishArt kind={c.kind} body={c.body} fin={c.fin} accent={c.accent} halo="rgba(205, 230, 255, 0.75)" />
              </span>
              <span className="small-text mu-night-name">
                <span className="visually-hidden">{FISH_NAMES[c.kind]} for </span>
                {c.title}
              </span>
            </li>
          ))}
        </ul>
        <span className="mu-case-glare" aria-hidden="true" />
      </div>
    </section>
  )
}

/** A bedside lamp: a wooden base, a peach felt shade with a stitched hem and a warm glow round it. */
function LampArt({ felt }: { felt: string }) {
  const glow = `${felt}-glow`
  return (
    <svg className="mu-cosy mu-lamp" viewBox="0 0 70 86" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={glow}>
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.75" />
          <stop offset="0.55" stopColor="#ffd98a" stopOpacity="0.28" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="35" cy="34" rx="35" ry="34" fill={`url(#${glow})`} />
      <g filter={`url(#${felt})`}>
        <rect x="32" y="40" width="6" height="32" rx="2" fill="#b98d62" />
        <ellipse cx="35" cy="76" rx="16" ry="5" fill="#a57c55" />
        <path d="M18 40 L24 12 H46 L52 40 Z" fill="#f3b99a" />
      </g>
      <path d="M20.5 37 H49.5 M25.5 15 H44.5" {...stitch(THREAD, 0.8, '1.6 1.3', 0.85)} />
      <path d="M22 75 Q35 79 48 75" {...stitch(THREAD_DARK, 0.6, '1.4 1.2', 0.6)} />
      <path d="M44 40 v8" stroke="#8a6a4a" strokeWidth="1" />
      <circle cx="44" cy="49" r="1.4" fill="#d9b45a" />
    </svg>
  )
}

/** A plump lilac felt pillow with a stitched seam and little corner tufts. */
function PillowArt({ felt }: { felt: string }) {
  return (
    <svg className="mu-cosy mu-pillow" viewBox="0 0 100 60" aria-hidden="true" focusable="false">
      <g filter={`url(#${felt})`}>
        <path d="M10 18 Q50 8 90 18 Q96 34 90 50 Q50 58 10 50 Q4 34 10 18 Z" fill="#d6c8ef" />
        <path d="M30 30 q4 -3 8 0 q4 3 8 0" stroke="#b7a6dd" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </g>
      <path d="M15 21.5 Q50 13 85 21.5 Q90 34 85 46.5 Q50 53 15 46.5 Q10 34 15 21.5 Z" {...stitch(THREAD, 0.8, '1.6 1.3', 0.85)} />
      {[
        [10, 18],
        [90, 18],
        [10, 50],
        [90, 50],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="#c3b2e6" />
      ))}
      <path d="M60 28 l1 2.4 l2.4 1 l-2.4 1 l-1 2.4 l-1 -2.4 l-2.4 -1 l2.4 -1 Z" fill="#fff6d6" />
    </svg>
  )
}

/** A cup of tea on its saucer, with a tea-bag tag and a curl of stitched steam. */
function TeaArt({ felt }: { felt: string }) {
  return (
    <svg className="mu-cosy mu-tea" viewBox="0 0 70 60" aria-hidden="true" focusable="false">
      <path d="M28 18 q-3 -5 0 -9 q3 -4 0 -8 M38 18 q-3 -5 0 -9 q3 -4 0 -8" {...stitch('#fffaf0', 0.9, '1.6 1.4', 0.85)} />
      <g filter={`url(#${felt})`}>
        <ellipse cx="34" cy="50" rx="26" ry="6" fill="#e7dccb" />
        <path d="M50 28 q10 0 10 8 q0 8 -10 8" stroke="#9fb2c4" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M14 22 h40 v16 q0 10 -12 10 h-16 q-12 0 -12 -10 Z" fill="#9fb2c4" />
        <ellipse cx="34" cy="22.5" rx="20" ry="3.6" fill="#c99a5a" />
      </g>
      <path d="M16 26 v11 q0 8 10 9 h16 q10 -1 10 -9 v-11" {...stitch(THREAD, 0.7, '1.5 1.3', 0.8)} />
      <path d="M20 22 L14 36" stroke="#efe6d6" strokeWidth="0.8" />
      <rect x="10" y="35" width="7" height="8" rx="1" fill="#f3b99a" />
    </svg>
  )
}
