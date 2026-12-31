import type { ReactNode } from 'react'
import type { VillagerInfo } from '#/lib/surprise'
import { villagerSrc } from '#/lib/toys/pictures'
import { coloursOf } from '#/lib/toys/villagerColours'
import { ToyInDrawing, ToyPicture } from './toys/ToyPicture'

/**
 * A villager (Hanna, 5 December 2026): one of ten soft animals in a 100 × 100 box with its feet at the
 * bottom. What she sees is the picture of a round 3D toy (T-0277, D-0170); the flat drawing here stands
 * until that is in, and in the next piece's faint outline. A cousin from a later round wears other
 * colours.
 */

type Who = Pick<VillagerInfo, 'animal' | 'round'>

/** Where the toy's picture lies over the drawing's box: its feet on the same floor. */
const TOY = { x: -7, y: -13.6, w: 114, h: 123 }


const PINK = '#f4b8c6'
const EYE = '#4a3b52'

/** The felt filter of the Choice tree's drawing (`id` must be unique on the page). */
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

/** The villager's figure (an SVG group in a 100 × 100 box); `plain` keeps to the drawing. */
export function VillagerFigure({ villager, wave, plain }: { villager: Who; wave?: boolean; plain?: boolean }) {
  if (plain) return <PlainVillager villager={villager} wave={wave} />
  return (
    <ToyInDrawing src={villagerSrc(villager.animal, villager.round, wave)} {...TOY}>
      <PlainVillager villager={villager} wave={wave} />
    </ToyInDrawing>
  )
}

function PlainVillager({ villager, wave }: { villager: Who; wave?: boolean }) {
  const f = coloursOf(villager.animal, villager.round)
  const a = villager.animal
  return (
    <g className={`villager villager-${a}${wave ? ' ck-wave' : ''}`}>
      <g>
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

/**
 * A villager on their own, as wide as `size` (the welcome card, the hello). `children` lies over the
 * picture: the toy that moves in it.
 */
export function VillagerArt({ villager, size = 84, wave, children }: { villager: Who; size?: number; wave?: boolean; children?: ReactNode }) {
  return (
    <span className={`villager-art villager-${villager.animal}`} style={{ width: size, height: Math.round((size * 14) / 13) }} aria-hidden="true">
      <ToyPicture
        src={villagerSrc(villager.animal, villager.round, wave)}
        plain={
          <svg viewBox={`${TOY.x} ${TOY.y} ${TOY.w} ${TOY.h}`}>
            <PlainVillager villager={villager} wave={wave} />
          </svg>
        }
      />
      {children}
    </span>
  )
}

/** A villager looking round their open door (the suggestion bubble). */
export function VillagerPeek({ villager, uid, door, size = 72 }: { villager: Who; uid: string; door: string; size?: number }) {
  const clip = `peek-${uid}`
  return (
    <svg className="villager-peek" viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <path d="M-10 -10 H82 V97 H-10 Z" />
        </clipPath>
      </defs>
      <path d="M10 98 V40 a38 38 0 0 1 76 0 V98 Z" fill={door} />
      <path d="M15 98 V40 a33 33 0 0 1 66 0 V98 Z" fill="#f7e3c4" />
      <path d="M15 98 V92 H81 V98 Z" fill="#e4c79d" />
      <g clipPath={`url(#${clip})`}>
        <g transform="translate(3 9) rotate(-7 50 97) scale(0.92)">
          <VillagerFigure villager={villager} />
        </g>
      </g>
      {/* the door stands open: they look round it */}
      <path d="M66 12 Q82 18 86 34 V98 L66 92 Z" fill={door} />
      <path d="M66 12 Q82 18 86 34 V98 L66 92 Z" fill="rgba(60, 40, 70, 0.14)" />
      <circle cx={71} cy={62} r={2.4} fill="#ffe7a3" />
    </svg>
  )
}
