/**
 * Book post's fixed lists (Hanna, 5 December 2026, T-0168): the 16 post friends with their voices,
 * the papers, ribbons, stamps and wax seals, and the lines on the thank-you postcards. Saved data
 * only ever holds an index into these lists, so their order never changes: new things go at the end.
 *
 * No imports.
 */

/** What a friend (or a villager) most likes to wish for; now and then they wish for something else. */
export type Lean =
  | 'mystery'
  | 'fantasy'
  | 'romance'
  | 'genre'
  | 'trope'
  | 'r5'
  | 'r4'
  | 'nospice'
  | 'littlespice'
  | 'spicy'
  | 'short'
  | 'big'
  | 'audio'
  | 'ebook'
  | 'paper'
  | 'season'
  | 'suits'
  | 'author'
  | 'first'
  | 'series'
  | 'pile'
  | 'any'

export const LEANS: readonly Lean[] = ['mystery', 'fantasy', 'romance', 'genre', 'trope', 'r5', 'r4', 'nospice', 'littlespice', 'spicy', 'short', 'big', 'audio', 'ebook', 'paper', 'season', 'suits', 'author', 'first', 'series', 'pile', 'any']

export type Home = 'cottage' | 'woods' | 'sea' | 'farm'

export interface Voice {
  /** the wish card, `{w}` is the wish ("a short one") */
  wish: string
  /** a line about her book, `{title}` and `{name}` */
  book: readonly string[]
  /** a little scene from their day */
  day: readonly string[]
}

export interface Friend extends Voice {
  animal: string
  group: 'classic' | 'woodland' | 'seaside' | 'farm'
  /** the name ready in the box when they first write */
  suggest: string
  lean: Lean
  home: Home
}

