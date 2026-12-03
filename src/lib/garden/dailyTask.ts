import type { ChoiceEvent } from '../creatures/choices'
import { mixedHash } from '../creatures/hash'
import { seasonOf } from './seasons'
import type { Season } from './seasons'
import { counterOf } from './logEvents'

/**
 * The garden's job of the day (handover TODO LIST part 2, item 10a): one tap, following the
 * season. Water a plant, feed the ducks at the pond (only with a pond that isn't frozen), pick a
 * flower (it stands in a vase in the book room that day; in winter a sprig of holly), rake the
 * leaves in autumn, clear the snow in winter. One job a day, picked from the day, so every device
 * shows the same one.
 *
 * The reward: the garden grows a little. Worked out from how many days she did the job, never
 * from a streak: the plants grow a bit fuller, and every few days a new wild flower comes up in
 * the border along the hedge. A day missed costs nothing.
 *
 * Saved as one `place` event, key `g:t`, with the day and the number of days done in all.
 */

export type TaskId = 'water' | 'feed' | 'pick' | 'rake' | 'snow'

export interface TaskSpec {
  id: TaskId
  /** the button */
  name: (season: Season) => string
  /** the button once it is done today */
  done: (season: Season) => string
  /** what the live region says */
  say: (season: Season) => string
}

const flowerWord = (s: Season) => (s === 'winter' ? 'a sprig of holly' : 'a flower')

export const TASKS: Record<TaskId, TaskSpec> = {
  water: {
    id: 'water',
    name: () => '🪴 Water the plants',
    done: () => '🪴 Plants watered',
    say: () => 'The plants have had a good drink. The garden grows a little.',
  },
  feed: {
    id: 'feed',
    name: () => '🦆 Feed the ducks at the pond',
    done: () => '🦆 Ducks fed',
    say: () => 'The ducks paddle over for it. The garden grows a little.',
  },
  pick: {
    id: 'pick',
    name: (s) => (s === 'winter' ? '🌿 Pick a sprig of holly' : '💐 Pick a flower'),
    done: (s) => (s === 'winter' ? '🌿 Holly picked' : '💐 Flower picked'),
    say: (s) => `You picked ${flowerWord(s)}. It stands in a vase in your book room today.`,
  },
  rake: {
    id: 'rake',
    name: () => '🍂 Rake the leaves',
    done: () => '🍂 Leaves raked',
    say: () => 'A neat pile of leaves. The garden grows a little.',
  },
  snow: {
    id: 'snow',
    name: () => '❄️ Clear the snow',
    done: () => '❄️ Snow cleared',
    say: () => 'The paths are clear. The garden grows a little.',
  },
}

export const TASK_KEY = 'g:t'

/** The jobs a season offers; feeding the ducks needs a pond, and a frozen pond (winter) has none. */
export function tasksFor(season: Season, pond: boolean): TaskId[] {
  const out: TaskId[] = []
  if (season !== 'winter') out.push('water')
  if (pond && season !== 'winter') out.push('feed')
  out.push('pick')
  if (season === 'autumn') out.push('rake')
  if (season === 'winter') out.push('snow')
  return out
}

/** Today's job: picked from the day, so it is the same on every device all day. */
export function taskOfDay(day: string, season: Season, pond: boolean): TaskId {
  const list = tasksFor(season, pond)
  return list[mixedHash(`garden-task:${day}`) % list.length]
}

export interface TaskState {
  task: TaskId
  /** done today already */
  done: boolean
  /** days done in all */
  days: number
}

export function taskState(log: readonly ChoiceEvent[], today: string, season: Season, pond: boolean): TaskState {
  const { n, last } = counterOf(log, TASK_KEY)
  return { task: taskOfDay(today, season, pond), done: last === today, days: n }
}

/** The event body for doing today's job, or null when it is done already. */
export function doTask(log: readonly ChoiceEvent[], today: string, task: TaskId) {
  const { n, last } = counterOf(log, TASK_KEY)
  if (last === today) return null
  return { kind: 'place', key: TASK_KEY, day: today, n: n + 1, task } as const
}

/** The flower she picked today, for the vase in the book room: 'flower', 'holly' or null. */
export function vaseToday(log: readonly ChoiceEvent[], today: string): 'flower' | 'holly' | null {
  for (const e of log) {
    if (e.kind !== 'place' || (e as { key?: unknown }).key !== TASK_KEY) continue
    const x = e as unknown as { day?: unknown; task?: unknown }
    if (x.day === today && x.task === 'pick') return seasonOf(today) === 'winter' ? 'holly' : 'flower'
  }
  return null
}

/** Every this many days of jobs, a new wild flower comes up in the border. */
export const DAYS_PER_FLOWER = 4
/** The wild flowers from the jobs, never more than this. */
export const MAX_WILD_FLOWERS = 24

/** How much fuller the plants are: 1 % a day of jobs, up to 15 %. */
export const fullness = (days: number) => 1 + Math.min(0.15, Math.max(0, days) * 0.01)

/** The wild flowers the jobs have brought up. */
export const wildFlowers = (days: number) => Math.min(MAX_WILD_FLOWERS, Math.floor(Math.max(0, days) / DAYS_PER_FLOWER))

/** The quiet line under the job. */
export function taskLine(days: number): string {
  if (days <= 0) return 'One small job a day makes the garden grow.'
  if (wildFlowers(days) >= MAX_WILD_FLOWERS) return `${days} days of garden jobs · the border is full of wild flowers.`
  const next = DAYS_PER_FLOWER - (days % DAYS_PER_FLOWER)
  return `${days} day${days === 1 ? '' : 's'} of garden jobs · a new flower in ${next} more.`
}
