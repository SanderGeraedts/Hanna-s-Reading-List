import type { Book } from './library'

/**
 * Tidy up (Hanna, grilled 5 December 2026): our own calm little tidying game. Ten hand-made
 * rooms; she starts with START_KEYS keys, every book she finishes from TIDY_FROM on gives one
 * more, and she picks which closed room a key opens. No timer and no score: a wrong drop slides
 * back, and a Hint shows one thing and its place. Rooms grow with her: more clutter the more rooms
 * she has tidied. When everything is done the room comes alive and its resident moves in and waves.
 *
 * Version 2 (Hanna tried it on 5 December 2026 and found it too easy and too short), all four
 * extra challenges she chose:
 * - **No outlines** unless she switches them on for a room ("Show outlines", remembered per room
 *   on this device, off at first): she works out where a thing goes from the room itself (books on
 *   shelves, mugs on hooks, crates with a sign).
 * - **Order matters** in "row" zones (a shelf of books, of jars, of plates…): the row only counts
 *   once it is sorted, by colour (like a rainbow, either way) or by size (either way), her choice.
 *   A thing can go anywhere in the row, and things in the row swap by dragging.
 * - **Hidden mess**: a few things lie hidden in a drawer, under a rug, behind a curtain or under a
 *   cushion; tapping it opens it and shows them.
 * - **Cleaning**: two or three tap-only jobs per room (dust, fold, water).
 * A room is now about 30 to 45 things and takes 10 to 15 minutes.
 *
 * Which rooms are opened and tidied is saved with her shelf, in the extras entry (D-0107) as one
 * small `tidy` key ({ v: 2, o: opened, t: tidied }), merged as a union so her phone and computer
 * agree. A saved value without `v: 2` is the first version's and is dropped: every room starts
 * fresh (the game wasn't live yet). Halfway progress is kept on this device only.
 *
 * Only a type import, so extras.ts can import the cleaner without a cycle.
 */

/** The day the game came; books finished from this day on each give a key. */
export const TIDY_FROM = '2026-12-05'
/** Keys she starts with. */
export const START_KEYS = 3
/** Things in a room the first time (the hidden ones included). */
export const BASE_ITEMS = 32
/** Extra things for every other room she has tidied. */
export const EXTRA_PER_TIDIED = 2
/** The most things in a room. */
export const MAX_ITEMS = 46
/** How many things lie hidden in a room. */
export const HIDDEN_ITEMS = 3
/** When this many rooms (or fewer) are still untidied, the page says it's time to ask for new ones. */
export const ASK_FOR_MORE_AT = 2
/** The saved format; anything else (the first version) is dropped and starts fresh. */
export const TIDY_VERSION = 2

/* ---- the drawing grid (viewBox 400 × 330) ------------------------------------------------- */

export const ROOM_W = 400
export const ROOM_H = 330
/** The floor starts here; scattered things lie in SCATTER below it. */
export const FLOOR_Y = 182
export const SCATTER = { x: 18, y: 198, w: 364, h: 120 } as const
/** Distance between two places in a zone, and the zone's padding. */
export const PITCH = 24
export const PAD = 6

export type Thing =
  | 'book'
  | 'mug'
  | 'plate'
  | 'jar'
  | 'towel'
  | 'bottle'
  | 'duck'
  | 'yarn'
  | 'spool'
  | 'bread'
  | 'cupcake'
  | 'flower'
  | 'pot'
  | 'block'
  | 'pencil'
  | 'notebook'
  | 'teddy'
  | 'hat'
  | 'boot'
  | 'cushion'
  | 'candle'

export type Species = 'owl' | 'bear' | 'cat' | 'rabbit' | 'otter' | 'hedgehog' | 'mouse' | 'fox' | 'squirrel' | 'vole'

export type Furniture = 'shelf' | 'rack' | 'plates' | 'rail' | 'seat' | 'stand' | 'pegboard' | 'crate' | 'basket' | 'bucket' | 'tub'

export type Decor = 'window' | 'lamp' | 'rug' | 'picture' | 'plant' | 'clock' | 'counter' | 'bath' | 'oven' | 'awning' | 'door' | 'garland'

export interface Colour {
  hex: string
  name: string
}

export type ZoneStyle = 'spots' | 'box' | 'row'

export interface Zone {
  id: string
  /** what she hears: "the left bookcase", "the Pink basket" */
  label: string
  /** the box's sign (box zones only) */
  sign?: string
  thing: Thing
  /** the thing's name: "book", "mug" */
  thingName: string
  /** spots: a place for each thing; box: drop anywhere in it (by its sign); row: places in a row that must be sorted */
  style: ZoneStyle
  furniture: Furniture
  x: number
  y: number
  cols: number
  rows: number
  /** the things' colours, in turn (one colour for a colour-sorting box) */
  colours: readonly Colour[]
}

export interface Resident {
  species: Species
  name: string
}

export type HideKind = 'drawer' | 'rug' | 'curtain' | 'cushion'

/** A place where things hide: tap it and it opens (the drawer slides, the rug lifts…). */
export interface Hideaway {
  id: string
  kind: HideKind
  /** what she hears: "the little chest of drawers" */
  label: string
  /** the drawer's label */
  sign?: string
  /** its centre */
  x: number
  y: number
}

export type JobKind = 'dust' | 'fold' | 'water'

/** A tap-only cleaning job. */
export interface Job {
  id: string
  kind: JobKind
  /** what she hears, and the button's name: "Dust the top of the bookcase" */
  label: string
  /** its centre */
  x: number
  y: number
}

export interface Room {
  id: string
  name: string
  icon: string
  /** a line on the room's card */
  blurb: string
  wall: string
  floor: string
  decor: readonly { kind: Decor; x: number; y: number; text?: string }[]
  zones: readonly Zone[]
  hideaways: readonly Hideaway[]
  jobs: readonly Job[]
  /** who moves in when it's tidy. The village cottage's resident is a stand-in until the village's own villagers come (swap it here). */
  resident: Resident
}

const C = {
  pink: { hex: '#f4b6cf', name: 'pink' },
  lilac: { hex: '#c8b1ee', name: 'lilac' },
  mint: { hex: '#a6dfc4', name: 'mint' },
  blue: { hex: '#a8cbf2', name: 'blue' },
  peach: { hex: '#f7c09c', name: 'peach' },
  butter: { hex: '#f2dc8e', name: 'yellow' },
  rose: { hex: '#e98a9a', name: 'rose' },
  sage: { hex: '#9fc49a', name: 'green' },
  cream: { hex: '#f8efdc', name: 'cream' },
  cocoa: { hex: '#b8875f', name: 'brown' },
  crust: { hex: '#d9a066', name: 'golden' },
  white: { hex: '#fbf8f2', name: 'white' },
} as const

