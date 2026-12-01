import { createContext } from 'react'

/**
 * Is the darts look on now? Decided once by `dartsLookOn` (D-0119) where the
 * app's state lives, and read here by the places that show darts sayings.
 */
export const DartsLookOn = createContext(false)
