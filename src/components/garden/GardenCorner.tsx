import { useMemo } from 'react'
import type { Garden, YearGarden } from '#/lib/garden/garden'
import { cornerOf } from '#/lib/garden/mapLayout'
import { BLOCK_VIEW, CORNERS } from '#/lib/garden/mapShape'
import type { Corner } from '#/lib/garden/mapShape'
import { gardenScene, partOf } from '#/lib/garden/mapThings'
import { gardenPicture } from '#/lib/garden/gardenPictures'
import { GardenCanvas } from './GardenCanvas'
import { useGardenMap, useSame } from './useGardenMap'

/**
 * This season's corner of the garden, for the dashboard (T-0288 Design §10): the same painter as the
 * page, a small ground of its own and only that corner's plants. Fetched when the block comes near.
 */
export default function GardenCorner({ garden, year }: { garden: Garden; year: YearGarden }) {
  const corner = CORNERS.indexOf(garden.season) as Corner
  // only this corner's places are worked out; the garden of books without a day is spread over all four
  const mine = useMemo(() => (year.year ? { ...year, plants: year.plants.filter((p) => p.since && cornerOf(p.since) === corner) } : year), [year, corner])
  const map = useGardenMap('wide', mine)
  const view = BLOCK_VIEW[corner]
  const scene = useSame(
    useMemo(
      () =>
        map && partOf(gardenScene({ map, year: year.year, season: garden.season, corner: year.corner, stones: year.path?.stones, items: garden.available, scenery: garden.scenery }), view),
      [map, year, garden.season, garden.available, garden.scenery, view],
    ),
  )
  const floor = gardenPicture('ground-block', garden.season)
  const ground = useMemo(() => (floor ? { src: floor.src, ...view } : undefined), [floor?.src, view]) // eslint-disable-line react-hooks/exhaustive-deps
  return <GardenCanvas scene={scene} season={garden.season} weather={garden.weather} size={view} view={view} ground={ground} />
}
