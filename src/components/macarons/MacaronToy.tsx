import { useCallback, useEffect } from 'react'
import type { MacaronModel } from '#/lib/macaron/paintMacaron'
import type { Macaron } from '#/lib/macarons'
import { useMedia } from '../creatures/pageHooks'
import { MacaronPlain } from './MacaronPlain'
import type { Place, Yarn } from './useMacaronYarn'
import { yarnKey } from './useMacaronYarn'

/** One macaron (T-0303): the plain one until its yarn is painted, then the yarn, fading in over it. */
export function MacaronToy({ macaron, model, place, yarn }: { macaron: Macaron; model: MacaronModel; place?: Place; yarn: Yarn }) {
  const key = yarnKey(macaron, model, place)
  const canvas = yarn.canvasOf(key)
  const isNew = yarn.isNew(key)
  const hold = useCallback(
    (el: HTMLElement | null) => {
      if (el && canvas) el.replaceChildren(canvas)
    },
    [canvas],
  )
  return (
    <span className="macaron-toy" aria-hidden="true">
      {(!canvas || isNew) && <MacaronPlain macaron={macaron} model={model} />}
      {canvas && <span ref={hold} className={isNew ? 'macaron-yarn is-new' : 'macaron-yarn'} />}
    </span>
  )
}

/** px across in the label (matches .macaron-portrait) */
const BESIDE = 120
const ON_PHONE = 144

/** The tapped macaron, large, on top of its label. Left out on a phone held sideways: there "Open book" needs the room. */
export function MacaronPortrait({ macaron, yarn, beside }: { macaron: Macaron; yarn: Yarn; beside: boolean }) {
  const low = useMedia('(max-height: 479px)')
  const { want } = yarn
  const width = beside ? BESIDE : ON_PHONE
  const key = yarnKey(macaron, 'card')
  useEffect(() => {
    if (!low) return want([{ macaron, model: 'card', width }])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, low, width, want])
  if (low) return null
  return (
    <div className={beside ? 'macaron-portrait is-beside' : 'macaron-portrait'} aria-hidden="true">
      <MacaronToy macaron={macaron} model="card" yarn={yarn} />
    </div>
  )
}
