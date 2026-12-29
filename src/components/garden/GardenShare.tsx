import { useState } from 'react'
import { shareGarden } from '#/lib/gardenShare'
import type { GardenPictureSpec } from '#/lib/gardenShare'

/**
 * "Share" on the Garden tab (D-0071 §4): a picture of the whole garden as she sees it now — the season
 * she is looking at, by day or in the evening — for friends. Painted afresh, so every plant is on it.
 */

export function GardenShareButton({ picture, label }: { picture: () => GardenPictureSpec | null; label: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'saved' | 'failed'>('idle')
  const share = async () => {
    const spec = picture()
    if (!spec) return
    setState('busy')
    try {
      const how = await shareGarden(spec)
      setState(how === 'downloaded' ? 'saved' : 'idle')
    } catch {
      setState('failed')
    }
  }
  return (
    <button
      type="button"
      className="btn small share-btn"
      onClick={share}
      disabled={state === 'busy'}
      aria-label={`Share a picture of your ${label}`}
      title="Share a picture with friends"
    >
      {state === 'busy' ? 'Painting…' : state === 'saved' ? 'Saved ✓' : state === 'failed' ? 'Try again' : 'Share'}
    </button>
  )
}
