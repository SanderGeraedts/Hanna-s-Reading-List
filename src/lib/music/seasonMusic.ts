import { addDays } from '../creatures/days'
import { DOORS, christmasSeason, christmasYear, openDoors } from '../christmas'
import { daysBetween, intocht } from '../celebrations'
import type { Score } from './score'
import { learnedPieces } from './repertoire'

/**
 * December music (Hanna, 5 December 2026), all public domain and written out by the app:
 * - 🎄 December: every opened Advent door adds one Christmas piece (door 24: the Dance of the
 *   Sugar Plum Fairy); doors already open give theirs at once. The list lasts the Christmas season
 *   (until Three Kings, 6 January) and starts empty again next December.
 * - 🎁 Sinterklaas: from the intocht to the morning of 6 December, a liedje on each shoe morning
 *   whose surprise is a liedje (sinterklaasShoe.ts `liedjeMornings`, from her shoe evenings).
 * Which piece is behind which door, and the liedjes' order, is a YEARLY BATCH (`MUSIC_BATCHES`),
 * like the Christmas decorations: a year without its own batch plays the last one again, and a
 * month before the intocht a line asks for a new one. Nothing is saved.
 *
 * The tunes are written down from memory: the famous carols closely, the Nutcracker dances and
 * the liedjes as their opening, simplified. Hanna's ear decides; a note is easy to change here.
 */