/** The 16 post friends, in the order they first write (the first four from the start). */
export const FRIEND_LIST: readonly Friend[] = [
  {
    animal: 'fox',
    group: 'classic',
    suggest: 'Rusty',
    lean: 'mystery',
    home: 'cottage',
    wish: 'Psst… could you find me {w}? I do love a good puzzle.',
    book: ['I guessed the ending of {title}… on the very last page!', '{title} kept my tail swishing all night.'],
    day: ['I tiptoed through the frosty meadow this morning and left neat little prints.', 'I found a lost mitten and hung it on a twig for its owner.', 'My den smells of pine cones and hot chocolate today.'],
  },
  {
    animal: 'duck',
    group: 'classic',
    suggest: 'Dot',
    lean: 'short',
    home: 'cottage',
    wish: 'Quack! I would love {w}, please!',
    book: ['{name} loved {title}! I read it in one paddle round the pond.', 'I read {title} under my umbrella and forgot all about the rain.'],
    day: ['The pond was so still this morning I could see the clouds in it.', 'I shared my bread crusts with a very polite sparrow.', 'I waddled to the bakery and back, twice.'],
  },
  {
    animal: 'bear',
    group: 'classic',
    suggest: 'Honey',
    lean: 'big',
    home: 'cottage',
    wish: 'Something to snuggle up with: {w}, please.',
    book: ['{title} was the perfect size for a long, sleepy afternoon.', 'I read {title} in my big armchair with a pot of honey tea.'],
    day: ['I fluffed up my blankets and had a lovely long nap.', 'I baked honey buns and ate three while they were still warm.', 'The wind hummed in the chimney all evening, like a lullaby.'],
  },
  {
    animal: 'cat',
    group: 'classic',
    suggest: 'Mittens',
    lean: 'r5',
    home: 'cottage',
    wish: 'Purr… {w} would be just purr-fect.',
    book: ['{title} was purr-fect. I only stopped to stretch.', 'I curled up on {title} once I finished. It is my favourite pillow now.'],
    day: ['I found the warmest sunny spot on the windowsill.', 'A leaf blew past the window and I chased it, very gracefully.', 'I helped knit a scarf. Mostly I helped the wool roll away.'],
  },
  {
    animal: 'squirrel',
    group: 'woodland',
    suggest: 'Pip',
    lean: 'first',
    home: 'woods',
    wish: 'Ooh, ooh! Could I have {w}? I’ll keep it somewhere safe!',
    book: ['I read {title} so fast my tail went fluffy!', '{title} is tucked in my tree hollow next to my best acorns.'],
    day: ['I counted my acorns: forty-two, and one I can’t find.', 'I jumped from the oak to the beech without looking down!', 'A woodpecker knocked on my door just to say hello.'],
  },
  {
    animal: 'deer',
    group: 'woodland',
    suggest: 'Fern',
    lean: 'season',
    home: 'woods',
    wish: 'If it’s no trouble, {w} would make me very happy.',
    book: ['I read {title} in a quiet glade with the birds singing.', '{title} made my heart feel soft and warm.'],
    day: ['The mist lay over the forest like a blanket this morning.', 'I found a ring of little mushrooms and walked around it slowly.', 'The stream was cold and sparkly and tasted of snow.'],
  },
  {
    animal: 'raccoon',
    group: 'woodland',
    suggest: 'Bandit',
    lean: 'spicy',
    home: 'woods',
    wish: 'Shh, just between us: {w}, please.',
    book: ['I read {title} by torchlight. Don’t tell anyone!', '{title} is hidden under my pillow, where all the best books go.'],
    day: ['I washed my snacks in the stream until they shone.', 'I found a shiny button and added it to my treasure jar.', 'I stayed up late watching the moon over the treetops.'],
  },
  {
    animal: 'frog',
    group: 'woodland',
    suggest: 'Lily',
    lean: 'fantasy',
    home: 'woods',
    wish: 'Ribbit! I am hoping for {w}.',
    book: ['I read {title} on my lily pad and almost fell in!', '{title} made me leap with joy. Ribbit!'],
    day: ['It rained all morning and I sang about it all morning.', 'A dragonfly landed next to me and we both sat very still.', 'I hopped to the far side of the pond to see the sunset.'],
  },
  {
    animal: 'puffin',
    group: 'seaside',
    suggest: 'Pebble',
    lean: 'trope',
    home: 'sea',
    wish: 'Ahoy from the cliffs! I would love {w}.',
    book: ['I read {title} on the clifftop with the sea wind in my feathers.', '{title} went with me on a very long flight. Worth every flap!'],
    day: ['I caught three silver fish before breakfast.', 'The waves were wild today, so I stayed snug in my burrow.', 'I tidied my burrow and found a seashell I forgot I had.'],
  },
  {
    animal: 'otter',
    group: 'seaside',
    suggest: 'Ripple',
    lean: 'audio',
    home: 'sea',
    wish: 'Could I have {w}? Splish!',
    book: ['I listened to {title} floating on my back. Bliss!', '{title} kept me company all along the river.'],
    day: ['I held paws with my sister so we would not drift apart.', 'I found the smoothest pebble in the whole river.', 'I did seven somersaults in the water and one on land.'],
  },
  {
    animal: 'crab',
    group: 'seaside',
    suggest: 'Sandy',
    lean: 'nospice',
    home: 'sea',
    wish: 'Sideways hello! Please send {w}.',
    book: ['I read {title} in my rock pool. Snip snap, so good!', '{title} made me wave both claws in delight.'],
    day: ['I built a sandcastle and the tide came to visit it.', 'I found a new shell to try on. A little big, but very fancy.', 'The seagulls were noisy, so I read under a rock.'],
  },
  {
    animal: 'turtle',
    group: 'seaside',
    suggest: 'Shelly',
    lean: 'pile',
    home: 'sea',
    wish: 'No rush at all… {w}, whenever you’re ready.',
    book: ['I read {title} slowly, so it would last a long time.', '{title} was worth the wait, just like the best things.'],
    day: ['I watched the sun go all the way down. It took ages and it was lovely.', 'I swam to the coral garden and back.', 'I had a long think on a warm rock.'],
  },
  {
    animal: 'sheep',
    group: 'farm',
    suggest: 'Woolly',
    lean: 'romance',
    home: 'farm',
    wish: 'Baa! Might you have {w}? I would be so cosy.',
    book: ['I read {title} wrapped in my own wool. Baa-utiful!', '{title} made me sigh happily all the way through.'],
    day: ['The farmer brushed my wool and now I am extra fluffy.', 'I counted the other sheep and fell asleep at nine.', 'The clover by the gate was sweet and dewy today.'],
  },
  {
    animal: 'pig',
    group: 'farm',
    suggest: 'Truffle',
    lean: 'author',
    home: 'farm',
    wish: 'Oink! I would adore {w}.',
    book: ['I read {title} in a lovely puddle. Oink, oink!', '{title} was even better than apples. And I love apples.'],
    day: ['I found a truffle by the old oak and kept it a secret.', 'It rained, so I splashed in every single puddle.', 'I had a nap in the straw and dreamed of pumpkin pie.'],
  },
  {
    animal: 'goat',
    group: 'farm',
    suggest: 'Gruff',
    lean: 'genre',
    home: 'farm',
    wish: 'Nibble nibble… I fancy {w}.',
    book: ['I read {title} on top of the haystack. Best seat on the farm!', 'I tried to nibble {title}, but I read it instead. Much better.'],
    day: ['I climbed the garden wall to see the whole valley.', 'I nibbled the farmer’s hat. It was a small nibble.', 'I bleated a good-morning song to the hens.'],
  },
  {
    animal: 'hen',
    group: 'farm',
    suggest: 'Henrietta',
    lean: 'r4',
    home: 'farm',
    wish: 'Cluck! Please send {w} to the coop.',
    book: ['I read {title} to my chicks and they peeped for more!', '{title} was egg-cellent. Cluck cluck!'],
    day: ['I laid a speckled egg and everyone came to look.', 'I scratched in the garden and found a fat worm.', 'The rooster was late, so I woke the farm myself.'],
  },
]

