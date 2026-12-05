import type { Shape, Topping } from '#/lib/kitchen'
import { TOPPINGS } from '#/lib/kitchen'

/**
 * The kitchen's bakes, flat and pastel (Hanna, 5 December 2026), in a 64 × 64 box: the book's
 * cover colour and its second colour in the filling and icing, the toppings she placed on top.
 */

const DOUGH = '#f1d9a6'
const CRUST = '#ddb27a'
const RAW = '#f6e8c8'

export function ToppingArt({ t }: { t: Topping }) {
  const colour = TOPPINGS.find((x) => x.kind === t.kind)?.colour ?? '#fff'
  const { x, y } = t
  switch (t.kind) {
    case 's':
      return (
        <g>
          {[
            [-2, -1, 20],
            [1.5, 1, -30],
            [0, -3, 70],
          ].map(([dx, dy, r], i) => (
            <rect key={i} x={x + dx - 1.2} y={y + dy - 0.4} width={2.4} height={0.9} rx={0.4} fill={i === 1 ? '#a8cbf2' : colour} transform={`rotate(${r} ${x + dx} ${y + dy})`} />
          ))}
        </g>
      )
    case 'b':
      return (
        <g>
          <circle cx={x} cy={y} r={2.2} fill={colour} />
          <circle cx={x - 0.7} cy={y - 0.8} r={0.5} fill="#fff" opacity={0.7} />
        </g>
      )
    case 'i':
      return <path d={`M${x - 2.5} ${y + 1} q1 -3 2.5 -2 q2 1 0 2.5 q-1.5 1 -2.5 -0.5`} fill="none" stroke={colour} strokeWidth={1.4} strokeLinecap="round" />
    case 'l':
      return <ellipse cx={x} cy={y} rx={2.6} ry={1.3} fill={colour} transform={`rotate(-30 ${x} ${y})`} />
    case 'h':
      return <path d={`M${x} ${y + 2} l-2.2 -2.2 a1.2 1.2 0 0 1 2.2 -1.4 a1.2 1.2 0 0 1 2.2 1.4 z`} fill={colour} />
    case 'c':
      return <path d={`M${x - 2.5} ${y} q1.2 -2 2.5 0 t2.5 0`} fill="none" stroke={colour} strokeWidth={1.3} strokeLinecap="round" />
  }
}

/** The bake itself: raw (before the oven) or baked. */
export function BakeArt({ shape, main, second, toppings = [], raw = false }: { shape: Shape; main: string; second: string; toppings?: readonly Topping[]; raw?: boolean }) {
  const crust = raw ? RAW : CRUST
  const dough = raw ? RAW : DOUGH
  let body
  switch (shape) {
    case 'tart':
      body = (
        <g>
          <circle cx={32} cy={34} r={22} fill={crust} />
          <circle cx={32} cy={34} r={18} fill={main} />
          <circle cx={32} cy={34} r={11} fill={second} opacity={0.65} />
        </g>
      )
      break
    case 'pie':
      body = (
        <g>
          <circle cx={32} cy={34} r={22} fill={crust} />
          <circle cx={32} cy={34} r={18} fill={main} />
          <g stroke={dough} strokeWidth={3}>
            <path d="M18 26 H46 M15 34 H49 M18 42 H46" />
            <path d="M24 17 V51 M32 15 V53 M40 17 V51" />
          </g>
          <circle cx={32} cy={34} r={20} fill="none" stroke={second} strokeWidth={1.2} strokeDasharray="2 2" />
        </g>
      )
      break
    case 'cake':
      body = (
        <g>
          <rect x={12} y={30} width={40} height={20} rx={3} fill={dough} />
          <rect x={12} y={38} width={40} height={4} fill={second} />
          <path d="M10 30 Q10 22 32 22 Q54 22 54 30 Q54 34 50 33 Q46 36 42 33 Q38 36 34 33 Q30 36 26 33 Q22 36 18 33 Q14 35 10 30 Z" fill={main} />
        </g>
      )
      break
    case 'cupcakes':
      body = (
        <g>
          {[14, 32, 50].map((x) => (
            <g key={x}>
              <path d={`M${x - 8} 38 L${x - 6} 50 H${x + 6} L${x + 8} 38 Z`} fill={second} />
              <path d={`M${x - 8} 38 Q${x - 9} 28 ${x} 27 Q${x + 9} 28 ${x + 8} 38 Z`} fill={raw ? RAW : main} />
            </g>
          ))}
        </g>
      )
      break
    case 'biscuits':
      body = (
        <g>
          {[
            [20, 24],
            [44, 24],
            [20, 44],
            [44, 44],
          ].map(([x, y]) => (
            <g key={`${x}${y}`}>
              <circle cx={x} cy={y} r={10} fill={dough} stroke={crust} strokeWidth={1.5} />
              <circle cx={x} cy={y} r={5} fill={main} opacity={0.8} />
            </g>
          ))}
        </g>
      )
      break
    case 'buns':
      body = (
        <g>
          {[
            [20, 30],
            [44, 30],
            [32, 46],
          ].map(([x, y]) => (
            <g key={`${x}${y}`}>
              <circle cx={x} cy={y} r={11} fill={dough} stroke={crust} strokeWidth={1.5} />
              <path d={`M${x} ${y} m-6 0 a6 6 0 1 0 6 -6 a4 4 0 1 0 4 4`} fill="none" stroke={main} strokeWidth={2} />
            </g>
          ))}
        </g>
      )
      break
    case 'loaf':
      body = (
        <g>
          <rect x={10} y={24} width={44} height={24} rx={8} fill={crust} />
          <path d="M14 30 Q32 20 50 30" fill="none" stroke={main} strokeWidth={4} strokeLinecap="round" />
          <path d="M20 40 H44" stroke={second} strokeWidth={2} strokeDasharray="3 3" />
        </g>
      )
      break
  }
  return (
    <g>
      <ellipse cx={32} cy={52} rx={30} ry={8} fill="#fffaf0" stroke="#e8dcc6" />
      {body}
      {toppings.map((t, i) => (
        <ToppingArt key={i} t={t} />
      ))}
    </g>
  )
}
