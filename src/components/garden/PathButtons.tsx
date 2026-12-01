import { useEffect, useMemo, useState } from 'react'
import type { GardenPath, PathStone } from '#/lib/garden/path'
import { isGold } from '#/lib/garden/path'
import type { PathFit } from '#/lib/garden/pathView'
import { pathPoint } from '#/lib/garden/pathView'
import { GOLD_BUTTON_PX, stoneButtons } from '#/lib/garden/pathButtons'
import type { StoneButton } from '#/lib/garden/pathButtons'
import { goldLabel } from '#/lib/garden/words'
import type { Place } from './gardenView'

/**
 * The gold stones' buttons over either drawing (T-0135 Design §6). Only gold stones are buttons;
 * plain stones, lanterns and benches are part of the picture. Pressing one opens the Calendar page
 * on its day, where she sees what she finished and read (Hanna, 29 November 2026, instead of a
 * card); a button shared by close stones opens the earliest of their days. The buttons are one
 * group, "Path", with one tab stop: the arrow keys step to the previous or next gold stone, Home
 * and End to the first and last, Enter or Space opens the day.
 */

export interface PathButtonsProps {
  path: GardenPath
  fit: PathFit
  /** where a point on the ground lands, as percentages of the stage */
  point: (p: { x: number; z: number }) => Place
  /** the plant buttons' places, as percentages of the stage, and their width in pixels */
  plants: readonly Place[]
  plantPx: number
  /** the stage, in pixels */
  stage: { width: number; height: number }
  /** opens the Calendar page on a day: the earliest day of the button's stones */
  onOpen: (day: string) => void
}

export const buttonKey = (b: { stones: readonly PathStone[] }) => b.stones[0].day

export function useStoneButtons({ path, fit, point, plants, plantPx, stage }: Omit<PathButtonsProps, 'onOpen'>) {
  return useMemo(() => {
    const px = (p: Place) => ({ x: (p.left / 100) * stage.width, y: (p.top / 100) * stage.height })
    return stoneButtons(path.stones.filter(isGold), (s) => px(point(pathPoint(fit, s.place))), {
      width: stage.width,
      height: stage.height,
      plants: plants.map(px),
      plantPx,
    })
  }, [path, fit, point, plants, plantPx, stage.width, stage.height])
}

export function PathButtons(props: PathButtonsProps) {
  const { stage, onOpen } = props
  const buttons = useStoneButtons(props)
  const [current, setCurrent] = useState<string | null>(null)
  // the tab stop: the last stone she was on, else the latest
  const stop = buttons.some((b) => buttonKey(b) === current) ? current : buttons.length ? buttonKey(buttons[buttons.length - 1]) : null
  useEffect(() => {
    if (current && !buttons.some((b) => buttonKey(b) === current)) setCurrent(null)
  }, [buttons, current])
  if (!buttons.length) return null

  const at = (b: StoneButton): Place => ({ left: (b.x / stage.width) * 100, top: (b.y / stage.height) * 100 })
  const focus = (key: string) => document.querySelector<HTMLButtonElement>(`[data-stone-button="${key}"]`)?.focus()
  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    let to = -1
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') to = Math.max(0, i - 1)
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') to = Math.min(buttons.length - 1, i + 1)
    else if (e.key === 'Home') to = 0
    else if (e.key === 'End') to = buttons.length - 1
    if (to < 0) return
    e.preventDefault()
    const next = buttonKey(buttons[to])
    setCurrent(next)
    focus(next)
  }

  return (
    <div className="garden-path-buttons" role="group" aria-label="Path">
      {buttons.map((b, i) => {
        const key = buttonKey(b)
        const place = at(b)
        return (
          <button
            key={key}
            type="button"
            className="garden-stone-button"
            data-stone-button={key}
            style={{ left: `${place.left}%`, top: `${place.top}%`, width: GOLD_BUTTON_PX, height: GOLD_BUTTON_PX }}
            tabIndex={key === stop ? 0 : -1}
            aria-label={goldLabel(b.stones)}
            onFocus={() => setCurrent(key)}
            onKeyDown={(e) => onKeyDown(e, i)}
            onClick={() => onOpen(key)}
          />
        )
      })}
    </div>
  )
}
