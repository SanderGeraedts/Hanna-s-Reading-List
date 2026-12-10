import type { VillagerInfo } from '#/lib/surprise'

/**
 * A villager (Hanna, 5 December 2026): a soft felt animal drawn in SVG, in a 100 × 100 box with
 * its feet at the bottom. The felt look is one light filter (a little fuzz on the edges and a
 * speckle) and stitched seams; a cousin from a later round wears other colours.
 */

interface Felt {
  main: string
  belly: string
  dark: string
}

const FELT: Record<string, Felt[]> = {
  owl: [
    { main: '#c9a27e', belly: '#f3e3c8', dark: '#9c7656' },
    { main: '#b8a9d6', belly: '#efe8fa', dark: '#8e7fb4' },
    { main: '#9fc3b4', belly: '#e6f3ed', dark: '#6f9a88' },
  ],
  hedgehog: [
    { main: '#f0d9bd', belly: '#fbefdf', dark: '#9c7a5b' },
    { main: '#f3d6d6', belly: '#fdf0f0', dark: '#a8757a' },
    { main: '#e8e0c4', belly: '#f8f4e6', dark: '#8a7f5a' },
  ],
  mouse: [
    { main: '#cfc9d6', belly: '#f2eff5', dark: '#9a92a6' },
    { main: '#e3cdb4', belly: '#f8eee2', dark: '#a98c6c' },
    { main: '#c3d3e3', belly: '#eef4fa', dark: '#8299b0' },
  ],
  seal: [
    { main: '#aebfce', belly: '#e3ebf2', dark: '#7a8fa3' },
    { main: '#c8bfb4', belly: '#f1ece6', dark: '#958a7d' },
    { main: '#b9c9bd', belly: '#e9f1eb', dark: '#859a8a' },
  ],
  rabbit: [
    { main: '#f4ebe1', belly: '#fffaf4', dark: '#c4ad97' },
    { main: '#e7d3bd', belly: '#faf1e6', dark: '#b39577' },
    { main: '#dcd6ec', belly: '#f6f3fc', dark: '#a49cc4' },
  ],
  badger: [
    { main: '#9e98a3', belly: '#e9e6ec', dark: '#5f5966' },
    { main: '#a8a08f', belly: '#efebe2', dark: '#6b6455' },
    { main: '#97a3a8', belly: '#e6ecee', dark: '#5a666b' },
  ],
  // the shopkeepers (T-0187)
  bear: [
    { main: '#c49a74', belly: '#f2dfc8', dark: '#8f6a4c' },
    { main: '#d9b99a', belly: '#f8ecdd', dark: '#a3825f' },
    { main: '#b9a3c9', belly: '#efe7f6', dark: '#8a76a0' },
  ],
  cat: [
    { main: '#e9c9a8', belly: '#fbf1e6', dark: '#b08a66' },
    { main: '#c9c4d0', belly: '#f3f1f6', dark: '#8f899a' },
    { main: '#f0d0c4', belly: '#fcf1ec', dark: '#b98a7c' },
  ],
  fox: [
    { main: '#eaa376', belly: '#fbefe4', dark: '#b86f47' },
    { main: '#e7b58c', belly: '#fcf3ea', dark: '#ad7a50' },
    { main: '#d9a0a0', belly: '#fbeeee', dark: '#a66a6a' },
  ],
  squirrel: [
    { main: '#d2946c', belly: '#f6e4d2', dark: '#9c6544' },
    { main: '#c7a487', belly: '#f4e9de', dark: '#937259' },
    { main: '#b7a8a0', belly: '#f0ebe8', dark: '#857670' },
  ],
}

const PINK = '#f4b8c6'
const EYE = '#4a3b52'
const STITCH = 'rgba(255, 255, 255, 0.75)'

export const feltOf = (v: Pick<VillagerInfo, 'animal' | 'round'>): Felt => {
  const list = FELT[v.animal] ?? FELT.mouse
  return list[v.round % list.length]
}

/** The felt filter, once per drawing (`id` must be unique on the page). */
export function FeltFilter({ id }: { id: string }) {
  return (
    <filter id={id} x="-8%" y="-8%" width="116%" height="116%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={4} result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale={1.8} xChannelSelector="R" yChannelSelector="G" result="fuzz" />
      <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.2  0 0 0 0 0.3  0 0 0 0.22 0" result="speck" />
      <feComposite in="speck" in2="fuzz" operator="in" result="specks" />
      <feMerge>
        <feMergeNode in="fuzz" />
        <feMergeNode in="specks" />
      </feMerge>
    </filter>
  )
}

