import { BRANCHES } from '#/lib/tree/choiceTree'
import type { YearTree } from '#/lib/tree/choiceTree'
import { STEPS } from '#/lib/tree/store'

/**
 * The year's 🌳 Choice tree, drawn in felt pastels (T-0190): a trunk with four branches, five
 * buds along each. A picked step is a felt bud in its branch's colour with its picture; a step
 * still to come a dashed outline; a branch with all five wears its crown. When all four have their
 * crown the tree blooms: blossom all over and a soft pink canopy.
 */

const W = 320
const H = 300
/** each branch: where it leaves the trunk, the bend, and its tip */
const SHAPES: Record<string, { from: [number, number]; bend: [number, number]; to: [number, number] }> = {
  p: { from: [158, 215], bend: [110, 200], to: [36, 138] },
  c: { from: [158, 172], bend: [125, 115], to: [66, 58] },
  v: { from: [162, 172], bend: [195, 115], to: [254, 58] },
  g: { from: [162, 215], bend: [210, 200], to: [284, 138] },
}

const along = (s: (typeof SHAPES)[string], t: number): [number, number] => {
  const u = 1 - t
  return [u * u * s.from[0] + 2 * u * t * s.bend[0] + t * t * s.to[0], u * u * s.from[1] + 2 * u * t * s.bend[1] + t * t * s.to[1]]
}

/** blossom spots for a tree in bloom: the same every time */
const BLOSSOMS: Array<[number, number]> = Array.from({ length: 22 }, (_, i) => [40 + ((i * 97) % 240), 40 + ((i * 53) % 150)])

export function TreeArt({ tree, felt }: { tree: YearTree; felt: string }) {
  const bloom = tree.bloomed
  return (
    <svg className={`tree-art${bloom ? ' bloom' : ''}`} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={treeLabel(tree)} data-bloomed={bloom || undefined}>
      <g filter={`url(#${felt})`}>
        {/* the ground and a soft canopy behind the branches */}
        <ellipse cx={160} cy={288} rx={120} ry={12} fill="#cfe6c4" />
        <ellipse cx={160} cy={120} rx={150} ry={100} fill={bloom ? '#fbdbe6' : '#e4f1dc'} />
        <path d="M150 290 C152 240 154 200 156 150 L164 150 C166 200 168 240 170 290 Z" fill="#b38a6a" />
        {BRANCHES.map((b) => {
          const s = SHAPES[b.letter]
          return (
            <path
              key={b.letter}
              d={`M${s.from[0]} ${s.from[1]} Q${s.bend[0]} ${s.bend[1]} ${s.to[0]} ${s.to[1]}`}
              stroke="#b38a6a"
              strokeWidth={9}
              strokeLinecap="round"
              fill="none"
            />
          )
        })}
        {bloom && BLOSSOMS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={5 + (i % 3)} fill={i % 2 ? '#f7b6cf' : '#fff0f5'} className="tree-blossom" />)}
      </g>
      {BRANCHES.map((b) => {
        const s = SHAPES[b.letter]
        const done = tree.steps[b.letter]
        return (
          <g key={b.letter} className="tree-branch" data-branch={b.id} data-steps={done}>
            {Array.from({ length: STEPS }, (_, i) => {
              const [x, y] = along(s, 0.28 + (i * 0.72) / (STEPS - 1))
              const on = i < done
              const r = 10 + i * 1.2
              return on ? (
                <g key={i} className="tree-bud on" filter={`url(#${felt})`}>
                  <circle cx={x} cy={y} r={r} fill={b.colour} stroke="#fff" strokeWidth={1.5} strokeDasharray="3 2" />
                  <text x={x} y={y + r * 0.38} fontSize={r * 1.05} textAnchor="middle" aria-hidden="true">
                    {b.steps[i].emoji}
                  </text>
                </g>
              ) : (
                <circle key={i} cx={x} cy={y} r={r * 0.8} fill="#fffaf2" stroke={b.colour} strokeWidth={2} strokeDasharray="4 3" className="tree-bud" />
              )
            })}
            {done >= STEPS && (
              <text x={s.to[0]} y={s.to[1] - 18} fontSize={20} textAnchor="middle" className="tree-crown" aria-hidden="true">
                👑
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

/** What the tree shows, in words, for a screen reader. */
export function treeLabel(tree: YearTree): string {
  const parts = BRANCHES.map((b) => `${b.name} ${tree.steps[b.letter]} of ${STEPS}${tree.steps[b.letter] >= STEPS ? ' with its crown' : ''}`)
  return `Your ${tree.year} Choice tree${tree.bloomed ? ', in full bloom' : ''}: ${parts.join(', ')}`
}
