import type { Dog } from './store'

/**
 * Who keeps her company (D-0121 §6): the one place that answers it. The chosen one does the
 * finishing party's cheer, the welcome-back greeting and carries the bookshop order note; left
 * out (`m` not set) is the shelf pet, so nothing changes until she chooses. The dog can only be
 * chosen once she has met her (a name is saved).
 */
export type Companion = 'dog' | 'pet'

export const companionOf = (dog: Dog | undefined): Companion => (dog?.m === 1 && !!dog.n ? 'dog' : 'pet')

/** Her dog with the companion set: `m: 1` for the dog, left out for the shelf pet. */
export function withCompanion(dog: Dog, who: Companion): Dog {
  const out: Dog = { ...dog }
  if (who === 'dog' && dog.n) out.m = 1
  else delete out.m
  return out
}
