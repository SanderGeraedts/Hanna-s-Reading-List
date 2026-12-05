import type { Score } from './score'

/**
 * The main orchestra's repertoire (Hanna, 5 December 2026): one new piece for every two
 * instruments in THIS YEAR's orchestra, in this order. Every year starts again on 1 January and
 * earns them again. All public domain, written out here by the app (the famous part only) and
 * arranged by `arrange` in score.ts for the instruments she has. Nothing is saved.
 *
 * Written down from memory: the well-known ones (Ode to Joy, Minuet in G, Für Elise, Canon in D,
 * Swan Lake, the Largo, Blue Danube, Mountain King) closely; the others as their famous opening,
 * simplified. Hanna's ear decides; a note is easy to change here.
 */
export const ORCHESTRA_PIECES: readonly Score[] = [
  {
    id: 'ode-to-joy',
    title: 'Ode to Joy',
    composer: 'Ludwig van Beethoven',
    story: "Beethoven set Schiller's Ode to Joy in the last movement of his Ninth Symphony, 1824, when he was almost completely deaf.",
    beat: 0.55,
    meter: 4,
    shift: 2,
    tune:
      'E4:1 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4:1.5 D4:0.5 D4:2 | E4:1 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:0.5 C4:2 | ' +
      'D4:1 D4 E4 C4 | D4:1 E4:0.5 F4 E4:1 C4 | D4:1 E4:0.5 F4 E4:1 D4 | C4 D4 G3:2 | E4:1 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:0.5 C4:2',
    chords: 'C | G | C | C G | C | G | C | G C | G | G C | G C | C G | C | G | C | G C',
  },
  {
    id: 'minuet-in-g',
    title: 'Minuet in G',
    composer: 'Christian Petzold (long thought to be Bach)',
    story: "Long thought to be Bach's, it was written by Christian Petzold and copied into Anna Magdalena Bach's notebook in 1725.",
    beat: 0.62,
    meter: 3,
    tune:
      'D5:1 G4:0.5 A4 B4 C5 | D5:1 G4 G4 | E5:1 C5:0.5 D5 E5 F#5 | G5:1 G4 G4 | C5:1 D5:0.5 C5 B4 A4 | B4:1 C5:0.5 B4 A4 G4 | F#4:1 G4:0.5 A4 B4 G4 | A4:3 | ' +
      'D5:1 G4:0.5 A4 B4 C5 | D5:1 G4 G4 | E5:1 C5:0.5 D5 E5 F#5 | G5:1 G4 G4 | C5:1 D5:0.5 C5 B4 A4 | B4:1 C5:0.5 B4 A4 G4 | A4:1 B4:0.5 A4 G4 F#4 | G4:3',
    chords: 'G | G | C | G | C | G | D | D | G | G | C | G | C | G | D | G',
  },
  {
    id: 'fur-elise',
    title: 'Für Elise',
    composer: 'Ludwig van Beethoven',
    story: 'Beethoven wrote this little piece in 1810; it was only found and published in 1867, forty years after his death.',
    beat: 0.45,
    meter: 3,
    step: 1,
    tune:
      'E5:0.5 D#5 | E5:0.5 D#5 E5 B4 D5 C5 | A4:1 r:0.5 C4 E4 A4 | B4:1 r:0.5 E4 G#4 B4 | C5:1 r:0.5 E4 E5 D#5 | E5:0.5 D#5 E5 B4 D5 C5 | A4:1 r:0.5 C4 E4 A4 | B4:1 r:0.5 E4 C5 B4 | A4:1 r:0.5 B4 C5 D5 | ' +
      'E5:1.5 G4:0.5 F5 E5 | D5:1.5 F4:0.5 E5 D5 | C5:1.5 E4:0.5 D5 C5 | B4:1 r:0.5 E4 E5 D#5 | E5:0.5 D#5 E5 B4 D5 C5 | A4:1 r:0.5 C4 E4 A4 | B4:1 r:0.5 E4 C5 B4 | A4:2',
    chords: 'Am | Am | E | Am | Am | Am | E | Am | C | G | Am | E | Am | Am | E | Am',
  },
  {
    id: 'canon-in-d',
    title: 'Canon in D',
    composer: 'Johann Pachelbel',
    story: "Johann Pachelbel's Canon, from around 1700: the same eight bass notes come round 28 times under it.",
    beat: 0.7,
    meter: 4,
    tune:
      'F#5:2 E5 | D5:2 C#5 | B4:2 A4 | B4:2 C#5 | D5:2 C#5 | B4:2 A4 | G4:2 F#4 | G4:2 E4 | ' +
      'D4:1 F#4 A4 G4 | F#4 D4 F#4 E4 | D4 B3 D4 A4 | G4 B4 A4 G4 | D5:4',
    chords: 'D A | Bm F#m | G D | G A | D A | Bm F#m | G D | G A | D A | Bm F#m | G D | G A | D',
  },
  {
    id: 'air',
    title: 'Air on the G String',
    composer: 'Johann Sebastian Bach',
    story: 'From Bach\'s Orchestral Suite No. 3; it got its name in 1871, when the violinist August Wilhelmj arranged it to be played on one string, the G string.',
    beat: 1,
    meter: 4,
    repeat: 2,
    tune: 'F#5:4 | F#5:1 B5:0.5 G5:0.25 E5 D5:0.5 C#5 D5:1 | C#5:1.5 A4:0.5 A5:2 | A5:0.5 G5 F#5 E5 D5:1 C#5 | D5:4',
    chords: 'D A | Bm F#m | G D | Em A | D',
  },
  {
    id: 'morning-mood',
    title: 'Morning Mood',
    composer: 'Edvard Grieg',
    story: "Grieg wrote this for a sunrise in the desert, in Ibsen's play Peer Gynt, 1875.",
    beat: 0.4,
    meter: 6,
    step: 3,
    shift: 4,
    repeat: 2,
    tune: 'G4:2 E4:1 D4:2 C4:1 | D4:2 E4:1 G4:2 E4:1 | D4:2 C4:1 D4:2 E4:1 | D4:2 E4:1 G4:2 E4:1 | G4:2 A4:1 E4:2 A4:1 | G4:2 E4:1 D4:2 C4:1 | C4:6',
    chords: 'C | C | G | C | Am | C G | C',
  },
  {
    id: 'spring-song',
    title: 'Spring Song',
    composer: 'Felix Mendelssohn',
    story: 'One of Mendelssohn\'s Songs Without Words for the piano, written in 1842.',
    beat: 0.6,
    meter: 2,
    repeat: 3,
    tune: 'E5:1.5 C#5:0.5 | E5:0.5 A5 G#5 F#5 | E5:1.5 C#5:0.5 | B4:2 | D5:1.5 B4:0.5 | D5:0.5 G#5 F#5 E5 | C#5:0.5 B4 A4 G#4 | A4:2',
    chords: 'A | A | A | E | E | E | A E | A',
  },
  {
    id: 'kleine-nachtmusik',
    title: 'Eine kleine Nachtmusik',
    composer: 'Wolfgang Amadeus Mozart',
    story: "'A little night music': Mozart finished it in Vienna on 10 August 1787.",
    beat: 0.5,
    meter: 4,
    repeat: 2,
    tune: 'G4:1 r:0.5 D4 G4:1 r:0.5 D4 | G4:0.5 D4 G4 B4 D5:2 | C5:1 r:0.5 A4 C5:1 r:0.5 A4 | C5:0.5 A4 F#4 A4 D4:2 | G4:2 B4:0.5 A4 G4:1 | F#4:2 A4:0.5 C5 F#4:1 | A4:1 G4 G4 B4:0.5 A4 | G4:4',
    chords: 'G | G | D | D | G | D | D G | G',
  },
  {
    id: 'spring',
    title: 'Spring',
    composer: 'Antonio Vivaldi',
    story: "The first of Vivaldi's Four Seasons, published in 1725, with birdsong played by the violins.",
    beat: 0.55,
    meter: 4,
    tune: 'E4:1 | G#4:1 G#4 G#4 F#4:0.5 E4 | B4:3 B4:0.5 A4 | G#4:1 G#4 G#4 F#4:0.5 E4 | B4:3 B4:0.5 A4 | G#4:1 A4:0.5 B4 A4:1 G#4 | F#4:2 r:1 E4 | G#4:1 G#4 G#4 F#4:0.5 E4 | B4:3 B4:0.5 A4 | G#4:1 G#4 G#4 F#4:0.5 E4 | B4:3 B4:0.5 A4 | G#4:1 A4:0.5 B4 A4:1 G#4 | F#4:2 E4:1',
    chords: 'E | E | E | E | E | B | E | E | E | E | E | B E',
  },
  {
    id: 'salut-damour',
    title: "Salut d'Amour",
    composer: 'Edward Elgar',
    story: 'Elgar wrote it in 1888 as an engagement present for Caroline Alice Roberts.',
    beat: 0.75,
    meter: 4,
    tune: 'B3:1 | G#4:3 A4:0.5 G#4 | F#4:2 E4:1 G#4 | B4:3 C#5:0.5 B4 | A4:3 B3:1 | F#4:3 G#4:0.5 F#4 | E4:2 D#4:1 F#4 | A4:2 F#4:1 D#4 | E4:3',
    chords: 'E | E | E | A | B | B | B | E',
  },
  {
    id: 'the-swan',
    title: 'The Swan',
    composer: 'Camille Saint-Saëns',
    story: "From Saint-Saëns' Carnival of the Animals, 1886: the only part of it he let be published in his lifetime.",
    beat: 0.6,
    meter: 6,
    step: 1,
    tune: 'B4:3 A4:1 G4 D5 | B4:4 A4:1 G4 | E4:2 F#4:1 A4 G4 E4 | D4:6 | D4:1 E4 F#4 A4 G4 B4 | D5:3 C5:1 B4 A4 | G4:6',
    chords: 'G | G | C | D | D | D | G',
  },
  {
    id: 'swan-lake',
    title: 'Swan Lake',
    composer: 'Pyotr Ilyich Tchaikovsky',
    story: "Tchaikovsky's ballet about Odette, a princess turned into a swan, first danced in Moscow in 1877.",
    beat: 0.75,
    meter: 4,
    repeat: 2,
    tune: 'F#5:4 | B4:1 C#5 D5 E5 | F#5:3 D5:1 | F#5:3 D5:1 | F#5:3 B4:1 | D5:1 B4 G4 D5 | B4:4',
    chords: 'Bm | Bm | D | G | Bm | G | Bm',
  },
  {
    id: 'largo',
    title: 'Largo, From the New World',
    composer: 'Antonín Dvořák',
    story: 'From Dvořák\'s Symphony From the New World, written in America in 1893; the cor anglais sings this tune.',
    beat: 0.8,
    meter: 4,
    shift: 1,
    repeat: 2,
    tune: 'E4:1.5 G4:0.5 G4:2 | E4:1.5 D4:0.5 C4:2 | D4:1 E4 G4 E4 | D4:4 | E4:1.5 G4:0.5 G4:2 | E4:1.5 D4:0.5 C4:2 | D4:1 E4 D4 C4 | C4:4',
    chords: 'C | C | C G | G | C | F C | G | C',
  },
  {
    id: 'habanera',
    title: 'Habanera',
    composer: 'Georges Bizet',
    story: "Carmen's song from Bizet's opera, 1875; Bizet based it on a Spanish song by Sebastián Yradier.",
    beat: 0.75,
    meter: 2,
    repeat: 2,
    tune: 'D5:0.75 C#5:0.25 C5:0.5 C5 | B4:0.5 Bb4 A4 A4 | Ab4:0.5 G4 F4 F4 | E4:0.5 F4 G4 F4:0.25 E4 | F4:2 | D5:0.75 C#5:0.25 C5:0.5 C5 | B4:0.5 Bb4 A4 A4 | Ab4:0.5 G4 F4 E4 | D4:2',
    chords: 'Dm | Dm | A | A | Dm | Dm | Dm | A | Dm',
  },
  {
    id: 'waltz-of-the-flowers',
    title: 'Waltz of the Flowers',
    composer: 'Pyotr Ilyich Tchaikovsky',
    story: "From Tchaikovsky's ballet The Nutcracker, first danced in St Petersburg in 1892.",
    beat: 0.45,
    meter: 3,
    tune: 'A4:3 | D5:2 F#5:1 | E5:3 | C#5:2 E5:1 | D5:3 | B4:2 D5:1 | A4:3 | F#4:2 A4:1 | G4:2 B4:1 | E5:2 D5:1 | C#5:2 E5:1 | A4:3 | D5:2 F#5:1 | A5:2 F#5:1 | E5:2 C#5:1 | D5:3',
    chords: 'D | D | A | A | D | Bm | D | D | G | G | A | A | D | D | A | D',
  },
  {
    id: 'blue-danube',
    title: 'The Blue Danube',
    composer: 'Johann Strauss II',
    story: 'Johann Strauss II wrote The Blue Danube waltz in 1866, and it was first played in Vienna in 1867.',
    beat: 0.45,
    meter: 3,
    tune: 'D4:1 D4 F#4 | A4:3 | r:1 A5 A5 | r:1 F#5 F#5 | D4:1 D4 F#4 | A4:3 | r:1 A5 A5 | r:1 G5 G5 | C#4:1 C#4 E4 | B4:3 | r:1 B5 B5 | r:1 G5 G5 | C#4:1 C#4 E4 | B4:3 | r:1 B5 B5 | r:1 F#5 F#5 | D4:1 D4 F#4 | A4:3 | r:1 F#5 F#5 | D5:3',
    chords: 'D | D | D | D | D | D | D | A | A | A | A | A | A | A | A | D | D | D | D | D',
  },
  {
    id: 'radetzky',
    title: 'Radetzky March',
    composer: 'Johann Strauss I',
    story: 'Johann Strauss I wrote it in 1848 for Field Marshal Radetzky; Vienna claps along to it every New Year\'s Day.',
    beat: 0.5,
    meter: 2,
    repeat: 2,
    tune: 'D5:1 A4:0.5 A4 | D5:0.75 E5:0.25 F#5:0.5 D5 | A5:1 F#5:0.5 D5 | A4:2 | C#5:1 A4:0.5 A4 | C#5:0.75 D5:0.25 E5:0.5 C#5 | G5:1 E5:0.5 C#5 | A4:2 | D5:1 A4:0.5 A4 | D5:0.75 E5:0.25 F#5:0.5 D5 | A5:1 F#5:0.5 D5 | A4:2 | E5:0.5 D5 C#5 B4 | A4:1 E5 | D5:0.5 F#5 E5 C#5 | D5:2',
    chords: 'D | D | D | D | A | A | A | A | D | D | D | D | A | A | D A | D',
  },
  {
    id: 'mountain-king',
    title: 'In the Hall of the Mountain King',
    composer: 'Edvard Grieg',
    story: "Also from Peer Gynt, 1875: Peer creeps through the troll king's hall; here it stays soft and slow.",
    beat: 0.4,
    meter: 4,
    repeat: 3,
    tune: 'B3:1 C#4 D4 E4 | F#4 D4 F#4:2 | F4:1 C#4 F4:2 | E4:1 C4 E4:2 | B3:1 C#4 D4 E4 | F#4 D4 F#4 B4 | A4 F#4 D4 F#4 | A4:4',
    chords: 'Bm | Bm | C# | C | Bm | Bm | F# | F#',
  },
  {
    id: 'william-tell',
    title: 'William Tell Overture, finale',
    composer: 'Gioachino Rossini',
    story: "The galloping finale of the overture to Rossini's last opera, William Tell, 1829.",
    beat: 0.45,
    meter: 2,
    repeat: 4,
    tune: 'E4:0.25 E4 E4:0.5 E4:0.25 E4 E4:0.5 | E4:0.25 E4 A4:0.5 B4 C#5 | E4:0.25 E4 E4:0.5 E4:0.25 E4 E4:0.5 | E4:0.25 E4 B4:0.5 G#4 E4 | E4:0.25 E4 E4:0.5 E4:0.25 E4 E4:0.5 | E4:0.25 E4 A4:0.5 B4 C#5 | A4:0.5 C#5 B4 G#4 | A4:2',
    chords: 'A | A | A | E | A | A | E | A',
  },
]

