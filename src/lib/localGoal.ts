/**
 * The goal is kept on the account server, so every device shows the same one,
 * with a copy in this browser for a quick start and for when the server can't
 * be reached. Without an account it lives in this browser only.
 */
export const goalKey = (accountId: string | null, year: number) =>
  `hannas-reading-list:goal:${accountId ?? 'local'}:${year}`

export function readLocalGoal(key: string): number | null {
  try {
    const n = Number(localStorage.getItem(key))
    return Number.isInteger(n) && n > 0 ? n : null
  } catch {
    return null
  }
}

export function writeLocalGoal(key: string, goal: number | null) {
  try {
    if (goal) localStorage.setItem(key, String(goal))
    else localStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}
