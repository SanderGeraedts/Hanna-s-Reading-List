import { createContext, useContext, useMemo } from 'react'
import type { Holiday } from '#/lib/holidayStore'
import { streakDaySet } from '#/lib/repair'
import { useKeptDays } from './KeptDaysContext'

/**
 * Her repaired days (skip days, 30 November 2026) as `yyyy-mm-dd`, and her holiday settings.
 * The shelf page provides both from the extras entry; without a provider there are none.
 */
const NONE: ReadonlySet<string> = new Set()

export const RepairedDaysContext = createContext<ReadonlySet<string>>(NONE)

export const useRepairedDays = () => useContext(RepairedDaysContext)

/**
 * The days that keep a streak going: her kept days and her repaired days (her books' own
 * reading days are added by whatever counts the streak). Only for streaks, never for counting
 * days, pages or rewards.
 */
export function useStreakDays(): ReadonlySet<string> {
  const kept = useKeptDays()
  const repaired = useRepairedDays()
  return useMemo(() => streakDaySet(kept, repaired), [kept, repaired])
}

export interface HolidayState {
  holiday: Holiday | undefined
  /** the holiday is on today */
  on: boolean
}

export const HolidayContext = createContext<HolidayState>({ holiday: undefined, on: false })

export const useHoliday = () => useContext(HolidayContext)
