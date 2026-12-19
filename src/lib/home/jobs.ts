/**
 * 🐨 Home's built-in jobs (T-0247, Hanna's jobs grill, 19 Dec 2026). Never typed in the app: a
 * later job is added here, through a chat, AT THE END of its list (positions are saved, so a
 * job's place never changes). Imports nothing, so the store and extras.ts can use it.
 *
 * Positions: room jobs 0–61, "Charge the bike battery" 62 (the oboe rule), laundry 63–65.
 */
export type Size = 'S' | 'M' | 'B'

export interface Job {
  room: string
  text: string
  size: Size
  /** her rhythm in days: how often it should come up (the nudge) */
  every: number
  /** decluttering */
  declutter?: true
  /** mowing: only April to October */
  summer?: true
}

const TWICE = 3.5
const WEEK = 7
const MONTH = 30

const j = (room: string, size: Size, every: number, text: string, extra: Partial<Job> = {}): Job => ({ room, size, every, text, ...extra })
const D = { declutter: true } as const

const storeroom = (room: string): Job[] => [
  j(room, 'M', MONTH, 'Sort one box', D),
  j(room, 'S', 2 * MONTH, 'Find 5 things to give away', D),
  j(room, 'B', 6 * MONTH, 'Clear it out completely and sweep', D),
]

/** The 62 room jobs, room by room, in the order the Jobs list shows them. Append only. */
export const ROOM_JOBS: readonly Job[] = [
  j('Kitchen', 'S', 2, 'Wipe the counters and the hob'),
  j('Kitchen', 'S', 2, 'Empty and wipe the sink'),
  j('Kitchen', 'S', TWICE, 'Take out the bins'),
  j('Kitchen', 'M', WEEK, 'Mop the floor'),
  j('Kitchen', 'M', 2 * WEEK, 'Clean the microwave'),
  j('Kitchen', 'M', 2 * WEEK, 'Wipe the fridge and toss old food'),
  j('Kitchen', 'B', 2 * MONTH, 'Clean the oven'),
  j('Kitchen', 'S', MONTH, 'Sort one kitchen drawer', D),
  j('Living room', 'S', 2, 'Tidy up and plump the cushions'),
  j('Living room', 'M', WEEK, 'Hoover'),
  j('Living room', 'S', WEEK, 'Dust the surfaces and the TV'),
  j('Living room', 'B', 2 * MONTH, 'Wash the windows'),
  j('Living room', 'S', MONTH, 'Find 5 things to give away', D),
  j('Hallway downstairs', 'S', TWICE, 'Tidy the shoes and coats'),
  j('Hallway downstairs', 'S', WEEK, 'Shake out the doormat'),
  j('Hallway downstairs', 'M', WEEK, 'Hoover and mop'),
  j('Hallway downstairs', 'S', 3 * MONTH, 'Coat rack: put away what is out of season', D),
  j('Toilet', 'S', TWICE, 'Clean the bowl'),
  j('Toilet', 'S', WEEK, 'Clean the sink and mirror'),
  j('Toilet', 'S', WEEK, 'Refill the paper and soap'),
  j('Toilet', 'M', WEEK, 'Mop the floor'),
  j('Hallway upstairs', 'M', WEEK, 'Hoover the stairs and landing'),
  j('Hallway upstairs', 'S', 2 * WEEK, 'Dust the banister and windowsills'),
  j('Bedroom', 'S', 2, 'Make the bed and tidy the clothes chair'),
  j('Bedroom', 'M', WEEK, 'Change the sheets'),
  j('Bedroom', 'M', WEEK, 'Hoover'),
  j('Bedroom', 'S', 2 * WEEK, 'Dust'),
  j('Bedroom', 'B', 3 * MONTH, 'Turn the mattress and wash the pillows'),
  j('Bedroom', 'M', MONTH, 'Sort one wardrobe drawer or shelf', D),
  j('Bathroom', 'S', TWICE, 'Clean the sink, taps and mirror'),
  j('Bathroom', 'M', WEEK, 'Clean the shower and bath'),
  j('Bathroom', 'S', WEEK, 'Put out fresh towels'),
  j('Bathroom', 'M', WEEK, 'Mop the floor'),
  j('Bathroom', 'M', MONTH, 'Descale the shower head and taps'),
  j('Bathroom', 'S', MONTH, 'Toss empty and expired bottles', D),
  j('Extra room', 'S', WEEK, 'Air it out and tidy up'),
  j('Extra room', 'M', 2 * WEEK, 'Hoover and dust'),
  j('Extra room', 'M', MONTH, 'Sort one box or shelf', D),
  j('Hallway attic', 'M', 2 * WEEK, 'Hoover and dust'),
  j('Hallway attic', 'S', 2 * MONTH, 'Find 5 things to give away', D),
  j("Hanna's room", 'S', TWICE, 'Tidy the reading corner, books back'),
  j("Hanna's room", 'S', WEEK, 'Dust the instruments and music stand'),
  j("Hanna's room", 'M', WEEK, 'Hoover'),
  j("Hanna's room", 'S', 2 * WEEK, 'Dust the bookcase'),
  j("Hanna's room", 'S', MONTH, 'Sort the sheet music and notes', D),
  j("Hanna's room", 'S', 2 * MONTH, 'Find 5 books or things to give away', D),
  j('Pantry', 'S', WEEK, 'Tidy the shelves and write the shopping list'),
  j('Pantry', 'S', MONTH, 'Check the dates and toss what has expired', D),
  j('Pantry', 'M', 2 * MONTH, 'Wipe the shelves'),
  j('Garden', 'M', WEEK, 'Pull the weeds'),
  j('Garden', 'B', 2 * WEEK, 'Mow the lawn', { summer: true }),
  j('Garden', 'M', 2 * WEEK, 'Sweep the terrace'),
  j('Car', 'S', WEEK, 'Clear out the rubbish'),
  j('Car', 'M', MONTH, 'Hoover the inside'),
  j('Car', 'B', 2 * MONTH, 'Wash the car'),
  j('Car', 'S', MONTH, 'Check the tyre pressure and washer fluid'),
  ...storeroom('Storeroom right'),
  ...storeroom('Storeroom left'),
]

