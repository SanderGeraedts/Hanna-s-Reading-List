/** Set once this device has opened a room that takes turns with the seasons (T-0287): the note never comes again. */
export const TURNS_TOLD_KEY = 'hannas-reading-list:room-turns-told'

/** Is this the first opening of that room here? With storage blocked it can't be remembered, so no. */
export function turnsUntold(): boolean {
  try {
    return localStorage.getItem(TURNS_TOLD_KEY) === null
  } catch {
    return false
  }
}
