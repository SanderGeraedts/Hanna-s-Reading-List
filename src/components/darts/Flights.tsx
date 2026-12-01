/** Her three darts, each flight its own pastel (T-0150 Design §2 step 2): the pastel rainbow set. */
export const PASTEL_RAINBOW_FLIGHTS = ['#c9b3f0', '#f2b8d4', '#a8e6c9'] as const

export function Flights({ size = 48, colours = PASTEL_RAINBOW_FLIGHTS }: { size?: number; colours?: readonly string[] }) {
  return (
    <svg className="darts-flights" width={size * 1.5} height={size} viewBox="0 0 72 48" aria-hidden>
      {colours.map((c, i) => (
        <g key={i} transform={`translate(${14 + i * 22} 4)`}>
          {/* the flight */}
          <path d="M0 0 L8 12 L0 16 L-8 12 Z" fill={c} stroke="#3a2346" strokeWidth="1" />
          {/* shaft and barrel */}
          <rect x="-1" y="14" width="2" height="10" fill="#f4ead9" />
          <rect x="-2.5" y="24" width="5" height="10" rx="2" fill="#bca98f" />
          <path d="M0 34 L0 42" stroke="#f4ead9" strokeWidth="1.4" />
        </g>
      ))}
    </svg>
  )
}
