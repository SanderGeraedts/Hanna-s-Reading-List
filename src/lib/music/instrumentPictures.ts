import { INSTRUMENT_ART, INSTRUMENT_ART_VERSION } from './instrumentArt'
import type { InstrumentArt } from './instrumentArt'
import type { Instrument } from './instruments'
import type { NightInstrumentId } from './nightStage'

/**
 * The one set of instruments (T-0282, D-0171): pictures of 3D models, rendered beforehand by
 * `scripts/render-instruments.mjs`. The offline worker (public/sw.js) keeps the folder for good, so the address
 * carries the version.
 */

const at = (file: string) => `/instruments/${file}.webp?v=${INSTRUMENT_ART_VERSION}`

export interface InstrumentPicture extends InstrumentArt {
  src: string
}
/** In the orchestra, in units of 100 = a woodwind's height as it was drawn before; the oboe and the clarinet stand a fifth larger. */
export const orchestraPicture = (id: Instrument): InstrumentPicture => ({ src: at(id), ...INSTRUMENT_ART.orchestra[id] })
/** On the night stage, about 26 units high. */
export const nightPicture = (id: NightInstrumentId): InstrumentPicture => ({ src: at(`night-${id}`), ...INSTRUMENT_ART.night[id] })

/** The room an instrument needs on the stage: as wide as its wider side twice, so it stands in the middle, and how high it reaches. */
export const roomOf = (id: Instrument) => {
  const [x, y, w] = INSTRUMENT_ART.orchestra[id].box
  return { w: Math.ceil(2 * Math.max(-x, x + w)), h: Math.ceil(-y) }
}
