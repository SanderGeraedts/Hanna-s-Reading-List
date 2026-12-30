// Written by scripts/render-blanket.mjs. Don't edit it by hand.

/** Changes with every new render: the pictures are kept for good on her device, so a new one needs a new address. */
export const BLANKET_ART = '568e245d88'

type Box = readonly [x: number, y: number, w: number, h: number]
export interface Sheet {
  /** Spots per side of one square. */
  side: number
  /** The strip round the square with the outer half of its join. */
  rim: number
  /** What the pieces of the square hold beyond their own edge. */
  pad: number
  at: Record<string, Box>
}

export const SHEETS: Record<'small' | 'large', Sheet> = {
  "small": {
    "side": 288,
    "rim": 14,
    "pad": 4,
    "at": {
      "rim-left": [
        0,
        0,
        18,
        316
      ],
      "rim-right": [
        26,
        0,
        18,
        316
      ],
      "square": [
        52,
        0,
        296,
        296
      ],
      "ball": [
        0,
        324,
        196,
        196
      ],
      "ball2": [
        204,
        324,
        196,
        196
      ],
      "ball3": [
        0,
        528,
        196,
        196
      ],
      "winter": [
        204,
        528,
        104,
        104
      ],
      "winter2": [
        316,
        528,
        104,
        104
      ],
      "spring": [
        0,
        732,
        104,
        104
      ],
      "spring3": [
        112,
        732,
        104,
        104
      ],
      "summer": [
        224,
        732,
        104,
        104
      ],
      "summer2": [
        336,
        732,
        104,
        104
      ],
      "autumn": [
        0,
        844,
        104,
        104
      ],
      "autumn2": [
        112,
        844,
        104,
        104
      ],
      "autumn3": [
        224,
        844,
        104,
        104
      ],
      "winter-shade": [
        336,
        844,
        91,
        91
      ],
      "winter2-shade": [
        0,
        956,
        91,
        91
      ],
      "spring-shade": [
        99,
        956,
        91,
        91
      ],
      "spring3-shade": [
        198,
        956,
        91,
        91
      ],
      "summer-shade": [
        297,
        956,
        91,
        91
      ],
      "summer2-shade": [
        0,
        1055,
        91,
        91
      ],
      "autumn-shade": [
        99,
        1055,
        91,
        91
      ],
      "autumn2-shade": [
        198,
        1055,
        91,
        91
      ],
      "autumn3-shade": [
        297,
        1055,
        91,
        91
      ],
      "moon": [
        0,
        1154,
        68,
        68
      ],
      "moon-shade": [
        76,
        1154,
        60,
        60
      ],
      "end2tl": [
        144,
        1154,
        56,
        56
      ],
      "end2tr": [
        208,
        1154,
        56,
        56
      ],
      "end2bl": [
        272,
        1154,
        56,
        56
      ],
      "end2br": [
        336,
        1154,
        56,
        56
      ],
      "end3tl": [
        0,
        1230,
        56,
        56
      ],
      "end3tr": [
        64,
        1230,
        56,
        56
      ],
      "end3bl": [
        128,
        1230,
        56,
        56
      ],
      "end3br": [
        192,
        1230,
        56,
        56
      ],
      "end4tl": [
        256,
        1230,
        56,
        56
      ],
      "end4tr": [
        320,
        1230,
        56,
        56
      ],
      "end4bl": [
        384,
        1230,
        56,
        56
      ],
      "end4br": [
        0,
        1294,
        56,
        56
      ],
      "end1tl": [
        64,
        1294,
        44,
        44
      ],
      "end1tr": [
        116,
        1294,
        44,
        44
      ],
      "end1bl": [
        168,
        1294,
        44,
        44
      ],
      "end1br": [
        220,
        1294,
        44,
        44
      ],
      "rim-top": [
        0,
        1358,
        316,
        18
      ],
      "rim-bottom": [
        0,
        1384,
        316,
        18
      ]
    }
  },
  "large": {
    "side": 1008,
    "rim": 49,
    "pad": 14,
    "at": {
      "rim-left": [
        0,
        0,
        63,
        1106
      ],
      "rim-right": [
        71,
        0,
        63,
        1106
      ],
      "square": [
        142,
        0,
        1036,
        1036
      ],
      "ball": [
        0,
        1114,
        448,
        448
      ],
      "ball2": [
        456,
        1114,
        448,
        448
      ],
      "ball3": [
        912,
        1114,
        448,
        448
      ],
      "winter": [
        0,
        1570,
        364,
        364
      ],
      "winter2": [
        372,
        1570,
        364,
        364
      ],
      "spring": [
        744,
        1570,
        364,
        364
      ],
      "spring3": [
        1116,
        1570,
        364,
        364
      ],
      "summer": [
        0,
        1942,
        364,
        364
      ],
      "summer2": [
        372,
        1942,
        364,
        364
      ],
      "autumn": [
        744,
        1942,
        364,
        364
      ],
      "autumn2": [
        1116,
        1942,
        364,
        364
      ],
      "autumn3": [
        0,
        2314,
        364,
        364
      ],
      "moon": [
        372,
        2314,
        240,
        240
      ],
      "end2tl": [
        620,
        2314,
        196,
        196
      ],
      "end2tr": [
        824,
        2314,
        196,
        196
      ],
      "end2bl": [
        1028,
        2314,
        196,
        196
      ],
      "end2br": [
        1232,
        2314,
        196,
        196
      ],
      "end3tl": [
        0,
        2686,
        196,
        196
      ],
      "end3tr": [
        204,
        2686,
        196,
        196
      ],
      "end3bl": [
        408,
        2686,
        196,
        196
      ],
      "end3br": [
        612,
        2686,
        196,
        196
      ],
      "end4tl": [
        816,
        2686,
        196,
        196
      ],
      "end4tr": [
        1020,
        2686,
        196,
        196
      ],
      "end4bl": [
        1224,
        2686,
        196,
        196
      ],
      "end4br": [
        0,
        2890,
        196,
        196
      ],
      "end1tl": [
        204,
        2890,
        154,
        154
      ],
      "end1tr": [
        366,
        2890,
        154,
        154
      ],
      "end1bl": [
        528,
        2890,
        154,
        154
      ],
      "end1br": [
        690,
        2890,
        154,
        154
      ],
      "winter-shade": [
        852,
        2890,
        91,
        91
      ],
      "winter2-shade": [
        951,
        2890,
        91,
        91
      ],
      "spring-shade": [
        1050,
        2890,
        91,
        91
      ],
      "spring3-shade": [
        1149,
        2890,
        91,
        91
      ],
      "summer-shade": [
        1248,
        2890,
        91,
        91
      ],
      "summer2-shade": [
        1347,
        2890,
        91,
        91
      ],
      "autumn-shade": [
        1446,
        2890,
        91,
        91
      ],
      "autumn2-shade": [
        0,
        3094,
        91,
        91
      ],
      "autumn3-shade": [
        99,
        3094,
        91,
        91
      ],
      "rim-top": [
        198,
        3094,
        1106,
        63
      ],
      "rim-bottom": [
        0,
        3193,
        1106,
        63
      ],
      "moon-shade": [
        1114,
        3193,
        60,
        60
      ]
    }
  }
}

/** Where the basket and the hook stand in the basket's picture (PICTURE in basketFold.ts), in px. */
export const BASKET = {
  "basket": [
    5,
    139,
    750,
    469
  ],
  "hook": [
    299,
    14,
    107,
    259
  ]
} as const
