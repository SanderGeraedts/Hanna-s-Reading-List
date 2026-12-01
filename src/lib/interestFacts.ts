/**
 * Facts about the things Hanna loves (T-0141, 28 November 2026): dogs, the clarinet and the
 * oboe, darts, and music. From `INTERESTS_FROM` on they take turns with the general facts in
 * "Fact of the day" (see `unlockedSequence` in facts.ts). Well-established facts only, short and
 * warm, and no living people by name.
 *
 * Add new ones at the end of a topic, so the facts already unlocked stay the same. When she has
 * seen every fact of a topic the card says so, until new ones are added here.
 */

export interface FactTopic {
  id: string
  /** "You’ve seen every <label> fact!" */
  label: string
  facts: readonly string[]
}

export const DOG_FACTS: string[] = [
  'A dog’s sense of smell is at least ten thousand times sharper than ours.',
  'Every dog’s nose print is unique, a bit like a fingerprint.',
  'Dogs sweat mainly through the pads of their paws, and cool down by panting.',
  'Puppies are born with their eyes and ears closed.',
  'Dogs have a third eyelid, which helps keep their eyes clean and moist.',
  'A greyhound can run at around 70 kilometres an hour.',
  'Basenjis hardly ever bark; they yodel instead.',
  'Chow Chows have blue-black tongues.',
  'Dalmatian puppies are born pure white; their spots come later.',
  'Dogs were the first animals people tamed, long before anyone farmed.',
  'A dog’s normal temperature is around 38 to 39 degrees, a little warmer than ours.',
  'Dogs hear much higher sounds than we do, which is why a dog whistle works.',
  'Newfoundlands have webbed feet and a water-resistant coat, made for swimming.',
  'Saint Bernards helped the monks of the Great St Bernard Pass find travellers lost in the snow.',
  'In 1957 Laika, a stray dog from Moscow, became the first animal to orbit the Earth.',
  'Dogs see colours, mostly blues and yellows; red and green look much alike to them.',
  'The Chihuahua is the smallest dog breed in the world.',
  'Puppies have 28 milk teeth; grown-up dogs have 42 teeth.',
  'The Norwegian Lundehund has six toes on each foot, for climbing cliffs.',
  'A Border Collie called Chaser learned the names of more than a thousand toys.',
  'A dog’s whiskers help it feel its way in the dark.',
  'A wet nose helps a dog catch scents from the air.',
  'Hachikō, an Akita in Tokyo, waited at Shibuya station for his late owner for about nine years.',
  'The poodle started out as a water dog; its name comes from the German “pudeln”, to splash.',
  'Corgis were bred to herd cattle by nipping at their heels.',
]

export const REED_FACTS: string[] = [
  'The clarinet was invented around 1700 by Johann Christoph Denner in Nuremberg.',
  'Before an orchestra plays, the oboe sounds an A and everyone tunes to it.',
  'An oboe has a double reed: two thin blades of cane that vibrate against each other.',
  'A clarinet has a single reed, held against the mouthpiece by a ligature.',
  'Clarinet and oboe reeds are made from a giant cane called Arundo donax.',
  'Most oboists make their own reeds by hand.',
  'The word oboe comes from the French “hautbois”: high wood, or loud wood.',
  'Mozart wrote his Clarinet Concerto, one of his last works, for his friend Anton Stadler.',
  'In Peter and the Wolf, the oboe plays the duck and the clarinet plays the cat.',
  'The usual clarinet is in B-flat: when it plays a written C, you hear a B-flat.',
  'The cor anglais, or English horn, is a bigger, lower oboe, and neither English nor a horn.',
  'Most clarinets are made of African blackwood, also called grenadilla.',
  'Rhapsody in Blue opens with a clarinet sliding all the way up, one of music’s most famous starts.',
  'A clarinet jumps up a twelfth when you press the register key; most woodwinds jump an octave.',
  'The clarinet’s lowest notes are called the chalumeau, after the older instrument it grew from.',
  'Bach loved the oboe d’amore, a gentle oboe pitched a little lower than the usual one.',
  'In klezmer music, the clarinet is often the lead voice that laughs and cries.',
  'In Ravel’s Boléro the tune is played first by a flute, then by a clarinet.',
  'Oboe reeds are soaked in a little water before playing, or they won’t vibrate well.',
  'In Swan Lake, the swans’ famous theme is first sung by an oboe.',
  'Schubert wrote The Shepherd on the Rock for soprano, clarinet and piano.',
  'Brahms came out of retirement to write for the clarinettist Richard Mühlfeld.',
  'A clarinet comes apart in five pieces: mouthpiece, barrel, upper joint, lower joint and bell.',
  'Early oboes of the 1600s had only two or three keys.',
  'The oboe’s inside widens like a cone; the clarinet’s stays mostly the same width, like a tube.',
]

