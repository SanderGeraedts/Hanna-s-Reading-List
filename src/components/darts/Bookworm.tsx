import { HatShapes, useChristmasDarts } from './ChristmasHat'

/**
 * The Bookworm (T-0150 Design §2 step 3): a plump pastel-green worm with a real shape (segments, a
 * soft shine), round glasses, rosy cheeks and a tiny lilac darts shirt with a dart on the chest.
 * `head` draws only its head (the banter line, the walk-on). One small wave unless reduced motion.
 * From 20 to 26 December it wears a Christmas hat (T-0203).
 */
export function Bookworm({ size = 160, head = false, label }: { size?: number; head?: boolean; label?: string }) {
  const named = label ? { role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true as const }
  const { hats } = useChristmasDarts()
  if (head)
    return (
      <svg className="bookworm head" width={size} height={size} viewBox="40 0 80 80" {...named}>
        <WormHead />
        {hats && <HatShapes x={80} y={32} w={40} />}
      </svg>
    )
  return (
    <svg className="bookworm" width={size} height={size} viewBox="0 0 160 160" {...named}>
      <defs>
        <radialGradient id="bw-body" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#d4f5d9" />
          <stop offset="0.55" stopColor="#a9e3b4" />
          <stop offset="1" stopColor="#7cc48d" />
        </radialGradient>
      </defs>
      {/* the tail end, segment by segment, curling on the ground */}
      <ellipse cx="128" cy="138" rx="18" ry="14" fill="url(#bw-body)" />
      <ellipse cx="106" cy="136" rx="20" ry="17" fill="url(#bw-body)" />
      {/* the darts shirt on the body */}
      <path d="M58 150 C56 118 62 98 80 96 C98 98 104 118 102 150 Z" fill="#c9b3f0" />
      <path d="M58 150 C56 118 62 98 80 96 C98 98 104 118 102 150 Z" fill="none" stroke="#9f86d0" strokeWidth="2" />
      <path d="M66 112 L94 112" stroke="#f2b8d4" strokeWidth="4" strokeLinecap="round" />
      {/* the dart on the chest */}
      <g transform="translate(80 128) rotate(-35)">
        <rect x="-11" y="-1.5" width="16" height="3" rx="1.5" fill="#3a2346" />
        <path d="M5 0 L13 -5 L13 5 Z" fill="#f2b8d4" />
        <path d="M-11 0 L-16 0" stroke="#3a2346" strokeWidth="1.5" />
      </g>
      {/* a little arm, waving */}
      <g className="bookworm-wave">
        <ellipse cx="108" cy="106" rx="6" ry="11" fill="url(#bw-body)" transform="rotate(30 108 106)" />
      </g>
      <WormHead />
      {hats && <HatShapes x={80} y={32} w={40} />}
    </svg>
  )
}

function WormHead() {
  return (
    <g>
      <defs>
        <radialGradient id="bw-head" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#dcf8e0" />
          <stop offset="0.55" stopColor="#a9e3b4" />
          <stop offset="1" stopColor="#7cc48d" />
        </radialGradient>
      </defs>
      <circle cx="80" cy="56" r="34" fill="url(#bw-head)" />
      {/* the soft shine */}
      <ellipse cx="66" cy="36" rx="10" ry="6" fill="#ffffff" opacity="0.55" />
      {/* rosy cheeks */}
      <circle cx="58" cy="68" r="6" fill="#f2b8d4" opacity="0.85" />
      <circle cx="102" cy="68" r="6" fill="#f2b8d4" opacity="0.85" />
      {/* round glasses */}
      <circle cx="68" cy="56" r="10" fill="#ffffff" fillOpacity="0.35" stroke="#3a2346" strokeWidth="3" />
      <circle cx="92" cy="56" r="10" fill="#ffffff" fillOpacity="0.35" stroke="#3a2346" strokeWidth="3" />
      <path d="M78 56 L82 56" stroke="#3a2346" strokeWidth="3" />
      <circle cx="68" cy="57" r="3.2" fill="#2d2038" />
      <circle cx="92" cy="57" r="3.2" fill="#2d2038" />
      {/* a smile */}
      <path d="M72 74 Q80 81 88 74" fill="none" stroke="#2d2038" strokeWidth="2.6" strokeLinecap="round" />
    </g>
  )
}