/** The Christmas pieces, by id (their door comes from the year's batch). */
export const CAROLS: readonly Score[] = [
  {
    id: 'jingle-bells',
    title: 'Jingle Bells',
    composer: 'James Lord Pierpont',
    story: "James Lord Pierpont published it in 1857 as 'One Horse Open Sleigh'.",
    beat: 0.5,
    meter: 4,
    tune: 'B4:1 B4 B4:2 | B4:1 B4 B4:2 | B4:1 D5 G4:1.5 A4:0.5 | B4:4 | C5:1 C5 C5:1.5 C5:0.5 | C5:1 B4 B4 B4:0.5 B4 | B4:1 A4 A4 B4 | A4:2 D5 | B4:1 B4 B4:2 | B4:1 B4 B4:2 | B4:1 D5 G4:1.5 A4:0.5 | B4:4 | C5:1 C5 C5:1.5 C5:0.5 | C5:1 B4 B4 B4:0.5 B4 | D5:1 D5 C5 A4 | G4:4',
    chords: 'G | G | G | G | C | G | A | D | G | G | G | G | C | G | D | G',
  },
  {
    id: 'deck-the-halls',
    title: 'Deck the Halls',
    composer: 'Traditional (Welsh)',
    story: "The tune is an old Welsh New Year's song, 'Nos Galan'.",
    beat: 0.45,
    meter: 4,
    tune: 'D5:1.5 C5:0.5 B4:1 A4 | G4 A4 B4 G4 | A4:0.5 B4 C5 A4 B4:1.5 A4:0.5 | G4:1 F#4 G4:2 | D5:1.5 C5:0.5 B4:1 A4 | G4 A4 B4 G4 | A4:0.5 B4 C5 A4 B4:1.5 A4:0.5 | G4:1 F#4 G4:2 | A4:1.5 B4:0.5 C5:1 A4 | B4:1.5 C5:0.5 D5:1 A4 | B4:0.5 C#5 D5:1 E5:0.5 F#5 G5:1 | F#5 E5 D5:2 | D5:1.5 C5:0.5 B4:1 A4 | G4 A4 B4 G4 | E5:0.5 E5 E5 E5 D5:1.5 C5:0.5 | B4:1 A4 G4:2',
    chords: 'G | G | D G | D G | G | G | D G | D G | D | G D | D | A D | G | C G | C G | D G',
  },
  {
    id: 'o-christmas-tree',
    title: 'O Christmas Tree',
    composer: 'Traditional (German)',
    story: 'An old German folk tune; Ernst Anschütz wrote its Christmas words in 1824.',
    beat: 0.6,
    meter: 3,
    repeat: 2,
    tune: 'D4:1 | G4:0.75 G4:0.25 G4:1.5 A4:0.5 | B4:0.75 B4:0.25 B4:1.5 B4:0.5 | A4:0.5 B4 C5:1 F#4 | A4:1 G4 D5:0.5 D5 | B4:1 E5:1.5 D5:0.5 | D5:1 C5 C5:0.5 C5 | A4:1 D5:1.5 C5:0.5 | C5:1 B4 D4 | G4:0.75 G4:0.25 G4:1.5 A4:0.5 | B4:0.75 B4:0.25 B4:1.5 B4:0.5 | A4:0.5 B4 C5:1 F#4 | A4:1 G4',
    chords: 'G | G | D | G | Em | D | D | G | G | G | D | G',
  },
  {
    id: 'good-king-wenceslas',
    title: 'Good King Wenceslas',
    composer: 'Traditional (from Piae Cantiones, 1582)',
    story: 'John Mason Neale wrote the words in 1853 to a spring carol tune printed in 1582.',
    beat: 0.5,
    meter: 4,
    tune: 'G4:1 G4 G4 A4 | G4 G4 D4:2 | E4:1 D4 E4 F#4 | G4:2 G4 | G4:1 G4 G4 A4 | G4 G4 D4:2 | E4:1 D4 E4 F#4 | G4:2 G4 | D5:1 C5 B4 A4 | B4 A4 G4:2 | E4:1 D4 E4 F#4 | G4:2 G4 | D4:1 D4 E4 F#4 | G4 G4 A4:2 | D5:1 C5 B4 A4 | G4:2 C5 | G4:4',
    chords: 'G | G | C D | G | G | G | C D | G | G D | G | C D | G | G | C D | G D | G C | G',
  },
  {
    id: 'ding-dong-merrily',
    title: 'Ding Dong Merrily on High',
    composer: 'Traditional (French dance, 1589)',
    story: "The tune is a French dance printed in Thoinot Arbeau's dance book Orchésographie, 1589.",
    beat: 0.5,
    meter: 4,
    tune: 'G4:1 G4 A4:0.5 G4 F#4 E4 | D4:2 r:1 D4 | E4 G4 G4 F#4 | G4:2 G4 | G4:1 G4 A4:0.5 G4 F#4 E4 | D4:2 r:1 D4 | E4 G4 G4 F#4 | G4:2 G4 | D5:1.5 C5:0.5 B4 C5 D5 B4 | C5:1.5 B4:0.5 A4 B4 C5 A4 | B4:1.5 A4:0.5 G4 A4 B4 G4 | A4:1.5 G4:0.5 F#4:1 E4:0.5 D4 | E4:1 G4 G4 F#4 | G4:4',
    chords: 'G | D | C D | G | G | D | C D | G | G | Am | Em | D | C D | G',
  },
  {
    id: 'carol-of-the-bells',
    title: 'Carol of the Bells',
    composer: 'Mykola Leontovych',
    story: "Mykola Leontovych's Ukrainian New Year song 'Shchedryk', first sung in Kyiv in 1916.",
    beat: 0.45,
    meter: 3,
    repeat: 2,
    tune: 'Bb4:1 A4:0.5 Bb4 G4:1 | Bb4:1 A4:0.5 Bb4 G4:1 | Bb4:1 A4:0.5 Bb4 G4:1 | Bb4:1 A4:0.5 Bb4 G4:1 | D5:1 C5:0.5 D5 Bb4:1 | D5:1 C5:0.5 D5 Bb4:1 | D5:1 C5:0.5 D5 Bb4:1 | D5:1 C5:0.5 D5 Bb4:1 | G5:1 G5:0.5 G5 F5 Eb5 | D5:1 D5:0.5 D5 C5 Bb4 | C5:1 C5:0.5 C5 D5 C5 | G4:3 | Bb4:1 A4:0.5 Bb4 G4:1 | Bb4:1 A4:0.5 Bb4 G4:1 | Bb4:1 A4:0.5 Bb4 G4:1 | G4:3',
    chords: 'Gm | Gm | Gm | Gm | Gm | Gm | Gm | Gm | Eb | Bb | Cm | Gm | Gm | Gm | Gm | Gm',
  },
  {
    id: 'we-wish-you',
    title: 'We Wish You a Merry Christmas',
    composer: 'Traditional (English)',
    story: 'An English carol from the West Country, sung by carollers going from door to door.',
    beat: 0.45,
    meter: 3,
    repeat: 3,
    tune: 'D4:1 | G4:1 G4:0.5 A4 G4 F#4 | E4:1 E4 E4 | A4:1 A4:0.5 B4 A4 G4 | F#4:1 D4 D4 | B4:1 B4:0.5 C5 B4 A4 | G4:1 E4 D4:0.5 D4 | E4:1 A4 F#4 | G4:2',
    chords: 'G | C | A | D | B | Em | C D | G',
  },
  {
    id: 'god-rest-ye',
    title: 'God Rest Ye Merry, Gentlemen',
    composer: 'Traditional (English)',
    story: "An old English carol; Dickens has a boy sing it at Scrooge's keyhole in A Christmas Carol, 1843.",
    beat: 0.45,
    meter: 4,
    tune: 'E4:1 | E4 B4 B4 A4 | G4 F#4 E4 D4 | E4 F#4 G4 A4 | B4:3 E4:1 | E4 B4 B4 A4 | G4 F#4 E4 D4 | E4 F#4 G4 A4 | B4:3 B4:1 | C5 A4 B4 C5 | D5 E5 B4 A4 | G4 E4 F#4 G4 | A4:2 G4:1 A4 | B4:2 C5:1 B4 | B4 A4 G4 F#4 | E4:2 G4:0.5 F#4 E4:1 | A4:2 G4:1 A4 | B4 C5 D5 E5 | B4 A4 G4 F#4 | E4:3',
    chords: 'Em | C B | Em D | Em | Em | C B | Em D | Em | Am | G | Em | D | G | Em B | Em | D | G | B | Em',
  },
  {
    id: 'the-first-noel',
    title: 'The First Noel',
    composer: 'Traditional (Cornish)',
    story: 'A Cornish carol, first printed by Davies Gilbert in 1823.',
    beat: 0.6,
    meter: 3,
    tune: 'F#4:0.5 E4 | D4:1.5 E4:0.5 F#4 G4 | A4:2 B4:0.5 C#5 | D5:1 C#5 B4 | A4:2 B4:0.5 C#5 | D5:1 C#5 B4 | A4 B4 C#5 | D5 A4 G4 | F#4:2 F#4:0.5 E4 | D4:1.5 E4:0.5 F#4 G4 | A4:2 B4:0.5 C#5 | D5:1 C#5 B4 | A4:2 B4:0.5 C#5 | D5:1 C#5 B4 | A4 B4 C#5 | D5 A4 G4 | F#4:2',
    chords: 'D | D | G | D | G | A | D | D | D | D | G | D | G | A | D | D',
  },
  {
    id: 'away-in-a-manger',
    title: 'Away in a Manger',
    composer: 'James R. Murray',
    story: "This tune, 'Mueller', is by James R. Murray, printed in 1887.",
    beat: 0.6,
    meter: 3,
    tune: 'C4:1 | F4 F4 G4:0.5 A4 | F4:1 F4 A4:0.5 Bb4 | C5:1 C5 D5 | Bb4:2 G4:0.5 A4 | Bb4:1 Bb4 C5 | A4 A4 F4:0.5 A4 | G4:1 D4 F4 | E4:2 C4:1 | F4 F4 G4:0.5 A4 | F4:1 F4 A4:0.5 Bb4 | C5:1 C5 D5 | Bb4:2 G4:0.5 A4 | Bb4:1 Bb4 C5 | A4 A4 F4:0.5 A4 | G4:1 D4 E4 | F4:2',
    chords: 'F | F | F | Bb | Bb | F | C | C | F | F | F | Bb | Bb | F | C | F',
  },
  {
    id: 'coventry-carol',
    title: 'Coventry Carol',
    composer: 'Traditional (English, 16th century)',
    story: 'Sung in the mystery plays of Coventry in the 1500s; the oldest copy of the tune is from 1591.',
    beat: 0.85,
    meter: 3,
    tune: 'G4:1 G4 F#4 | G4:3 | Bb4:2 A4:1 | A4:3 | G4:1 G4 F#4 | G4:3 | Bb4:2 A4:1 | G4:3 | D5:2 C5:1 | Bb4:2 A4:1 | G4:1 F#4 G4 | G4:3',
    chords: 'Gm D | Gm | Gm | D | Gm D | Gm | Eb | D | Gm | Bb | D | G',
  },
  {
    id: 'up-on-the-housetop',
    title: 'Up on the Housetop',
    composer: 'Benjamin Hanby',
    story: 'Benjamin Hanby wrote it around 1864, one of the first songs about Santa Claus coming down the chimney.',
    beat: 0.45,
    meter: 4,
    tune: 'G4:1 G4 A4 G4 | E4 C4 E4 G4 | A4 A4 G4 E4 | D4 E4 D4:2 | G4:1 G4 A4 G4 | E4 C4 E4 G4 | A4 A4 G4 E4 | D4:1 G4 C4:2 | F4:1 F4 A4:2 | E4:1 E4 G4:2 | D4:1 E4 F4 D4 | G4:4 | G4:1 G4 A4 G4 | E4 C4 E4 G4 | A4 F4 E4 D4 | C4:4',
    chords: 'C | C | F C | G | C | C | F C | G C | F | C | G | G | C | C | F G | C',
  },
  {
    id: 'in-the-bleak-midwinter',
    title: 'In the Bleak Midwinter',
    composer: 'Gustav Holst',
    story: "Gustav Holst set Christina Rossetti's poem to this tune, 'Cranham', in 1906.",
    beat: 0.6,
    meter: 4,
    tune: 'A4:1.5 A4:0.5 G4:1 A4 | C5:2 A4 | Bb4:1.5 Bb4:0.5 A4:1 G4 | F4:4 | A4:1.5 A4:0.5 G4:1 A4 | C5:2 A4 | G4:1.5 F4:0.5 G4:1 A4 | G4:4 | C5:1.5 C5:0.5 D5:1 C5 | A4:2 F4 | Bb4:1.5 Bb4:0.5 A4:1 G4 | A4:4 | A4:1.5 A4:0.5 G4:1 A4 | C5:2 A4 | Bb4:1.5 A4:0.5 G4:1 G4 | F4:4',
    chords: 'F | F | Bb C | F | F | F | C | C | F | F | Bb C | F | F | F | Bb C | F',
  },
  {
    id: 'angels-we-have-heard',
    title: 'Angels We Have Heard on High',
    composer: 'Traditional (French)',
    story: "A French carol, 'Les Anges dans nos campagnes'; the long Gloria is the angels singing.",
    beat: 0.5,
    meter: 4,
    tune: 'B4:1 B4 B4 D5 | D5:1.5 C5:0.5 B4:2 | B4:1 A4 B4 D5 | B4:1.5 A4:0.5 G4:2 | B4:1 B4 B4 D5 | D5:1.5 C5:0.5 B4:2 | B4:1 A4 B4 D5 | B4:1.5 A4:0.5 G4:2 | D5:2 E5:0.5 D5 C5 B4 | C5:2 D5:0.5 C5 B4 A4 | B4:2 C5:0.5 B4 A4 G4 | A4:1.5 D4:0.5 D4:2 | G4:1 A4 B4 C5 | B4:2 A4 | G4:4',
    chords: 'G | D G | G | D G | G | D G | G | D G | G | C D | Em C | D | G C | G D | G',
  },
  {
    id: 'we-three-kings',
    title: 'We Three Kings',
    composer: 'John Henry Hopkins Jr.',
    story: 'John Henry Hopkins Jr. wrote it in 1857 for a Christmas pageant in New York.',
    beat: 0.65,
    meter: 3,
    tune: 'B4:2 A4:1 | G4:2 E4:1 | F#4:1 G4 F#4 | E4:3 | B4:2 A4:1 | G4:2 E4:1 | F#4:1 G4 F#4 | E4:3 | G4:2 G4:1 | A4:2 A4:1 | B4:2 B4:1 | D5:1 C5 B4 | A4 B4 A4 | G4:2 F#4:1 | E4:3',
    chords: 'Em | Em | B | Em | Em | Em | B | Em | G | D | Em | G | D | B | Em',
  },
  {
    id: 'once-in-royal',
    title: "Once in Royal David's City",
    composer: 'Henry Gauntlett',
    story: "Henry Gauntlett's tune of 1849; each Christmas Eve a boy sings the first verse alone at King's College, Cambridge.",
    beat: 0.55,
    meter: 4,
    tune: 'G4:1.5 G4:0.5 A4:1 B4 | B4:1.5 A4:0.5 G4:2 | A4:1.5 A4:0.5 B4:1 C5 | B4:2 A4 | G4:1.5 G4:0.5 A4:1 B4 | B4:1.5 A4:0.5 G4:2 | A4:1.5 A4:0.5 B4:1 A4 | G4:4 | D5:1.5 D5:0.5 C5:1 B4 | C5:1.5 B4:0.5 A4:2 | B4:1.5 A4:0.5 G4:1 B4 | A4:4 | G4:1.5 G4:0.5 A4:1 B4 | B4:1.5 A4:0.5 G4:2 | A4:1.5 A4:0.5 B4:1 A4 | G4:4',
    chords: 'G | G | D | G D | G | G | D | G | G | C D | G | D | G | G | D | G',
  },
  {
    id: 'jolly-old-st-nicholas',
    title: 'Jolly Old Saint Nicholas',
    composer: 'Traditional (American)',
    story: 'An American song from the 1800s, a child whispering a Christmas wish to Saint Nicholas.',
    beat: 0.5,
    meter: 4,
    tune: 'E4:1 E4 E4 E4 | D4 D4 D4:2 | C4:1 C4 C4 C4 | E4:4 | D4:1 D4 D4 D4 | G4:1 G4 G4:2 | F4:1 E4 D4 C4 | D4:4 | E4:1 E4 E4 E4 | D4 D4 D4:2 | C4:1 C4 C4 C4 | E4:4 | A4:1 A4 A4 A4 | G4:1 G4 G4:2 | F4:1 E4 D4 G4 | C4:4',
    chords: 'C | G | C | C | G | G | G | G | C | G | C | C | F | C | G | C',
  },
  {
    id: 'o-come-emmanuel',
    title: 'O Come, O Come, Emmanuel',
    composer: 'Traditional (French, 15th century)',
    story: 'A tune from 15th-century France, sung in English since 1851.',
    beat: 0.6,
    meter: 4,
    tune: 'E4:1 | G4 B4 B4 B4 | A4 C5 B4 A4 | G4:3 A4:1 | B4 G4 E4 G4 | A4 F#4 E4 D4 | E4:3 A4:1 | A4 E4 E4 F#4 | G4:2 F#4:1 E4 | D4:3 G4:1 | A4 B4 B4 B4 | A4 C5 B4 A4 | G4:3',
    chords: 'Em | D | Em | Em | D | Em | Am | Em | D | G | D | Em',
  },
  {
    id: 'silent-night',
    title: 'Silent Night',
    composer: 'Franz Xaver Gruber',
    story: "Franz Gruber wrote the tune for Joseph Mohr's poem; it was first sung in Oberndorf on Christmas Eve 1818, with a guitar.",
    beat: 0.33,
    meter: 6,
    step: 3,
    tune: 'G4:3 A4:1 G4:2 | E4:6 | G4:3 A4:1 G4:2 | E4:6 | D5:4 D5:2 | B4:6 | C5:4 C5:2 | G4:6 | A4:4 A4:2 | C5:3 B4:1 A4:2 | G4:3 A4:1 G4:2 | E4:6 | A4:4 A4:2 | C5:3 B4:1 A4:2 | G4:3 A4:1 G4:2 | E4:6 | D5:4 D5:2 | F5:3 D5:1 B4:2 | C5:6 | E5:6 | C5:3 G4:1 E4:2 | G4:3 F4:1 D4:2 | C4:6',
    chords: 'C | C | C | C | G | G | C | C | F | F | C | C | F | F | C | C | G | G | C | C | C | G | C',
  },
  {
    id: 'hark-the-herald',
    title: 'Hark! The Herald Angels Sing',
    composer: 'Felix Mendelssohn',
    story: 'The tune comes from a cantata Mendelssohn wrote in 1840 to celebrate Gutenberg and printing.',
    beat: 0.55,
    meter: 4,
    repeat: 2,
    tune: 'D4:1 G4 G4:1.5 F#4:0.5 | G4:1 B4 B4 A4 | D5 D5 D5:1.5 C5:0.5 | B4:1 A4 B4:2 | D4:1 G4 G4:1.5 F#4:0.5 | G4:1 B4 B4 A4 | D5 A4 A4:1.5 F#4:0.5 | F#4:1 E4 D4:2',
    chords: 'G | G D | G | D G | G | G D | D | A D',
  },
  {
    id: 'o-come-all-ye-faithful',
    title: 'O Come, All Ye Faithful',
    composer: 'John Francis Wade',
    story: "'Adeste Fideles', copied out by John Francis Wade around 1750.",
    beat: 0.5,
    meter: 4,
    tune: 'G4:1 | G4:2 D4:1 G4 | A4:2 D4 | B4:1 A4 B4 C5 | B4:2 A4:1 G4 | G4:2 F#4:1 E4 | F#4 G4 A4 B4 | F#4:1.5 E4:0.5 D4:2 | D5:2 C5:1 B4 | C5:2 B4 | A4:1 B4 G4 A4 | F#4:1.5 E4:0.5 D4:1 G4 | G4 F#4 G4 A4 | G4:2 D4:1 B4 | B4 A4 B4 C5 | B4:2 A4:1 B4 | C5 B4 A4 G4 | F#4:2 G4:1 C5 | B4:2 A4:1.5 G4:0.5 | G4:3',
    chords: 'G | D | G | G D | C | D | A D | D G | C G | D G | D | G D | G | G | G D | C G | D G | D | G',
  },
  {
    id: 'joy-to-the-world',
    title: 'Joy to the World',
    composer: 'arranged by Lowell Mason',
    story: "Isaac Watts' words of 1719, sung to a tune Lowell Mason arranged in 1839.",
    beat: 0.45,
    meter: 4,
    tune: 'D5:2 C#5:1.5 B4:0.5 | A4:3 G4:1 | F#4:2 E4 | D4:3 A4:1 | B4:3 B4:1 | C#5:3 C#5:1 | D5:3 D5:1 | D5 C#5 B4 A4 | A4:1.5 G4:0.5 F#4:1 D5 | D5 C#5 B4 A4 | A4:1.5 G4:0.5 F#4:1 F#4 | F#4 F#4 F#4 F#4:0.5 G4 | A4:3 G4:0.5 F#4 | E4:1 E4 E4 E4:0.5 F#4 | G4:3 F#4:0.5 E4 | D4:1 D5:2 B4:1 | A4:1.5 G4:0.5 F#4:1 G4 | F#4:2 E4 | D4:4',
    chords: 'D | G A | D A | D | G | A | D | D | D A | D | D A | D | D | A | A | D G | D A | D A | D',
  },
  {
    id: 'o-holy-night',
    title: 'O Holy Night',
    composer: 'Adolphe Adam',
    story: "Adolphe Adam wrote 'Minuit, chrétiens' in 1847 for a village church in the south of France.",
    beat: 0.4,
    meter: 6,
    step: 3,
    repeat: 2,
    tune: 'E4:3 E4:2 G4:1 | G4:6 | A4:2 F4:1 A4:2 C5:1 | G4:6 | G4:3 E4:2 D4:1 | C4:3 E4:2 F4:1 | G4:3 F4:2 D4:1 | C4:6',
    chords: 'C | C | F | C | C | C F | G | C',
  },
  {
    id: 'sugar-plum-fairy',
    title: 'Dance of the Sugar Plum Fairy',
    composer: 'Pyotr Ilyich Tchaikovsky',
    story: 'The Sugar Plum Fairy dances to the celesta, a new instrument Tchaikovsky found in Paris for The Nutcracker, 1892.',
    beat: 0.55,
    meter: 2,
    repeat: 3,
    tune: 'B4:0.5 G4 B4 A#4 | F#4:0.5 A4 G4 E4 | E4:0.5 E4 E4 D#4 | E4:1 r:1 | B4:0.5 G4 B4 A#4 | F#4:0.5 A4 G4 E4 | G4:0.5 F#4 E4 D#4 | E4:1 r:1',
    chords: 'Em | B | B | Em | Em | B | B | Em',
  },
]