export const DARTS_FACTS: string[] = [
  'A dartboard is numbered 1 to 20, with 20 at the top.',
  'The numbers on a dartboard are mixed so that big ones sit next to small ones, to punish a miss.',
  'The bullseye is worth 50, and the green ring around it 25.',
  'The highest score with three darts is 180: three treble 20s.',
  'In the classic game you start at 501 and must finish exactly on zero, with a double.',
  'The middle of the bullseye hangs 1.73 metres above the floor.',
  'The line players throw from is called the oche, said “ockey”, 2.37 metres from the board.',
  'Most dartboards are made of sisal fibres, which close up again when a dart comes out.',
  'Before sisal, dartboards were made of elm and soaked overnight so the wood wouldn’t crack.',
  'Finishing 501 in nine darts, the fewest possible, is called a nine-darter.',
  'The biggest finish with three darts is 170: treble 20, treble 20 and the bullseye.',
  'In darts, a score of 100 is a “ton” and 180 is a “ton-eighty”.',
  'Darts is said to have started with soldiers throwing short arrows at the end of a barrel.',
  'A dart has four parts: the point, the barrel, the shaft and the flight.',
  'Most dart barrels are made of tungsten, which is so heavy the dart can stay slim.',
  'The double and treble rings on a dartboard are only about 8 millimetres wide.',
  'Soft-tip darts have plastic points and are thrown at electronic boards that keep score.',
  'Score more than you have left in 501 and you go “bust”: that turn doesn’t count.',
  'The 20 at the top of a dartboard sits between the 5 and the 1.',
  'In Round the Clock, you hit every number from 1 to 20 in order.',
  'The darts game Cricket uses only the numbers 15 to 20 and the bull.',
  'A dartboard is about 45 centimetres across.',
  'In the game Shanghai, hitting the single, double and treble of one number in a turn wins at once.',
  'Being left on double 1 is known as being “in the madhouse”.',
  'In darts slang, a score of 26 is called “bed and breakfast”.',
]

export const MUSIC_FACTS: string[] = [
  'A piano has 88 keys: 52 white and 36 black.',
  'In German, the note B is called H, and B-flat is called B.',
  'The A that orchestras tune to usually vibrates 440 times a second.',
  '“Piano” is short for pianoforte, soft-loud, because it can play both.',
  'A violin has four strings, tuned five notes apart.',
  'Most violin bows are strung with horsehair.',
  'Do, re, mi comes from a medieval hymn, where each line started one note higher.',
  'An orchestra has four families: strings, woodwind, brass and percussion.',
  '“A cappella” means singing without instruments; it’s Italian for “in the manner of the chapel”.',
  'The goosebumps you can get from music you love have a name: frisson.',
  'A note an octave higher vibrates exactly twice as fast.',
  'Vivaldi’s Four Seasons comes with four poems, one for each season.',
  'Handel wrote Messiah in about three and a half weeks.',
  'Johann Sebastian Bach had twenty children.',
  'Haydn’s Surprise Symphony has a sudden loud chord in its quiet slow movement.',
  'The tuba is the lowest brass instrument in the orchestra.',
  'A concert harp has 47 strings and seven pedals.',
  'The saxophone is made of brass, but it counts as a woodwind because it has a reed.',
  'Stradivari made his violins in Cremona about 300 years ago, and they are still played today.',
  'The tune of Happy Birthday comes from “Good Morning to All”, by the sisters Mildred and Patty Hill.',
  'The word music comes from the Muses, the Greek goddesses of the arts.',
  'Allegro, the word for a quick tempo, is Italian for cheerful.',
  'Together, the strings inside a grand piano pull with a force of around 20 tonnes.',
  'A performance of John Cage’s Organ²/ASLSP in a German church is planned to last 639 years.',
  'In a round, like Frère Jacques, voices sing the same tune but start one after the other.',
  'The cello’s full name is violoncello.',
]

/** Her interests, in the order the general turn takes them (then a general-knowledge fact). */
export const INTEREST_TOPICS: readonly FactTopic[] = [
  { id: 'dog', label: 'dog', facts: DOG_FACTS },
  { id: 'reeds', label: 'clarinet & oboe', facts: REED_FACTS },
  { id: 'darts', label: 'darts', facts: DARTS_FACTS },
  { id: 'music', label: 'music', facts: MUSIC_FACTS },
]
