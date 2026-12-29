import { useState } from 'react'
import { OFFLINE_LINE } from './parts'

/** The companion row (T-0154, D-0121 §6): Dog or Shelf pet, and the link to her dog's panel. */
export interface CompanionChoice {
  /** she has met her dog (a name is saved) */
  met: boolean
  name: string
  dog: boolean
  /** false when nothing was saved: she is offline */
  onChoose: (dog: boolean) => boolean
  onOpen: (from: HTMLElement) => void
}

/** Your companion, on the ⚙️ Settings page since T-0274. */
export function CompanionSetting({ companion }: { companion: CompanionChoice }) {
  const [refused, setRefused] = useState(false)
  const choose = (dog: boolean) => setRefused(!companion.onChoose(dog))
  return (
    <>
      <div className="room-choices">
        <button
          type="button"
          className={`room-choice${companion.dog ? ' active' : ''}${companion.met ? '' : ' muted-choice'}`}
          aria-pressed={companion.dog}
          disabled={!companion.met}
          aria-describedby={companion.met ? undefined : 'companion-first'}
          onClick={() => !companion.dog && choose(true)}
        >
          Dog
        </button>
        <button type="button" className={`room-choice${companion.dog ? '' : ' active'}`} aria-pressed={!companion.dog} onClick={() => companion.dog && choose(false)}>
          Shelf pet
        </button>
      </div>
      {!companion.met && (
        <span id="companion-first" className="muted small-text">
          Meet your dog first
        </span>
      )}
      <p className="muted small-text" role="status">
        {refused && OFFLINE_LINE}
      </p>
      <button type="button" className="link-btn dog-link" onClick={(e) => companion.onOpen(e.currentTarget)}>
        {companion.met ? `${companion.name} and you ›` : 'Meet your dog ›'}
      </button>
    </>
  )
}