/** One new piece for every this many instruments in the year's orchestra. */
export const INSTRUMENTS_PER_PIECE = 2

/** The pieces this year's orchestra has learned, oldest first: one per two musicians. */
export function learnedPieces(musicians: number): Score[] {
  return ORCHESTRA_PIECES.slice(0, Math.max(0, Math.floor(musicians / INSTRUMENTS_PER_PIECE)))
}

/** The next piece and how many more musicians bring it; null once every piece is learned. */
export function nextPiece(musicians: number): { piece: Score; more: number } | null {
  const have = learnedPieces(musicians).length
  const piece = ORCHESTRA_PIECES[have]
  if (!piece) return null
  return { piece, more: (have + 1) * INSTRUMENTS_PER_PIECE - musicians }
}

/** "2 more musicians and the orchestra learns Canon in D." */
export function nextPieceLine(musicians: number): string {
  const next = nextPiece(musicians)
  if (!next) return 'The orchestra knows every piece this year.'
  return `${next.more} more ${next.more === 1 ? 'musician' : 'musicians'} and the orchestra learns ${next.piece.title}.`
}

/** "Your orchestra learned Morning Mood!" */
export const learnedLine = (piece: Pick<Score, 'title'>) => `Your orchestra learned ${piece.title}!`

/**
 * The Waiting-for-you card (once per new piece, on this device): the newest learned piece when this
 * year's count is above the one she last saw. `seen` is "year:count" from this device.
 */
export function freshPiece(year: number, musicians: number, seen: string | null): Score | null {
  const have = learnedPieces(musicians)
  if (!have.length) return null
  const [y, n] = (seen ?? '').split(':').map(Number)
  const before = y === year && Number.isFinite(n) ? n : 0
  return have.length > before ? have[have.length - 1] : null
}

export const seenMark = (year: number, musicians: number) => `${year}:${learnedPieces(musicians).length}`