/** The rainbow a row sorted by colour follows (either way round); the soft neutrals come last. */
export const SPECTRUM: readonly string[] = [C.rose, C.pink, C.peach, C.crust, C.butter, C.sage, C.mint, C.blue, C.lilac, C.cocoa, C.cream, C.white].map((c) => c.hex)
/** The sizes a thing comes in (a row may be sorted by size). */
export const SIZES = [0.72, 0.86, 1, 1.16] as const

const zone = (z: Zone) => z

/** The ten rooms, in the order the page shows them. */
export const ROOMS: readonly Room[] = [
  {
    id: 'library',
    name: 'The cosy library',
    icon: '📚',
    blurb: 'Books back on their shelves, the low shelves in order.',
    wall: '#e7dcf3',
    floor: '#caa27f',
    decor: [
      { kind: 'lamp', x: 200, y: 40 },
      { kind: 'picture', x: 200, y: 100 },
    ],
    zones: [
      zone({ id: 'left', label: 'the left bookcase', thing: 'book', thingName: 'book', style: 'spots', furniture: 'shelf', x: 14, y: 40, cols: 6, rows: 3, colours: [C.pink, C.blue, C.mint, C.butter, C.lilac, C.peach] }),
      zone({ id: 'right', label: 'the right bookcase', thing: 'book', thingName: 'book', style: 'spots', furniture: 'shelf', x: 230, y: 40, cols: 6, rows: 3, colours: [C.lilac, C.peach, C.pink, C.blue, C.mint, C.butter] }),
      zone({ id: 'low', label: 'the low shelf', thing: 'book', thingName: 'book', style: 'row', furniture: 'shelf', x: 14, y: 134, cols: 6, rows: 1, colours: [C.rose, C.butter, C.blue] }),
      zone({ id: 'reading', label: 'the reading shelf', thing: 'book', thingName: 'book', style: 'row', furniture: 'shelf', x: 230, y: 134, cols: 6, rows: 1, colours: [C.peach, C.sage, C.lilac] }),
    ],
    hideaways: [
      { id: 'rug', kind: 'rug', label: 'the rug', x: 200, y: 300 },
      { id: 'cushion', kind: 'cushion', label: 'the floor cushion', x: 340, y: 300 },
    ],
    jobs: [
      { id: 'dust-left', kind: 'dust', label: 'Dust the top of the left bookcase', x: 92, y: 25 },
      { id: 'dust-right', kind: 'dust', label: 'Dust the top of the right bookcase', x: 308, y: 25 },
      { id: 'blanket', kind: 'fold', label: 'Fold the blanket', x: 60, y: 300 },
    ],
    resident: { species: 'owl', name: 'Olive the owl' },
  },
  {
    id: 'bookshop',
    name: 'The little bookshop',
    icon: '🛍️',
    blurb: 'Books into crates by colour, the display shelves in order.',
    wall: '#f6e2d3',
    floor: '#b98f6e',
    decor: [
      { kind: 'awning', x: 200, y: 6 },
      { kind: 'window', x: 200, y: 26 },
    ],
    zones: [
      zone({ id: 'display-left', label: 'the left display shelf', thing: 'book', thingName: 'book', style: 'row', furniture: 'shelf', x: 14, y: 40, cols: 6, rows: 1, colours: [C.lilac, C.peach, C.rose] }),
      zone({ id: 'display-right', label: 'the right display shelf', thing: 'book', thingName: 'book', style: 'row', furniture: 'shelf', x: 230, y: 40, cols: 6, rows: 1, colours: [C.sage, C.cocoa, C.cream] }),
      zone({ id: 'pink', label: 'the Pink crate', sign: 'Pink', thing: 'book', thingName: 'book', style: 'box', furniture: 'crate', x: 14, y: 96, cols: 3, rows: 3, colours: [C.pink] }),
      zone({ id: 'blue', label: 'the Blue crate', sign: 'Blue', thing: 'book', thingName: 'book', style: 'box', furniture: 'crate', x: 110, y: 96, cols: 3, rows: 3, colours: [C.blue] }),
      zone({ id: 'mint', label: 'the Mint crate', sign: 'Mint', thing: 'book', thingName: 'book', style: 'box', furniture: 'crate', x: 206, y: 96, cols: 3, rows: 3, colours: [C.mint] }),
      zone({ id: 'yellow', label: 'the Yellow crate', sign: 'Yellow', thing: 'book', thingName: 'book', style: 'box', furniture: 'crate', x: 302, y: 96, cols: 3, rows: 3, colours: [C.butter] }),
    ],
    hideaways: [
      { id: 'rug', kind: 'rug', label: 'the doormat', x: 96, y: 302 },
      { id: 'cushion', kind: 'cushion', label: 'the reading cushion', x: 320, y: 302 },
    ],
    jobs: [
      { id: 'dust', kind: 'dust', label: 'Sweep up the dust', x: 210, y: 302 },
      { id: 'plant', kind: 'water', label: 'Water the plant', x: 372, y: 212 },
    ],
    resident: { species: 'bear', name: 'Bramble the bear' },
  },
  {
    id: 'nook',
    name: 'The reading nook',
    icon: '🛋️',
    blurb: 'Books, cushions, candles and mugs, each in its place.',
    wall: '#dcebf4',
    floor: '#c7a586',
    decor: [{ kind: 'window', x: 238, y: 44 }],
    zones: [
      zone({ id: 'shelf', label: 'the little bookshelf', thing: 'book', thingName: 'book', style: 'spots', furniture: 'shelf', x: 14, y: 40, cols: 5, rows: 3, colours: [C.pink, C.blue, C.mint, C.butter, C.lilac, C.peach] }),
      zone({ id: 'bottom', label: 'the bottom shelf', thing: 'book', thingName: 'book', style: 'row', furniture: 'shelf', x: 14, y: 130, cols: 5, rows: 1, colours: [C.rose, C.sage, C.blue] }),
      zone({ id: 'candles', label: 'the candle shelf', thing: 'candle', thingName: 'candle', style: 'row', furniture: 'shelf', x: 162, y: 2, cols: 6, rows: 1, colours: [C.cream, C.pink, C.lilac] }),
      zone({ id: 'seat', label: 'the window seat', thing: 'cushion', thingName: 'cushion', style: 'spots', furniture: 'seat', x: 162, y: 140, cols: 6, rows: 1, colours: [C.lilac, C.pink, C.mint] }),
      zone({ id: 'table', label: 'the side table', thing: 'mug', thingName: 'mug', style: 'spots', furniture: 'stand', x: 328, y: 50, cols: 2, rows: 5, colours: [C.peach, C.blue, C.cream] }),
    ],
    hideaways: [
      { id: 'curtain', kind: 'curtain', label: 'the curtain', x: 238, y: 76 },
      { id: 'rug', kind: 'rug', label: 'the rug', x: 130, y: 300 },
    ],
    jobs: [
      { id: 'dust', kind: 'dust', label: 'Dust the top of the bookshelf', x: 60, y: 25 },
      { id: 'plant', kind: 'water', label: 'Water the plant', x: 178, y: 112 },
      { id: 'blanket', kind: 'fold', label: 'Fold the blanket', x: 300, y: 300 },
    ],
    resident: { species: 'cat', name: 'Mimsy the cat' },
  },
  {
    id: 'kitchen',
    name: 'The kitchen',
    icon: '🍳',
    blurb: 'Mugs on hooks, jars and plates on the shelves, in order.',
    wall: '#e3f1e2',
    floor: '#d6b48f',
    decor: [
      { kind: 'window', x: 200, y: 30 },
      { kind: 'counter', x: 200, y: 150 },
      { kind: 'clock', x: 200, y: 118 },
    ],
    zones: [
      zone({ id: 'hooks', label: 'the mug hooks', thing: 'mug', thingName: 'mug', style: 'spots', furniture: 'rack', x: 14, y: 36, cols: 6, rows: 3, colours: [C.rose, C.blue, C.butter, C.mint] }),
      zone({ id: 'towels', label: 'the tea towel rail', thing: 'towel', thingName: 'tea towel', style: 'spots', furniture: 'rail', x: 14, y: 126, cols: 5, rows: 1, colours: [C.pink, C.sage, C.blue] }),
      zone({ id: 'jars', label: 'the jar shelf', thing: 'jar', thingName: 'jar', style: 'row', furniture: 'shelf', x: 254, y: 30, cols: 5, rows: 1, colours: [C.peach, C.sage, C.lilac] }),
      zone({ id: 'spices', label: 'the spice shelf', thing: 'jar', thingName: 'jar', style: 'row', furniture: 'shelf', x: 254, y: 74, cols: 5, rows: 1, colours: [C.rose, C.butter, C.mint] }),
      zone({ id: 'plates', label: 'the plate rack', thing: 'plate', thingName: 'plate', style: 'row', furniture: 'plates', x: 254, y: 118, cols: 5, rows: 1, colours: [C.white, C.blue, C.pink] }),
    ],
    hideaways: [
      { id: 'drawer', kind: 'drawer', label: 'the kitchen drawer', sign: 'Odds & ends', x: 200, y: 164 },
      { id: 'rug', kind: 'rug', label: 'the kitchen mat', x: 300, y: 302 },
    ],
    jobs: [
      { id: 'towel', kind: 'fold', label: 'Fold the crumpled tea towel', x: 70, y: 302 },
      { id: 'crumbs', kind: 'dust', label: 'Sweep up the crumbs', x: 170, y: 302 },
      { id: 'herbs', kind: 'water', label: 'Water the herbs', x: 374, y: 212 },
    ],
    resident: { species: 'rabbit', name: 'Clover the rabbit' },
  },
  {
    id: 'bathroom',
    name: 'The bathroom',
    icon: '🛁',
    blurb: 'Towels on the rail, bottles in order, toys in the box.',
    wall: '#dff0f2',
    floor: '#e9e1d6',
    decor: [{ kind: 'bath', x: 70, y: 134 }],
    zones: [
      zone({ id: 'rail', label: 'the towel rail', thing: 'towel', thingName: 'towel', style: 'spots', furniture: 'rail', x: 14, y: 30, cols: 4, rows: 2, colours: [C.pink, C.mint, C.blue, C.butter] }),
      zone({ id: 'shelf', label: 'the bottle shelf', thing: 'bottle', thingName: 'bottle', style: 'row', furniture: 'shelf', x: 150, y: 30, cols: 5, rows: 1, colours: [C.lilac, C.peach, C.mint] }),
      zone({ id: 'soap', label: 'the soap shelf', thing: 'bottle', thingName: 'bottle', style: 'row', furniture: 'shelf', x: 150, y: 76, cols: 5, rows: 1, colours: [C.rose, C.butter, C.blue] }),
      zone({ id: 'flannels', label: 'the flannel rail', thing: 'towel', thingName: 'flannel', style: 'spots', furniture: 'rail', x: 150, y: 128, cols: 5, rows: 1, colours: [C.lilac, C.peach, C.sage] }),
      zone({ id: 'toys', label: 'the bath toy box', sign: 'Bath toys', thing: 'duck', thingName: 'rubber duck', style: 'box', furniture: 'tub', x: 302, y: 66, cols: 3, rows: 4, colours: [C.butter] }),
    ],
    hideaways: [
      { id: 'mat', kind: 'rug', label: 'the bath mat', x: 120, y: 302 },
      { id: 'drawer', kind: 'drawer', label: 'the little cabinet', sign: 'Spare', x: 346, y: 296 },
    ],
    jobs: [
      { id: 'plant', kind: 'water', label: 'Water the fern', x: 316, y: 30 },
      { id: 'towel', kind: 'fold', label: 'Fold the towel on the floor', x: 230, y: 302 },
      { id: 'dust', kind: 'dust', label: 'Wipe up the dust', x: 30, y: 212 },
    ],
    resident: { species: 'otter', name: 'Ripple the otter' },
  },
  {
    id: 'craft',
    name: 'The craft corner',
    icon: '🧶',
    blurb: 'Yarn into baskets by colour, spools in order.',
    wall: '#f5e6ef',
    floor: '#c9a684',
    decor: [
      { kind: 'garland', x: 200, y: 14 },
      { kind: 'picture', x: 256, y: 46 },
    ],
    zones: [
      zone({ id: 'threads', label: 'the thread shelf', thing: 'spool', thingName: 'spool of thread', style: 'row', furniture: 'shelf', x: 14, y: 40, cols: 8, rows: 1, colours: [C.peach, C.sage, C.lilac] }),
      zone({ id: 'pink', label: 'the Pink basket', sign: 'Pink', thing: 'yarn', thingName: 'ball of yarn', style: 'box', furniture: 'basket', x: 14, y: 96, cols: 3, rows: 3, colours: [C.pink] }),
      zone({ id: 'lilac', label: 'the Lilac basket', sign: 'Lilac', thing: 'yarn', thingName: 'ball of yarn', style: 'box', furniture: 'basket', x: 110, y: 96, cols: 3, rows: 3, colours: [C.lilac] }),
      zone({ id: 'mint', label: 'the Mint basket', sign: 'Mint', thing: 'yarn', thingName: 'ball of yarn', style: 'box', furniture: 'basket', x: 206, y: 96, cols: 3, rows: 3, colours: [C.mint] }),
      zone({ id: 'pegs', label: 'the pegboard', thing: 'spool', thingName: 'spool of thread', style: 'spots', furniture: 'pegboard', x: 302, y: 30, cols: 3, rows: 2, colours: [C.rose, C.blue, C.butter] }),
    ],
    hideaways: [
      { id: 'drawer', kind: 'drawer', label: 'the sewing chest', sign: 'Buttons', x: 346, y: 140 },
      { id: 'cushion', kind: 'cushion', label: 'the floor cushion', x: 300, y: 302 },
    ],
    jobs: [
      { id: 'fabric', kind: 'fold', label: 'Fold the scraps of fabric', x: 80, y: 302 },
      { id: 'dust', kind: 'dust', label: 'Sweep up the threads', x: 190, y: 302 },
    ],
    resident: { species: 'hedgehog', name: 'Hazel the hedgehog' },
  },
  {
    id: 'bakery',
    name: 'The bakery',
    icon: '🥐',
    blurb: 'Loaves on the rack, cupcakes on the stand, jars up high in order.',
    wall: '#fbeedb',
    floor: '#c59a76',
    decor: [
      { kind: 'oven', x: 200, y: 36 },
      { kind: 'counter', x: 214, y: 158 },
    ],
    zones: [
      zone({ id: 'rack', label: 'the bread rack', thing: 'bread', thingName: 'loaf', style: 'spots', furniture: 'shelf', x: 14, y: 40, cols: 5, rows: 3, colours: [C.crust, C.cocoa] }),
      zone({ id: 'bottom', label: 'the bottom of the rack', thing: 'bread', thingName: 'loaf', style: 'row', furniture: 'shelf', x: 14, y: 130, cols: 5, rows: 1, colours: [C.crust, C.cocoa, C.cream] }),
      zone({ id: 'stand', label: 'the cake stand', thing: 'cupcake', thingName: 'cupcake', style: 'spots', furniture: 'stand', x: 160, y: 104, cols: 4, rows: 2, colours: [C.pink, C.mint, C.lilac, C.butter] }),
      zone({ id: 'jars', label: 'the cookie jar shelf', thing: 'jar', thingName: 'cookie jar', style: 'row', furniture: 'shelf', x: 290, y: 40, cols: 4, rows: 1, colours: [C.crust, C.peach, C.rose] }),
      zone({ id: 'jam', label: 'the jam shelf', thing: 'jar', thingName: 'jam jar', style: 'row', furniture: 'shelf', x: 290, y: 86, cols: 4, rows: 1, colours: [C.pink, C.lilac, C.butter] }),
      zone({ id: 'tins', label: 'the tin shelf', thing: 'jar', thingName: 'jar', style: 'spots', furniture: 'shelf', x: 290, y: 132, cols: 4, rows: 1, colours: [C.blue, C.mint] }),
    ],
    hideaways: [
      { id: 'drawer', kind: 'drawer', label: 'the dresser drawer', sign: 'Tea towels', x: 350, y: 296 },
      { id: 'rug', kind: 'rug', label: 'the rag rug', x: 120, y: 302 },
    ],
    jobs: [
      { id: 'flour', kind: 'dust', label: 'Sweep up the spilt flour', x: 236, y: 302 },
      { id: 'apron', kind: 'fold', label: 'Fold the apron', x: 30, y: 212 },
    ],
    resident: { species: 'mouse', name: 'Crumb the mouse' },
  },
  {
    id: 'flowers',
    name: 'The flower shop',
    icon: '💐',
    blurb: 'Flowers into buckets by colour, pots in order.',
    wall: '#e8f3e4',
    floor: '#bfa184',
    decor: [{ kind: 'awning', x: 200, y: 6 }],
    zones: [
      zone({ id: 'pots', label: 'the pot shelf', thing: 'pot', thingName: 'flower pot', style: 'row', furniture: 'shelf', x: 120, y: 34, cols: 6, rows: 1, colours: [C.peach, C.cream, C.blue] }),
      zone({ id: 'pink', label: 'the Pink bucket', sign: 'Pink', thing: 'flower', thingName: 'flower', style: 'box', furniture: 'bucket', x: 14, y: 96, cols: 3, rows: 3, colours: [C.pink] }),
      zone({ id: 'yellow', label: 'the Yellow bucket', sign: 'Yellow', thing: 'flower', thingName: 'flower', style: 'box', furniture: 'bucket', x: 110, y: 96, cols: 3, rows: 3, colours: [C.butter] }),
      zone({ id: 'blue', label: 'the Blue bucket', sign: 'Blue', thing: 'flower', thingName: 'flower', style: 'box', furniture: 'bucket', x: 206, y: 96, cols: 3, rows: 3, colours: [C.blue] }),
      zone({ id: 'lilac', label: 'the Lilac bucket', sign: 'Lilac', thing: 'flower', thingName: 'flower', style: 'box', furniture: 'bucket', x: 302, y: 96, cols: 3, rows: 3, colours: [C.lilac] }),
    ],
    hideaways: [
      { id: 'drawer', kind: 'drawer', label: 'the ribbon drawer', sign: 'Ribbons', x: 330, y: 52 },
      { id: 'rug', kind: 'rug', label: 'the doormat', x: 200, y: 302 },
    ],
    jobs: [
      { id: 'plant', kind: 'water', label: 'Water the droopy plant', x: 46, y: 52 },
      { id: 'fern', kind: 'water', label: 'Water the fern', x: 80, y: 302 },
      { id: 'leaves', kind: 'dust', label: 'Sweep up the leaves', x: 330, y: 302 },
    ],
    resident: { species: 'fox', name: 'Fennel the fox' },
  },
  {
    id: 'toyshop',
    name: 'The toy and paper shop',
    icon: '🧸',
    blurb: 'Blocks, pencils, notebooks and teddies in their boxes, the shelves in order.',
    wall: '#fdf0d8',
    floor: '#b99a80',
    decor: [
      { kind: 'garland', x: 200, y: 14 },
      { kind: 'window', x: 200, y: 28 },
    ],
    zones: [
      zone({ id: 'block-shelf', label: 'the block shelf', thing: 'block', thingName: 'toy block', style: 'row', furniture: 'shelf', x: 14, y: 40, cols: 6, rows: 1, colours: [C.peach, C.lilac, C.sage] }),
      zone({ id: 'teddy-shelf', label: 'the teddy shelf', thing: 'teddy', thingName: 'teddy', style: 'row', furniture: 'shelf', x: 230, y: 40, cols: 6, rows: 1, colours: [C.pink, C.white, C.butter] }),
      zone({ id: 'blocks', label: 'the Blocks box', sign: 'Blocks', thing: 'block', thingName: 'toy block', style: 'box', furniture: 'crate', x: 14, y: 96, cols: 3, rows: 3, colours: [C.rose, C.blue, C.butter, C.mint] }),
      zone({ id: 'pencils', label: 'the Pencils box', sign: 'Pencils', thing: 'pencil', thingName: 'pencil', style: 'box', furniture: 'crate', x: 110, y: 96, cols: 3, rows: 3, colours: [C.lilac, C.peach, C.sage] }),
      zone({ id: 'notebooks', label: 'the Notebooks box', sign: 'Notebooks', thing: 'notebook', thingName: 'notebook', style: 'box', furniture: 'crate', x: 206, y: 96, cols: 3, rows: 3, colours: [C.pink, C.blue, C.mint] }),
      zone({ id: 'teddies', label: 'the Teddies box', sign: 'Teddies', thing: 'teddy', thingName: 'teddy', style: 'box', furniture: 'crate', x: 302, y: 96, cols: 3, rows: 3, colours: [C.cocoa, C.peach, C.cream] }),
    ],
    hideaways: [
      { id: 'beanbag', kind: 'cushion', label: 'the beanbag', x: 90, y: 302 },
      { id: 'rug', kind: 'rug', label: 'the play mat', x: 300, y: 302 },
    ],
    jobs: [
      { id: 'dust', kind: 'dust', label: 'Sweep up the paper bits', x: 196, y: 302 },
      { id: 'cloth', kind: 'fold', label: 'Fold the dolly blanket', x: 372, y: 212 },
    ],
    resident: { species: 'squirrel', name: 'Nutmeg the squirrel' },
  },
  {
    id: 'cottage',
    name: 'A village cottage',
    icon: '🏡',
    blurb: 'Hats on the hooks, boots in order, mugs and plates on the dresser.',
    wall: '#f3e7d6',
    floor: '#b98c68',
    decor: [{ kind: 'door', x: 200, y: 40 }],
    zones: [
      zone({ id: 'hooks', label: 'the hat hooks', thing: 'hat', thingName: 'hat', style: 'spots', furniture: 'rack', x: 14, y: 30, cols: 5, rows: 2, colours: [C.sage, C.rose, C.lilac, C.butter] }),
      zone({ id: 'boots', label: 'the boot mat', thing: 'boot', thingName: 'boot', style: 'row', furniture: 'seat', x: 14, y: 134, cols: 6, rows: 1, colours: [C.cocoa, C.blue, C.rose] }),
      zone({ id: 'dresser', label: 'the dresser', thing: 'mug', thingName: 'mug', style: 'spots', furniture: 'shelf', x: 240, y: 30, cols: 6, rows: 3, colours: [C.blue, C.pink, C.cream] }),
      zone({ id: 'plates', label: 'the plate shelf', thing: 'plate', thingName: 'plate', style: 'row', furniture: 'plates', x: 240, y: 126, cols: 6, rows: 1, colours: [C.white, C.butter, C.mint] }),
    ],
    hideaways: [
      { id: 'rug', kind: 'rug', label: 'the rag rug', x: 200, y: 302 },
      { id: 'cushion', kind: 'cushion', label: 'the armchair cushion', x: 340, y: 302 },
    ],
    jobs: [
      { id: 'plant', kind: 'water', label: 'Water the geranium', x: 80, y: 112 },
      { id: 'scarf', kind: 'fold', label: 'Fold the scarf', x: 60, y: 302 },
      { id: 'dust', kind: 'dust', label: 'Sweep up the mud by the door', x: 266, y: 212 },
    ],
    resident: { species: 'vole', name: 'Tansy the vole' },
  },
]

