import type { Book } from '../library'
import { mixedHash } from '../creatures/hash'

/**
 * The shop's regulars (Hanna's choice, 29 November): six made-up people, each with a favourite
 * genre and a little story that goes on note by note on the board. They buy and order books in
 * their genre. Worked out from the shop's own history like every other note: the story is as
 * far along as the regular's notes so far, so nothing is saved.
 */

export interface Regular {
  id: string
  name: string
  /** who they are, for the order row: "the student with exams" */
  who: string
  /** the genres they read, matched against a book's genres */
  genre: RegExp
  /** their story, one note at a time; `t` is the book's title */
  story: ReadonlyArray<(t: string) => string>
}

export const REGULARS: readonly Regular[] = [
  {
    id: 'mira',
    name: 'Mira',
    who: 'the student with exams',
    genre: /fantasy|magic|dragon|fairy/i,
    story: [
      (t) => `Exams start on Monday. ${t} is my reward for after.`,
      (t) => `Two exams down. Read a chapter of ${t} between them, don't tell my tutor.`,
      (t) => `Last exam today! ${t} is coming to celebrate with me.`,
      (t) => `I PASSED. Everything! Bought ${t} to make it official.`,
      (t) => `Started my thesis this week. ${t} keeps me sane.`,
      (t) => `Thesis handed in. Now ${t}, a blanket, and no alarm clock.`,
    ],
  },
  {
    id: 'greta',
    name: 'Oma Greta',
    who: 'the grandma who reads to her grandson',
    genre: /child|middle grade|picture|young adult|adventure|classic/i,
    story: [
      (t) => `Reading ${t} to my grandson at bedtime. He's asleep by page three, I keep going.`,
      (t) => `He asked for ${t} again. Third night in a row. I do the voices now.`,
      (t) => `He read a page of ${t} to ME tonight. I had to pretend I had something in my eye.`,
      (t) => `We built a reading tent in the living room for ${t}.`,
      (t) => `He's started reading on his own. ${t} is for me, then.`,
      (t) => `He wrote his own book! Twelve pages, one dragon. ${t} for his birthday.`,
    ],
  },
  {
    id: 'joost',
    name: 'Joost',
    who: 'the retired postman',
    genre: /mystery|thriller|crime|detective|suspense/i,
    story: [
      (t) => `Forty years delivering letters and never solved a thing. ${t} might change that.`,
      (t) => `Guessed the killer in ${t} on page 80. My wife says that's cheating.`,
      (t) => `Started a crime book club at the allotment. ${t} is our first case.`,
      (t) => `Someone stole my courgettes. Reading ${t} for tips.`,
      (t) => `Courgette thief caught: a hedgehog. Celebrating with ${t}.`,
      (t) => `The allotment club has eleven members now. ${t} for all of us.`,
    ],
  },
  {
    id: 'noor',
    name: 'Noor',
    who: 'the nurse on night shifts',
    genre: /romance|love|romantic/i,
    story: [
      (t) => `Night shifts all week. ${t} is for my breaks at 3 a.m.`,
      (t) => `A patient asked what I was reading. Now he's reading ${t} too.`,
      (t) => `Last night shift for a while. Going to sleep in, then ${t}.`,
      (t) => `Someone from the ward asked me out. Bought ${t} for courage.`,
      (t) => `Second date went well. Reading ${t} and smiling like an idiot.`,
      (t) => `We read side by side on the sofa now. ${t} is his. Mine's next.`,
    ],
  },
  {
    id: 'sami',
    name: 'Sami',
    who: 'the dad building a telescope',
    genre: /science fiction|sci-fi|space|dystopia|futur/i,
    story: [
      (t) => `Building a telescope with my daughter. ${t} is for the cloudy nights.`,
      (t) => `The telescope has a lens now. ${t} has a spaceship. We're getting there.`,
      (t) => `First clear night: we saw Saturn's rings! Celebrated with ${t}.`,
      (t) => `She wants to be an astronaut now. Reading ${t} together.`,
      (t) => `Her school asked her to give a talk about the stars. ${t} as a thank-you.`,
      (t) => `Building a second telescope, for her friend. ${t} for the long evenings.`,
    ],
  },
  {
    id: 'ilse',
    name: 'Ilse',
    who: 'the history teacher saving for Rome',
    genre: /histor|biography|memoir|war/i,
    story: [
      (t) => `Saving up for a trip to Rome. Until then: ${t}.`,
      (t) => `Told my class about ${t}. Nobody fell asleep. A first.`,
      (t) => `Booked the tickets to Rome! ${t} for the plane.`,
      (t) => `Back from Rome. Sunburnt, happy, and buying ${t}.`,
      (t) => `Now saving for Athens. ${t} to plan the route.`,
      (t) => `A student of mine wants to study history. ${t} for her.`,
    ],
  },
]

/** After their story: the regular is simply back again. */
const AGAIN: ReadonlyArray<(t: string) => string> = [
  (t) => `Back again. ${t} this time.`,
  (t) => `You know me by now: ${t}, please.`,
  (t) => `Same chair, same tea, new book: ${t}.`,
]

/** A regular note about one of her favourites: the staff pick card did its work. */
export const STAFF_PICK_LINES: ReadonlyArray<(t: string) => string> = [
  (t) => `Took the Staff pick card's advice: ${t}. You were right.`,
  (t) => `The Staff pick card said ${t}. Best tip I've had all year.`,
  (t) => `${t} — the staff pick in the window. Now I see why.`,
]

/** Her dog was in the shop: a customer says so. */
export const DOG_LINES: ReadonlyArray<(t: string) => string> = [
  (t) => `Your dog is so sweet! She walked me all the way to ${t}.`,
  (t) => `Came in to pet your dog, left with ${t}.`,
  (t) => `Your dog fell asleep on my feet while I read the first page of ${t}.`,
]

const genreText = (book: Pick<Book, 'genres'>) => (book.genres ?? []).join(' ')

/** The regulars who read a book's genre, in the cast's order. */
export const regularsFor = (book: Pick<Book, 'genres'>) => {
  const g = genreText(book)
  return g ? REGULARS.filter((r) => r.genre.test(g)) : []
}

/** What a regular says on their `n`th note (0 = the first): their story, then "back again". */
export function regularLine(regular: Regular, n: number): (t: string) => string {
  if (n < regular.story.length) return regular.story[n]
  return AGAIN[(n - regular.story.length) % AGAIN.length]
}

/**
 * Who ordered a book: the regular who reads its genre (the first one, if several do), or else a
 * regular the order's day picks. The same on every device.
 */
export function orderedBy(order: { day: string; book: Pick<Book, 'genres'> }): Regular {
  const fits = regularsFor(order.book)
  if (fits.length > 0) return fits[mixedHash(`order-by:${order.day}`) % fits.length]
  return REGULARS[mixedHash(`order-by:${order.day}`) % REGULARS.length]
}