/** Her villagers (surprise.ts) write too, each animal in their own voice. */
export const VILLAGER_VOICE: Readonly<Record<string, Voice>> = {
  owl: {
    wish: 'Hoo! I would love {w}, if you please.',
    book: ['I read {title} by moonlight. Hoo, what a book!', '{title} has a place of honour on my shelf.'],
    day: ['I dusted every shelf in the bookshop today.', 'A customer asked for a book about owls. I blushed.', 'I stayed up all night re-reading old favourites.'],
  },
  hedgehog: {
    wish: 'A little request: {w}, please.',
    book: ['I read {title} with a warm scone. Perfect!', '{title} was just right, not a page too many.'],
    day: ['The first loaves came out golden this morning.', 'I iced forty little cakes and only ate one.', 'I curled up by the oven when the baking was done.'],
  },
  mouse: {
    wish: 'Squeak! Could I have {w}?',
    book: ['I read {title} in one go. I had to know what happened!', '{title} is going on my shelf next to the rest of the series.'],
    day: ['The sails turned all day in a lovely breeze.', 'I swept the flour into tidy little piles.', 'I watched the fields from the top window.'],
  },
  seal: {
    wish: 'Arf! Surprise me with {w}!',
    book: ['I read {title} on a rock in the sun. Arf!', '{title} was a lovely surprise, just like a wave.'],
    day: ['I polished the big lamp until it sparkled.', 'A ship tooted hello as it went past.', 'I swam round the lighthouse three times.'],
  },
  rabbit: {
    wish: 'Hop hop! I would love {w}.',
    book: ['I read {title} among the flower buckets. Lovely!', '{title} suits the season perfectly.'],
    day: ['I tied ribbons round the bouquets this morning.', 'The roses climbed another inch by the door.', 'I watered every pot in the shop, and my ears.'],
  },
  badger: {
    wish: 'Hello from the post office! I would like {w}.',
    book: ['I read {title} between deliveries. Splendid!', '{title} was splendid. More by that author, please!'],
    day: ['I sorted every letter into its little pigeonhole.', 'The postbox was full to the top this morning!', 'I stamped two hundred letters and my paw is tired.'],
  },
}

