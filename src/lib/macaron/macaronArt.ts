// Written by scripts/render-blanket.mjs macaron. Don't edit it by hand.
import type { Sheet } from '../blanket/blanketArt'

/** Changes with every new render: the pictures are kept for good on her device, so a new one needs a new address. */
export const MACARON_ART = '0a0944df2e'

export interface MacaronSheet {
  /** Spots per side of the whole macaron's picture: it can be painted at this size and any smaller one. */
  side: number
  /** Where each piece lies in the files. */
  at: Sheet['at']
  /** Where its top left belongs on the macaron. */
  off: Record<string, readonly [x: number, y: number]>
}

/** For the cake stand, and large for the label. */
export const MACARON_SHEETS: Record<'stand' | 'card', MacaronSheet> = {"stand":{"side":216,"at":{"macaron":[0,0,214,191],"glasses-shade":[0,199,159,105],"closed-shade":[0,312,163,75],"closed":[171,312,130,74],"glasses":[0,395,126,52],"happy-shade":[134,395,130,51],"open-shade":[0,455,111,50],"behind-shade":[119,455,109,50],"open":[0,513,92,40],"happy":[100,513,109,39],"cheeks-shade":[0,561,152,38],"behind":[160,561,97,36],"cheeks":[0,607,141,23]},"off":{"macaron":[1,12],"open":[62,57],"open-shade":[58,51],"happy":[54,58],"happy-shade":[45,50],"behind":[61,61],"behind-shade":[58,51],"closed":[56,23],"closed-shade":[48,26],"cheeks":[37,72],"cheeks-shade":[33,68],"glasses":[46,44],"glasses-shade":[34,44]}},"card":{"side":448,"at":{"macaron":[0,0,424,387],"closed-shade":[0,395,228,175],"closed":[236,395,200,158],"glasses-shade":[0,578,268,117],"glasses":[276,578,206,75],"open-shade":[0,703,184,70],"happy-shade":[192,703,208,69],"behind-shade":[0,781,208,69],"behind":[216,781,175,51],"happy":[399,781,175,48],"open":[0,858,152,47],"cheeks-shade":[160,858,272,40],"cheeks":[0,913,235,33]},"off":{"macaron":[12,30],"open":[148,190],"open-shade":[142,174],"happy":[137,189],"happy-shade":[120,175],"behind":[138,186],"behind-shade":[120,175],"closed":[131,80],"closed-shade":[121,69],"cheeks":[104,205],"cheeks-shade":[95,197],"glasses":[121,165],"glasses-shade":[97,145]}}}
