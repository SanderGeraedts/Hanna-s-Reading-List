import type { Season } from '../garden/seasons'

/**
 * The real constellations of her star sky (Hanna, 3 December 2026, TODO LIST parts 12–15).
 *
 * Each star is a real star: its right ascension in hours and declination in degrees (J2000,
 * rounded to about a hundredth: plenty for a drawing) and its brightness (magnitude: smaller is
 * brighter). The lines are the usual stick figures; a few constellations are kept to their
 * well-known core (Ursa Major is its seven bright stars, the Plough; Hercules is the Keystone
 * with his arm and head). The stars are listed in the order they light, one per sleep-read night,
 * so each figure grows along its own lines.
 *
 * Seasons are the evening skies over the Netherlands (52° north) in the meteorological seasons the
 * garden uses: winter December–February, spring March–May, summer June–August, autumn
 * September–November. The southern ones never rise (or barely rise) above the Dutch horizon; they
 * unlock once every season's sky has been finished (part 15).
 *
 * The myths are short retellings in the app's own words.
 */

export type SkyRegion = Season | 'southern'

export interface SkyStar {
  name: string
  /** right ascension, hours (0–24) */
  ra: number
  /** declination, degrees */
  dec: number
  /** apparent magnitude */
  mag: number
}

export interface Constellation {
  id: string
  name: string
  /** the evening sky she belongs to, or the southern sky */
  region: SkyRegion
  /** in the order they light */
  stars: SkyStar[]
  /** pairs of indexes into `stars` */
  lines: Array<[number, number]>
  /** the story, two or three sentences */
  myth: string
}

const s = (name: string, ra: number, dec: number, mag: number): SkyStar => ({ name, ra, dec, mag })