export const roomById = (id: string | null | undefined): Room | undefined => ROOMS.find((r) => r.id === id)
export const isRoomId = (x: unknown): x is string => typeof x === 'string' && ROOMS.some((r) => r.id === x)

/** A zone's box on the drawing. */
export const zoneRect = (z: Pick<Zone, 'x' | 'y' | 'cols' | 'rows'>) => ({ x: z.x, y: z.y, w: z.cols * PITCH + 2 * PAD, h: z.rows * PITCH + 2 * PAD })
/** How many things fit in a zone. */
export const zoneSize = (z: Pick<Zone, 'cols' | 'rows'>) => z.cols * z.rows
/** Where place `slot` (0-based, row by row) of a zone is. */
export function slotAt(z: Pick<Zone, 'x' | 'y' | 'cols'>, slot: number): { x: number; y: number } {
  const c = slot % z.cols
  const r = Math.floor(slot / z.cols)
  return { x: z.x + PAD + PITCH / 2 + c * PITCH, y: z.y + PAD + PITCH / 2 + r * PITCH }
}
export const roomSize = (room: Room) => room.zones.reduce((n, z) => n + zoneSize(z), 0)

const HIDE_SIZE: Record<HideKind, { w: number; h: number }> = {
  drawer: { w: 60, h: 36 },
  rug: { w: 84, h: 26 },
  curtain: { w: 60, h: 66 },
  cushion: { w: 54, h: 26 },
}
/** A hideaway's box on the drawing. */
export function hideRect(h: Pick<Hideaway, 'kind' | 'x' | 'y'>) {
  const s = HIDE_SIZE[h.kind]
  return { x: h.x - s.w / 2, y: h.y - s.h / 2, w: s.w, h: s.h }
}
/** A cleaning job's box on the drawing. */
export const jobRect = (j: Pick<Job, 'x' | 'y'>) => ({ x: j.x - 15, y: j.y - 14, w: 30, h: 28 })

