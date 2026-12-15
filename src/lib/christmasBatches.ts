/**
 * What is behind the Advent calendar's doors (D-0113 §6, §7): one batch per batch year, kept in
 * the code for good. A new batch is a new entry with a later year and its own new decorations and
 * facts; never edit, rename or remove an older batch's decorations: they are her collection.
 */

/** The little 3D shapes the room draws for a decoration (no pictures, D-0113 §5). */
export type DecorShape =
  | 'bauble'
  | 'star'
  | 'cane'
  | 'bell'
  | 'snowflake'
  | 'gingerman'
  | 'stocking'
  | 'pinecone'
  | 'bow'
  | 'angel'
  | 'house'
  | 'candle'
  | 'snowman'
  | 'present'
  | 'nutcracker'
  | 'globe'
  | 'reindeer'
  | 'lantern'
  | 'teddy'
  | 'sleigh'
  | 'book'

export interface ChristmasDecoration {
  /** unique across every batch, never reused */
  id: string
  emoji: string
  /** at most 22 characters */
  name: string
  /** hanging ones hang on the tree; standing ones stand on top of the case */
  kind: 'hang' | 'stand'
  shape: DecorShape
  colour: string
}

export interface ChristmasBatch {
  year: number
  /** door 1 to 24, in order */
  decorations: readonly ChristmasDecoration[]
  /** door 1 to 24, in order; each at most 160 characters */
  facts: readonly string[]
  /** the shop outfit door 24 gives */
  outfit: string
}

const LILAC = '#c9b1ea'
const PINK = '#f6c1d1'
const MINT = '#bfe8d4'
const SKY = '#bcd9f2'
const PEACH = '#ffd3b0'
const CREAM = '#f5ecd9'
const BUTTER = '#ffe9a8'

const d = (id: string, emoji: string, name: string, kind: 'hang' | 'stand', shape: DecorShape, colour: string): ChristmasDecoration => ({
  id: `2026-${id}`,
  emoji,
  name,
  kind,
  shape,
  colour,
})

/** The first batch, 29 November 2026. */
export const BATCH_2026: ChristmasBatch = {
  year: 2026,
  outfit: 'christmas-hat-scarf',
  decorations: [
    d('lilac-bauble', '🔮', 'Lilac bauble', 'hang', 'bauble', LILAC),
    d('little-star', '⭐', 'Little star', 'hang', 'star', BUTTER),
    d('candy-cane', '🍭', 'Candy cane', 'hang', 'cane', PINK),
    d('gingerbread-house', '🏠', 'Gingerbread house', 'stand', 'house', '#c98a5a'),
    d('silver-bell', '🔔', 'Silver bell', 'hang', 'bell', '#dfe3ea'),
    d('snowflake', '❄️', 'Snowflake', 'hang', 'snowflake', SKY),
    d('cream-candle', '🕯️', 'Cream candle', 'stand', 'candle', CREAM),
    d('snowman', '⛄', 'Snowman', 'stand', 'snowman', '#ffffff'),
    d('pink-bauble', '🩷', 'Pink bauble', 'hang', 'bauble', PINK),
    d('little-present', '🎁', 'Little present', 'stand', 'present', MINT),
    d('gingerbread-man', '🍪', 'Gingerbread man', 'hang', 'gingerman', '#c98a5a'),
    d('mini-stocking', '🧦', 'Mini stocking', 'hang', 'stocking', PEACH),
    d('nutcracker', '💂', 'Nutcracker', 'stand', 'nutcracker', LILAC),
    // in the snow globe's place: Hanna doesn't like snow globes (15 Dec 2026)
    d('butter-bauble', '💛', 'Butter bauble', 'hang', 'bauble', BUTTER),
    d('mint-bauble', '💚', 'Mint bauble', 'hang', 'bauble', MINT),
    d('reindeer', '🦌', 'Reindeer', 'stand', 'reindeer', '#b08866'),
    d('pinecone', '🌰', 'Pinecone', 'hang', 'pinecone', '#9a7052'),
    d('lantern', '🏮', 'Butter lantern', 'stand', 'lantern', BUTTER),
    d('velvet-bow', '🎀', 'Velvet bow', 'hang', 'bow', PINK),
    d('teddy-bear', '🧸', 'Teddy bear', 'stand', 'teddy', PEACH),
    d('sky-bauble', '💙', 'Sky bauble', 'hang', 'bauble', SKY),
    d('sleigh', '🛷', 'Little sleigh', 'stand', 'sleigh', PINK),
    d('angel', '👼', 'Little angel', 'hang', 'angel', CREAM),
    d('storybook', '📖', 'Christmas storybook', 'stand', 'book', LILAC),
  ],
  facts: [
    'Charles Dickens wrote A Christmas Carol in about six weeks. It came out on 19 December 1843.',
    'The first 6,000 copies of A Christmas Carol had sold out by Christmas Eve 1843.',
    "'Twas the Night Before Christmas was first printed in 1823, in a New York newspaper, without the poet's name.",
    'Little Women opens on the line "Christmas won\'t be Christmas without any presents."',
    'In Iceland, books are given on Christmas Eve and read that same night: the Jólabókaflóð, the Christmas book flood.',
    'In Narnia it is always winter and never Christmas, until the White Witch\'s spell begins to break.',
    'Father Christmas visits Narnia and gives Lucy a little bottle of healing cordial.',
    'For over 20 years, J.R.R. Tolkien wrote his children illustrated letters from Father Christmas.',
    'How the Grinch Stole Christmas! by Dr. Seuss came out in 1957.',
    "Raymond Briggs's The Snowman (1978) has no words at all: the whole story is told in pictures.",
    'The Polar Express by Chris Van Allsburg won the Caldecott Medal for its pictures in 1986.',
    "Hans Christian Andersen's The Snow Queen (1844) inspired Disney's Frozen.",
    "The Nutcracker ballet comes from E.T.A. Hoffmann's 1816 story The Nutcracker and the Mouse King.",
    "Harry Potter's first Christmas at Hogwarts brings him his father's Invisibility Cloak.",
    'At Christmas, the Great Hall at Hogwarts is decorated with twelve towering Christmas trees.',
    "Mrs Weasley knits Harry a jumper for Christmas. His first one is emerald green.",
    'Rudolph the Red-Nosed Reindeer began in 1939 as a booklet that a department store gave away.',
    "In O. Henry's The Gift of the Magi, a young couple each sell their greatest treasure to buy the other a present.",
    'Dickens read A Christmas Carol aloud on stage for years. His first public reading was in 1853.',
    "Agatha Christie's Hercule Poirot's Christmas (1938) is a murder mystery set over Christmas.",
    'Moomins sleep all winter. In Moominland Midwinter, Moomintroll wakes up early and sees snow for the first time.',
    "Iceland's 13 Yule Lads visit on the 13 nights before Christmas, leaving little gifts in shoes on the windowsill.",
    "The names of Santa's reindeer, like Dasher, Dancer, Prancer and Vixen, come from 'Twas the Night Before Christmas.",
    'A Christmas Carol has never been out of print since 1843. Merry Christmas, and happy reading!',
  ],
}

/** Every batch, oldest first. Only ever add to this list. */
export const BATCHES: readonly ChristmasBatch[] = [BATCH_2026]