/** The Sinterklaas liedjes, by id: only public-domain ones. */
export const LIEDJES: readonly Score[] = [
  {
    id: 'zie-ginds',
    title: 'Zie ginds komt de stoomboot',
    composer: 'Traditional (Dutch)',
    story: 'Its words are by Jan Schenkman, from 1850, the year his picture book first sent Sinterklaas over by steamboat.',
    beat: 0.3,
    meter: 6,
    step: 3,
    repeat: 2,
    tune: 'D4:1 | G4:2 G4:1 A4:2 B4:1 | C5:2 B4:1 A4:2 D4:1 | A4:2 A4:1 B4:2 C5:1 | B4:2 A4:1 G4:2 D4:1 | G4:2 G4:1 A4:2 B4:1 | C5:2 B4:1 A4:2 F#4:1 | G4:2 A4:1 F#4:2 A4:1 | G4:5',
    chords: 'G | D | D | G | G | D | G D | G',
  },
  {
    id: 'kapoentje',
    title: 'Sinterklaas kapoentje',
    composer: 'Traditional (Dutch)',
    story: 'An old Dutch rhyme, sung by the chimney with a shoe set out.',
    beat: 0.5,
    meter: 2,
    repeat: 4,
    tune: 'G4:0.5 G4 E4 G4 | A4:0.5 G4 E4:1 | G4:0.5 G4 E4 G4 | A4:0.5 G4 E4:1 | F4:0.5 F4 D4 F4 | G4:0.5 F4 E4:1 | D4:0.5 E4 F4 D4 | C4:2',
    chords: 'C | C | C | C | G | C | G | C',
  },
  {
    id: 'hoor-de-wind',
    title: 'Hoor de wind waait door de bomen',
    composer: 'Traditional (Dutch)',
    story: 'An old Sinterklaas song about a windy evening and a house full of waiting.',
    beat: 0.55,
    meter: 4,
    repeat: 2,
    tune: 'G4:1 E4 G4 E4 | A4 G4 F4:2 | F4:1 D4 F4 D4 | G4 F4 E4:2 | C5:1 B4 A4 G4 | A4 G4 F4 E4 | D4 E4 F4 D4 | C4:4',
    chords: 'C | F | G | C | C | F C | G | C',
  },
  {
    id: 'kom-maar-binnen',
    title: 'Sinterklaasje kom maar binnen',
    composer: 'Traditional (Dutch)',
    story: 'An old Dutch song asking Sinterklaas to come on in.',
    beat: 0.5,
    meter: 2,
    repeat: 4,
    tune: 'G4:0.5 G4 G4 E4 | A4:0.5 A4 G4:1 | E4:0.5 F4 G4 E4 | D4:2 | G4:0.5 G4 G4 E4 | A4:0.5 A4 G4:1 | F4:0.5 E4 D4 E4 | C4:2',
    chords: 'C | F C | C | G | C | F C | G | C',
  },
  {
    id: 'paardenvoetjes',
    title: 'Zachtjes gaan de paardenvoetjes',
    composer: 'Catharina van Rennes',
    story: 'By Catharina van Rennes (1858–1940), the Utrecht composer who wrote many songs for children.',
    beat: 0.55,
    meter: 3,
    repeat: 2,
    tune: 'A4:1 A4 A4 | G4 F4 G4 | A4:2 F4:1 | C4:3 | A4:1 A4 Bb4 | C5 A4 F4 | G4:2 E4:1 | F4:3',
    chords: 'F | C | F | C | F | F | C | F',
  },
  {
    id: 'hij-komt',
    title: 'Hij komt, hij komt',
    composer: 'Traditional (Dutch)',
    story: 'An old Dutch song for the moment he is nearly there.',
    beat: 0.55,
    meter: 4,
    repeat: 2,
    tune: 'D4:1 | G4:2 D4:1 G4 | B4:2 G4:1 B4 | D5 C5 B4 A4 | G4:2 A4:1 B4 | C5 B4 A4 G4 | F#4 G4 A4 D4 | G4 B4 A4 F#4 | G4:3',
    chords: 'G | G | G D | G | C G | D | G D | G',
  },
  {
    id: 'deur-geklopt',
    title: 'Daar wordt aan de deur geklopt',
    composer: 'Traditional (Dutch)',
    story: 'An old Dutch song about the knock on the door on pakjesavond.',
    beat: 0.5,
    meter: 2,
    repeat: 4,
    tune: 'C4:0.5 E4 G4 G4 | A4:0.5 G4 E4:1 | G4:0.5 G4 E4:1 | G4:0.5 G4 E4:1 | F4:0.5 F4 D4 D4 | E4:0.5 E4 C4:1 | D4:0.5 E4 F4 D4 | C4:2',
    chords: 'C | C | C | C | G | C | G | C',
  },
  {
    id: 'alle-jaren',
    title: 'Wie komt er alle jaren',
    composer: 'Traditional (Dutch)',
    story: 'An old Dutch song asking who it is that comes every year.',
    beat: 0.5,
    meter: 3,
    repeat: 3,
    tune: 'D4:1 G4:2 | G4:1 A4 B4 | A4:2 F#4:1 | D4:3 | D4:1 A4:2 | A4:1 B4 C5 | B4:2 A4:1 | G4:3',
    chords: 'G | G | D | D | D | D | D | G',
  },
  {
    id: 'kom-er-eens-kijken',
    title: 'O kom er eens kijken',
    composer: 'Traditional (Dutch)',
    story: 'An old Dutch song about what Sinterklaas left in the shoe.',
    beat: 0.3,
    meter: 6,
    step: 3,
    repeat: 2,
    tune: 'D4:1 | G4:2 B4:1 D5:2 B4:1 | C5:2 A4:1 F#4:2 D4:1 | G4:2 B4:1 D5:2 B4:1 | A4:3 r:2 D4:1 | G4:2 B4:1 D5:2 B4:1 | C5:2 A4:1 F#4:2 A4:1 | G4:2 F#4:1 E4:2 F#4:1 | G4:5',
    chords: 'G | D | G | D | G | D | C D | G',
  },
  {
    id: 'wie-klopt-daar',
    title: 'Hoor, wie klopt daar, kinderen',
    composer: 'Traditional (Dutch)',
    story: 'An old Dutch song about a soft knock on the window.',
    beat: 0.55,
    meter: 4,
    repeat: 2,
    tune: 'G4:1 G4 E4 C4 | A4 A4 G4:2 | F4:1 F4 E4 E4 | D4:2 G4 | G4:1 G4 E4 C4 | A4 A4 G4:2 | F4:1 E4 D4 E4 | C4:4',
    chords: 'C | F C | G C | G | C | F C | G | C',
  },
  {
    id: 'zie-de-maan',
    title: 'Zie de maan schijnt door de bomen',
    composer: 'Traditional (Dutch)',
    story: 'An old Dutch song about the moonlit evening he comes riding.',
    beat: 0.55,
    meter: 3,
    repeat: 2,
    tune: 'C5:1 C5 A4 | F4:2 A4:1 | G4:1 G4 E4 | C4:3 | C5:1 C5 A4 | F4:2 A4:1 | G4:1 E4 G4 | F4:3',
    chords: 'F | F | C | C | F | F | C | F',
  },
]