/** "Charge the bike battery": only from the oboe question, never picked or switched off. */
export const BIKE = 62
export const BIKE_JOB: Job = j('Oboe', 'S', WEEK, 'Charge the bike battery')
/** The laundry routine, on top of the day's number. */
export const SORT = 63
export const WASH = 64
export const FOLD = 65
export const LAUNDRY_JOBS: readonly Job[] = [
  j('Laundry', 'S', TWICE, 'Sort the laundry'),
  j('Laundry', 'M', TWICE, 'Wash and put it in the dryer'),
  j('Laundry', 'M', WEEK, 'Fold and put away the wash'),
]
/** Every saved position: 62 room jobs, the bike battery and the three laundry jobs. */
export const POSITIONS = 66

export function jobAt(p: number): Job | undefined {
  if (p >= 0 && p < ROOM_JOBS.length) return ROOM_JOBS[p]
  if (p === BIKE) return BIKE_JOB
  if (p >= SORT && p <= FOLD) return LAUNDRY_JOBS[p - SORT]
  return undefined
}

export const LEAVES: Record<Size, number> = { S: 1, M: 2, B: 4 }

export const SIZE_SPOKEN: Record<Size, string> = {
  S: 'small, 5 to 15 minutes',
  M: 'medium, 15 to 45 minutes',
  B: 'big job',
}

/** Her rhythm in words, for the Jobs list. */
export function rhythmLine(job: Job): string {
  if (job.summer) return 'every 2 weeks, April to October'
  const e = job.every
  if (e === 2) return 'every 2 days'
  if (e === TWICE) return 'twice a week'
  if (e === WEEK) return 'every week'
  if (e === 2 * WEEK) return 'every 2 weeks'
  if (e === MONTH) return 'every month'
  return `every ${Math.round(e / MONTH)} months`
}

/** The rooms in list order. */
export const ROOMS: readonly string[] = [...new Set(ROOM_JOBS.map((x) => x.room))]
