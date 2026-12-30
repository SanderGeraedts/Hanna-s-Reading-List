import { Fragment, memo } from 'react'
import type { CSSProperties } from 'react'
import type { Macaron } from '#/lib/macarons'
import { hexOfLight, lightOf } from '#/lib/blanket/yarnColours'

/**
 * The plain macaron (T-0303): the same shape, colours and face as the crocheted one, for while its yarn is
 * on its way or when it can't come. As light as the yarn, or everything would seem to go darker when that
 * arrives. Drawn in the artwork's own 216 spots.
 */

/** The light on each part, as measured in the painted yarn, and the warmth of the window it comes from. */
const LIGHT = { top: 1.09, middle: 0.89, bottom: 0.77 }
const WARM = [1.05, 0.98, 0.97]
type Part = keyof typeof LIGHT
const lit = (hex: string, part: Part) => {
  const [r, g, b] = lightOf(hex)
  return hexOfLight([r * LIGHT[part] * WARM[0], g * LIGHT[part] * WARM[1], b * LIGHT[part] * WARM[2]])
}

/** The shapes of the two models: thick stitches on the stand, the approved ones in the label. */
export const PLAIN = {
  stand: {
    top: 'M2 84C2 44 48 14 108 14S214 44 214 84C214 100 168 115 108 115S2 100 2 84Z',
    middle: 'M6 92H210V128C206 146 156 154 108 154S10 146 6 128Z',
    bottom: 'M3 140C3 130 8 124 18 124H198C208 124 213 130 213 140C213 172 166 201 108 201S3 172 3 140Z',
    cheeks: 'M37 83.5a10.5 10.5 0 1 0 21 0a10.5 10.5 0 1 0-21 0M156 83.5a10.5 10.5 0 1 0 21 0a10.5 10.5 0 1 0-21 0',
    open: 'M64 71a12 12.5 0 1 0 24 0a12 12.5 0 1 0-24 0M128 71a12 12.5 0 1 0 24 0a12 12.5 0 1 0-24 0',
    happy: 'M60 76Q75 50 90 76M126 76Q141 50 156 76',
    behind: 'M65 77Q76 54 89 77M127 77Q140 54 151 77',
    closed: 'M61 62Q76 82 91 62M125 62Q140 82 155 62',
    smile: 'M96 86.5Q108 94.5 120 86.5',
    thread: 9,
    thin: 6.5,
    glasses: 'M48.5 70.5a24.5 21.5 0 1 0 49 0a24.5 21.5 0 1 0-49 0M119.5 70.5a24.5 21.5 0 1 0 49 0a24.5 21.5 0 1 0-49 0M97 68Q108 61 120 68',
    frame: 5.5,
    moon: 'M136 33C131 42 146 49 160 50C172 51 177 48 177 43',
    crescent: 13,
  },
  card: {
    top: 'M5 94C5 52 52 18 108 18S211 52 211 94C211 114 164 133 108 133S5 114 5 94Z',
    middle: 'M11 104H205V126C200 146 156 160 108 160S16 146 11 126Z',
    bottom: 'M7 138C7 128 12 122 22 122H194C204 122 209 128 209 138C209 170 166 199 108 199S7 170 7 138Z',
    cheeks: 'M51 107a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0M148 107a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0',
    open: 'M72.5 98a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M132 98a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0',
    happy: 'M69 102Q79 86 88 102M128 102Q138 86 147 102',
    behind: 'M69 102Q79 87 88 102M128 102Q138 87 147 102',
    closed: 'M67 93Q79 104 91 93M127 93Q138 104 150 93M69 98L66 102M79 101V106M88 98L91 102M129 98L126 102M138 101V106M147 98L150 102',
    smile: 'M100 109Q108 116 116 109',
    thread: 4,
    thin: 4,
    glasses: 'M61 97.5a16.3 15.5 0 1 0 32.6 0a16.3 15.5 0 1 0-32.6 0M122.4 97.5a16.3 15.5 0 1 0 32.6 0a16.3 15.5 0 1 0-32.6 0M94 96Q108 89 122 96',
    frame: 4,
    moon: 'M129 45C124 51 134 57 142 59C150 61 154 58 153 54',
    crescent: 9,
  },
}