/** A year's batch: which Christmas piece is behind each door (1 to 24), and the liedjes' order. */
export interface MusicBatch {
  year: number
  carols: readonly string[]
  liedjes: readonly string[]
}

/** The batches; a new one each year (Sander or Hanna adds it here). Door 24 is the Sugar Plum Fairy. */
export const MUSIC_BATCHES: readonly MusicBatch[] = [
  {
    year: 2026,
    carols: [
      'jingle-bells',
      'deck-the-halls',
      'o-christmas-tree',
      'good-king-wenceslas',
      'ding-dong-merrily',
      'carol-of-the-bells',
      'we-wish-you',
      'god-rest-ye',
      'the-first-noel',
      'away-in-a-manger',
      'coventry-carol',
      'up-on-the-housetop',
      'in-the-bleak-midwinter',
      'angels-we-have-heard',
      'we-three-kings',
      'once-in-royal',
      'jolly-old-st-nicholas',
      'o-come-emmanuel',
      'hark-the-herald',
      'o-come-all-ye-faithful',
      'joy-to-the-world',
      'o-holy-night',
      'silent-night',
      'sugar-plum-fairy',
    ],
    liedjes: ['zie-ginds', 'kapoentje', 'hoor-de-wind', 'kom-maar-binnen', 'paardenvoetjes', 'hij-komt', 'deur-geklopt', 'alle-jaren', 'kom-er-eens-kijken', 'wie-klopt-daar', 'zie-de-maan'],
  },
]

