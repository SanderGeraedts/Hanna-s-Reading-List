import type { ReactNode } from 'react'
import { PIECES } from '#/lib/podcasts/treehouse'
import type { PieceId } from '#/lib/podcasts/treehouse'

/**
 * The podcast treehouse's drawing (Hanna, 5 December 2026): a flat, pastel storybook tree in one
 * SVG (viewBox 240 × 170, the ground at y 140), in the cottage's style (it shares the cottage's
 * sky, ground, ghost and pop-in classes). The pieces built so far stand in the branches; the next
 * one shows as a faint dashed outline; a finished treehouse's animal peeks out of the round door.
 */

export const ART_W = 240
export const ART_H = 170

export interface TreehouseArtProps {
  /** pieces standing: 0 (a bare tree) to PIECES.length */
  pieces: number
  /** draw the next piece as a dashed outline */
  ghostNext?: boolean
  /** the piece (0-based) that pops in, once */
  popPiece?: number
  /** a finished treehouse's animal (an emoji), in the doorway */
  resident?: string
}

const LIGHTS = ['#ffd36e', '#f4a3b5', '#a7d3f0', '#c9e6a3']

export function TreehouseArt({ pieces, ghostNext, popPiece, resident }: TreehouseArtProps) {
  const show = (id: PieceId, node: ReactNode) => {
    const i = PIECES.findIndex((p) => p.id === id)
    if (i < pieces)
      return (
        <g key={id} className={`ck-piece th-${id}${i === popPiece ? ' ck-pop' : ''}`}>
          {node}
        </g>
      )
    if (ghostNext && i === pieces)
      return (
        <g key={id} className={`ck-piece ck-ghost th-${id}`}>
          {node}
        </g>
      )
    return null
  }
  // fairy lights along the roof's edges
  const lights: Array<[number, number]> = []
  for (let s = 0; s <= 8; s++) lights.push([92 + s * 3.5, 64 - s * 3])
  for (let s = 1; s <= 8; s++) lights.push([120 + s * 3.5, 40 + s * 3])

  return (
    <svg className="ck-svg th-svg" viewBox={`0 0 ${ART_W} ${ART_H}`} aria-hidden="true">
      {/* sky, sun, distant trees and the ground */}
      <rect x={0} y={0} width={ART_W} height={ART_H} rx={16} className="ck-sky" />
      <circle cx={210} cy={26} r={10} className="ck-sun" />
      <g className="ck-clouds">
        <path d="M24 30 a7 7 0 0 1 13 -3 a6 6 0 0 1 10 4 a5 5 0 0 1 -1 9 h-20 a5 5 0 0 1 -2 -10 z" />
      </g>
      <g className="th-far">
        <path d="M20 140 L32 100 L44 140 Z" />
        <path d="M196 140 L210 96 L224 140 Z" />
        <path d="M178 140 L187 112 L196 140 Z" />
      </g>
      <rect x={0} y={140} width={ART_W} height={30} className="ck-ground" />

      {/* the big tree: leaves behind, trunk and the swing branch */}
      <g className="th-leaves">
        <circle cx={120} cy={42} r={38} />
        <circle cx={84} cy={56} r={26} />
        <circle cx={156} cy={56} r={26} />
        <circle cx={100} cy={24} r={22} />
        <circle cx={142} cy={24} r={22} />
      </g>
      <g className="th-leaves-dark">
        <circle cx={70} cy={66} r={10} />
        <circle cx={170} cy={68} r={9} />
        <circle cx={120} cy={10} r={9} />
      </g>
      <path className="th-trunk" d="M106 140 Q112 110 113 60 L127 60 Q128 110 134 140 Z" />
      <path className="th-trunk" d="M110 116 Q80 106 42 101 L42 105 Q80 112 111 124 Z" />
      <path className="th-trunk-line" d="M118 132 q2 -8 0 -16 M124 100 q-2 -6 0 -12" />

      {/* the treehouse, piece by piece */}
      {show(
        'platform',
        <>
          <path className="th-beam" d="M113 118 L86 100 L89 98 L114 113 Z M127 118 L154 100 L151 98 L126 113 Z" />
          <rect className="th-plank" x={78} y={94} width={84} height={6} rx={1.5} />
        </>,
      )}
      {show(
        'ladder',
        <g className="th-rope">
          <path d="M86 100 V140 M94 100 V140" />
          <path d="M86 107 H94 M86 114 H94 M86 121 H94 M86 128 H94 M86 135 H94" />
        </g>,
      )}
      {show(
        'rail',
        <g className="th-rail">
          <path d="M79 94 V84 M85 94 V84 M91 94 V84 M149 94 V84 M155 94 V84 M161 94 V84" />
          <path d="M78 84 H96 M144 84 H162" />
        </g>,
      )}
      {show('wall-back', <rect className="th-wall-back" x={96} y={64} width={48} height={30} />)}
      {show(
        'wall-left',
        <>
          <rect className="th-wall" x={96} y={64} width={16} height={30} />
          <path className="th-wall-line" d="M96 72 H112 M96 80 H112 M96 88 H112" />
        </>,
      )}
      {show(
        'wall-right',
        <>
          <rect className="th-wall" x={128} y={64} width={16} height={30} />
          <path className="th-wall-line" d="M128 72 H144 M128 88 H144" />
        </>,
      )}
      {show(
        'door',
        <>
          <path className="th-door" d="M113 94 V82 a7 7 0 0 1 14 0 V94 Z" />
          {resident ? (
            <text className="th-resident" x={120} y={93.5} textAnchor="middle">
              {resident}
            </text>
          ) : (
            <circle className="th-knob" cx={124} cy={88} r={0.9} />
          )}
        </>,
      )}
      {show(
        'window',
        <>
          <circle className="th-glass" cx={136} cy={75} r={4.5} />
          <path className="th-wall-line" d="M136 70.5 V79.5 M131.5 75 H140.5" />
        </>,
      )}
      {show('roof-left', <path className="th-roof" d="M90 65 L120 39 L120 65 Z" />)}
      {show('roof-right', <path className="th-roof-dark" d="M120 39 L150 65 L120 65 Z" />)}
      {show(
        'chimney',
        <>
          <rect className="th-chimney" x={134} y={44} width={6} height={12} />
          <g className="ck-smoke">
            <circle cx={137} cy={39} r={2.2} />
            <circle cx={140} cy={33} r={1.6} />
          </g>
        </>,
      )}
      {show(
        'flag',
        <>
          <path className="th-rope" d="M120 39 V26" />
          <path className="th-flag" d="M120 26 L131 29.5 L120 33 Z" />
        </>,
      )}
      {show(
        'swing',
        <>
          <path className="th-rope" d="M47 103 V127 M63 105 V127" />
          <rect className="th-plank" x={44} y={126} width={22} height={3} rx={1} />
        </>,
      )}
      {show(
        'bucket',
        <>
          <path className="th-beam-line" d="M162 95 H172" />
          <path className="th-rope" d="M171 95 V117" />
          <path className="th-bucket" d="M166 117 H176 L174 126 H168 Z" />
        </>,
      )}
      {show(
        'lantern',
        <>
          <path className="th-rope" d="M95 65 V70" />
          <rect className="ck-lamp" x={92} y={70} width={6} height={7} rx={1.5} />
        </>,
      )}
      {show(
        'birdhouse',
        <>
          <rect className="th-birdhouse" x={115} y={124} width={10} height={9} />
          <path className="th-roof" d="M113 125 L120 119 L127 125 Z" />
          <circle className="th-hole" cx={120} cy={128.5} r={1.6} />
        </>,
      )}
      {show(
        'planter',
        <>
          <rect className="th-plank" x={130} y={81} width={12} height={4} rx={1} />
          <g className="th-flowers">
            <circle cx={132.5} cy={80} r={1.6} />
            <circle cx={136} cy={79.5} r={1.6} />
            <circle cx={139.5} cy={80} r={1.6} />
          </g>
        </>,
      )}
      {show(
        'sign',
        <g className="ck-sign">
          <path className="th-rope" d="M150 100 V104 M158 100 V104" />
          <rect className="th-plank" x={146} y={104} width={16} height={8} rx={1.5} />
          <text x={154} y={110.2} textAnchor="middle">
            ♪
          </text>
        </g>,
      )}
      {show(
        'mushrooms',
        <>
          <path className="th-stem" d="M99 140 V136 M144 140 V135" />
          <path className="th-cap" d="M95 137 a4 3.5 0 0 1 8 0 Z M140 136 a4 3.5 0 0 1 8 0 Z" />
        </>,
      )}
      {show(
        'lights',
        <g className="th-lights">
          <path className="th-rope" d="M90 65 L120 39 L150 65" />
          {lights.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y + 1.5} r={1.3} style={{ fill: LIGHTS[i % LIGHTS.length] }} />
          ))}
        </g>,
      )}
    </svg>
  )
}

/** A small finished treehouse for the forest row, with its animal. */
export function MiniTreehouse({ animal, snow }: { animal: string; snow?: boolean }) {
  return (
    <svg className="th-mini" viewBox="0 0 28 32" aria-hidden="true">
      <circle className="th-leaves" cx={14} cy={10} r={9} />
      <rect className="th-trunk" x={12} y={14} width={4} height={16} />
      <rect className="th-wall" x={7} y={13} width={14} height={7} />
      <path className="th-roof" d="M5 13.5 L14 7 L23 13.5 Z" />
      {snow && <path className="ck-mini-snow" d="M4.6 13.6 L14 6.6 L23.4 13.6 Q21.6 12.4 19.8 13.2 Q17.8 11.8 15.8 13 Q13.6 11.7 11.6 13 Q9.4 11.9 7.4 13.1 Q6 12.6 4.6 13.6 Z" />}
      <text x={14} y={30} textAnchor="middle" fontSize={9}>
        {animal}
      </text>
    </svg>
  )
}