/** The right side turns away from the light, and the lower half into the shade of the toy: one gradient each for the whole page. */
const [SIDE, UNDER] = ['macaron-side', 'macaron-under']
/** So much black at so many spots from the left, and from the top. */
const SIDE_DARK: [number, number][] = [[60, 0], [144, 0.07], [212, 0.34]]
const UNDER_DARK: [number, number][] = [[150, 0], [200, 0.6]]
const stops = (at: [number, number][]) => at.map(([to, dark]) => <stop key={to} offset={to / 216} stopOpacity={dark} />)
/** Every face there is, with what lies on it. */
const FACES = [
  { eyes: 'open', glasses: false },
  { eyes: 'open', glasses: true },
  { eyes: 'happy', glasses: false },
  { eyes: 'happy', glasses: true },
  { eyes: 'closed', glasses: false },
] as const
const bodyId = (model: string) => `macaron-plain-${model}`
const faceId = (model: string, { eyes, glasses }: { eyes: string; glasses: boolean }) => `macaron-plain-${model}-${eyes}${glasses ? '-glasses' : ''}`

/** The shapes, once for the whole page: a hundred macarons only give them their colours. */
export const PlainDefs = () => (
  <>
    <linearGradient id={SIDE} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="216" y2="0">
      {stops(SIDE_DARK)}
    </linearGradient>
    <linearGradient id={UNDER} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="216">
      {stops(UNDER_DARK)}
    </linearGradient>
    {(['stand', 'card'] as const).map((model) => {
      const d = PLAIN[model]
      return (
        <Fragment key={model}>
          <g id={bodyId(model)}>
            <path d={d.bottom} fill="var(--bottom)" />
            <path d={d.bottom} fill={`url(#${UNDER})`} />
            <path d={d.middle} fill="var(--middle)" />
            <path d={d.top} fill="var(--top)" />
            <path d={d.bottom + d.middle + d.top} fill={`url(#${SIDE})`} />
            <path d={d.cheeks} fill="var(--cheek)" />
          </g>
          {FACES.map((face) => {
            const eyes = face.eyes === 'happy' && face.glasses ? 'behind' : face.eyes
            return (
              <g key={faceId(model, face)} id={faceId(model, face)}>
                {eyes === 'open' && <path d={d.open} fill="var(--thread)" />}
                <path d={eyes === 'open' ? d.smile : d[eyes] + d.smile} stroke="var(--thread)" strokeWidth={eyes === 'behind' ? d.thin : d.thread} />
                {face.glasses && <path d={d.glasses} stroke="var(--glasses)" strokeWidth={d.frame} />}
                {eyes === 'closed' && <path d={d.moon} stroke="var(--moon)" strokeWidth={d.crescent} />}
              </g>
            )
          })}
        </Fragment>
      )
    })}
  </>
)

/** The colour of the plain macaron at a spot, without its face. */
export function plainAt(hex: string, part: Part, x: number, y: number): number[] {
  const dark = (at: [number, number][], v: number) => {
    const i = at.findIndex(([to]) => v <= to)
    if (i < 1) return i ? at[at.length - 1][1] : at[0][1]
    const [[from, a], [to, b]] = [at[i - 1], at[i]]
    return a + ((b - a) * (v - from)) / (to - from)
  }
  const left = (1 - dark(SIDE_DARK, x)) * (part === 'bottom' ? 1 - dark(UNDER_DARK, y) : 1)
  return [1, 3, 5].map((i) => parseInt(lit(hex, part).slice(i, i + 2), 16) * left)
}

/** Drawn once: it stays as it is while the yarn fades in over it. */
export const MacaronPlain = memo(function MacaronPlain({ macaron: { colours: c, face }, model }: { macaron: Macaron; model: keyof typeof PLAIN }) {
  const colours = { '--top': lit(c.shell, 'top'), '--middle': lit(c.middle, 'middle'), '--bottom': lit(c.shell, 'bottom'), '--cheek': c.cheek, '--thread': c.thread, '--glasses': c.glasses, '--moon': c.moon }
  return (
    <svg className="macaron-plain" viewBox="0 0 216 216" aria-hidden="true" focusable="false" fill="none" strokeLinecap="round" style={colours as CSSProperties}>
      <use href={`#${bodyId(model)}`} />
      <use href={`#${faceId(model, face)}`} />
    </svg>
  )
})
