/**
 * Every number of the bookshop in one place (T-0113, D-0084 §6). Change a
 * number here and the whole shop changes with it — nothing is stored, so there
 * is never an old balance left behind to fix up. The *rules* around these
 * numbers (that reading is the only thing that stocks the shelves, that the
 * stock is the limiter and not a timer, that nothing is ever lost by not
 * opening it) are D-0084's and need a decision to change.
 *
 * How the first numbers were chosen, so they can be judged after she has lived
 * with the shop for a week:
 *
 * - A normal week for Hanna is roughly 300 minutes of reading and one or two
 *   books finished. At 6 minutes a copy that prints 50 copies, and the finishes
 *   add 20 copies each: about 80 copies a week, say 11 a day.
 * - A shop with nothing bought yet serves 6 customers a day, so a normal week
 *   of reading keeps it comfortably full and it trades right through a holiday.
 * - A shop with all eight things bought serves 18 a day at 6 coins a copy, so
 *   it eats a busy week's stock in four or five days and then trickles. That is
 *   on purpose: the shelves are the limiter, never a clock (D-0084 §2).
 * - All eight things together cost 3600 coins. At the opening rate (6 × 2 = 12
 *   coins a day) the first one is a few days away, and the last one is months
 *   of reading away — an idle game should still have something left to want.
 */

/*
 * T-0123 (D-0091) changed the opening numbers: 4 coins a copy instead of 2, the first three
 * things cheaper, and eight more things after the tea counter. The shop is worked out again
 * from her reading each time, so the new price counts from opening day.
 */

/** The day the shop opened its door. Nothing before it was ever sold, and no coin was earned. */
export const SHOP_START = '2026-11-26'

// ---- what reading puts on the shelves (D-0084 §1) -------------------------------------------

/** Minutes of reading that print one copy of the book she is reading. */
export const MINUTES_PER_COPY = 6

/** Extra copies printed the day she finishes a book (a re-read prints them again). */
export const FINISH_COPIES = 20

/**
 * Copies of each book she had already read when the shop opened. One each: her
 * back catalogue is the shop's opening stock, so the door opens on a full shop
 * instead of an empty one, without years of trade appearing out of nowhere.
 */
export const OPENING_COPIES = 1

// ---- what the shop does with them (D-0084 §2) -----------------------------------------------

/** Customers through the door on a day, with nothing bought yet. */
export const BASE_CUSTOMERS = 6

/**
 * Coins a customer leaves for one copy, with nothing bought yet. Was 2 on opening day; Hanna
 * asked for a quicker start (T-0123), so the sign is a day or two away instead of a week.
 */
export const BASE_PRICE = 4

// ---- staff picks (T-0123, D-0091) --------------------------------------------------------

/** Books she can put in the window at once. */
export const MAX_PICKS = 3

/** Extra coins for every copy of a staff pick sold while it is picked. Picks sell like any other book. */
export const PICK_BONUS = 1

/** Customer notes on the noticeboard each day. */
export const NOTES_PER_DAY = 3

/** Days counted for the book of the week. */
export const WEEK_DAYS = 7

// ---- the rescued-book bonus (T-0134, D-0102 §5) ------------------------------------------

/**
 * Extra coins for finishing a book she had left lying: one she started before her newest book
 * (not a sleep read) that then went RESCUE_GAP_DAYS days in a row without reading. Ten copies'
 * worth at BASE_PRICE. Worked out from her books like every other coin; nothing is saved.
 */
export const RESCUE_COINS = 40

/** Days in a row without reading that make a finished book a rescued one. */
export const RESCUE_GAP_DAYS = 7

// ---- customer orders (T-0136, D-0104 §1–5) -----------------------------------------------

/** The day the first customer order can come. Orders are replayed day by day from here. */
export const ORDERS_START = '2026-11-29'

/** An order is for a book she would finish within this many days at her pace, and fills fast within it. */
export const ORDER_DAYS = 7

/**
 * The tip for an order filled within ORDER_DAYS days of the day it came: fifteen copies' worth
 * at BASE_PRICE, a little more than a rescue, so filling an order is the week's treat.
 */
export const ORDER_TIP_FAST = 60

/** The tip for an order filled later: the customer still waits and still tips, just less. */
export const ORDER_TIP = 25

/**
 * A customer who finds the shelves bare leaves again; the sale is not saved up
 * for tomorrow. This is what makes a bare shop trickle rather than owe her a
 * backlog, and it is why nothing has to be collected (D-0084 §2, §3).
 */
export const UNSERVED_CUSTOMERS_LEAVE = true

// ---- the bookshop extras (Hanna's choices of 29 November, built 2 December) ---------------

/**
 * The day the extras start: regulars, her dog's visits, shop events and her favourites selling
 * faster. Days before it trade and read exactly as they always did, so nothing she has already
 * seen on the board or in the till changes.
 */
export const EXTRAS_START = '2026-12-02'

/** A finished book she rated at least this many stars gets a "Staff pick" card and sells faster. */
export const FAVOURITE_RATING = 4.5

/** How much faster a favourite sells: its copies count this many times when a day's sales are shared out. */
export const FAVOURITE_WEIGHT = 2

