import { useCallback, useEffect, useMemo, useState } from 'react'
import { cleanBattles, mergeBattles } from '#/lib/battles'
import type { Battles } from '#/lib/battles'
import { useGamesRoom } from './useGamesRoom'

/**
 * Bookish Battles' saved state (T-0228). Always kept on this device too (one localStorage key per
 * account, or for the signed-out shelf); once the server keeps the `games` field it also lives there
 * under `bb` with the room's games, so a fight left halfway is the same on every device. The newest
 * copy wins as a whole (its `at`). Never in the extras entry (D-0136).
 */

const keyOf = (accountId: string | null) => `hannas-reading-list:battles:${accountId ?? 'here'}`

export function readDevice(accountId: string | null): Battles | undefined {
  try {
    const text = globalThis.localStorage?.getItem(keyOf(accountId))
    return text ? cleanBattles(JSON.parse(text)) : undefined
  } catch {
    return undefined
  }
}

function writeDevice(accountId: string | null, b: Battles) {
  try {
    globalThis.localStorage?.setItem(keyOf(accountId), JSON.stringify(b))
  } catch {
    /* storage blocked: this visit still plays */
  }
}

export function useBattles(accountId: string | null): [Battles | undefined, (next: Battles) => void] {
  const room = useGamesRoom(accountId)
  const [device, setDevice] = useState<Battles | undefined>(() => readDevice(accountId))
  useEffect(() => setDevice(readDevice(accountId)), [accountId])
  const value = useMemo(() => mergeBattles(room.kept ? room.bb : undefined, device), [room.kept, room.bb, device])

  // a newer copy on this device (played before the field was there, or offline) goes up
  useEffect(() => {
    if (room.kept && device && device !== room.bb && mergeBattles(room.bb, device) === device) room.change((r) => ({ ...r, bb: device }))
  }, [room, device])

  const set = useCallback(
    (next: Battles) => {
      writeDevice(accountId, next)
      setDevice(next)
      if (room.kept) room.change((r) => ({ ...r, bb: next }))
    },
    [accountId, room],
  )
  return [value, set]
}
