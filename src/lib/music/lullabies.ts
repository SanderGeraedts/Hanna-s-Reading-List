import { BRAHMS } from './nightStage'
import { parseScore } from './score'
import type { Parsed, Score } from './score'

/**
 * The night stage's lullabies (Hanna, 5 December 2026): Brahms' first, then one new lullaby with
 * each new night instrument of the year, in this order. All public domain, written out by the app
 * (the famous part, soft); the night stage plays them as before (`lullaby` in nightStage.ts), each
 * instrument a part. Nothing is saved.
 *
 * From memory: Brahms, Twinkle, Hush Little Baby and Gymnopédie closely; the others as their
 * opening, simplified. Hanna's ear decides.
 */

export interface Lullaby {
  id: string
  title: string
  composer: string
  story: string
  /** the notes, ready for the night stage */
  parsed: Parsed
}

const of = (s: Score): Lullaby => ({ id: s.id, title: s.title, composer: s.composer, story: s.story, parsed: parseScore(s) })

/** The written-out lullabies after Brahms' (the tests check their bars). */
export const LULLABY_SCORES: readonly Score[] = [
  {
    id: 'twinkle',
    title: 'Twinkle, Twinkle, Little Star',
    composer: 'Traditional (French)',
    story: "The French tune 'Ah! vous dirai-je, maman', from the 1760s; Mozart wrote twelve variations on it.",
    beat: 0.6,
    meter: 4,
    tune: 'C4:1 C4 G4 G4 | A4 A4 G4:2 | F4:1 F4 E4 E4 | D4 D4 C4:2 | G4:1 G4 F4 F4 | E4 E4 D4:2 | G4:1 G4 F4 F4 | E4 E4 D4:2 | C4:1 C4 G4 G4 | A4 A4 G4:2 | F4:1 F4 E4 E4 | D4 D4 C4:2',
    chords: 'C | F C | F C | G C | C F | C G | C F | C G | C | F C | F C | G C',
  },
  {
    id: 'mozart-wiegenlied',
    title: "Mozart's lullaby",
    composer: 'Bernhard Flies (long said to be Mozart)',
    story: "Long printed as Mozart's, this Wiegenlied of 1796 is now thought to be by the Berlin doctor Bernhard Flies.",
    beat: 0.38,
    meter: 6,
    step: 3,
    repeat: 2,
    tune: 'C5:2 A4:1 F4:2 A4:1 | G4:2 E4:1 C4:3 | F4:2 A4:1 C5:2 A4:1 | G4:6 | C5:2 A4:1 F4:2 A4:1 | G4:2 E4:1 C4:2 E4:1 | F4:2 G4:1 A4:2 G4:1 | F4:6',
    chords: 'F | C | F | C | F | C | F C | F',
  },
  {
    id: 'hush-little-baby',
    title: 'Hush, Little Baby',
    composer: 'Traditional (American)',
    story: 'A cradle song from the American South, sung for generations before anyone wrote it down.',
    beat: 0.65,
    meter: 4,
    repeat: 2,
    tune: 'C4:1 | E4:0.5 E4 E4:1 F4 E4 | D4:1 D4:2 D4:1 | D4:0.5 D4 D4:1 E4 D4 | C4:3 C4:1 | E4:0.5 E4 E4:1 F4 E4 | D4:1 D4:2 D4:1 | D4:0.5 D4 D4:1 E4 D4 | C4:3',
    chords: 'C | G | G | C | C | G | G | C',
  },
  {
    id: 'schubert-wiegenlied',
    title: "Schubert's lullaby",
    composer: 'Franz Schubert',
    story: 'Schubert wrote this Wiegenlied in November 1816, when he was nineteen.',
    beat: 0.7,
    meter: 4,
    repeat: 2,
    tune: 'C5:1.5 A4:0.5 C5:1.5 A4:0.5 | F5:1 E5:0.5 D5 C5:2 | D5:1.5 Bb4:0.5 G4:1 Bb4 | A4:2 F4 | C5:1.5 A4:0.5 C5:1.5 A4:0.5 | F5:1 E5:0.5 D5 C5:2 | Bb4:1 A4 G4 E4 | F4:4',
    chords: 'F | Bb F | Gm C | F | F | Bb F | C | F',
  },
  {
    id: 'all-through-the-night',
    title: 'All Through the Night',
    composer: 'Traditional (Welsh)',
    story: "The Welsh tune 'Ar Hyd y Nos', first printed by the harpist Edward Jones in 1784.",
    beat: 0.6,
    meter: 4,
    tune: 'G4:1.5 F#4:0.5 E4:1 F#4 | G4 A4 B4 A4 | G4:1.5 F#4:0.5 E4:1 F#4 | G4:4 | G4:1.5 F#4:0.5 E4:1 F#4 | G4 A4 B4 A4 | G4:1.5 F#4:0.5 E4:1 F#4 | G4:4 | D5:1.5 C5:0.5 B4:1 A4 | B4:1.5 A4:0.5 G4:1 F#4 | D5:1.5 C5:0.5 B4:1 A4 | B4:2 A4 | G4:1.5 F#4:0.5 E4:1 F#4 | G4 A4 B4 A4 | G4:1.5 F#4:0.5 E4:1 F#4 | G4:4',
    chords: 'G | G D | C D | G | G | G D | C D | G | G D | G D | G D | G D | G | G D | C D | G',
  },
  {
    id: 'golden-slumbers',
    title: 'Golden Slumbers',
    composer: 'Traditional (English)',
    story: 'An old English cradle song; its words come from a play by Thomas Dekker, 1603.',
    beat: 0.6,
    meter: 3,
    repeat: 3,
    tune: 'C5:2 A4:1 | Bb4:2 G4:1 | A4:1 G4 F4 | G4:3 | C5:2 A4:1 | Bb4:2 G4:1 | A4:1 G4 E4 | F4:3',
    chords: 'F | C | F | C | F | C | C | F',
  },
  {
    id: 'gymnopedie',
    title: 'Gymnopédie No. 1',
    composer: 'Erik Satie',
    story: 'Satie wrote his three slow Gymnopédies in Paris in 1888.',
    beat: 0.75,
    meter: 3,
    tune: 'r:1 F#5 A5 | G5 F#5 C#5 | B4 C#5 D5 | A4:3 | F#4:3 | F#4:3 | r:1 F#5 A5 | G5 F#5 C#5 | B4 C#5 D5 | A4:3 | C#5:3 | F#5:3 | E5:3 | D5:3',
    chords: 'Gmaj7 | Dmaj7 | Gmaj7 | Dmaj7 | Gmaj7 | Dmaj7 | Gmaj7 | Dmaj7 | Gmaj7 | Dmaj7 | Gmaj7 | Dmaj7 | A | D',
  },
  {
    id: 'clair-de-lune',
    title: 'Clair de lune',
    composer: 'Claude Debussy',
    story: "Debussy's moonlight, from his Suite bergamasque, first published in 1905; here very softly.",
    beat: 0.35,
    meter: 9,
    step: 3,
    shift: 1,
    repeat: 2,
    tune: 'r:2 E5:1 G5:6 | E5:3 D5:1 E5 D5 C5:3 | D5:3 C5:1 D5 C5 A4:3 | C5:3 A4:1 C5 A4 G4:3 | A4:6 G4:3 | E4:9',
    chords: 'C | Am | F | C | Dm G | C',
  },
]

/** Every lullaby in the order the night instruments bring them: Brahms' first. */
export const NIGHT_LULLABIES: readonly Lullaby[] = [
  {
    id: 'brahms',
    title: "Brahms' lullaby",
    composer: 'Johannes Brahms',
    story: 'Brahms wrote this Wiegenlied in 1868 for his friend Bertha Faber, on the birth of her son.',
    parsed: BRAHMS,
  },
  ...LULLABY_SCORES.map(of),
]

/** The lullabies the year's night stage knows: Brahms' and one more per night instrument. */
export const nightLullabies = (instruments: number): Lullaby[] => NIGHT_LULLABIES.slice(0, Math.min(NIGHT_LULLABIES.length, 1 + Math.max(0, instruments)))

/** How long a lullaby lasts, in seconds (the tune alone). */
export const lullabySeconds = (l: Pick<Lullaby, 'parsed'>) => l.parsed.total * l.parsed.beat
