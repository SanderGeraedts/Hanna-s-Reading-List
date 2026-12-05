/**
 * The 20 book creatures (D-0033, T-0027): who they are, how rare they are and
 * their colours. Rarity of a real animal is its IUCN Red List category, checked
 * by hand and kept here with its source (no live lookup, D-0033 §4). When the
 * Red List changes a category, change it here; the tier follows from it.
 *
 * Order matters: the five commons come first (she picks her first creature
 * from them, D-0033 §3), then the tiers from uncommon to legendary.
 */

export type SpeciesId =
  | 'cat'
  | 'red-fox'
  | 'capybara'
  | 'red-squirrel'
  | 'adelie-penguin'
  | 'hedgehog'
  | 'otter'
  | 'platypus'
  | 'koala'
  | 'giant-panda'
  | 'polar-bear'
  | 'red-panda'
  | 'emperor-penguin'
  | 'ring-tailed-lemur'
  | 'african-penguin'
  | 'axolotl'
  | 'book-dragon'
  | 'library-owl'
  | 'bookmark-fox'
  | 'starlight-unicorn'

export type Tier = 'common' | 'uncommon' | 'rare' | 'very rare' | 'epic' | 'legendary'
export const TIERS: readonly Tier[] = ['common', 'uncommon', 'rare', 'very rare', 'epic', 'legendary']

/** IUCN Red List categories used here; `domestic` is an animal that is not on the list at all. */
export type RedListCategory =
  | 'domestic'
  | 'Least Concern'
  | 'Near Threatened'
  | 'Vulnerable'
  | 'Endangered'
  | 'Critically Endangered'

/** D-0033 §4: the Red List decides a real animal's tier. */
export const TIER_OF_CATEGORY: Record<RedListCategory, Tier> = {
  domestic: 'common',
  'Least Concern': 'common',
  'Near Threatened': 'uncommon',
  Vulnerable: 'rare',
  Endangered: 'very rare',
  'Critically Endangered': 'epic',
}

/**
 * The colour slots every creature model paints with (T-0027 Design §6–7).
 * sRGB hex; the 3D builder converts them. A shiny is the same model built with
 * the shiny palette.
 */
export interface CreaturePalette {
  /** main fur, feathers or skin */
  body: string
  /** tummy, muzzle, inner ear, face */
  belly: string
  /** the species' marking: mask, socks, stripes, bill, horn */
  accent: string
  /** a second marking (same as accent when the species has none) */
  accent2: string
  /** '#111114' for every species */
  eye: string
  /** nose, beak or bill tip */
  nose: string
}

export const EYE = '#111114'

export interface RedList {
  category: RedListCategory
  /** year of the assessment, where known */
  year?: number
  /** where the category was checked (pages that cite the Red List; iucnredlist.org refuses robots) */
  sources: string[]
}

export interface Species {
  id: SpeciesId
  name: string
  tier: Tier
  /** real animals only */
  scientificName?: string
  /** real animals only; fantasy creatures have none */
  redList?: RedList
  /** every creature has a shiny variant (D-0033 §5) */
  shiny: true
  palette: CreaturePalette
  shinyPalette: CreaturePalette
  /**
   * The tummy in the flat garden's little drawing, when `belly` isn't a tummy colour on this
   * creature (the unicorn's `belly` is the mint of its mane, Hanna 5 December 2026). The 3D
   * model keeps its own palette.
   */
  flatBelly?: { normal: string; shiny: string }
}

/** The colours of a creature's flat-garden drawing: its palette, with its flat tummy if it has one. */
export function flatPalette(s: Species, shiny: boolean): CreaturePalette {
  const p = shiny ? s.shinyPalette : s.palette
  return s.flatBelly ? { ...p, belly: shiny ? s.flatBelly.shiny : s.flatBelly.normal } : p
}

/** Shorthand for a palette row of Design §7: body, belly, accent, accent2, nose. */
function pal(body: string, belly: string, accent: string, accent2: string, nose: string): CreaturePalette {
  return { body, belly, accent, accent2, eye: EYE, nose }
}

