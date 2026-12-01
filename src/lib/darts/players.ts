/**
 * The made-up creature players of darts part 3 (D-0118 §5, §7): 63 of them, in the creatures'
 * style, never real players. A seeded random helper so every device works out the same games.
 */

const FIRST = [
  'Pip', 'Moss', 'Fern', 'Bramble', 'Clover', 'Hazel', 'Juniper', 'Pebble', 'Willow', 'Sorrel', 'Thistle',
  'Basil', 'Poppy', 'Acorn', 'Tansy', 'Nutmeg', 'Rowan', 'Sage', 'Bluebell', 'Cobble', 'Marigold', 'Puddle',
  'Sprout', 'Wren', 'Biscuit', 'Maple', 'Tumble', 'Honey', 'Button', 'Pickle', 'Sunny', 'Pudding', 'Dewdrop',
  'Tinker', 'Plum', 'Mallow', 'Crumble', 'Dandelion', 'Toffee', 'Larkspur', 'Muffin', 'Ivy', 'Pepper', 'Cinder',
  'Daisy', 'Barley', 'Mossy', 'Fennel', 'Truffle', 'Bramblewick', 'Snowdrop', 'Ripple', 'Saffron', 'Wobble',
  'Holly', 'Chestnut', 'Lupin', 'Pinecone', 'Gingersnap', 'Hopscotch', 'Primrose', 'Twig', 'Marble',
]
const ANIMALS = [
  'Hedgehog', 'Frog', 'Fox', 'Badger', 'Rabbit', 'Owl', 'Otter', 'Mole', 'Squirrel', 'Mouse', 'Duck',
  'Hare', 'Robin', 'Toad', 'Deer', 'Beaver', 'Snail', 'Wren', 'Vole', 'Lamb', 'Goose',
]

export const PLAYER_COUNT = 63
/** The 63 creature players: "Pip the Hedgehog", "Moss the Frog", … */
export const PLAYERS: readonly string[] = FIRST.slice(0, PLAYER_COUNT).map((f, i) => `${f} the ${ANIMALS[i % ANIMALS.length]}`)

export function hashOf(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** A seeded random number generator (mulberry32): the same seed, the same numbers on every device. */
export function seeded(seed: string): () => number {
  let a = hashOf(seed)
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * A player's name by index: the 63 regulars first ("Pip the Hedgehog"), then the extra entrants a
 * big knock-out field needs (up to 1023 of them, Hanna's 1024-player choice): new first-name and
 * animal pairs, so no two share a name. Never real players.
 */
export function creatureName(i: number): string {
  if (i < PLAYER_COUNT) return PLAYERS[i] ?? '?'
  const k = i - PLAYER_COUNT
  const first = FIRST[k % FIRST.length]
  // one animal further along for every round through the first names, so pairs never repeat
  const animal = ANIMALS[(k + 1 + Math.floor(k / FIRST.length)) % ANIMALS.length]
  return `${first} the ${animal}`
}

/**
 * The field of a knock-out besides her: `n` players drawn by the seed. Up to 63 they are the
 * regulars (as `drawPlayers`); a bigger field adds extra entrants (index 63 and up) after them.
 */
export function drawField(seed: string, n: number): number[] {
  const field = drawPlayers(seed, Math.min(n, PLAYER_COUNT))
  for (let i = PLAYER_COUNT; field.length < n; i++) field.push(i)
  return field
}

/** `n` different players' indexes, drawn by the seed. */
export function drawPlayers(seed: string, n: number): number[] {
  const rnd = seeded(seed)
  const all = PLAYERS.map((_, i) => i)
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  return all.slice(0, n)
}

/** A player's season strength, 0.6–1.4 (Order of Merit paces and who wins the other matches). */
export const strengthOf = (i: number) => 0.6 + (hashOf(`strength:${i}`) % 1000) / 1250