const CAROL_BY_ID = new Map(CAROLS.map((c) => [c.id, c]))
const LIEDJE_BY_ID = new Map(LIEDJES.map((c) => [c.id, c]))
const yearOf = (day: string) => Number(day.slice(0, 4))

/** The batch a year uses: its own, else the latest before it; none before the first. */
export function musicBatchFor(year: number, batches: readonly MusicBatch[] = MUSIC_BATCHES): MusicBatch | undefined {
  let out: MusicBatch | undefined
  for (const b of batches) if (b.year <= year && (!out || b.year > out.year)) out = b
  return out
}

// ---- 🎄 December --------------------------------------------------------------------------------

/**
 * The Christmas pieces her opened Advent doors have given this Christmas (door 1 first), in the
 * Christmas season only (Advent to Three Kings); empty the rest of the year.
 */
export function decemberCarols(days: Iterable<string>, today: string, batches: readonly MusicBatch[] = MUSIC_BATCHES): Score[] {
  if (!christmasSeason(today)) return []
  const year = christmasYear(today)
  const batch = musicBatchFor(year, batches)
  if (!batch) return []
  const open = Math.min(DOORS, openDoors(days, year, today))
  return batch.carols.slice(0, open).flatMap((id) => (CAROL_BY_ID.has(id) ? [CAROL_BY_ID.get(id)!] : []))
}

