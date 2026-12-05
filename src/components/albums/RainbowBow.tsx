import { useId } from 'react'

/**
 * The "new" mark (Hanna, 5 December 2026): a classic two-loop satin bow with two notched tails,
 * like the rainbow bow in her picture, in soft pastels (baby blue, mint, butter, peach, rose,
 * lilac), with a satin sheen. Flat SVG, nothing to load.
 */
export function RainbowBow({ className = '', size = 46 }: { className?: string; size?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const g = (n: string) => `url(#bow-${n}-${id})`
  return (
    <svg className={`rainbow-bow ${className}`.trim()} viewBox="0 0 100 92" width={size} height={(size * 92) / 100} aria-hidden="true">
      <defs>
        <linearGradient id={`bow-l-${id}`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="#8fcbf0" />
          <stop offset="0.55" stopColor="#a3e3c6" />
          <stop offset="1" stopColor="#c4ecb0" />
        </linearGradient>
        <linearGradient id={`bow-r-${id}`} x1="0" y1="0.4" x2="1" y2="0">
          <stop offset="0" stopColor="#fde98c" />
          <stop offset="0.5" stopColor="#ffc79e" />
          <stop offset="1" stopColor="#f7a9be" />
        </linearGradient>
        <linearGradient id={`bow-tl-${id}`} x1="0.7" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#b6e8b4" />
          <stop offset="0.6" stopColor="#a0dccb" />
          <stop offset="1" stopColor="#8fcbf0" />
        </linearGradient>
        <linearGradient id={`bow-tr-${id}`} x1="0.3" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#cdb6f2" />
          <stop offset="1" stopColor="#bba1ec" />
        </linearGradient>
        <linearGradient id={`bow-k-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d6f1c8" />
          <stop offset="1" stopColor="#b9e3c0" />
        </linearGradient>
      </defs>
      <g stroke="rgba(110, 90, 130, 0.28)" strokeWidth={1} strokeLinejoin="round">
        {/* the two tails, notched at the ends */}
        <path d="M45 46 L22 84 L31 81 L35 90 L56 50 Z" fill={g('tl')} />
        <path d="M55 46 L78 84 L69 81 L65 90 L44 50 Z" fill={g('tr')} />
        {/* the two loops */}
        <path d="M50 40 C40 22 14 8 7 22 C1 35 10 50 26 50 C36 50 44 47 50 44 Z" fill={g('l')} />
        <path d="M50 40 C60 22 86 8 93 22 C99 35 90 50 74 50 C64 50 56 47 50 44 Z" fill={g('r')} />
      </g>
      {/* the folds inside the loops and the satin sheen */}
      <path d="M48 41 C38 33 24 28 17 32 C26 34 37 38 46 44 Z" fill="rgba(120, 100, 150, 0.14)" />
      <path d="M52 41 C62 33 76 28 83 32 C74 34 63 38 54 44 Z" fill="rgba(120, 100, 150, 0.14)" />
      <path d="M14 20 C22 14 34 20 42 30" fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={2.2} strokeLinecap="round" />
      <path d="M62 27 C70 18 80 15 88 19" fill="none" stroke="#fff" strokeOpacity={0.65} strokeWidth={2.2} strokeLinecap="round" />
      <path d="M30 76 L44 52" fill="none" stroke="#fff" strokeOpacity={0.45} strokeWidth={1.6} strokeLinecap="round" />
      {/* the knot */}
      <rect x={42} y={34} width={16} height={17} rx={6} fill={g('k')} stroke="rgba(110, 90, 130, 0.3)" />
      <path d="M45 38 C48 36 52 36 55 38" fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={1.4} strokeLinecap="round" />
    </svg>
  )
}
