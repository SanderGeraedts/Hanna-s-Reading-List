import { useId } from 'react'
import { NIGHT_WISHES } from '#/lib/bookPost/goodnight'
import type { Goodnight } from '#/lib/bookPost/goodnight'
import type { Post } from '#/lib/bookPost/store'
import { senderOf } from '#/lib/bookPost/wishes'
import type { Sender } from '#/lib/bookPost/wishes'
import { PlushFelt, THREAD, stitch } from '../PlushFelt'
import { SenderFigure } from './BookPostArt'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const dayLabel = (d: string) => `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`

/**
 * The front of a goodnight postcard (T-0225): her post friend tucked in under a patchwork felt quilt
 * on a soft pillow, under a navy felt night with a stitched moon and french-knot stars, a sleepy
 * "z z Z" drifting up. Felt like the Veg patch (the shared `PlushFelt` filter).
 */
export function GoodnightFront({ sender }: { sender: Pick<Sender, 'animal' | 'villager'> }) {
  const f = `gn-felt-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <svg className="bp-postcard-art gn-art" viewBox="0 0 160 110" aria-hidden="true">
      <defs>
        <PlushFelt id={f} shadow={0.28} />
      </defs>
      <rect width="160" height="110" fill="#33385f" />
      <g filter={`url(#${f})`}>
        <path d="M0 78 Q40 66 80 72 Q120 78 160 68 V110 H0 Z" fill="#3f4675" />
        <path d="M136 12 a12 12 0 1 0 8 20 a9.5 9.5 0 1 1 -8 -20 Z" fill="#f1e2a8" />
      </g>
      <path d="M136.6 14.6 a9.6 9.6 0 1 0 5.6 15.6" {...stitch('#fffaf0', 0.6, '1.1 1', 0.8)} />
      {[
        [14, 14, 1.4],
        [34, 26, 1],
        [58, 10, 1.2],
        [104, 20, 1.1],
        [118, 44, 0.9],
        [22, 46, 0.9],
      ].map(([x, y, r], i) => (
        <circle key={`${x}-${y}`} className={`gn-star gn-star-${i % 3}`} cx={x} cy={y} r={r} fill="#fff6d6" />
      ))}
      {/* the pillow, the friend, then the quilt pulled up to the chin */}
      <g filter={`url(#${f})`}>
        <ellipse cx="80" cy="68" rx="36" ry="12" fill="#efe6f6" />
      </g>
      <path d="M48 68 Q80 58 112 68" {...stitch('#c9b6e8', 0.7, '1.5 1.3', 0.8)} />
      <g transform="translate(46 18) scale(0.68)">
        <SenderFigure sender={sender} />
      </g>
      <g filter={`url(#${f})`}>
        <path d="M24 80 Q80 70 136 80 L140 110 H20 Z" fill="#c98f9e" />
        <path d="M24 80 Q80 70 136 80 L137 86 Q80 77 23 86 Z" fill="#f6efe1" />
        <rect x="44" y="88" width="22" height="22" fill="#a9c79a" />
        <rect x="94" y="88" width="22" height="22" fill="#b8b0e3" />
      </g>
      <path d="M26 89 Q80 80 134 89 M44 88 v22 M66 88 v22 M94 88 v22 M116 88 v22" {...stitch(THREAD, 0.7, '1.6 1.3', 0.85)} />
      <g className="gn-zzz" fill="#fffaf0" fontFamily="Georgia, serif" fontWeight={700}>
        <text x="98" y="42" fontSize="7">
          z
        </text>
        <text x="104" y="33" fontSize="9">
          z
        </text>
        <text x="111" y="22" fontSize="12">
          Z
        </text>
      </g>
    </svg>
  )
}

interface Props {
  card: Goodnight
  post: Post | undefined
  flipped: boolean
  onFlip: () => void
}

/** A goodnight postcard (T-0225): a tap turns it over to the night wish. */
export function GoodnightPostcard({ card, post, flipped, onFlip }: Props) {
  const sender = senderOf(card.who, post)
  if (!sender) return null
  return (
    <div className={`bp-postcard gn-postcard${flipped ? ' bp-flipped' : ''}`}>
      <button type="button" className="bp-postcard-turn" aria-pressed={flipped} onClick={onFlip} aria-label={`Goodnight postcard from ${sender.name}. ${flipped ? 'Turn it back to the picture' : 'Turn it over'}`}>
        <span className="bp-postcard-inner">
          <span className="bp-postcard-face bp-front" aria-hidden={flipped}>
            <GoodnightFront sender={sender} />
          </span>
          <span className="bp-postcard-face bp-back gn-back" aria-hidden={!flipped}>
            <span className="bp-back-text">
              <span className="gn-hello">Goodnight!</span>
              <span className="bp-message">
                I saw you curled up with a sleep read. {NIGHT_WISHES[card.wish] ?? NIGHT_WISHES[0]}
              </span>
              <span className="bp-signed">Sleepy love, {sender.first}</span>
            </span>
            <span className="bp-back-side gn-stamp" aria-hidden="true">
              🌙
            </span>
          </span>
        </span>
      </button>
      {flipped && <p className="small-text bp-postcard-about">A goodnight postcard · your first sleep read of the week, {dayLabel(card.day)}</p>}
    </div>
  )
}