/** A villager's taste (surprise.ts) as a wish. */
export const TASTE_LEAN: Readonly<Record<string, Lean>> = {
  oldest: 'pile',
  shortest: 'short',
  series: 'series',
  random: 'any',
  seasonal: 'suits',
  author: 'author',
}

/* ---- wrapping ------------------------------------------------------------------------------- */

export interface Paper {
  name: string
  /** the background and the pattern's colours */
  bg: string
  fg: string
  fg2: string
}

/** Her 10 papers, in the order she gets them (kraft and the next 2 from the start). */
export const PAPERS: readonly Paper[] = [
  { name: 'kraft', bg: '#d8b58a', fg: '#c49e70', fg2: '#e6c9a2' },
  { name: 'flowers', bg: '#fbe3ec', fg: '#f2a7c3', fg2: '#f7d774' },
  { name: 'polka dots', bg: '#d9ebf8', fg: '#ffffff', fg2: '#b8d6ee' },
  { name: 'stars', bg: '#cdd3f2', fg: '#fff6c8', fg2: '#ffffff' },
  { name: 'stripes', bg: '#fff3d6', fg: '#bfe3cf', fg2: '#f6c9b0' },
  { name: 'gingham', bg: '#fdf0f0', fg: '#f5bcc6', fg2: '#f9d5da' },
  { name: 'botanical', bg: '#e6f2e2', fg: '#8fbf86', fg2: '#c6e2bd' },
  { name: 'marbled', bg: '#efe6f6', fg: '#c8b1ee', fg2: '#e2d4f6' },
  { name: 'maps', bg: '#f4ecd6', fg: '#a9c9dd', fg2: '#c9a66b' },
  { name: 'hearts', bg: '#fde4e6', fg: '#ef9aa8', fg2: '#fbc7cf' },
]

/** The season's papers, always there as a bonus (index 10 on in the saved postcards). */
export const SEASON_PAPERS: readonly Paper[] = [
  { name: 'snowflakes and holly', bg: '#e4eef8', fg: '#ffffff', fg2: '#d9534f' },
  { name: 'blossom', bg: '#fdeef3', fg: '#f5b8cb', fg2: '#ffffff' },
  { name: 'lemons', bg: '#fffbe0', fg: '#f6d84c', fg2: '#9cc98a' },
  { name: 'autumn leaves', bg: '#fbecd9', fg: '#e59a5a', fg2: '#c96f4a' },
  { name: 'Sinterklaas', bg: '#f9dcd8', fg: '#d9534f', fg2: '#c9a13b' },
  { name: 'Christmas', bg: '#e2f0e4', fg: '#6fa86f', fg2: '#d9534f' },
]

export const paperAt = (i: number): Paper => (i >= PAPERS.length ? SEASON_PAPERS[i - PAPERS.length] : PAPERS[i]) ?? PAPERS[0]

export interface Ribbon {
  name: string
  colour: string
  edge: string
}

export const RIBBONS: readonly Ribbon[] = [
  { name: 'twine', colour: '#c9a66b', edge: '#a8854c' },
  { name: 'red ribbon', colour: '#d95b5b', edge: '#b84444' },
  { name: 'pink ribbon', colour: '#f2a7c3', edge: '#d987a6' },
  { name: 'gold ribbon', colour: '#e6c15a', edge: '#c49f3c' },
  { name: 'blue ribbon', colour: '#8fb8e0', edge: '#6d97c2' },
  { name: 'lace', colour: '#fffaf3', edge: '#d8cbb8' },
]

export type StampTheme = 'flower' | 'bird' | 'book' | 'season' | 'village'

export interface Stamp {
  name: string
  theme: StampTheme
  /** which drawing in its theme */
  motif: string
  bg: string
  ink: string
}