export const SPECIES: readonly Species[] = [
  // ---- common -------------------------------------------------------------
  {
    id: 'cat',
    name: 'House cat',
    tier: 'common',
    scientificName: 'Felis catus',
    redList: { category: 'domestic', sources: ['https://mammaldiversity.org/taxon/1005985'] },
    shiny: true,
    palette: pal('#e8b07a', '#f6ead8', '#c97f45', '#e8a9a4', '#d98a8a'),
    shinyPalette: pal('#f2eee8', '#fffaf0', '#d9a85b', '#e8a9a4', '#d98a8a'),
  },
  {
    id: 'red-fox',
    name: 'Red fox',
    tier: 'common',
    scientificName: 'Vulpes vulpes',
    redList: {
      category: 'Least Concern',
      sources: ['https://canids.org/species/view/PREKLP237241', 'https://eunis.eea.europa.eu/species/11350'],
    },
    shiny: true,
    palette: pal('#d9733a', '#f2e6d0', '#5a4033', '#5a4033', '#2e2522'),
    shinyPalette: pal('#c9ccd6', '#fbfaf7', '#5a5f6e', '#5a5f6e', '#2b2a2f'),
  },
  {
    id: 'capybara',
    name: 'Capybara',
    tier: 'common',
    scientificName: 'Hydrochoerus hydrochaeris',
    redList: {
      category: 'Least Concern',
      year: 2016,
      sources: [
        'https://www.mammaldiversity.org/taxon/1001209',
        'https://www.nationalgeographic.com/animals/mammals/facts/capybara',
      ],
    },
    shiny: true,
    palette: pal('#a9774c', '#dcbf98', '#7a5538', '#7a5538', '#3e2b20'),
    shinyPalette: pal('#d9a95e', '#f4e2bf', '#a8763a', '#a8763a', '#3e2b20'),
  },
  {
    id: 'red-squirrel',
    name: 'Eurasian red squirrel',
    tier: 'common',
    scientificName: 'Sciurus vulgaris',
    redList: { category: 'Least Concern', sources: ['https://www.mammaldiversity.org/taxon/1001701'] },
    shiny: true,
    palette: pal('#c05a2c', '#f3e6d2', '#8c3d1e', '#8c3d1e', '#3a2a24'),
    shinyPalette: pal('#3e3a48', '#f3e6d2', '#d9a85b', '#d9a85b', '#2b2a2f'),
  },
  {
    id: 'adelie-penguin',
    name: 'Adélie penguin',
    tier: 'common',
    scientificName: 'Pygoscelis adeliae',
    redList: {
      category: 'Least Concern',
      sources: ['https://datazone.birdlife.org/species/factsheet/adelie-penguin-pygoscelis-adeliae/summary'],
    },
    shiny: true,
    palette: pal('#1f2331', '#f5f1e8', '#fbf9f4', '#eaa59f', '#1c1c21'),
    shinyPalette: pal('#6e4f8f', '#fbf6ee', '#d9a85b', '#e7a3a0', '#2b2a2f'),
  },
  // ---- uncommon -----------------------------------------------------------
  {
    id: 'hedgehog',
    name: 'European hedgehog',
    tier: 'uncommon',
    scientificName: 'Erinaceus europaeus',
    redList: {
      category: 'Near Threatened',
      year: 2024,
      sources: [
        'https://iucn.org/press-release/202410/more-one-three-tree-species-worldwide-faces-extinction-iucn-red-list',
        'https://mammal.org.uk/press-hub/breaking-european-hedgehog-listed-as-near-threatened-on-iucn-red-listnbsp',
      ],
    },
    shiny: true,
    palette: pal('#8c6d52', '#efe0c8', '#5e4636', '#5e4636', '#2e2522'),
    shinyPalette: pal('#e8c9a0', '#fff4ea', '#d9a85b', '#d9a85b', '#2b2a2f'),
  },
  {
    id: 'otter',
    name: 'Eurasian otter',
    tier: 'uncommon',
    scientificName: 'Lutra lutra',
    redList: {
      category: 'Near Threatened',
      year: 2022,
      sources: ['https://otterspecialistgroup.org/osg-newsite/?p=788'],
    },
    shiny: true,
    palette: pal('#7a5236', '#d9bfa0', '#5e3d27', '#5e3d27', '#2b2a2f'),
    shinyPalette: pal('#7a5a8a', '#efe0d6', '#5a3f6a', '#5a3f6a', '#2b2a2f'),
  },
  {
    id: 'platypus',
    name: 'Platypus',
    tier: 'uncommon',
    scientificName: 'Ornithorhynchus anatinus',
    redList: {
      category: 'Near Threatened',
      year: 2016,
      sources: ['https://mammaldiversity.org/taxon/1000001', 'https://australian.museum/Platypus'],
    },
    shiny: true,
    palette: pal('#8f6a48', '#d4b48e', '#8d8f96', '#6e7079', '#2b2a2f'),
    shinyPalette: pal('#5fa8a0', '#cfe8e2', '#d9a85b', '#d9a85b', '#2b2a2f'),
  },
  // ---- rare ---------------------------------------------------------------
  {
    id: 'koala',
    name: 'Koala',
    tier: 'rare',
    scientificName: 'Phascolarctos cinereus',
    redList: {
      category: 'Vulnerable',
      year: 2016,
      sources: [
        'https://news.mongabay.com/2026/05/australias-new-national-park-links-habitat-to-protect-koalas/',
        'https://www.ifaw.org/international/journal/koala-faq',
      ],
    },
    shiny: true,
    palette: pal('#959aa3', '#efe9df', '#676b74', '#676b74', '#2e2b30'),
    shinyPalette: pal('#dcb882', '#fbf3e3', '#a8814f', '#a8814f', '#5a3e2a'),
  },
  {
    id: 'giant-panda',
    name: 'Giant panda',
    tier: 'rare',
    scientificName: 'Ailuropoda melanoleuca',
    redList: {
      category: 'Vulnerable',
      year: 2016,
      sources: ['https://www.nationalzoo.si.edu/animals/news/giant-panda-status-upgraded-endangered-vulnerable'],
    },
    shiny: true,
    palette: pal('#f1ede4', '#f8f3e8', '#29272b', '#29272b', '#1f1e22'),
    shinyPalette: pal('#fbf3e3', '#fbf3e3', '#b07a30', '#b07a30', '#2b2a2f'),
  },
  {
    id: 'polar-bear',
    name: 'Polar bear',
    tier: 'rare',
    scientificName: 'Ursus maritimus',
    redList: {
      category: 'Vulnerable',
      year: 2015,
      sources: [
        'https://www.iucn-pbsg.org/iucn-redlist/',
        'https://www.iucn.org/content/new-assessment-highlights-climate-change-most-serious-threat-polar-bear-survival-iucn-red-list',
      ],
    },
    shiny: true,
    palette: pal('#ece5d6', '#f7f2e8', '#b8ab96', '#e8d2c0', '#2b2a2f'),
    shinyPalette: pal('#cfe6e0', '#f3faf7', '#9d86d1', '#d9a85b', '#2b2a2f'),
  },
  // ---- very rare ----------------------------------------------------------
  {
    id: 'red-panda',
    name: 'Red panda',
    tier: 'very rare',
    scientificName: 'Ailurus fulgens',
    redList: {
      category: 'Endangered',
      year: 2015,
      sources: [
        'https://gbif.org/species/113392444',
        'https://www.nationalgeographic.com/animals/mammals/facts/red-panda',
      ],
    },
    shiny: true,
    palette: pal('#c65f36', '#f4ebdd', '#4a302a', '#8a3d22', '#2e2522'),
    shinyPalette: pal('#e0a64e', '#fffaf0', '#5a3b2a', '#b07a30', '#2b2a2f'),
  },
  {
    id: 'emperor-penguin',
    name: 'Emperor penguin',
    tier: 'very rare',
    scientificName: 'Aptenodytes forsteri',
    redList: {
      category: 'Endangered',
      year: 2026,
      sources: [
        'https://iucn.org/node/46369',
        'https://www.smithsonianmag.com/smart-news/as-their-antarctic-habitat-melts-away-emperor-penguins-are-now-considered-an-endangered-species-180988520/',
      ],
    },
    shiny: true,
    palette: pal('#3b4c6a', '#f8efd2', '#efa53e', '#1d2029', '#1c1c21'),
    shinyPalette: pal('#5a64a3', '#f7f3e6', '#f4c870', '#2c3160', '#2b2a2f'),
  },
  {
    id: 'ring-tailed-lemur',
    name: 'Ring-tailed lemur',
    tier: 'very rare',
    scientificName: 'Lemur catta',
    redList: {
      category: 'Endangered',
      year: 2012,
      sources: [
        'https://www.nationalgeographic.com/animals/mammals/facts/ring-tailed-lemur',
        'https://news.mongabay.com/2013/12/madagascars-most-famous-lemur-facing-big-threats/',
      ],
    },
    shiny: true,
    palette: pal('#a2a4aa', '#fbf9f4', '#2a2a2e', '#e0a23e', '#1f1e22'),
    shinyPalette: pal('#9d8fb5', '#f6f3ec', '#4a3a5e', '#e8b85a', '#2b2a2f'),
  },
  // ---- epic ---------------------------------------------------------------
  {
    id: 'african-penguin',
    name: 'African penguin',
    tier: 'epic',
    scientificName: 'Spheniscus demersus',
    redList: {
      category: 'Critically Endangered',
      year: 2024,
      sources: [
        'https://datazone.birdlife.org/species/factsheet/african-penguin-spheniscus-demersus/summary',
        'https://sanccob.co.za/news/african-penguin-newly-classified-as-critically-endangered-as-breeding-pairs-fall-below-10000/',
      ],
    },
    shiny: true,
    palette: pal('#1f2331', '#f5f1e8', '#1b1d25', '#ec9b96', '#1c1c21'),
    shinyPalette: pal('#7a5a2e', '#fbf3e3', '#d9a85b', '#e88a8a', '#2b2a2f'),
  },
  {
    id: 'axolotl',
    name: 'Axolotl',
    tier: 'epic',
    scientificName: 'Ambystoma mexicanum',
    redList: {
      category: 'Critically Endangered',
      year: 2020,
      sources: ['https://amphibiaweb.org/species/3842'],
    },
    shiny: true,
    palette: pal('#f6b4ca', '#fcdee8', '#e2668a', '#e2668a', '#d98a8a'),
    shinyPalette: pal('#f5d27a', '#fbebc0', '#e98a6a', '#e98a6a', '#d98a8a'),
  },
  // ---- legendary (fantasy) ------------------------------------------------
  {
    id: 'book-dragon',
    name: 'Book dragon',
    tier: 'legendary',
    shiny: true,
    palette: pal('#7ccbb3', '#f8ebcd', '#e2b264', '#b04a55', '#2b2a2f'),
    shinyPalette: pal('#8f6fb8', '#f6ecd6', '#d9a85b', '#4a5aa8', '#2b2a2f'),
  },
  {
    id: 'library-owl',
    name: 'Library owl',
    tier: 'legendary',
    shiny: true,
    palette: pal('#94725a', '#f1e4cc', '#5e4634', '#d9a85b', '#dfa651'),
    shinyPalette: pal('#4a5584', '#dfe3f5', '#2b2f4f', '#f4d68c', '#dfa651'),
  },
  {
    id: 'bookmark-fox',
    name: 'Bookmark fox',
    tier: 'legendary',
    shiny: true,
    palette: pal('#c7b3dd', '#fbf3e6', '#8a6fae', '#cf5f6d', '#3b3142'),
    shinyPalette: pal('#efd7a2', '#fbf0d6', '#c48f4c', '#5f86d9', '#3b3142'),
  },
  {
    id: 'starlight-unicorn',
    name: 'Starlight unicorn',
    tier: 'legendary',
    shiny: true,
    palette: pal('#f8f3ef', '#bfe3d2', '#e3b75e', '#bba5e3', '#f0a7bb'),
    shinyPalette: pal('#55639f', '#a9d8e6', '#f4d68c', '#e0b6f0', '#f0a7bb'),
    // a pearly tummy in the flat garden, not the mint of the mane
    flatBelly: { normal: '#fffdfa', shiny: '#c9d0ec' },
  },
]

const BY_ID = new Map<SpeciesId, Species>(SPECIES.map((s) => [s.id, s]))

export function speciesById(id: SpeciesId): Species {
  const s = BY_ID.get(id)
  if (!s) throw new Error(`Unknown creature: ${id}`)
  return s
}

export function isSpeciesId(x: unknown): x is SpeciesId {
  return typeof x === 'string' && BY_ID.has(x as SpeciesId)
}

/** The card's label: the category in words, or that a domestic animal isn't on the list. */
export function redListLabel(s: Species): string {
  if (!s.redList) return 'Fantasy creature'
  if (s.redList.category === 'domestic') return 'Domestic, not on the Red List'
  return s.redList.category
}