/** Staff pick cards in the window at once. */
export const MAX_FAVOURITES = 3

/** Customers on a shop event day, as a share of a normal day's (more people come in). */
export const EVENT_CUSTOMERS = 1.5

/** Her dog visits the shop about one day in this many. */
export const DOG_VISIT_EVERY = 3

/** Days of trade the block and the shop remember day by day, for "while you were away". */
export const RECENT_DAYS = 30

/**
 * The most days the shop will ever trade through in one go. A device whose
 * clock has run away to 2099 gets ten years of trade and no more, instead of
 * freezing the dashboard while it counts out seventy.
 */
export const MAX_TRADING_DAYS = 3650

// ---- the things coins buy (D-0084 §4) -------------------------------------------------------

export type UpgradeId =
  | 'sign'
  | 'till'
  | 'shelf'
  | 'plants'
  | 'chair'
  | 'chalkboard'
  | 'window'
  | 'cat'
  | 'lamp'
  | 'tea'
  | 'lights'
  | 'ladder'
  | 'kids'
  | 'records'
  | 'seat'
  | 'fire'
  | 'dog'
  | 'bindery'

export interface Upgrade {
  readonly id: UpgradeId
  readonly name: string
  /** what it costs in coins, today; what she paid is kept with her purchase */
  readonly price: number
  /** extra customers a day */
  readonly customers: number
  /** extra coins a copy */
  readonly coins: number
  /** one line, in her words, for the shop's list */
  readonly says: string
}

/**
 * The eight things coins buy, cheapest first. Every one of them changes both
 * the numbers and the picture (D-0084 §4): there is nothing to buy here that
 * she cannot see standing in her shop afterwards.
 */
export const UPGRADES: readonly Upgrade[] = [
  // the first three got cheaper for a quicker start (T-0123): a purchase already made keeps what she paid
  { id: 'sign', name: 'A sign over the door', price: 30, customers: 2, coins: 0, says: 'People walking past can finally tell it is a bookshop.' },
  { id: 'till', name: 'A proper till', price: 60, customers: 0, coins: 1, says: 'No more counting coins into a biscuit tin.' },
  { id: 'shelf', name: 'A second shelf', price: 120, customers: 2, coins: 0, says: 'Twice as much to browse, so more people come in.' },
  // two decorations Hanna asked for (29 November), bought with coins like the rest, in fixed spots
  { id: 'plants', name: 'Plants', price: 200, customers: 1, coins: 0, says: 'Green on top of the shelves. The shop feels alive.' },
  { id: 'chair', name: 'A reading chair', price: 260, customers: 2, coins: 0, says: 'People sit down, read a chapter, and then buy the book.' },
  { id: 'chalkboard', name: 'A chalkboard sign', price: 330, customers: 1, coins: 0, says: 'A hand-written quote on the wall. People stop to read it.' },
  { id: 'window', name: 'A window display', price: 400, customers: 0, coins: 1, says: 'The good ones face the street, and nobody haggles.' },
  { id: 'cat', name: 'A shop cat', price: 600, customers: 3, coins: 0, says: 'Half the town comes in for the cat. They leave with a book.' },
  { id: 'lamp', name: 'A warm lamp', price: 850, customers: 0, coins: 1, says: 'The shop glows, and people linger instead of leaving.' },
  { id: 'tea', name: 'A tea counter', price: 1200, customers: 3, coins: 1, says: 'Tea, a book, an afternoon gone. Her favourite kind of customer.' },
  // eight more to save up for after the tea counter (T-0123, D-0091)
  { id: 'lights', name: 'Fairy lights', price: 1600, customers: 2, coins: 0, says: 'Strung along the shelves. The shop looks like a present.' },
  { id: 'ladder', name: 'A rolling ladder', price: 1900, customers: 0, coins: 1, says: 'The top shelf, finally in reach.' },
  { id: 'kids', name: "A children's corner", price: 2300, customers: 3, coins: 0, says: 'Small chairs, big picture books, parents who stay.' },
  { id: 'records', name: 'A record player', price: 2700, customers: 0, coins: 1, says: 'Something quiet and crackly in the background.' },
  { id: 'seat', name: 'A window seat', price: 3200, customers: 2, coins: 0, says: 'Cushions in the window, and a view of the street.' },
  { id: 'fire', name: 'A fireplace', price: 3700, customers: 0, coins: 1, says: 'Nobody hurries out into the cold any more.' },
  { id: 'dog', name: 'A shop dog', price: 4300, customers: 3, coins: 0, says: 'The cat has opinions. The customers adore him.' },
  { id: 'bindery', name: 'A bookbinding table', price: 5000, customers: 1, coins: 1, says: 'Old books mended, new ones bound by hand.' },
]

const BY_ID = new Map(UPGRADES.map((u) => [u.id, u]))

export const upgrade = (id: string): Upgrade | undefined => BY_ID.get(id as UpgradeId)
export const isUpgradeId = (id: unknown): id is UpgradeId => typeof id === 'string' && BY_ID.has(id as UpgradeId)

/** What all of them together would cost, for the "everything bought" line. */
export const ALL_UPGRADES_COST = UPGRADES.reduce((n, u) => n + u.price, 0)