/** The villager's figure (an SVG group in a 100 × 100 box); `filter` is the id of a FeltFilter. */
export function VillagerFigure({ villager, filter, wave }: { villager: Pick<VillagerInfo, 'animal' | 'round'>; filter?: string; wave?: boolean }) {
  const f = feltOf(villager)
  const a = villager.animal
  return (
    <g className={`villager villager-${a}${wave ? ' ck-wave' : ''}`}>
      <g filter={filter ? `url(#${filter})` : undefined}>
        {/* behind the body: ears, spikes, tail */}
        {a === 'hedgehog' && (
          <path
            d="M16 78 L12 66 L22 64 L18 52 L28 52 L26 40 L36 42 L36 28 L46 34 L50 20 L56 32 L66 26 L66 40 L76 38 L74 50 L84 50 L80 62 L90 64 L84 76 Z"
            fill={f.dark}
          />
        )}
        {a === 'mouse' && (
          <>
            <path d="M72 90 q18 4 16 -10 q-2 -8 6 -10" fill="none" stroke={f.dark} strokeWidth={2.5} strokeLinecap="round" />
            <circle cx={30} cy={24} r={12} fill={f.main} />
            <circle cx={70} cy={24} r={12} fill={f.main} />
            <circle cx={30} cy={24} r={6.5} fill={PINK} />
            <circle cx={70} cy={24} r={6.5} fill={PINK} />
          </>
        )}
        {a === 'rabbit' && (
          <>
            <ellipse cx={40} cy={14} rx={6.5} ry={17} fill={f.main} transform="rotate(-10 40 14)" />
            <ellipse cx={60} cy={14} rx={6.5} ry={17} fill={f.main} transform="rotate(10 60 14)" />
            <ellipse cx={40} cy={15} rx={3} ry={12} fill={PINK} transform="rotate(-10 40 15)" />
            <ellipse cx={60} cy={15} rx={3} ry={12} fill={PINK} transform="rotate(10 60 15)" />
          </>
        )}
        {a === 'badger' && (
          <>
            <circle cx={33} cy={25} r={6} fill={f.dark} />
            <circle cx={67} cy={25} r={6} fill={f.dark} />
          </>
        )}
        {a === 'owl' && (
          <>
            <path d="M31 30 L33 13 L44 24 Z" fill={f.dark} />
            <path d="M69 30 L67 13 L56 24 Z" fill={f.dark} />
          </>
        )}
        {a === 'bear' && (
          <>
            <circle cx={33} cy={26} r={8} fill={f.main} />
            <circle cx={67} cy={26} r={8} fill={f.main} />
            <circle cx={33} cy={26} r={4} fill={f.belly} />
            <circle cx={67} cy={26} r={4} fill={f.belly} />
          </>
        )}
        {(a === 'cat' || a === 'fox') && (
          <>
            <path d="M31 34 L32 14 L46 26 Z" fill={f.main} />
            <path d="M69 34 L68 14 L54 26 Z" fill={f.main} />
            <path d="M34 29 L34.5 19 L42 26 Z" fill={a === 'fox' ? f.dark : PINK} />
            <path d="M66 29 L65.5 19 L58 26 Z" fill={a === 'fox' ? f.dark : PINK} />
          </>
        )}
        {a === 'cat' && <path d="M72 92 q16 2 14 -14 q-1 -8 5 -12" fill="none" stroke={f.dark} strokeWidth={4} strokeLinecap="round" />}
        {a === 'fox' && (
          <>
            <path d="M70 90 Q94 86 90 62 Q84 76 70 80 Z" fill={f.main} />
            <path d="M88 70 Q91 64 90 62 Q86 68 84 72 Z" fill={f.belly} />
          </>
        )}
        {a === 'squirrel' && (
          <>
            <path d="M68 92 Q96 92 92 60 Q90 40 76 40 Q86 52 80 64 Q76 76 66 80 Z" fill={f.dark} />
            <path d="M32 28 L34 16 L42 25 Z" fill={f.main} />
            <path d="M68 28 L66 16 L58 25 Z" fill={f.main} />
          </>
        )}
        {/* body and head */}
        <ellipse cx={50} cy={74} rx={a === 'seal' ? 22 : 25} ry={a === 'seal' ? 26 : 23} fill={f.main} />
        <ellipse cx={50} cy={80} rx={14} ry={15} fill={f.belly} />
        <circle cx={50} cy={a === 'seal' ? 44 : 42} r={a === 'owl' ? 22 : 20} fill={a === 'hedgehog' ? f.belly : f.main} />
        {a === 'owl' && (
          <>
            <ellipse cx={26} cy={72} rx={7} ry={15} fill={f.dark} />
            <ellipse cx={74} cy={72} rx={7} ry={15} fill={f.dark} />
            <circle cx={42} cy={41} r={7.5} fill={f.belly} />
            <circle cx={58} cy={41} r={7.5} fill={f.belly} />
          </>
        )}
        {a === 'seal' && (
          <>
            <ellipse cx={30} cy={92} rx={10} ry={4.5} fill={f.dark} transform="rotate(-15 30 92)" />
            <ellipse cx={70} cy={92} rx={10} ry={4.5} fill={f.dark} transform="rotate(15 70 92)" />
          </>
        )}
        {a === 'badger' && (
          <>
            <path d="M44 24 Q50 20 56 24 L54 56 Q50 58 46 56 Z" fill={f.belly} />
            <ellipse cx={40} cy={42} rx={5} ry={9} fill={f.dark} />
            <ellipse cx={60} cy={42} rx={5} ry={9} fill={f.dark} />
          </>
        )}
        {a !== 'seal' && (
          <>
            <ellipse cx={40} cy={97} rx={8} ry={3.5} fill={f.dark} />
            <ellipse cx={60} cy={97} rx={8} ry={3.5} fill={f.dark} />
          </>
        )}
      </g>
      {/* stitched seams: the felt look */}
      <ellipse cx={50} cy={80} rx={11.5} ry={12.5} fill="none" stroke={STITCH} strokeWidth={1} strokeDasharray="2.2 1.8" />
      <circle cx={50} cy={a === 'seal' ? 44 : 42} r={a === 'owl' ? 19 : 17} fill="none" stroke={STITCH} strokeWidth={1} strokeDasharray="2.2 1.8" opacity={0.7} />
      {/* the face */}
      <circle cx={42} cy={a === 'seal' ? 42 : 41} r={2.9} fill={EYE} />
      <circle cx={58} cy={a === 'seal' ? 42 : 41} r={2.9} fill={EYE} />
      <circle cx={43} cy={a === 'seal' ? 41 : 40} r={0.9} fill="#ffffff" />
      <circle cx={59} cy={a === 'seal' ? 41 : 40} r={0.9} fill="#ffffff" />
      <circle cx={35} cy={50} r={3.6} fill={PINK} opacity={0.65} />
      <circle cx={65} cy={50} r={3.6} fill={PINK} opacity={0.65} />
      {a === 'owl' ? (
        <path d="M47 46 L53 46 L50 51 Z" fill="#f2b45f" />
      ) : a === 'hedgehog' ? (
        <>
          <ellipse cx={50} cy={49} rx={6} ry={4.5} fill={f.belly} stroke={f.dark} strokeWidth={0.6} />
          <circle cx={50} cy={47.5} r={2} fill={EYE} />
        </>
      ) : (
        <>
          {(a === 'bear' || a === 'fox') && <ellipse cx={50} cy={49} rx={7} ry={5} fill={f.belly} />}
          <ellipse cx={50} cy={47.5} rx={2.4} ry={1.8} fill={a === 'mouse' || a === 'rabbit' || a === 'cat' ? '#e68ea6' : EYE} />
          <path d="M47 51 q3 2.5 6 0" fill="none" stroke={EYE} strokeWidth={1} strokeLinecap="round" />
        </>
      )}
      {(a === 'mouse' || a === 'seal' || a === 'rabbit' || a === 'cat') && (
        <path d="M40 49 H28 M40 51.5 L29 54 M60 49 H72 M60 51.5 L71 54" stroke={f.dark} strokeWidth={0.7} strokeLinecap="round" />
      )}
      {/* a little paw waving hello */}
      <ellipse cx={22} cy={58} rx={5} ry={6.5} fill={a === 'owl' ? f.dark : f.main} className="ck-paw villager-paw" />
    </g>
  )
}

