import { useCallback, useEffect, useState } from 'react'
import { ENTRIES_EVENT, readEntries, writeEntries } from '#/lib/darts/entries'
import type { Entries } from '#/lib/darts/entries'

/**
 * Her "How many players?" choices on this device (`entries.ts`), kept the same in every view: a
 * change in one card is sent as an event, and every view that plays the tournaments reads it again.
 */
export function useEntries(): [Entries, (next: Entries) => void] {
  const [entries, setEntries] = useState<Entries>(() => readEntries())
  useEffect(() => {
    const again = () => setEntries(readEntries())
    window.addEventListener(ENTRIES_EVENT, again)
    window.addEventListener('storage', again)
    return () => {
      window.removeEventListener(ENTRIES_EVENT, again)
      window.removeEventListener('storage', again)
    }
  }, [])
  const save = useCallback((next: Entries) => {
    setEntries(next)
    writeEntries(next)
  }, [])
  return [entries, save]
}