/** The piece of the day from a list: a different one each day while there are two or more, the same all day. */
export function pieceOfTheDay<T>(list: readonly T[], today: string, from: string): T | null {
  if (!list.length) return null
  const k = Math.max(0, daysBetween(from, today))
  return list[(k + yearOf(from)) % list.length]
}

// ---- 🎁 Sinterklaas -----------------------------------------------------------------------------

/** The Sinterklaas weeks: from the intocht to the morning of 6 December. */
export function sinterklaasSeason(today: string): boolean {
  const year = yearOf(today)
  return today >= intocht(year) && today <= `${year}-12-06`
}

/**
 * The liedjes learned in `year`'s Sinterklaas weeks: one for each morning after a shoe evening
 * (`shoeMornings`, from the intocht to 6 December; each counts once). The shoe evenings feed it
 * (sinterklaasShoe.ts `liedjeMornings`).
 */
export function sinterklaasLiedjes(shoeMornings: Iterable<string>, year: number, batches: readonly MusicBatch[] = MUSIC_BATCHES): Score[] {
  const batch = musicBatchFor(year, batches)
  if (!batch) return []
  const from = intocht(year)
  const to = `${year}-12-06`
  const n = new Set([...shoeMornings].filter((d) => d >= from && d <= to)).size
  return batch.liedjes.slice(0, n).flatMap((id) => (LIEDJE_BY_ID.has(id) ? [LIEDJE_BY_ID.get(id)!] : []))
}