type Rect = { x: number; y: number; w: number; h: number }
const overlaps = (a: Rect, b: Rect, m = 0) => !(a.x + a.w + m <= b.x || b.x + b.w + m <= a.x || a.y + a.h + m <= b.y || b.y + b.h + m <= a.y)

/* ---- keys ---------------------------------------------------------------------------------- */

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/** Finishes from `from` on, across every book on every shelf (a book read again counts again). */
export function finishesSince(books: readonly Pick<Book, 'finished'>[], from = TIDY_FROM): number {
  let n = 0
  for (const b of books) for (const d of b.finished ?? []) if (DAY_RE.test(d) && d >= from) n++
  return n
}

/** Keys earned in all: START_KEYS, plus one per finished book from TIDY_FROM. */
export const keysEarned = (books: readonly Pick<Book, 'finished'>[]) => START_KEYS + finishesSince(books)

/** Keys still to use: earned minus the rooms opened. */
export const keysLeft = (books: readonly Pick<Book, 'finished'>[], tidy: Tidy | undefined) => Math.max(0, keysEarned(books) - (tidy?.o.length ?? 0))

/** The rooms she can still open. */
export const closedRooms = (tidy: Tidy | undefined) => ROOMS.filter((r) => !tidy?.o.includes(r.id))

/** A new room is waiting: a key to use and a room to open with it (the dashboard's line). */
export const roomWaiting = (books: readonly Pick<Book, 'finished'>[], tidy: Tidy | undefined) => keysLeft(books, tidy) > 0 && closedRooms(tidy).length > 0

