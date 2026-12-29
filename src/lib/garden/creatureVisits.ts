import { mixedHash } from '../creatures/hash'
import { bestBuddies, traitOf } from '../creatures/personality'
import type { PetLike } from '../creatures/personality'
import type { DogDoing } from './gardenDay'
import type { KindnessId } from './kindness'
import type { Season } from './seasons'

/**
 * Her creatures explore the garden (Hanna, grilled 29 November 2026, built 3 December): one or
 * two a day wander out into this year's garden. They sniff the flowers, splash at the pond (only
 * when there is one and it isn't frozen), sit under the reading tree, and sometimes play with her
 * dog when she is out there too (chase her round the lawn, roll in the grass with her, trot after
 * her along the stepping stones). On a day she did a small kindness one of them helps: waters the
 * plants with her, carries a leaf off the swept path or scatters seed for the birds.
 *
 * Worked out from the day, her pets (their personalities and best buddies) and what she did
 * today; nothing is saved, so every device shows the same visitors. Only today's own year
 * garden; never in a closer look at one bed or in an earlier year.
 */

export type VisitDoing = 'sniff' | 'splash' | 'tree' | 'dog-chase' | 'dog-roll' | 'dog-walk' | 'water' | 'leaf' | 'seed'
export const VISIT_DOINGS: readonly VisitDoing[] = ['sniff', 'splash', 'tree', 'dog-chase', 'dog-roll', 'dog-walk', 'water', 'leaf', 'seed']

export interface Visit {
  petId: string
  /** its name in the app, for the line under the garden */
  name: string
  doing: VisitDoing
}

export interface VisitInput {
  pets: readonly PetLike[]
  day: string
  season: Season
  night: boolean
  /** the year's pond, or null when it has none yet */
  pond: { frozen: boolean } | null
  /** what her dog does today (null: she is not in the garden) */
  dog: DogDoing | null
  /** her stepping-stone walk (the dog walks it on a computer), for trotting after her */
  walking?: boolean
  /** the small kindnesses she did today */
  kindness: ReadonlySet<KindnessId>
}

const unit = (key: string) => (mixedHash(key) % 100_003) / 100_003

/** How much each personality likes each thing to do, on top of an even 2 each. */
const LIKES: Record<string, Partial<Record<'sniff' | 'splash' | 'tree', number>>> = {
  curious: { sniff: 3 },
  sleepy: { tree: 3 },
  playful: { splash: 2 },
  brave: { splash: 2 },
  shy: { tree: 2 },
  gentle: { sniff: 1, tree: 1 },
  cheeky: { splash: 1, sniff: 1 },
}

/** How keen each personality is to play with her dog (the share of days she is game). */
const DOG_KEEN: Record<string, number> = { playful: 0.8, cheeky: 0.7, brave: 0.7, shy: 0.3 }
const DOG_KEEN_DEFAULT = 0.5

/** What a pet does on its own today: sniff, splash or sit under the tree, as its personality likes. */
export function ownDoing(pet: Pick<PetLike, 'id'>, o: Pick<VisitInput, 'day' | 'night' | 'pond'>): 'sniff' | 'splash' | 'tree' {
  // after dark they curl up under the reading tree
  if (o.night) return 'tree'
  const likes = LIKES[traitOf(pet).id] ?? {}
  const options: Array<['sniff' | 'splash' | 'tree', number]> = [
    ['sniff', 2 + (likes.sniff ?? 0)],
    ['tree', 2 + (likes.tree ?? 0)],
  ]
  if (o.pond && !o.pond.frozen) options.push(['splash', 2 + (likes.splash ?? 0)])
  const total = options.reduce((n, [, w]) => n + w, 0)
  let r = unit(`garden-visit-doing:${o.day}:${pet.id}`) * total
  for (const [d, w] of options) {
    if (r < w) return d
    r -= w
  }
  return 'tree'
}

/** The kindness a creature helps with today (watering first, then the swept path, then seed). */
const HELP: Array<[KindnessId, VisitDoing]> = [
  ['water', 'water'],
  ['sweep', 'leaf'],
  ['seed', 'seed'],
]