// ---- what ▶ plays ---------------------------------------------------------------------------------

export type PlayKind = 'liedje' | 'carol' | 'piece'

/**
 * What the orchestra's ▶ plays today: in the Sinterklaas weeks up to 5 December a different liedje
 * each day (liedjes win over carols); in the Christmas season a different opened carol each day;
 * otherwise the newest piece of the year's repertoire. Null: nothing learned yet.
 */
export function playToday(today: string, lists: { liedjes: readonly Score[]; carols: readonly Score[]; pieces: readonly Score[] }): { score: Score; kind: PlayKind } | null {
  const year = yearOf(today)
  const sint = sinterklaasSeason(today)
  const liedje = () => {
    const s = pieceOfTheDay(lists.liedjes, today, intocht(year))
    return s && { score: s, kind: 'liedje' as const }
  }
  if (sint && today <= `${year}-12-05`) {
    const l = liedje()
    if (l) return l
  }
  const carol = pieceOfTheDay(lists.carols, today, `${christmasYear(today)}-12-01`)
  if (carol) return { score: carol, kind: 'carol' }
  if (sint) {
    const l = liedje()
    if (l) return l
  }
  const piece = lists.pieces[lists.pieces.length - 1]
  return piece ? { score: piece, kind: 'piece' } : null
}

