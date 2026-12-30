// Every piece by the name of its file: the room's own things, her 60, and her dog.
import { asleep, onBlanket } from './dog.js'
import { OWN } from './own.js'
import { SOFT } from './soft.js'
import { STANDING } from './standing.js'
import { WALLS } from './walls.js'

export const PIECES = { ...OWN, ...STANDING, ...SOFT, ...WALLS, 'sleeping-dog': asleep, 'her-dog': onBlanket }
