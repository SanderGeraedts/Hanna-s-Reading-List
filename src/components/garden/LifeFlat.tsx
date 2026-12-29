/** Her dog as a small flat drawing, for the Night page's scene; in the garden she is a picture of her own model. */

/**
 * Her dog: lying (by the bench, digging, napping on the bench, rolling with her
 * paws up) or sitting up (by today's stone, saying hello to a visitor, watching a butterfly). Still; facing the way her spot says.
 */
export function DogFlat({
  colours: [coat, feather, nose],
  spot,
  sitting,
  onBench,
  roll,
  butterfly,
}: {
  colours: readonly string[]
  spot: { x: number; z: number; turn: number }
  sitting: boolean
  onBench: boolean
  roll: boolean
  butterfly: boolean
}) {
  // the drawing faces left; a spot facing +x mirrors it
  const mirror = Math.sin(spot.turn) > 0.2 ? -1 : 1
  const lift = onBench ? -0.17 : 0
  return (
    <g className="garden-dog" data-pose={sitting ? 'sit' : roll ? 'roll' : onBench ? 'bench' : 'lie'} transform={`translate(${spot.x} ${spot.z + lift}) scale(${mirror} 1)`}>
      {!onBench && <ellipse cx={0} cy={0.03} rx={sitting ? 0.18 : 0.28} ry={0.06} fill="#000" opacity={0.14} />}
      {sitting ? (
        <>
          {/* sitting up, tail curled round, head high */}
          <path d="M 0.08 0 q 0.14 0.0 0.14 -0.09" stroke={feather} strokeWidth={0.045} strokeLinecap="round" fill="none" />
          <ellipse cx={0.02} cy={-0.1} rx={0.11} ry={0.13} fill={coat} />
          <ellipse cx={-0.05} cy={-0.01} rx={0.07} ry={0.025} fill={feather} />
          <circle cx={-0.04} cy={-0.27} r={0.08} fill={coat} />
          <ellipse cx={-0.1} cy={-0.245} rx={0.045} ry={0.033} fill={feather} />
          <circle cx={-0.14} cy={-0.252} r={0.014} fill={nose} />
          <circle cx={-0.06} cy={-0.29} r={0.011} fill={nose} />
          <path d="M 0 -0.33 q 0.05 0.03 0.03 0.11 q -0.04 -0.02 -0.05 -0.1 Z" fill={coat} style={{ filter: 'brightness(0.9) saturate(1.3)' }} />
          <path d="M -0.07 -0.2 q 0.05 0.025 0.1 0" stroke="#c8b1ee" strokeWidth={0.025} fill="none" />
        </>
      ) : (
        <g transform={roll ? 'translate(0 -0.16) scale(1 -1)' : undefined}>
          {/* lying in the grass, head up (rolling: on her back, paws in the air) */}
          <path d="M 0.14 -0.02 q 0.16 0.0 0.2 -0.05" stroke={feather} strokeWidth={0.05} strokeLinecap="round" fill="none" />
          <ellipse cx={0.04} cy={-0.07} rx={0.19} ry={0.085} fill={coat} />
          <ellipse cx={-0.14} cy={-0.005} rx={0.09} ry={0.025} fill={feather} />
          <circle cx={-0.15} cy={-0.16} r={0.08} fill={coat} />
          <ellipse cx={-0.215} cy={-0.135} rx={0.045} ry={0.033} fill={feather} />
          <circle cx={-0.255} cy={-0.142} r={0.014} fill={nose} />
          <circle cx={-0.17} cy={-0.18} r={0.011} fill={nose} />
          <path d="M -0.11 -0.22 q 0.05 0.03 0.03 0.11 q -0.04 -0.02 -0.05 -0.1 Z" fill={coat} style={{ filter: 'brightness(0.9) saturate(1.3)' }} />
          <path d="M -0.11 -0.1 q 0.04 0.02 0.08 0" stroke="#c8b1ee" strokeWidth={0.025} fill="none" />
        </g>
      )}
      {butterfly && <path className="garden-butterfly" d="M -0.2 -0.42 l -0.05 -0.04 l 0 0.07 Z M -0.2 -0.42 l 0.05 -0.04 l 0 0.07 Z" fill="#f2a7cc" />}
    </g>
  )
}