// ---- the new-batch line ---------------------------------------------------------------------------

/** How long before the intocht the line asking for a new music batch shows. */
export const MUSIC_ASK_DAYS = 30
export const MUSIC_ASK_LINE = 'Time to ask for a new batch of Sinterklaas and Christmas music!'

/**
 * "Time to ask for a new batch of Sinterklaas and Christmas music!": in the month before the
 * intocht of a year without its own batch (it plays last year's until then). Null otherwise.
 */
export function musicAskLine(today: string, batches: readonly MusicBatch[] = MUSIC_BATCHES): { year: number; line: string } | null {
  const year = yearOf(today)
  if (batches.some((b) => b.year === year)) return null
  const start = intocht(year)
  if (today >= start || today < addDays(start, -MUSIC_ASK_DAYS)) return null
  return { year, line: MUSIC_ASK_LINE }
}

export interface MusicLists {
  /** this year's repertoire, oldest first */
  pieces: Score[]
  /** 🎄 December: one per opened door, in the Christmas season */
  carols: Score[]
  /** 🎁 Sinterklaas: in the Sinterklaas weeks */
  liedjes: Score[]
  /** whether the Sinterklaas and December lists show today (even while still empty) */
  sinterklaas: boolean
  december: boolean
}

/**
 * Everything the orchestra can play today, from her reading days (`christmasDays`), the number of
 * musicians in this year's orchestra and this year's liedje mornings (sinterklaasShoe.ts
 * `liedjeMornings`).
 */
export function musicLists(days: Iterable<string>, musicians: number, today: string, liedjeMornings: Iterable<string> = []): MusicLists {
  const list = [...days]
  const year = yearOf(today)
  const sinterklaas = sinterklaasSeason(today)
  return {
    pieces: learnedPieces(musicians),
    carols: decemberCarols(list, today),
    liedjes: sinterklaas ? sinterklaasLiedjes([...liedjeMornings].filter((d) => d <= today), year) : [],
    sinterklaas,
    december: christmasSeason(today) && today.slice(5, 7) !== '11',
  }
}