export const CONSTELLATIONS: readonly Constellation[] = [
  // ---- winter -------------------------------------------------------------------------------
  {
    id: 'canis-minor',
    name: 'Canis Minor',
    region: 'winter',
    stars: [s('Procyon', 7.655, 5.22, 0.4), s('Gomeisa', 7.453, 8.29, 2.9)],
    lines: [[0, 1]],
    myth: "The Little Dog trots along at the hunter Orion's heels, a step ahead of the big dog. Its bright star Procyon means 'before the dog', because it rises just before Sirius.",
  },
  {
    id: 'auriga',
    name: 'Auriga',
    region: 'winter',
    stars: [s('Capella', 5.278, 46.0, 0.1), s('Menkalinan', 5.992, 44.95, 1.9), s('Mahasim', 5.995, 37.21, 2.6), s('Elnath', 5.438, 28.61, 1.7), s('Hassaleh', 4.95, 33.17, 2.7)],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
    ],
    myth: 'The Charioteer is often told as Erichthonius, a king of Athens who was said to have made the first four-horse chariot. He carries a little goat on his shoulder: bright Capella, whose name means the little she-goat.',
  },
  {
    id: 'canis-major',
    name: 'Canis Major',
    region: 'winter',
    stars: [s('Sirius', 6.752, -16.72, -1.5), s('Mirzam', 6.378, -17.96, 2.0), s('Wezen', 7.14, -26.39, 1.8), s('Aludra', 7.402, -29.3, 2.4), s('Adhara', 6.977, -28.97, 1.5), s('Furud', 6.339, -30.06, 3.0)],
    lines: [
      [1, 0],
      [0, 2],
      [2, 3],
      [2, 4],
      [4, 5],
    ],
    myth: 'The Great Dog follows Orion across the winter sky. In its jaw shines Sirius, the brightest star of the whole night sky. The ancient Egyptians watched for Sirius at dawn, because it told them the Nile would soon flood.',
  },
  {
    id: 'gemini',
    name: 'Gemini',
    region: 'winter',
    stars: [
      s('Castor', 7.577, 31.89, 1.6),
      s('Pollux', 7.755, 28.03, 1.1),
      s('Mebsuta', 6.732, 25.13, 3.0),
      s('Wasat', 7.335, 21.98, 3.5),
      s('Tejat', 6.383, 22.51, 2.9),
      s('Mekbuda', 7.069, 20.57, 3.9),
      s('Propus', 6.248, 22.51, 3.3),
      s('Alhena', 6.629, 16.4, 1.9),
    ],
    lines: [
      [0, 1],
      [0, 2],
      [2, 4],
      [4, 6],
      [1, 3],
      [3, 5],
      [5, 7],
    ],
    myth: 'The twins Castor and Pollux could not bear to be apart. When Castor died, Pollux, who could never die, asked to share his life with his brother. So Zeus set them side by side in the sky, where they still stand together.',
  },
  {
    id: 'taurus',
    name: 'Taurus',
    region: 'winter',
    stars: [
      s('Aldebaran', 4.599, 16.51, 0.9),
      s('Chamukuy', 4.478, 15.87, 3.4),
      s('Prima Hyadum', 4.33, 15.63, 3.6),
      s('Secunda Hyadum', 4.382, 17.54, 3.8),
      s('Ain', 4.477, 19.18, 3.5),
      s('Elnath', 5.438, 28.61, 1.7),
      s('Tianguan', 5.627, 21.14, 3.0),
      s('Alcyone', 3.791, 24.11, 2.9),
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [0, 6],
    ],
    myth: "Taurus is the bull whose shape Zeus took to carry Princess Europa over the sea to Crete. Its red eye is Aldebaran, and on its shoulder ride the Pleiades, the Seven Sisters, with Alcyone the brightest. On winter evenings the bull lowers its horns at Orion.",
  },
  {
    id: 'orion',
    name: 'Orion',
    region: 'winter',
    stars: [
      s('Betelgeuse', 5.919, 7.41, 0.5),
      s('Bellatrix', 5.419, 6.35, 1.6),
      s('Meissa', 5.586, 9.93, 3.4),
      s('Alnitak', 5.679, -1.94, 1.8),
      s('Alnilam', 5.604, -1.2, 1.7),
      s('Mintaka', 5.533, -0.3, 2.2),
      s('Saiph', 5.796, -9.67, 2.1),
      s('Rigel', 5.242, -8.2, 0.1),
    ],
    lines: [
      [2, 0],
      [2, 1],
      [0, 3],
      [1, 5],
      [3, 4],
      [4, 5],
      [3, 6],
      [5, 7],
    ],
    myth: 'Orion was a giant hunter who boasted he could catch any animal on Earth. A scorpion was sent to stop him, and now the two stand on opposite sides of the sky: when the Scorpion rises, Orion sets. His belt of three stars in a row is the easiest thing to find in the winter sky.',
  },

  // ---- spring -------------------------------------------------------------------------------
  {
    id: 'canes-venatici',
    name: 'Canes Venatici',
    region: 'spring',
    stars: [s('Cor Caroli', 12.934, 38.32, 2.9), s('Chara', 12.563, 41.36, 4.3)],
    lines: [[0, 1]],
    myth: "The Hunting Dogs are two little dogs on the herdsman Boötes' leash, chasing the Great Bear around the pole. Their brightest star is called Cor Caroli, 'Charles's heart', after King Charles I of England.",
  },
  {
    id: 'cancer',
    name: 'Cancer',
    region: 'spring',
    stars: [s('Asellus Australis', 8.745, 18.15, 3.9), s('Asellus Borealis', 8.722, 21.47, 4.7), s('Tarf', 8.275, 9.19, 3.5), s('Acubens', 8.975, 11.86, 4.2), s('Iota Cancri', 8.778, 28.76, 4.0)],
    lines: [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 4],
    ],
    myth: "Cancer is the crab the goddess Hera sent to nip at Hercules' feet while he fought the many-headed Hydra. Hercules stepped on it, but Hera thanked the little crab with a place among the stars. In its middle lies the Beehive, a faint cloud of stars.",
  },
  {
    id: 'corona-borealis',
    name: 'Corona Borealis',
    region: 'spring',
    stars: [
      s('Alphecca', 15.578, 26.71, 2.2),
      s('Nusakan', 15.464, 29.11, 3.7),
      s('Theta Coronae', 15.549, 31.36, 4.1),
      s('Gamma Coronae', 15.712, 26.3, 3.8),
      s('Delta Coronae', 15.827, 26.07, 4.6),
      s('Epsilon Coronae', 15.96, 26.88, 4.1),
      s('Iota Coronae', 16.024, 29.85, 4.9),
    ],
    lines: [
      [2, 1],
      [1, 0],
      [0, 3],
      [3, 4],
      [4, 5],
      [5, 6],
    ],
    myth: 'The Northern Crown is the wedding crown of Ariadne, who helped Theseus out of the Minotaur\'s maze. When she married the god Dionysus he threw her crown into the sky, and its jewels became this little half circle of stars.',
  },
  {
    id: 'ursa-minor',
    name: 'Ursa Minor',
    region: 'spring',
    stars: [
      s('Polaris', 2.53, 89.26, 2.0),
      s('Yildun', 17.537, 86.59, 4.4),
      s('Epsilon Ursae Minoris', 16.766, 82.04, 4.2),
      s('Zeta Ursae Minoris', 15.734, 77.79, 4.3),
      s('Kochab', 14.845, 74.16, 2.1),
      s('Pherkad', 15.346, 71.83, 3.0),
      s('Eta Ursae Minoris', 16.292, 75.76, 5.0),
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 3],
    ],
    myth: 'The Little Bear carries the North Star, Polaris, at the tip of its tail. Some say it is Arcas, the son of Callisto, set beside his mother in the sky. Because Polaris hardly moves, sailors have used it for centuries to find north.',
  },
  {
    id: 'ursa-major',
    name: 'Ursa Major',
    region: 'spring',
    stars: [
      s('Dubhe', 11.062, 61.75, 1.8),
      s('Merak', 11.031, 56.38, 2.4),
      s('Phecda', 11.897, 53.69, 2.4),
      s('Megrez', 12.257, 57.03, 3.3),
      s('Alioth', 12.9, 55.96, 1.8),
      s('Mizar', 13.399, 54.93, 2.2),
      s('Alkaid', 13.792, 49.31, 1.9),
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [3, 4],
      [4, 5],
      [5, 6],
    ],
    myth: "Callisto was a nymph whom jealous Hera turned into a bear. Zeus swung her up into the sky by her tail, which is why the Great Bear's tail is so long. Its seven brightest stars make the Plough, also called the Big Dipper.",
  },
  {
    id: 'bootes',
    name: 'Boötes',
    region: 'spring',
    stars: [
      s('Arcturus', 14.261, 19.18, -0.05),
      s('Izar', 14.75, 27.07, 2.4),
      s('Delta Boötis', 15.258, 33.31, 3.5),
      s('Nekkar', 15.032, 40.39, 3.5),
      s('Seginus', 14.535, 38.31, 3.0),
      s('Rho Boötis', 14.531, 30.37, 3.6),
      s('Muphrid', 13.911, 18.4, 2.7),
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 0],
      [0, 6],
    ],
    myth: "Boötes is the herdsman who drives the Great Bear around the North Star, with his hunting dogs beside him. His kite shape hangs from orange Arcturus, one of the brightest stars of spring. Follow the curve of the Plough's handle and you 'arc to Arcturus'.",
  },
  {
    id: 'virgo',
    name: 'Virgo',
    region: 'spring',
    stars: [
      s('Spica', 13.42, -11.16, 1.0),
      s('Porrima', 12.694, -1.45, 2.7),
      s('Zaniah', 12.332, -0.67, 3.9),
      s('Zavijava', 11.845, 1.76, 3.6),
      s('Minelauva', 12.927, 3.4, 3.4),
      s('Vindemiatrix', 13.036, 10.96, 2.8),
      s('Heze', 13.578, -0.6, 3.4),
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [1, 4],
      [4, 5],
      [4, 6],
      [6, 0],
    ],
    myth: 'Virgo is often told as Persephone, daughter of Demeter, goddess of the harvest. While Persephone stays in the underworld Demeter grieves and nothing grows; when she comes back, spring returns. In her hand she holds an ear of wheat, the bright star Spica.',
  },
  {
    id: 'leo',
    name: 'Leo',
    region: 'spring',
    stars: [
      s('Regulus', 10.14, 11.97, 1.4),
      s('Eta Leonis', 10.122, 16.76, 3.5),
      s('Algieba', 10.333, 19.84, 2.0),
      s('Adhafera', 10.278, 23.42, 3.4),
      s('Rasalas', 9.879, 26.01, 3.9),
      s('Ras Elased', 9.764, 23.77, 3.0),
      s('Zosma', 11.235, 20.52, 2.6),
      s('Denebola', 11.818, 14.57, 2.1),
      s('Chertan', 11.237, 15.43, 3.3),
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [2, 6],
      [6, 7],
      [7, 8],
      [8, 0],
    ],
    myth: 'Leo is the Nemean lion, whose skin no weapon could cut, beaten by Hercules as the first of his twelve labours. Its head and mane make a backwards question mark called the Sickle, with bright Regulus at the bottom.',
  },

  // ---- summer -------------------------------------------------------------------------------
  {
    id: 'sagitta',
    name: 'Sagitta',
    region: 'summer',
    stars: [s('Gamma Sagittae', 19.979, 19.49, 3.5), s('Delta Sagittae', 19.79, 18.53, 3.8), s('Sham', 19.668, 18.01, 4.4), s('Beta Sagittae', 19.684, 17.48, 4.4)],
    lines: [
      [0, 1],
      [1, 2],
      [1, 3],
    ],
    myth: 'The Arrow is one of the smallest constellations in the sky. Some say Hercules shot it at the eagle that tormented Prometheus; others say it is the arrow of Cupid. It flies between the Eagle and the Swan in the summer Milky Way.',
  },
  {
    id: 'delphinus',
    name: 'Delphinus',
    region: 'summer',
    stars: [s('Rotanev', 20.626, 14.6, 3.6), s('Sualocin', 20.661, 15.91, 3.8), s('Gamma Delphini', 20.778, 16.12, 4.3), s('Delta Delphini', 20.725, 15.07, 4.4), s('Aldulfin', 20.554, 11.3, 4.0)],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [0, 4],
    ],
    myth: 'The Dolphin found the sea nymph Amphitrite when she hid from the sea god Poseidon, and talked her into marrying him. To thank it, Poseidon put the dolphin among the stars, leaping beside the Milky Way.',
  },
  {
    id: 'lyra',
    name: 'Lyra',
    region: 'summer',
    stars: [
      s('Vega', 18.616, 38.78, 0.0),
      s('Epsilon Lyrae', 18.739, 39.67, 4.7),
      s('Zeta Lyrae', 18.746, 37.61, 4.4),
      s('Sheliak', 18.835, 33.36, 3.5),
      s('Sulafat', 18.982, 32.69, 3.3),
      s('Delta Lyrae', 18.908, 36.9, 4.3),
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 0],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 2],
    ],
    myth: 'Lyra is the harp of Orpheus, whose music could charm animals, trees and even stones. When he died, the Muses set his harp in the sky. Its star Vega is one corner of the Summer Triangle.',
  },
  {
    id: 'cygnus',
    name: 'Cygnus',
    region: 'summer',
    stars: [
      s('Deneb', 20.691, 45.28, 1.3),
      s('Sadr', 20.37, 40.26, 2.2),
      s('Eta Cygni', 19.938, 35.08, 3.9),
      s('Albireo', 19.512, 27.96, 3.1),
      s('Fawaris', 19.75, 45.13, 2.9),
      s('Aljanah', 20.77, 33.97, 2.5),
      s('Zeta Cygni', 21.216, 30.23, 3.2),
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [4, 1],
      [1, 5],
      [5, 6],
    ],
    myth: "The Swan flies down the Milky Way with its wings spread wide. One story says it is Cycnus, who dived into a river again and again looking for his lost friend, until the gods turned him into a swan. Its shape is also called the Northern Cross, with Deneb at the top.",
  },
  {
    id: 'aquila',
    name: 'Aquila',
    region: 'summer',
    stars: [
      s('Altair', 19.846, 8.87, 0.8),
      s('Tarazed', 19.771, 10.61, 2.7),
      s('Alshain', 19.922, 6.41, 3.7),
      s('Delta Aquilae', 19.425, 3.11, 3.4),
      s('Okab', 19.09, 13.86, 3.0),
      s('Lambda Aquilae', 19.104, -4.88, 3.4),
      s('Theta Aquilae', 20.188, -0.82, 3.2),
    ],
    lines: [
      [1, 0],
      [0, 2],
      [0, 3],
      [3, 4],
      [3, 5],
      [2, 6],
    ],
    myth: 'Aquila is the eagle that carried the thunderbolts of Zeus, and that flew the shepherd boy Ganymede up to Mount Olympus. Bright Altair, with a smaller star on each side, is the southern corner of the Summer Triangle.',
  },
  {
    id: 'hercules',
    name: 'Hercules',
    region: 'summer',
    stars: [
      s('Zeta Herculis', 16.688, 31.6, 2.8),
      s('Eta Herculis', 16.715, 38.92, 3.5),
      s('Pi Herculis', 17.251, 36.81, 3.2),
      s('Epsilon Herculis', 17.005, 30.93, 3.9),
      s('Kornephoros', 16.504, 21.49, 2.8),
      s('Sarin', 17.251, 24.84, 3.1),
      s('Rasalgethi', 17.244, 14.39, 3.1),
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [0, 4],
      [3, 5],
      [5, 6],
    ],
    myth: 'Hercules was the strongest of the Greek heroes, famous for his twelve labours. In the sky he kneels upside down, one foot on the head of the dragon Draco. Four stars in his middle make the Keystone, the handiest shape to find him by.',
  },

  // ---- autumn -------------------------------------------------------------------------------
  {
    id: 'triangulum',
    name: 'Triangulum',
    region: 'autumn',
    stars: [s('Mothallah', 1.885, 29.58, 3.4), s('Beta Trianguli', 2.159, 34.99, 3.0), s('Gamma Trianguli', 2.289, 33.85, 4.0)],
    lines: [
      [0, 1],
      [1, 2],
      [2, 0],
    ],
    myth: 'The Triangle is a little group of three stars between Andromeda and Aries. The ancient Greeks thought it looked like their letter delta, or like the island of Sicily.',
  },
  {
    id: 'aries',
    name: 'Aries',
    region: 'autumn',
    stars: [s('Hamal', 2.12, 23.46, 2.0), s('Sheratan', 1.911, 20.81, 2.6), s('Mesarthim', 1.892, 19.29, 3.9), s('Bharani', 2.833, 27.26, 3.6)],
    lines: [
      [2, 1],
      [1, 0],
      [0, 3],
    ],
    myth: 'Aries is the ram with the golden fleece that flew two children, Phrixus and Helle, to safety. Its fleece was later hung in a sacred grove, where Jason and the Argonauts came to find it. Its brightest star Hamal means the head of the ram.',
  },
  {
    id: 'andromeda',
    name: 'Andromeda',
    region: 'autumn',
    stars: [s('Alpheratz', 0.14, 29.09, 2.1), s('Delta Andromedae', 0.656, 30.86, 3.3), s('Mirach', 1.162, 35.62, 2.1), s('Almach', 2.065, 42.33, 2.1), s('Mu Andromedae', 0.946, 38.5, 3.9)],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
    ],
    myth: 'Princess Andromeda was chained to a rock by the sea as an offering to a sea monster, because her mother Cassiopeia had boasted about their beauty. The hero Perseus flew by and saved her. Near her stars lies the Andromeda Galaxy, the farthest thing you can see with your own eyes.',
  },
  {
    id: 'cassiopeia',
    name: 'Cassiopeia',
    region: 'autumn',
    stars: [s('Caph', 0.153, 59.15, 2.3), s('Schedar', 0.675, 56.54, 2.2), s('Navi', 0.945, 60.72, 2.5), s('Ruchbah', 1.43, 60.24, 2.7), s('Segin', 1.907, 63.67, 3.4)],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
    myth: 'Queen Cassiopeia boasted that she was more beautiful than the sea nymphs. As punishment she sits on her throne in the sky, circling the North Star, sometimes upside down. Her five bright stars make a W, easy to find all year from the Netherlands.',
  },
  {
    id: 'cepheus',
    name: 'Cepheus',
    region: 'autumn',
    stars: [s('Alderamin', 21.31, 62.59, 2.5), s('Alfirk', 21.478, 70.56, 3.2), s('Errai', 23.656, 77.63, 3.2), s('Iota Cephei', 22.828, 66.2, 3.5), s('Zeta Cephei', 22.181, 58.2, 3.4)],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 1],
      [3, 4],
      [4, 0],
    ],
    myth: 'Cepheus was the king of Ethiopia, husband of Cassiopeia and father of Andromeda. He sits near his queen beside the North Star. His stars look like a simple house with a pointed roof, the way a child would draw one.',
  },
  {
    id: 'pegasus',
    name: 'Pegasus',
    region: 'autumn',
    stars: [
      s('Markab', 23.079, 15.21, 2.5),
      s('Scheat', 23.063, 28.08, 2.4),
      s('Alpheratz', 0.14, 29.09, 2.1),
      s('Algenib', 0.221, 15.18, 2.8),
      s('Homam', 22.691, 10.83, 3.4),
      s('Biham', 22.17, 6.2, 3.5),
      s('Enif', 21.736, 9.88, 2.4),
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [0, 4],
      [4, 5],
      [5, 6],
    ],
    myth: 'Pegasus is the winged horse that sprang from the Gorgon Medusa when Perseus beat her, and the hero Bellerophon rode him into battle. Four of his stars make the Great Square of Pegasus, the landmark of the autumn sky.',
  },
  {
    id: 'perseus',
    name: 'Perseus',
    region: 'autumn',
    stars: [
      s('Mirfak', 3.405, 49.86, 1.8),
      s('Gamma Persei', 3.08, 53.51, 2.9),
      s('Miram', 2.845, 55.9, 3.8),
      s('Delta Persei', 3.715, 47.79, 3.0),
      s('Epsilon Persei', 3.964, 40.01, 2.9),
      s('Menkib', 3.902, 31.88, 2.9),
      s('Algol', 3.136, 40.96, 2.1),
    ],
    lines: [
      [2, 1],
      [1, 0],
      [0, 3],
      [3, 4],
      [4, 5],
      [0, 6],
    ],
    myth: "Perseus was the hero who beat Medusa, whose look turned people to stone, and then saved Andromeda. In the sky he holds Medusa's head, marked by the star Algol, which dims and brightens every few days. Every August the Perseid shooting stars seem to fly out of him.",
  },

  // ---- the southern sky (part 15): unlocked once every season's sky is finished ----------------
  {
    id: 'triangulum-australe',
    name: 'Triangulum Australe',
    region: 'southern',
    stars: [s('Atria', 16.811, -69.03, 1.9), s('Beta Trianguli Australis', 15.919, -63.43, 2.8), s('Gamma Trianguli Australis', 15.315, -68.68, 2.9)],
    lines: [
      [0, 1],
      [1, 2],
      [2, 0],
    ],
    myth: 'The Southern Triangle was first mapped by Dutch sailors, Pieter Keyser and Frederick de Houtman, on their voyage to the East Indies around 1600. Its three bright stars make a neat triangle beside the southern Milky Way.',
  },
  {
    id: 'crux',
    name: 'Crux',
    region: 'southern',
    stars: [s('Acrux', 12.443, -63.1, 0.8), s('Gacrux', 12.519, -57.11, 1.6), s('Mimosa', 12.795, -59.69, 1.3), s('Imai', 12.252, -58.75, 2.8), s('Ginan', 12.356, -60.4, 3.6)],
    lines: [
      [0, 1],
      [2, 3],
    ],
    myth: 'The Southern Cross is the smallest of all 88 constellations, and one of the most famous. Sailors in the south used it to find their way, the way northern sailors used the North Star. It shines on the flags of Australia, New Zealand and Brazil.',
  },
  {
    id: 'centaurus',
    name: 'Centaurus',
    region: 'southern',
    stars: [
      s('Rigil Kentaurus', 14.66, -60.83, -0.3),
      s('Hadar', 14.064, -60.37, 0.6),
      s('Epsilon Centauri', 13.665, -53.47, 2.3),
      s('Gamma Centauri', 12.692, -48.96, 2.2),
      s('Delta Centauri', 12.139, -50.72, 2.6),
      s('Zeta Centauri', 13.926, -47.29, 2.5),
      s('Eta Centauri', 14.592, -42.16, 2.3),
      s('Menkent', 14.111, -36.37, 2.1),
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [2, 5],
      [5, 6],
      [6, 7],
    ],
    myth: 'Centaurus is a centaur, half human and half horse, often told as wise Chiron, who taught heroes like Achilles and Hercules. Its brightest star, Alpha Centauri, is the nearest star to our Sun, just over four light years away.',
  },
  {
    id: 'scorpius',
    name: 'Scorpius',
    region: 'southern',
    stars: [
      s('Antares', 16.49, -26.43, 1.0),
      s('Dschubba', 16.006, -22.62, 2.3),
      s('Acrab', 16.091, -19.81, 2.6),
      s('Fang', 15.981, -26.11, 2.9),
      s('Paikauhale', 16.598, -28.22, 2.8),
      s('Larawag', 16.836, -34.29, 2.3),
      s('Xamidimura', 16.865, -38.05, 3.0),
      s('Zeta Scorpii', 16.91, -42.36, 3.6),
      s('Eta Scorpii', 17.203, -43.24, 3.3),
      s('Sargas', 17.622, -43.0, 1.9),
      s('Iota Scorpii', 17.793, -40.13, 3.0),
      s('Girtab', 17.708, -39.03, 2.4),
      s('Shaula', 17.56, -37.1, 1.6),
    ],
    lines: [
      [2, 1],
      [1, 3],
      [1, 0],
      [0, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 8],
      [8, 9],
      [9, 10],
      [10, 11],
      [11, 12],
    ],
    myth: "Scorpius is the scorpion that stung the hunter Orion, so the gods set the two on opposite sides of the sky. Its red heart is Antares, the 'rival of Mars'. From the Netherlands its curling tail never clears the horizon, but further south it arcs high overhead.",
  },
]

/** Every sky's constellations, easiest (fewest stars) first, then by name. */
export function constellationsOf(region: SkyRegion): Constellation[] {
  return CONSTELLATIONS.filter((c) => c.region === region).sort((a, b) => a.stars.length - b.stars.length || a.name.localeCompare(b.name))
}

export const constellationById = (id: string) => CONSTELLATIONS.find((c) => c.id === id)