/** Open a room with a key: unchanged when there's no key left, or it's open already, or unknown. */
export function openRoom(tidy: Tidy | undefined, id: string, books: readonly Pick<Book, 'finished'>[]): Tidy | undefined {
  if (!isRoomId(id) || tidy?.o.includes(id) || keysLeft(books, tidy) < 1) return tidy
  return cleanTidy({ v: TIDY_VERSION, o: [...(tidy?.o ?? []), id], t: tidy?.t ?? [] })
}

/** The room is tidy (opened too, in case). */
export function tidyRoom(tidy: Tidy | undefined, id: string): Tidy | undefined {
  if (!isRoomId(id) || tidy?.t.includes(id)) return tidy
  const o = tidy?.o.includes(id) ? tidy.o : [...(tidy?.o ?? []), id]
  return cleanTidy({ v: TIDY_VERSION, o, t: [...(tidy?.t ?? []), id] })
}

/** Rooms never tidied yet (open or closed). */
export const untidied = (tidy: Tidy | undefined) => ROOMS.filter((r) => !tidy?.t.includes(r.id))

/** Only a few rooms left to tidy: time to ask for new ones (null while there are plenty). */
export function askForMoreLine(tidy: Tidy | undefined): string | null {
  const left = untidied(tidy).length
  if (left > ASK_FOR_MORE_AT) return null
  if (left === 0) return 'Every room is tidy! Time to ask for new rooms.'
  return `Only ${left === 1 ? 'one room' : `${left} rooms`} left to tidy. Time to ask for new rooms!`
}

