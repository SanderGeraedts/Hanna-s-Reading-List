import type { AtticThing } from '#/lib/packing'

/**
 * The attic's things (Hanna, 5 December 2026): one more every second packed box. Flat pastel
 * drawings in two layers behind the boxes: the roof beam (window, lights, nest, lamp, bunting,
 * flowers) and the floor's right-hand corner (rug, mouse hole, chair, trunk, cat, telescope).
 */
export function AtticArt({ things, night, part }: { things: readonly AtticThing[]; night: boolean; part: 'roof' | 'floor' }) {
  const has = (t: AtticThing) => things.includes(t)
  if (!things.length) return null
  const lit = has('lamp') || has('lights')
  const floor = (['rug', 'mouse', 'chair', 'trunk', 'cat', 'telescope'] as const).some(has)
  if (part === 'floor' && !floor) return null
  return part === 'roof' ? (
      <svg className="pk-attic-roof" viewBox="0 0 400 56" preserveAspectRatio="xMidYMin meet" aria-hidden focusable="false">
        {has('window') && (
          <g>
            <circle cx={200} cy={26} r={18} fill="#7a5a44" />
            <circle cx={200} cy={26} r={15} fill={night ? '#2f3a63' : '#bfe0f5'} />
            {night ? <circle cx={206} cy={21} r={5} fill="#fff6d6" /> : <circle cx={194} cy={30} r={6} fill="#ffe08a" />}
            {night && <circle cx={193} cy={31} r={1} fill="#fff6d6" />}
            <path d="M185 26 H215 M200 11 V41" stroke="#7a5a44" strokeWidth={2} />
          </g>
        )}
        {has('lights') && (
          <g>
            <path d="M8 6 Q100 26 190 8 M210 8 Q300 26 392 6" fill="none" stroke="#3d2c22" strokeWidth={1.2} />
            {[30, 60, 90, 120, 150, 250, 280, 310, 340, 370].map((x, i) => (
              <circle key={x} cx={x} cy={x < 200 ? 6 + 20 * Math.sin((Math.PI * (x - 8)) / 182) * 0.55 + 4 : 6 + 20 * Math.sin((Math.PI * (x - 210)) / 182) * 0.55 + 4} r={3.2} fill={['#ffe08a', '#f7b3c8', '#bde3c3', '#c8b1ee'][i % 4]} className="pk-attic-bulb" />
            ))}
          </g>
        )}
        {has('nest') && (
          <g>
            <ellipse cx={330} cy={44} rx={16} ry={6} fill="#a27a52" />
            <path d="M316 42 q14 8 28 0" fill="none" stroke="#7a5a44" strokeWidth={1.5} />
            <ellipse cx={326} cy={40} rx={3} ry={2.4} fill="#cfe7f2" />
            <ellipse cx={333} cy={40} rx={3} ry={2.4} fill="#cfe7f2" />
          </g>
        )}
        {has('lamp') && (
          <g>
            <path d="M110 0 V24" stroke="#3d2c22" strokeWidth={1.5} />
            <path d="M98 36 L104 24 H116 L122 36 Z" fill="#f2c27a" />
            <ellipse cx={110} cy={38} rx={9} ry={3} fill="#fff1c4" opacity={0.9} />
          </g>
        )}
        {has('bunting') && (
          <g>
            <path d="M232 14 Q270 30 308 14" fill="none" stroke="#3d2c22" strokeWidth={1} />
            {[240, 254, 268, 282, 296].map((x, i) => (
              <path key={x} d={`M${x - 5} ${17 + (i === 2 ? 4 : i % 2 ? 3 : 1)} h10 l-5 9 z`} fill={['#f7b3c8', '#bde3c3', '#ffe08a', '#c8b1ee', '#a9d2f0'][i]} />
            ))}
          </g>
        )}
        {has('flowers') && (
          <g>
            <path d="M60 4 V14" stroke="#3d2c22" strokeWidth={1} />
            <path d="M56 14 L52 34 M60 14 V36 M64 14 L68 34" stroke="#8a9a5b" strokeWidth={1.6} />
            <circle cx={52} cy={36} r={3} fill="#d9a5c7" />
            <circle cx={60} cy={38} r={3.2} fill="#c9b6e4" />
            <circle cx={68} cy={36} r={3} fill="#e8c08a" />
            <path d="M55 15 h10" stroke="#c0796a" strokeWidth={2.5} />
          </g>
        )}
      </svg>
  ) : (
      <svg className="pk-attic-corner" viewBox="0 0 160 90" preserveAspectRatio="xMaxYMax meet" aria-hidden focusable="false">
        {has('rug') && (
          <g>
            <ellipse cx={92} cy={82} rx={62} ry={7} fill="#e8a7a0" />
            <ellipse cx={92} cy={82} rx={48} ry={5} fill="none" stroke="#fff3df" strokeWidth={1.5} strokeDasharray="4 3" />
          </g>
        )}
        {has('mouse') && (
          <g>
            <path d="M144 72 a8 8 0 0 1 16 0 v6 h-16 z" fill="#2a1d16" />
            {has('cat') ? null : <circle cx={150} cy={74} r={1.2} fill="#fff3df" />}
          </g>
        )}
        {has('chair') && (
          <g fill="none" stroke="#9a6b45" strokeWidth={3} strokeLinecap="round">
            <path d="M40 34 V62 M62 34 V62" />
            <path d="M38 62 H66 M40 62 L36 78 M64 62 L68 78" />
            <path d="M28 80 Q52 88 76 80" />
            <path d="M40 40 H62 M40 50 H62" strokeWidth={2} />
          </g>
        )}
        {has('trunk') && (
          <g>
            <rect x={88} y={56} width={44} height={24} rx={3} fill="#7d5a8c" />
            <path d="M88 64 h44" stroke="#5e4169" strokeWidth={2} />
            <rect x={106} y={62} width={8} height={6} rx={1} fill="#e8c08a" />
            <path d="M96 56 v24 M124 56 v24" stroke="#e8c08a" strokeWidth={2} />
          </g>
        )}
        {has('cat') && (
          <g className="pk-attic-cat">
            <ellipse cx={110} cy={51} rx={13} ry={6.5} fill="#f0a868" />
            <circle cx={99} cy={48} r={5.5} fill="#f0a868" />
            <path d="M95 44 l1 -5 l3 3 z M100 43 l2 -5 l2 4 z" fill="#f0a868" />
            <path d="M96.5 48.5 q1.2 1 2.4 0 M100 48.5 q1.2 1 2.4 0" fill="none" stroke="#5a3b26" strokeWidth={0.9} />
            <path className="pk-attic-tail" d="M122 52 q8 -2 6 -9" fill="none" stroke="#f0a868" strokeWidth={3} strokeLinecap="round" />
          </g>
        )}
        {has('telescope') && (
          <g>
            <path d="M18 80 L24 58 L30 80 M24 58 V80" stroke="#7a5a44" strokeWidth={2} fill="none" />
            <rect x={14} y={44} width={26} height={8} rx={3} fill="#a9b7c9" transform="rotate(-30 24 56)" />
            <rect x={37} y={36} width={6} height={10} rx={1.5} fill="#e8c08a" transform="rotate(-30 24 56)" />
          </g>
        )}
        {lit && <rect x={0} y={0} width={160} height={90} fill="#ffe7a8" opacity={0.06} />}
      </svg>
  )
}