/** Today's one or two visitors and what each does; none without pets. */
export function gardenVisits(o: VisitInput): Visit[] {
  if (!o.pets.length) return []
  const sorted = [...o.pets].sort((a, b) => a.id.localeCompare(b.id))
  const key = `garden-visit:${o.day}`
  const first = sorted[mixedHash(`${key}|first`) % sorted.length]
  const buddyId = bestBuddies(o.pets, o.day).get(first.id)
  const buddy = buddyId ? sorted.find((p) => p.id === buddyId) : undefined
  // best buddies come out together; otherwise two on about half the days
  let second: PetLike | undefined
  if (buddy) second = buddy
  else if (sorted.length > 1 && unit(`${key}|two`) < 0.5) {
    const others = sorted.filter((p) => p.id !== first.id)
    second = others[mixedHash(`${key}|second`) % others.length]
  }
  const pets = second ? [first, second] : [first]
  const out: Visit[] = pets.map((p) => ({ petId: p.id, name: p.name, doing: ownDoing(p, o) }))
  // buddies do the same thing, side by side
  if (buddy && second) out[1].doing = out[0].doing
  // a game with her dog, when she is out and up for one: the first visitor, if it is keen
  const dogGame: VisitDoing | null =
    o.night || !o.dog ? null : o.dog === 'butterflies' ? 'dog-chase' : o.dog === 'roll' ? 'dog-roll' : o.dog === 'walk' && o.walking ? 'dog-walk' : null
  if (dogGame && unit(`${key}|dog`) < (DOG_KEEN[traitOf(first).id] ?? DOG_KEEN_DEFAULT)) out[0].doing = dogGame
  // a kindness today: a gentle one helps if there is one, else the second visitor, else the first
  const help = o.night ? undefined : HELP.find(([k]) => o.kindness.has(k))
  if (help) {
    const gentle = out.findIndex((v) => traitOf({ id: v.petId }).id === 'gentle' && !v.doing.startsWith('dog-'))
    const who = gentle >= 0 ? gentle : out.length > 1 ? 1 : 0
    out[who].doing = help[1]
  }
  return out
}

/** The one that is out there (D-0156): who helps with a kindness today, else the first. */
export const theVisit = (visits: readonly Visit[]): Visit[] => {
  const helps = visits.find((v) => HELP.some(([, doing]) => doing === v.doing))
  return visits.length ? [helps ?? visits[0]] : []
}

const PHRASE: Record<VisitDoing, string> = {
  sniff: 'sniffing the flowers',
  splash: 'splashing at the pond',
  tree: 'sitting under the reading tree',
  'dog-chase': 'chasing your dog round the lawn',
  'dog-roll': 'rolling in the grass with your dog',
  'dog-walk': 'trotting after your dog along the stepping stones',
  water: 'helping you water the plants',
  leaf: 'carrying a leaf off the swept path',
  seed: 'helping scatter seed for the birds',
}

/** What one visitor is up to, for the line: "splashing at the pond". */
export function visitPhrase(doing: VisitDoing, season: Season, night: boolean): string {
  if (doing === 'tree' && night) return 'asleep under the reading tree'
  if (doing === 'sniff' && season === 'winter') return 'sniffing round the winter beds'
  return PHRASE[doing]
}

/** The visitors' one line under the garden ("" without visitors): "Pip is splashing at the pond." */
export function visitLine(visits: readonly Visit[], season: Season, night: boolean): string {
  if (!visits.length) return ''
  if (visits.length === 2 && visits[0].doing === visits[1].doing) return `${visits[0].name} and ${visits[1].name} are ${visitPhrase(visits[0].doing, season, night)} together.`
  return visits.map((v) => `${v.name} is ${visitPhrase(v.doing, season, night)}.`).join(' ')
}

/**
 * Dev only (`?garden=…`, kept with the garden's other previews until `?garden=off`): `pet-splash`,
 * `pet-sniff`, `pet-tree`, `pet-water`, `pet-leaf`, `pet-seed`, `pet-chase`, `pet-roll` and
 * `pet-walk` give the first visitor that to do (combine a dog game with what her dog does, as
 * `?garden=butterflies,pet-chase`, `?garden=roll,pet-roll`, `?garden=walk,pet-walk`), `pets-2`
 * brings a second visitor, `pets-off` sends them home.
 */
export function visitPreviewOf(q: string | null, base: Visit[], pets: readonly PetLike[]): Visit[] {
  if (!q || !pets.length) return base
  let out = base.map((v) => ({ ...v }))
  const sorted = [...pets].sort((a, b) => a.id.localeCompare(b.id))
  const ensure = (n: number) => {
    for (const p of sorted) {
      if (out.length >= n) break
      if (!out.some((v) => v.petId === p.id)) out.push({ petId: p.id, name: p.name, doing: 'tree' })
    }
  }
  for (const part of q.split(',').map((s) => s.trim())) {
    if (part === 'pets-off') out = []
    else if (part === 'pets-2') ensure(2)
    else if (part.startsWith('pet-')) {
      const want = part.slice(4)
      const doing = (['chase', 'roll', 'walk'].includes(want) ? `dog-${want}` : want) as VisitDoing
      if (!VISIT_DOINGS.includes(doing)) continue
      ensure(1)
      out[0].doing = doing
    }
  }
  return out
}