/* ---- what's in a room ---------------------------------------------------------------------- */

/** How many things lie about in a room (the hidden ones included): more for every other room she has tidied, up to MAX_ITEMS. */
export function itemCount(room: Room, tidy: Tidy | undefined): number {
  const others = (tidy?.t ?? []).filter((id) => id !== room.id && isRoomId(id)).length
  return Math.min(BASE_ITEMS + EXTRA_PER_TIDIED * others, MAX_ITEMS, roomSize(room))
}

export interface Item {
  id: string
  /** the zone it was made for (the number of places in a spots or row zone follows these) */
  zone: string
  thing: Thing
  colour: string
  /** its size, one of SIZES (a row may be sorted by size) */
  size: number
  /** what she hears: "pink book", "small pink book" */
  label: string
  /** where it lies before it's tidied (for a hidden thing: in its hideaway, once open) */
  x: number
  y: number
  rot: number
  /** the hideaway it lies hidden in */
  hide?: string
}

/** A small seeded random (mulberry32). */
function seeded(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

const SIZE_WORD = ['small', 'smallish', '', 'big'] as const

/** Things that come in sizes: those with a row in the room (a row may be sorted by size). */
const sizedThings = (room: Room) => new Set(room.zones.filter((z) => z.style === 'row').map((z) => z.thing))

/**
 * The things in a room, `count` of them, shared over its zones in turn (a full zone is skipped),
 * each lying somewhere on the floor; the last HIDDEN_ITEMS lie hidden in the room's hideaways.
 * The same room, count and playthrough always lie the same way.
 */
export function roomItems(room: Room, count: number, playthrough = 0): Item[] {
  const n = Math.max(0, Math.min(count, roomSize(room)))
  const used = room.zones.map(() => 0)
  const picks: { z: number; k: number }[] = []
  for (let i = 0, zi = 0; picks.length < n; i++, zi = (zi + 1) % room.zones.length) {
    if (used[zi] >= zoneSize(room.zones[zi])) continue
    picks.push({ z: zi, k: used[zi]++ })
  }
  const rand = seeded(hash(`${room.id}:${playthrough}:v2`))
  // a jittered grid over the floor, its cells shuffled, so things don't pile on each other, and
  // none on a hideaway or a cleaning job
  const cols = 14
  const rows = 5
  const cw = SCATTER.w / cols
  const ch = SCATTER.h / rows
  const keepOff: Rect[] = [...room.hideaways.map(hideRect), ...room.jobs.map(jobRect)]
  const cells: number[] = []
  for (let i = 0; i < cols * rows; i++) {
    const cell = { x: SCATTER.x + (i % cols) * cw, y: SCATTER.y + Math.floor(i / cols) * ch, w: cw, h: ch }
    if (!keepOff.some((r) => overlaps(r, cell, -2))) cells.push(i)
  }
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[cells[i], cells[j]] = [cells[j], cells[i]]
  }
  const hidden = room.hideaways.length ? Math.min(HIDDEN_ITEMS, n) : 0
  const sized = sizedThings(room)
  // how many things each hideaway holds, to lay them side by side in it
  const inHide = room.hideaways.map((_, h) => Array.from({ length: hidden }, (_, j) => j).filter((j) => j % room.hideaways.length === h).length)
  return picks.map(({ z, k }, i) => {
    const zone = room.zones[z]
    const colour = zone.colours[k % zone.colours.length]
    const sizeIx = sized.has(zone.thing) ? Math.floor(rand() * SIZES.length) : 2
    const word = SIZE_WORD[sizeIx]
    const base = {
      id: `${zone.id}-${k}`,
      zone: zone.id,
      thing: zone.thing,
      colour: colour.hex,
      size: SIZES[sizeIx],
      label: `${word ? `${word} ` : ''}${colour.name} ${zone.thingName}`,
    }
    const j = i - (n - hidden)
    if (j >= 0) {
      const h = j % room.hideaways.length
      const hide = room.hideaways[h]
      const nth = Math.floor(j / room.hideaways.length)
      const k2 = inHide[h]
      return { ...base, x: hide.x + (nth - (k2 - 1) / 2) * 20, y: hide.y + (hide.kind === 'curtain' ? 18 : 2), rot: Math.round((rand() - 0.5) * 30), hide: hide.id }
    }
    const cell = cells[i % cells.length]
    const cx = SCATTER.x + (cell % cols) * cw + cw / 2
    const cy = SCATTER.y + Math.floor(cell / cols) * ch + ch / 2
    return {
      ...base,
      x: Math.round((cx + (rand() - 0.5) * (cw - 18)) * 10) / 10,
      y: Math.round((cy + (rand() - 0.5) * (ch - 16)) * 10) / 10,
      rot: Math.round((rand() - 0.5) * 50),
    }
  })
}