/** 24 stamps, in the order she gets them (the first 4 from the start). */
export const STAMPS: readonly Stamp[] = [
  { name: 'Rose', theme: 'flower', motif: 'rose', bg: '#fde4ea', ink: '#e07a95' },
  { name: 'Robin', theme: 'bird', motif: 'robin', bg: '#e8f1e4', ink: '#e0805a' },
  { name: 'Open book', theme: 'book', motif: 'open', bg: '#efe6f6', ink: '#9b7fc8' },
  { name: 'Spring blossom', theme: 'season', motif: 'blossom', bg: '#fdeef3', ink: '#e98fb0' },
  { name: 'Tulip', theme: 'flower', motif: 'tulip', bg: '#fff1d9', ink: '#e8735f' },
  { name: 'Blue tit', theme: 'bird', motif: 'bluetit', bg: '#e3eff9', ink: '#6c9fd1' },
  { name: 'Book stack', theme: 'book', motif: 'stack', bg: '#fdf3d8', ink: '#c98f5a' },
  { name: 'Summer sun', theme: 'season', motif: 'sun', bg: '#fff7cf', ink: '#e8b832' },
  { name: 'Cottage', theme: 'village', motif: 'cottage', bg: '#e6f2e2', ink: '#d77b6a' },
  { name: 'Daisy', theme: 'flower', motif: 'daisy', bg: '#e9f5ea', ink: '#f2c94c' },
  { name: 'Swallow', theme: 'bird', motif: 'swallow', bg: '#e6ecf9', ink: '#4f6aa3' },
  { name: 'Cosy read', theme: 'book', motif: 'mug', bg: '#fbe9df', ink: '#c77d5e' },
  { name: 'Autumn leaf', theme: 'season', motif: 'leaf', bg: '#fbecd9', ink: '#d9773f' },
  { name: 'Windmill', theme: 'village', motif: 'windmill', bg: '#eef1fb', ink: '#8a7fb4' },
  { name: 'Forget-me-not', theme: 'flower', motif: 'forget', bg: '#e8f0fb', ink: '#6f9ad8' },
  { name: 'Owl', theme: 'bird', motif: 'owl', bg: '#f3eadf', ink: '#a97f5a' },
  { name: 'Quill and ink', theme: 'book', motif: 'quill', bg: '#e9eef5', ink: '#4d6380' },
  { name: 'Snowflake', theme: 'season', motif: 'snow', bg: '#e4eef8', ink: '#6f9ad8' },
  { name: 'Lighthouse', theme: 'village', motif: 'lighthouse', bg: '#e3f1f6', ink: '#d95b5b' },
  { name: 'Sunflower', theme: 'flower', motif: 'sunflower', bg: '#fff7d9', ink: '#e8a81f' },
  { name: 'Goldfinch', theme: 'bird', motif: 'goldfinch', bg: '#fbf6dc', ink: '#d8b02b' },
  { name: 'Bookshelf', theme: 'book', motif: 'shelf', bg: '#f6e8dc', ink: '#a8734f' },
  { name: 'Bakery', theme: 'village', motif: 'bakery', bg: '#fdeedd', ink: '#e09a6a' },
  { name: 'Postbox', theme: 'village', motif: 'postbox', bg: '#fdeaea', ink: '#d9534f' },
]

export interface Seal {
  name: string
  colour: string
  dark: string
}

/** Wax colours: always all free. */
export const SEALS: readonly Seal[] = [
  { name: 'red', colour: '#c0473f', dark: '#963229' },
  { name: 'plum', colour: '#8e5a9b', dark: '#6c4178' },
  { name: 'sage', colour: '#7fa37a', dark: '#5f8259' },
  { name: 'navy', colour: '#3d5a80', dark: '#2b4160' },
  { name: 'gold', colour: '#c9a13b', dark: '#9e7c26' },
  { name: 'rose', colour: '#d97a9a', dark: '#b65b7b' },
]
