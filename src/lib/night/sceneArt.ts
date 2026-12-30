// Written by scripts/render-night.mjs (`pnpm run render:night`). Don't edit it by hand.

/** Changes with every new render: the pictures are kept for good on her device, so a new one needs a new address. */
export const NIGHT_ART = 'cf239a3440'

type Tones = [middle: string, darkest: string, lightest: string]
export interface HillArt {
  /** The places it was made for, in the drawing's units; `from` is where the picture begins. */
  at: { size: number[]; from: number; top: number; edge: number[]; fence: number[]; stage: number[]; fenceBox: number[]; shellBox: number[] }
  /** Per season the ground's colours where the flock stands. */
  tones: Record<string, Tones>
}

/** The hills per layout, the knitting's colours behind each month's name, and every picture's width and height in px. */
export const SCENE_ART: { hills: Record<string, HillArt>; blankets: Tones[]; sizes: Record<string, number[]> } = /* json */{
  "hills": {
    "wide": {
      "tones": {
        "winter": ["#7c86c1", "#757fbd", "#868dc3"],
        "spring": ["#528869", "#477c5e", "#80a988"],
        "summer": ["#2f6857", "#285d4e", "#5b9370"],
        "autumn": ["#886a4b", "#7e583b", "#a88557"]
      },
      "at": {
        "size": [800, 430],
        "from": 192.00000000000006,
        "top": 258.00000000000006,
        "edge": [286.00000000000006, 268.00000000000006, 286.00000000000006],
        "fence": [176, 304.5263681845236, 1.5],
        "stage": [656, 322.3551176903781, 210],
        "fenceBox": [150.4, 270.4, 51.1, 38.4],
        "shellBox": [543.9, 198.8, 224.3, 141.6]
      }
    },
    "phone": {
      "tones": {
        "winter": ["#7c86c1", "#737ebc", "#818bc4"],
        "spring": ["#528969", "#44795a", "#87ae8f"],
        "summer": ["#2f6858", "#265c4d", "#619874"],
        "autumn": ["#896a4b", "#7d5739", "#ad8a5a"]
      },
      "at": {
        "size": [360, 560],
        "from": 264.00000000000006,
        "top": 336.00000000000006,
        "edge": [364.00000000000006, 346.00000000000006, 364.00000000000006],
        "fence": [86.39999999999999, 381.67815209328364, 1.35],
        "stage": [288, 405.41986545873556, 112],
        "fenceBox": [63.4, 351, 46, 34.5],
        "shellBox": [228.2, 337.8, 119.6, 83.6]
      }
    },
    "square": {
      "tones": {
        "winter": ["#7d87c2", "#7782bf", "#868dc4"],
        "spring": ["#538869", "#487d5e", "#83aa8a"],
        "summer": ["#306857", "#285c4e", "#5b9271"],
        "autumn": ["#896a4b", "#80583a", "#a88557"]
      },
      "at": {
        "size": [540, 540],
        "from": 258.00000000000006,
        "top": 324.00000000000006,
        "edge": [352.00000000000006, 334.00000000000006, 352.00000000000006],
        "fence": [118.8, 370.5263681845236, 1.5],
        "stage": [442.79999999999995, 388.3551176903781, 210],
        "fenceBox": [93.2, 336.4, 51.1, 38.4],
        "shellBox": [330.7, 264.8, 224.3, 141.6]
      }
    },
    "tall": {
      "tones": {
        "winter": ["#7b85c1", "#46447f", "#868dc3"],
        "spring": ["#53886a", "#313b60", "#84ad8c"],
        "summer": ["#306957", "#273358", "#649877"],
        "autumn": ["#896a4b", "#403153", "#ad8b5e"]
      },
      "at": {
        "size": [540, 960],
        "from": 696,
        "top": 768,
        "edge": [796, 778, 796],
        "fence": [129.6, 813.6781520932836, 1.35],
        "stage": [432, 837.4198654587354, 112],
        "fenceBox": [106.6, 783, 46, 34.5],
        "shellBox": [372.2, 769.8, 119.6, 83.6]
      }
    }
  },
  "blankets": [
    ["#97a2af", "#7b8492", "#a7b1bd"],
    ["#cb9a99", "#af7d7c", "#d6aba8"],
    ["#a4b78d", "#879a71", "#b3c49d"],
    ["#d1af74", "#b7925b", "#dbbd86"],
    ["#b59cae", "#987f91", "#c3adbb"],
    ["#8bada3", "#709086", "#9dbcb2"],
    ["#d3997b", "#b87c61", "#dcab8e"],
    ["#c2ac66", "#a68e50", "#cfbb76"],
    ["#a78aa1", "#8a6e84", "#b79ab0"],
    ["#cc915e", "#af754a", "#d9a26d"],
    ["#95aa7c", "#788c62", "#a6b98c"],
    ["#c47f7e", "#a56564", "#d2908e"]
  ],
  "sizes": {
    "hill-wide-winter": [1600, 476],
    "hill-wide-spring": [1600, 476],
    "hill-wide-summer": [1600, 476],
    "hill-wide-autumn": [1600, 476],
    "hill-phone-winter": [1080, 888],
    "hill-phone-spring": [1080, 888],
    "hill-phone-summer": [1080, 888],
    "hill-phone-autumn": [1080, 888],
    "hill-square-winter": [1080, 564],
    "hill-square-spring": [1080, 564],
    "hill-square-summer": [1080, 564],
    "hill-square-autumn": [1080, 564],
    "hill-tall-winter": [1080, 528],
    "hill-tall-spring": [1080, 528],
    "hill-tall-summer": [1080, 528],
    "hill-tall-autumn": [1080, 528],
    "tuft-winter": [64, 64],
    "tuft-spring": [64, 64],
    "tuft-summer": [64, 64],
    "tuft-autumn": [64, 64],
    "cloud-0": [252, 138],
    "cloud-1": [252, 138],
    "cloud-2": [252, 138],
    "moon-0": [192, 192],
    "moon-1": [192, 192],
    "moon-2": [192, 192],
    "moon-3": [192, 192],
    "moon-4": [192, 192],
    "moon-5": [192, 192],
    "moon-6": [192, 192],
    "moon-7": [192, 192],
    "moon-8": [192, 192],
    "moon-9": [192, 192],
    "moon-10": [192, 192],
    "moon-11": [192, 192],
    "moon-12": [192, 192],
    "moon-13": [192, 192],
    "moon-14": [192, 192],
    "moon-15": [192, 192],
    "moon-16": [192, 192],
    "moon-17": [192, 192],
    "moon-18": [192, 192],
    "moon-19": [192, 192],
    "moon-20": [192, 192],
    "moon-21": [192, 192],
    "moon-22": [192, 192],
    "moon-23": [192, 192],
    "moon-24": [192, 192],
    "moon-25": [192, 192],
    "moon-26": [192, 192],
    "moon-27": [192, 192],
    "moon-28": [192, 192],
    "moon-29": [192, 192],
    "star": [96, 96],
    "dog": [720, 360],
    "sign": [180, 144],
    "sleepmoon": [300, 300],
    "plank": [1200, 48],
    "blanket-0": [224, 154],
    "blanket-1": [224, 154],
    "blanket-2": [224, 154],
    "blanket-3": [224, 154],
    "blanket-4": [224, 154],
    "blanket-5": [224, 154],
    "blanket-6": [224, 154],
    "blanket-7": [224, 154],
    "blanket-8": [224, 154],
    "blanket-9": [224, 154],
    "blanket-10": [224, 154],
    "blanket-11": [224, 154]
  }
}/* json */