/** Which zone a point on the drawing is over (a little margin around each), or undefined. */
export function zoneAtPoint(room: Room, x: number, y: number, margin = 8): Zone | undefined {
  return room.zones.find((z) => {
    const r = zoneRect(z)
    return x >= r.x - margin && x <= r.x + r.w + margin && y >= r.y - margin && y <= r.y + r.h + margin
  })
}

/** Placed things: item id → the zone and the place in it. */
export type Placed = Record<string, { z: string; s: number }>

/** How many places a zone has for these things: a box all it holds, a spots or row zone one per thing made for it. */
export const placesIn = (zone: Zone, items: readonly Item[]) => (zone.style === 'box' ? zoneSize(zone) : items.filter((it) => it.zone === zone.id).length)

/**
 * The zones a thing may go to: a box whose sign takes it (by colour, or a box for its kind),
 * else any shelf, hook or row for its kind. (A room never has a shelf and a box that both take
 * the same thing, so nothing is ever left without a place.)
 */
export function homesFor(room: Room, item: Item): Zone[] {
  const boxes = room.zones.filter((z) => z.style === 'box' && z.thing === item.thing && z.colours.some((c) => c.hex === item.colour))
  if (boxes.length) return boxes
  return room.zones.filter((z) => z.style !== 'box' && z.thing === item.thing)
}

/** Does the thing go in this zone? */
export const fits = (room: Room, item: Item, zone: Zone | undefined) => !!zone && homesFor(room, item).some((z) => z.id === zone.id)

/** What is in each place of a zone: place → item id. */
function takenIn(zone: Zone, placed: Placed) {
  const at = new Map<number, string>()
  for (const [id, p] of Object.entries(placed)) if (p.z === zone.id) at.set(p.s, id)
  return at
}

/** The first free place in a zone, or -1 when it's full. */
export function freeSlot(zone: Zone, items: readonly Item[], placed: Placed): number {
  const taken = takenIn(zone, placed)
  const n = placesIn(zone, items)
  for (let s = 0; s < n; s++) if (!taken.has(s)) return s
  return -1
}

/** The place in a row nearest to a point on the drawing. */
export function nearestSlot(zone: Zone, items: readonly Item[], x: number, y: number): number {
  const n = placesIn(zone, items)
  let best = 0
  let dist = Infinity
  for (let s = 0; s < n; s++) {
    const at = slotAt(zone, s)
    const d = Math.hypot(at.x - x, at.y - y)
    if (d < dist) {
      dist = d
      best = s
    }
  }
  return best
}

/**
 * Putting a thing in a zone: the new placings, or null (it doesn't go there, or there's no room:
 * it slides back). In a row it goes to place `near` when given (else the first free one): a thing
 * already there moves aside to the nearest free place, or swaps with it when the thing came from
 * the same row. A thing on a shelf or in a box stays there; one in a row moves only within it.
 */
export function putIn(room: Room, item: Item, zone: Zone | undefined, items: readonly Item[], placed: Placed, near?: number): Placed | null {
  if (!zone || !fits(room, item, zone)) return null
  const now = placed[item.id]
  if (zone.style !== 'row') {
    if (now) return null
    const s = freeSlot(zone, items, placed)
    return s < 0 ? null : { ...placed, [item.id]: { z: zone.id, s } }
  }
  if (now && now.z !== zone.id) return null
  const n = placesIn(zone, items)
  const taken = takenIn(zone, placed)
  const target = near === undefined ? (now ? -1 : freeSlot(zone, items, placed)) : Math.max(0, Math.min(n - 1, near))
  if (target < 0 || (now && now.s === target)) return null
  const other = taken.get(target)
  const next: Placed = { ...placed, [item.id]: { z: zone.id, s: target } }
  if (other && other !== item.id) {
    if (now) next[other] = { z: zone.id, s: now.s }
    else {
      let free = -1
      for (let d = 1; d < n && free < 0; d++) for (const s of [target - d, target + d]) if (free < 0 && s >= 0 && s < n && !taken.has(s)) free = s
      if (free < 0) return null
      next[other] = { z: zone.id, s: free }
    }
  }
  return next
}

/** How a row is sorted: 'colour' (like a rainbow, either way), 'size' (either way), or null (not yet, or not full). */
export function rowSorted(zone: Zone, items: readonly Item[], placed: Placed): 'colour' | 'size' | null {
  const n = placesIn(zone, items)
  const byId = new Map(items.map((it) => [it.id, it]))
  const row = [...takenIn(zone, placed).entries()].sort((a, b) => a[0] - b[0]).map(([, id]) => byId.get(id)!)
  if (n === 0 || row.length < n) return null
  const monotone = (xs: number[]) => xs.every((x, i) => i === 0 || x >= xs[i - 1]) || xs.every((x, i) => i === 0 || x <= xs[i - 1])
  if (monotone(row.map((it) => SPECTRUM.indexOf(it.colour)))) return 'colour'
  if (monotone(row.map((it) => it.size))) return 'size'
  return null
}

/** The rows in a room that have things to hold and aren't sorted yet. */
export const unsortedRows = (room: Room, items: readonly Item[], placed: Placed) => room.zones.filter((z) => z.style === 'row' && placesIn(z, items) > 0 && !rowSorted(z, items, placed))

/** Can she see the thing (not hidden, or its hideaway is open)? */
export const isVisible = (item: Item, open: readonly string[]) => !item.hide || open.includes(item.hide)

/** Things still hidden. */
export const hiddenLeft = (items: readonly Item[], open: readonly string[]) => items.filter((it) => !isVisible(it, open)).length

/** Cleaning jobs still to do. */
export const jobsLeft = (room: Room, clean: readonly string[]) => room.jobs.filter((j) => !clean.includes(j.id))

export const allPlaced = (items: readonly Item[], placed: Placed) => items.length > 0 && items.every((it) => placed[it.id] !== undefined)

/** The room is done: every thing home, every row sorted and every cleaning job done. */
export const roomDone = (room: Room, items: readonly Item[], placed: Placed, clean: readonly string[]) =>
  allPlaced(items, placed) && unsortedRows(room, items, placed).length === 0 && jobsLeft(room, clean).length === 0