/** A villager on their own, as a small picture (the welcome card). */
export function VillagerArt({ villager, uid, size = 72, wave }: { villager: Pick<VillagerInfo, 'animal' | 'round'>; uid: string; size?: number; wave?: boolean }) {
  const filter = `felt-${uid}`
  return (
    <svg className="villager-art" viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <defs>
        <FeltFilter id={filter} />
      </defs>
      <VillagerFigure villager={villager} filter={filter} wave={wave} />
    </svg>
  )
}

/** A villager peeking out of their doorway, head and shoulders (the suggestion bubble). */
export function VillagerPeek({ villager, uid, door, size = 64 }: { villager: Pick<VillagerInfo, 'animal' | 'round'>; uid: string; door: string; size?: number }) {
  const filter = `felt-${uid}`
  const clip = `peek-${uid}`
  return (
    <svg className="villager-peek" viewBox="0 0 100 76" width={size} height={(size * 76) / 100} aria-hidden="true">
      <defs>
        <FeltFilter id={filter} />
        <clipPath id={clip}>
          <path d="M18 76 V30 a32 32 0 0 1 64 0 V76 Z" />
        </clipPath>
      </defs>
      <path d="M14 76 V30 a36 36 0 0 1 72 0 V76 Z" fill={door} />
      <path d="M18 76 V30 a32 32 0 0 1 64 0 V76 Z" fill="#f7e3c4" />
      <g clipPath={`url(#${clip})`}>
        <g transform="translate(0 14)">
          <VillagerFigure villager={villager} filter={filter} />
        </g>
      </g>
    </svg>
  )
}
