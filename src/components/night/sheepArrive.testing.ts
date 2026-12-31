import { vi } from 'vitest'
import { fetchPicture } from '#/lib/night/scenePictures'
import { NIGHT_POSES, SHEEP_KINDS, nightSheep } from '../sheep/sheepStillPaths'

/** For tests: every sheep's picture has come, and only those. A test browser loads no pictures by itself. */
export function sheepArrive() {
  vi.stubGlobal(
    'Image',
    class {
      onload?: () => void
      set src(_: string) {
        this.onload?.()
      }
    },
  )
  for (const kind of SHEEP_KINDS) for (const pose of NIGHT_POSES) fetchPicture(nightSheep(kind, pose), () => {})()
  vi.unstubAllGlobals()
}