export type Hint =
  | { kind: 'item'; item: Item; zone: Zone }
  | { kind: 'hideaway'; hideaway: Hideaway }
  | { kind: 'job'; job: Job }
  | { kind: 'row'; zone: Zone }

/** The hint: a thing lying about and a place for it; else a hideaway with something in it; else a job; else a row to sort. */
export function hintFor(room: Room, items: readonly Item[], placed: Placed, open: readonly string[], clean: readonly string[]): Hint | undefined {
  for (const it of items) {
    if (placed[it.id] || !isVisible(it, open)) continue
    const zone = homesFor(room, it).find((z) => freeSlot(z, items, placed) >= 0)
    if (zone) return { kind: 'item', item: it, zone }
  }
  const h = room.hideaways.find((h) => !open.includes(h.id) && items.some((it) => it.hide === h.id))
  if (h) return { kind: 'hideaway', hideaway: h }
  const job = jobsLeft(room, clean)[0]
  if (job) return { kind: 'job', job }
  const row = unsortedRows(room, items, placed)[0]
  if (row) return { kind: 'row', zone: row }
  return undefined
}

/* ---- saved with her shelf (the extras entry, D-0107) --------------------------------------- */

/** Opened and tidied rooms, by id, in the second version's format. */
export interface Tidy {
  v: typeof TIDY_VERSION
  o: string[]
  t: string[]
}

/** At most this many ids each (room for new rooms later). */
export const MAX_TIDY_IDS = 40
const isId = (x: unknown): x is string => typeof x === 'string' && /^[a-z][a-z0-9-]{0,29}$/.test(x)

/**
 * A saved `tidy` made safe (unknown ids are kept, for rooms added later), or undefined when empty.
 * The first version's value (no `v: 2`) is dropped: every room starts fresh.
 */
export function cleanTidy(raw: unknown): Tidy | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  if (r.v !== TIDY_VERSION) return undefined
  const list = (x: unknown) => (Array.isArray(x) ? [...new Set(x.filter(isId))].slice(0, MAX_TIDY_IDS) : [])
  const t = list(r.t)
  // a tidied room was opened
  const o = [...new Set([...list(r.o), ...t])].slice(0, MAX_TIDY_IDS)
  return o.length ? { v: TIDY_VERSION, o, t } : undefined
}

/** Phone and computer agree: rooms opened or tidied on either count (a union). */
export function mergeTidy(a: Tidy | undefined, b: Tidy | undefined): Tidy | undefined {
  const x = cleanTidy(a)
  const y = cleanTidy(b)
  if (!x || !y) return x ?? y
  return cleanTidy({ v: TIDY_VERSION, o: [...x.o, ...y.o], t: [...x.t, ...y.t] })
}

/** What to save back after loading: the merge, when it holds a room the server's copy lacks. */
export function tidyToSaveBack(server: Tidy | undefined, here: Tidy | undefined): Tidy | undefined {
  const merged = mergeTidy(server, here)
  const before = cleanTidy(server)
  const same = (a: Tidy | undefined, b: Tidy | undefined) => (a?.o.length ?? 0) === (b?.o.length ?? 0) && (a?.t.length ?? 0) === (b?.t.length ?? 0)
  return same(merged, before) ? undefined : merged
}

/* ---- halfway progress and the outlines switch, on this device only ------------------------- */

/** The second version's key; the first version's progress is removed when this is read. */
export const PROGRESS_KEY = 'hannas-reading-list:tidy-progress-v2'
export const OLD_PROGRESS_KEY = 'hannas-reading-list:tidy-progress'

export interface RoomProgress {
  /** the playthrough the things lie for */
  p: number
  /** how many things */
  n: number
  placed: Placed
  /** hideaways opened */
  open: string[]
  /** cleaning jobs done */
  clean: string[]
}

export interface Progress {
  /** playthroughs finished per room on this device, so a replay lies differently */
  plays: Record<string, number>
  rooms: Record<string, RoomProgress>
  /** rooms with "Show outlines" switched on */
  lines: string[]
}

const idList = (x: unknown) => (Array.isArray(x) ? [...new Set(x.filter(isId))].slice(0, 40) : [])

export function cleanProgress(raw: unknown): Progress {
  const out: Progress = { plays: {}, rooms: {}, lines: [] }
  if (!raw || typeof raw !== 'object') return out
  const r = raw as Record<string, unknown>
  if (r.plays && typeof r.plays === 'object') {
    for (const [k, v] of Object.entries(r.plays as Record<string, unknown>)) if (isId(k) && Number.isInteger(v) && (v as number) >= 0 && (v as number) < 10_000) out.plays[k] = v as number
  }
  if (r.rooms && typeof r.rooms === 'object') {
    for (const [k, v] of Object.entries(r.rooms as Record<string, unknown>)) {
      if (!isId(k) || !v || typeof v !== 'object') continue
      const { p, n, placed, open, clean } = v as Record<string, unknown>
      if (!Number.isInteger(p) || !Number.isInteger(n) || !placed || typeof placed !== 'object') continue
      const pl: Placed = {}
      for (const [id, at] of Object.entries(placed as Record<string, unknown>)) {
        if (!/^[a-z0-9-]{1,40}$/.test(id) || !at || typeof at !== 'object') continue
        const { z, s } = at as Record<string, unknown>
        if (isId(z) && Number.isInteger(s) && (s as number) >= 0 && (s as number) < 100) pl[id] = { z, s: s as number }
      }
      out.rooms[k] = { p: p as number, n: n as number, placed: pl, open: idList(open), clean: idList(clean) }
    }
  }
  out.lines = idList(r.lines)
  return out
}

export function readProgress(): Progress {
  try {
    // the first version's halfway rooms start fresh
    if (globalThis.localStorage?.getItem(OLD_PROGRESS_KEY) !== null) globalThis.localStorage?.removeItem(OLD_PROGRESS_KEY)
    return cleanProgress(JSON.parse(globalThis.localStorage?.getItem(PROGRESS_KEY) ?? 'null'))
  } catch {
    return cleanProgress(null)
  }
}

export function writeProgress(p: Progress): void {
  try {
    globalThis.localStorage?.setItem(PROGRESS_KEY, JSON.stringify(p))
  } catch {
    /* storage blocked: the room starts afresh next time */
  }
}

/** Is "Show outlines" on for this room (off until she switches it on)? */
export const outlinesOn = (roomId: string) => readProgress().lines.includes(roomId)

/** Switch "Show outlines" for a room, remembered on this device. */
export function setOutlines(roomId: string, on: boolean): void {
  const p = readProgress()
  p.lines = on ? [...new Set([...p.lines, roomId])] : p.lines.filter((id) => id !== roomId)
  writeProgress(p)
}
