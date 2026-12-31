import type { Instrument } from '#/lib/music/instruments'
import type { InstrumentPicture } from '#/lib/music/instrumentPictures'
import { Piece, useCame } from '../Piece'

/**
 * An instrument as itself (T-0282, D-0171): a picture of its 3D model, standing on the floor (y = 0). Its plain shape
 * in its own colour stands there until the picture has come, and stays when it doesn't. The hidden share copy
 * (`share`) holds both: `nightShare.ts` takes the plain one out once it has the picture. `wanted`: fetched from then on.
 */
export function InstrumentPiece({ picture: { src, box, shape, colour }, share = false, wanted = true }: { picture: InstrumentPicture; share?: boolean; wanted?: boolean }) {
  const came = useCame(src, wanted && !share)
  const [x, y, width, height] = box
  return (
    <>
      {!came && <path className="instrument-plain" d={shape} fill={colour} fillRule="evenodd" />}
      {(came || share) && <Piece className="instrument-picture" src={src} share={share} x={x} y={y} width={width} height={height} />}
    </>
  )
}

/** Where its ribbon is tied, in the instrument's own units: never over the keys or the valves. */
export const ribbonAt: Record<Instrument, [number, number]> = {
  oboe: [0, -70],
  clarinet: [0, -64],
  bassoon: [2, -86],
  flute: [-25, -27],
  violin: [1, -73],
  cello: [1, -84],
  doubleBass: [1, -94],
  harp: [-24.5, -62],
  trumpet: [0, -30],
  frenchHorn: [-3, -18],
  tuba: [0, -13],
  glockenspiel: [0, -40],
  timpani: [0, -59],
}

const SLIM: ReadonlySet<Instrument> = new Set(['oboe', 'clarinet'])
/** Two thirds of the others' on the slim woodwinds, so their keys show (Hanna, 31 December 2026). */
export const ribbonSize = (instrument: Instrument, her: boolean) => (her ? 0.75 : 0.68) * (SLIM.has(instrument) ? 0.62 : 1)

const INK = '#2a1d24'

/** A small satin bow: two loops, a knot and two tails with a V cut, in the musician's colour. */
export function Ribbon({ colour, size = 1 }: { colour: string; size?: number }) {
  return (
    <g transform={`scale(${size})`} className="concert-ribbon">
      <path d="M-1.2 1 L-6 12 L-4 10.4 L-3.2 13 L0.2 2 Z M1.2 1 L6 12 L4 10.4 L3.2 13 L-0.2 2 Z" fill={colour} stroke={INK} strokeWidth={0.7} strokeLinejoin="round" />
      <path d="M0 0 C-5 -7 -13 -6 -12 0 C-13 6 -5 7 0 0 Z M0 0 C5 -7 13 -6 12 0 C13 6 5 7 0 0 Z" fill={colour} stroke={INK} strokeWidth={0.7} strokeLinejoin="round" />
      {/* the satin sheen */}
      <path d="M-3 -2 C-6 -4.5 -9.5 -4 -10 -1.5 M3 -2 C6 -4.5 9.5 -4 10 -1.5" fill="none" stroke="#fff" strokeWidth={1.1} strokeLinecap="round" opacity={0.6} />
      <ellipse cx={0} cy={0} rx={2.4} ry={2.8} fill={colour} stroke={INK} strokeWidth={0.7} />
    </g>
  )
}
