/**
 * Storytel syncs by itself (Hanna, 3 December 2026): when the app opens and when she comes back to
 * it after a while, with the Storytel login remembered on this device; the sync button stays. Only
 * in the app (no server job), so it needs no Sander. At most once every 15 minutes, counted across
 * reloads on this device, so opening the app twice in a row doesn't sync twice.
 */
export const AUTO_SYNC_GAP_MS = 15 * 60 * 1000
export const AUTO_SYNC_KEY = 'hannas-reading-list:storytel-auto-sync'

/** Whether to sync now: a saved login, not busy, and 15 minutes since the last sync on this device. */
export function shouldAutoSync(o: { saved: boolean; busy: boolean; last: number | null; now: number; online: boolean }): boolean {
  if (!o.saved || o.busy || !o.online) return false
  return o.last === null || !Number.isFinite(o.last) || o.now - o.last >= AUTO_SYNC_GAP_MS || o.now < o.last
}

export function lastAutoSync(): number | null {
  try {
    const v = Number(localStorage.getItem(AUTO_SYNC_KEY))
    return v > 0 ? v : null
  } catch {
    return null
  }
}

export function markAutoSync(now: number) {
  try {
    localStorage.setItem(AUTO_SYNC_KEY, String(now))
  } catch {
    // private mode: it may sync a little more often, nothing breaks
  }
}
