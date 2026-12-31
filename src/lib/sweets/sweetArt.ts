// Written by scripts/render-sweets.mjs (`pnpm run render:sweets`). Don't edit it by hand.

/** Changes with every new render: the pictures are kept for good on her device, so a new one needs a new address. */
export const SWEETS_ART = 'dbbfc65118'

type Frame = [left: number, right: number, bottom: number, top: number]
/**
 * JAR: width and height per size, in units; frames: what a jar's picture shows round the middle of its foot;
 * SHADOW: how much further its shadow's picture reaches; PX: dots per unit; LEVELS: the greys a day jar is
 * rendered in, one under the other, and RAW: the light its white stands for; HEAPS: how many heaps of
 * sweets a size has; twinkles: where a sleep jar's stars twinkle, in parts of its picture. The shop's pieces (PLANK, BRACKET, AWNING, BOARD) are in half units.
 */
export const SWEET_ART: {
  JAR: Record<string, [w: number, h: number]>
  frames: Record<string, Frame>
  SHADOW: { left: number; right: number; under: number; over: number }
  PLANK: { end: number; out: number; top: number; under: number; middle: number }
  BRACKET: { w: number; h: number }
  AWNING: { stripe: number; h: number }
  BOARD: number
  PX: number
  LEVELS: [dark: number, light: number]
  RAW: number
  HEAPS: { day: number; sleep: number }
  twinkles: Record<string, [x: number, y: number][]>
} = /* json */{
  "twinkles": {
    "sleep-S-0": [
      [0.521, 0.683],
      [0.744, 0.516]
    ],
    "sleep-S-1": [
      [0.542, 0.834],
      [0.26, 0.657],
      [0.565, 0.625]
    ],
    "sleep-M-0": [
      [0.369, 0.495],
      [0.324, 0.729],
      [0.682, 0.848],
      [0.701, 0.608]
    ],
    "sleep-M-1": [
      [0.257, 0.848],
      [0.58, 0.728],
      [0.539, 0.526]
    ],
    "sleep-L-0": [
      [0.554, 0.769],
      [0.763, 0.533],
      [0.795, 0.859],
      [0.208, 0.642]
    ],
    "sleep-L-1": [
      [0.498, 0.885],
      [0.265, 0.512],
      [0.748, 0.526],
      [0.535, 0.682]
    ],
    "sleep-XL-0": [
      [0.6, 0.702],
      [0.376, 0.525],
      [0.352, 0.898],
      [0.249, 0.721]
    ],
    "sleep-XL-1": [
      [0.403, 0.553],
      [0.348, 0.901],
      [0.669, 0.7],
      [0.276, 0.738]
    ]
  },
  "JAR": {
    "S": [32, 44],
    "M": [36, 54],
    "L": [40, 64],
    "XL": [44, 76]
  },
  "SHADOW": {
    "left": 14,
    "right": 38,
    "under": 3.6,
    "over": 8
  },
  "PLANK": {
    "end": 60,
    "out": 24,
    "top": 18,
    "under": 84,
    "middle": 420
  },
  "BRACKET": {
    "w": 14,
    "h": 26
  },
  "AWNING": {
    "stripe": 44,
    "h": 86
  },
  "BOARD": 77,
  "frames": {
    "day-S": [-18, 18, -4, 46],
    "sleep-S": [-18, 18, -4, 52],
    "day-M": [-20, 20, -4, 56],
    "sleep-M": [-20, 20, -4, 62],
    "day-L": [-22, 22, -4, 66],
    "sleep-L": [-22, 22, -4, 72],
    "day-XL": [-24, 24, -4, 78],
    "sleep-XL": [-24, 24, -4, 84]
  },
  "PX": 4,
  "LEVELS": [60, 255],
  "RAW": 1.5,
  "HEAPS": {
    "day": 3,
    "sleep": 2
  }
}/* json */
