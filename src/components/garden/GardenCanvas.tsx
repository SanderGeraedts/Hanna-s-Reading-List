import { useEffect, useRef, useState } from 'react'
import type { GardenScene } from '#/lib/garden/mapThings'
import type { Mover } from '#/lib/garden/gardenMoves'
import { EVENING, groundPicture, paintAlone, paintGarden, pictureOf, scenePictures } from '#/lib/garden/paintGarden'
import type { PaintOptions } from '#/lib/garden/paintGarden'
import { artOf, isWaiting, loadArt } from '#/lib/garden/gardenImages'
import type { GardenWeather } from '#/lib/garden/weather'
import type { Season } from '#/lib/garden/seasons'

/**
 * The garden's painting (T-0288 Design §7 and §9, D-0154): one canvas, painted when its pictures are
 * there and again only when something changed. Until then the ground lies there by itself, on the
 * season's colour, and by day it stays the ground under the painting; the evening's light is laid over
 * both, so then the painting has its own. It is a picture: the buttons and the words are in `GardenStage`.
 */

/** the season's colour, there at once */
export const LAWN: Record<Season, string> = { spring: '#a9d06c', summer: '#8fc05a', autumn: '#b5bb5f', winter: '#f3f7fd' }
/** paint what has come after this long */
const PATIENCE = 2000
/** what comes this soon after the rest is worth waiting for: one painting instead of two */
const LITTLE = 250
/** never a bigger canvas than this, however sharp the screen */
const MOST_PX = 6_000_000

export interface GardenCanvasProps {
  scene: GardenScene | null
  season: Season
  night?: boolean
  weather?: GardenWeather
  /** px of the stage the canvas shows; the whole garden by default */
  size?: { w: number; h: number }
  view?: PaintOptions['view']
  ground?: PaintOptions['ground']
  /** what sways and grazes, each on a small canvas over the painting */
  movers?: readonly Mover[]
}
const STILL: readonly Mover[] = []

export function GardenCanvas({ scene, season, night, weather, size, view, ground, movers = STILL }: GardenCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const small = useRef<HTMLDivElement>(null)
  const [there, setThere] = useState(false)
  const w = size?.w ?? scene?.shape.W ?? 0
  const h = size?.h ?? scene?.shape.H ?? 0
  const [vx, vy] = [view?.x ?? 0, view?.y ?? 0]
  const floor = ground?.src ?? (scene ? groundPicture(scene)?.src : undefined)
  // px of the canvas per px of the stage, in steps, so dragging a window edge doesn't paint all the time
  const [scale, setScale] = useState(0)
  useEffect(() => {
    const el = canvas.current
    if (!el || !w) return
    const measure = () => {
      const want = ((el.clientWidth || w) / w) * Math.min(2, window.devicePixelRatio || 1)
      setScale(Math.min(Math.sqrt(MOST_PX / (w * h)), Math.ceil(want * 8) / 8))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [w, h])

  useEffect(() => {
    const el = canvas.current
    // a browser that can't paint keeps the ground alone, and fetches nothing for it
    if (!el || !scene || !scale || !el.getContext('2d')) return
    let gone = false
    const { first, later } = scenePictures(scene)
    if (ground) first[0] = ground.src
    for (const t of movers.flatMap((m) => m.poses.flat())) {
      const src = !scene.things.includes(t) && pictureOf(t)?.src
      if (src) first.push(src)
    }
    const leave = new Set(movers.flatMap((m) => m.leave))
    const paint = () => {
      if (gone) return
      el.width = Math.round(w * scale)
      el.height = Math.round(h * scale)
      const g = el.getContext('2d')
      if (g) {
        const t = performance.now()
        paintGarden(g, scene, artOf, { scale, night, weather, view: { x: vx, y: vy }, ground, under: !night, waiting: isWaiting, leave })
        movers.forEach((m, i) => {
          const [w, h] = [m.box.x1 - m.box.x0, m.box.y1 - m.box.y0]
          small.current?.children[i]?.querySelectorAll('canvas').forEach((c, pose) => {
            c.width = Math.round(w * scale)
            c.height = Math.round(h * scale)
            const q = c.getContext('2d')
            if (q) paintAlone(q, scene, m.poses[pose], artOf, { scale, night, weather, view: { x: m.box.x0, y: m.box.y0 }, waiting: isWaiting })
          })
        })
        performance.measure?.('garden-paint', { start: t })
      }
      setThere(true)
    }
    void (async () => {
      // what is on the screen first; the plants further down are painted in when they come
      const soon = await loadArt(first, PATIENCE)
      if (gone) return
      const all = await loadArt(later, soon ? LITTLE : 0)
      paint()
      if (soon && all) return
      await loadArt([...first, ...later])
      paint()
    })()
    return () => {
      gone = true
    }
  }, [scene, scale, w, h, vx, vy, night, weather, ground, movers])

  return (
    <>
    <div
      className="garden-ground"
      style={{
        backgroundColor: night ? EVENING[season === 'winter' ? 'winter' : 'other'] : LAWN[season],
        // the ground by itself, at once; the painting comes over it
        backgroundImage: floor ? `url("${floor}")` : undefined,
        backgroundBlendMode: night ? 'multiply' : undefined,
      }}
    >
      <canvas ref={canvas} className={there ? 'garden-canvas-map there' : 'garden-canvas-map'} aria-hidden="true" />
    </div>
    {movers.length > 0 && (
      <div ref={small} className="garden-movers" aria-hidden="true" hidden={!there}>
        {movers.map((m) => (
          <span
            key={m.key}
            className={`garden-mover ${m.kind}`}
            style={
              {
                left: `${(m.box.x0 / w) * 100}%`,
                top: `${(m.box.y0 / h) * 100}%`,
                width: `${((m.box.x1 - m.box.x0) / w) * 100}%`,
                height: `${((m.box.y1 - m.box.y0) / h) * 100}%`,
                transformOrigin: `${m.foot.x * 100}% ${m.foot.y * 100}%`,
                '--nth': m.nth,
              } as React.CSSProperties
            }
          >
            {m.poses.map((_, i) => (
              <canvas key={i} />
            ))}
          </span>
        ))}
      </div>
    )}
    </>
  )
}
