/**
 * Real kinds of fish, drawn as detailed felt fish (Hanna, 14 December 2026, T-0224): random but
 * fixed per book (from its id, the same on every device), each in one of its kind's pretty felt
 * colourings, no longer from the cover or the genre.
 */
export const DAY_KINDS = ['clownfish', 'angelfish', 'pufferfish', 'betta', 'goldfish', 'tang', 'lionfish', 'butterflyfish'] as const
/** A sleep read is a night creature that glows softly and wakes up in the evening (T-0224). */
export const NIGHT_KINDS = ['jellyfish', 'seahorse', 'lanternfish', 'ray'] as const

export type DayKind = (typeof DAY_KINDS)[number]
export type NightKind = (typeof NIGHT_KINDS)[number]
export type FishKind = DayKind | NightKind

/** What each kind is called, for the label and for a screen reader. */
export const FISH_NAMES: Record<FishKind, string> = {
  clownfish: 'clownfish',
  angelfish: 'angelfish',
  pufferfish: 'pufferfish',
  betta: 'betta',
  goldfish: 'goldfish',
  tang: 'tang',
  lionfish: 'lionfish',
  butterflyfish: 'butterflyfish',
  jellyfish: 'jellyfish',
  seahorse: 'seahorse',
  lanternfish: 'lanternfish',
  ray: 'moon ray',
}

/** A felt colouring: the body, the fins and the markings (stripes, spots, bands). For a night creature `accent` is its glow. */
export interface FishColours {
  body: string
  fin: string
  accent: string
}

/** Each kind's felt colourings: muted and cosy, true to the real fish. */
export const FISH_PALETTES: Record<FishKind, readonly FishColours[]> = {
  clownfish: [
    { body: '#e48a52', fin: '#d9763f', accent: '#fbf4e6' },
    { body: '#b9575a', fin: '#a64a4f', accent: '#f8efe2' },
    { body: '#eab35c', fin: '#dd9c45', accent: '#fbf4e6' },
  ],
  angelfish: [
    { body: '#dfe2e6', fin: '#c5ccd6', accent: '#56606f' },
    { body: '#efcf86', fin: '#e2b866', accent: '#b8874a' },
    { body: '#e8c8cf', fin: '#d9aeb9', accent: '#8f6577' },
  ],
  pufferfish: [
    { body: '#e6d6a4', fin: '#d4bb7a', accent: '#8a7850' },
    { body: '#bcd2c3', fin: '#9fbcaa', accent: '#5a7768' },
    { body: '#d9c6e4', fin: '#c3abd3', accent: '#7a6390' },
  ],
  betta: [
    { body: '#6f7fc4', fin: '#9a7cc4', accent: '#d0b8ec' },
    { body: '#c45d6e', fin: '#df8ea0', accent: '#f4c8d2' },
    { body: '#5ea6a2', fin: '#86c4bc', accent: '#cdeae4' },
  ],
  goldfish: [
    { body: '#f0a05c', fin: '#f5c290', accent: '#fbe3c6' },
    { body: '#f2e6cf', fin: '#efb27c', accent: '#e9884e' },
    { body: '#df6f52', fin: '#ef9b7d', accent: '#f6c6b2' },
  ],
  tang: [
    { body: '#4f7cc0', fin: '#3d6199', accent: '#f0cd63' },
    { body: '#efd06a', fin: '#e2bb4c', accent: '#fbf4e6' },
    { body: '#8fa6d4', fin: '#6f88bd', accent: '#f4d98a' },
  ],
  lionfish: [
    { body: '#ebbca4', fin: '#f4dccd', accent: '#b05a4c' },
    { body: '#efe3d0', fin: '#f6ece0', accent: '#7c4d5f' },
  ],
  butterflyfish: [
    { body: '#f5e6b6', fin: '#ecc458', accent: '#3f3c48' },
    { body: '#f4efe4', fin: '#e8a85a', accent: '#5b4b5e' },
  ],
  jellyfish: [
    { body: '#d9cdf4', fin: '#c4b3ec', accent: '#efe4ff' },
    { body: '#bfe0f2', fin: '#a3cfe8', accent: '#e4f5ff' },
    { body: '#f2c9dd', fin: '#e8afca', accent: '#ffe6f2' },
  ],
  seahorse: [
    { body: '#bde0d3', fin: '#9ccdbd', accent: '#e2fff4' },
    { body: '#f1d9a8', fin: '#e6c385', accent: '#fff3d4' },
    { body: '#cfc0ef', fin: '#b7a3e4', accent: '#eee6ff' },
  ],
  lanternfish: [
    { body: '#4c5784', fin: '#6a76a6', accent: '#f6e08a' },
    { body: '#3f6170', fin: '#5d8494', accent: '#b9f0e2' },
  ],
  ray: [
    { body: '#cfd4ec', fin: '#b8bfe0', accent: '#f1f3ff' },
    { body: '#d8cfe6', fin: '#c2b6d8', accent: '#f6f0ff' },
  ],
}

/** The golden fish's colours: the same kind, in pastel gold. */
export const GOLDEN: FishColours = { body: '#f6d77a', fin: '#e9b949', accent: '#fff3c4' }
