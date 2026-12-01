import { useMemo, useSyncExternalStore } from 'react'
import type { CelebrationSettings } from '#/lib/celebrations'
import { readCelebrations, subscribeCelebrations } from '#/lib/celebrationSettings'
import type { StoredCelebrations } from '#/lib/celebrationSettings'
import { useBirthday } from './NewBlocks'

const EMPTY: StoredCelebrations = { off: [] }

/** On the dev server only: a birthday preview (`?preview=birthday`) lends a birthday for today. */
function previewDay(name: '__hrlPreviewBirthday' | '__hrlPreviewDogBirthday'): string | undefined {
  if (!import.meta.env.DEV) return undefined
  const v = (globalThis as Record<string, unknown>)[name]
  return typeof v === 'string' ? v : undefined
}

/** This device's celebration settings (switches and her dog's birthday), kept only on this device. */
export function useStoredCelebrations(): StoredCelebrations {
  return useSyncExternalStore(subscribeCelebrations, readCelebrations, () => EMPTY)
}

/** What the celebration days depend on: her birthday, her dog's, and the switches in 🎨. */
export function useCelebrationSettings(): CelebrationSettings {
  const birthday = useBirthday()
  const stored = useStoredCelebrations()
  return useMemo(
    () => ({
      birthday: previewDay('__hrlPreviewBirthday') ?? birthday,
      dogBirthday: previewDay('__hrlPreviewDogBirthday') ?? stored.dog,
      off: stored.off,
    }),
    [birthday, stored],
  )
}
