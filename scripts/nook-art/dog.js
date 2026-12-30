// Her dog, from her own model: asleep by the chair (a piece she earns) and lying on the bed (T-0278 §5, §7).
import { buildDog } from '../../src/components/dog/dogModel.ts'
import { T, into, part, ink, tube } from './kit.js'

/** `colours` red, green and blue show the page where her coat, feathering and nose are. */
export const dog = (pose, size, colours, more = {}) => {
  const rig = buildDog('high', colours && { colours })
  rig.apply({ pose, t: 0, mouth: 'closed', ...more })
  rig.root.scale.multiplyScalar(size)
  rig.root.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = o.receiveShadow = true
    o.frustumCulled = false
  })
  if (pose === 'sleep') shut(rig.root, colours === MAP)
  return rig.root
}
/** Closed eyes are two soft arcs: from this low, the model's own narrowed ones look cross. */
function shut(root, map) {
  const eyes = []
  root.traverse((o) => { if (/^eye[LR]$/.test(o.name)) eyes.push(o) })
  for (const eye of eyes) {
    const s = eye.position.x > 0 ? 1 : -1
    const at = eye.position
    into(eye.parent, () => tube([[-1, 0.35], [-0.55, -0.35], [0.1, -0.5], [0.7, -0.2], [1, 0.4]].map(([x, y]) => [at.x + x * 0.0165, at.y + y * 0.0165, at.z + 0.0125 - s * x * 0.006]), 0.0031, map ? new T.MeshBasicMaterial({ color: '#000' }) : ink('#3a2a24'), { seg: 24 }))
    eye.scale.setScalar(0.001)
  }
}
export const MAP = { coat: '#ff0000', feather: '#00ff00', nose: '#0000ff' }
export const asleep = (L, _lit, map) => part(L.floor[0] + (L.tall ? 0.07 : 0), L.floor[1], L.floor[2], (g) => g.add(dog('sleep', 0.98, map && MAP, { lookPitch: 0.3, headTilt: -0.2 })), { r: [0, L.tall ? 0.3 : -0.1, 0] })
/** On the blanket at the foot, her head to the left. */
export const onBlanket = (_L, lit, map) =>
  part(0.27, 0.545, -0.5, (g) => {
    const it = dog('lie', 0.88, map && MAP)
    // by lamplight she would be whiter than the pillow beside her
    if (lit && !map) it.traverse((o) => { if (o.isMesh) o.material.color?.multiplyScalar(0.86) })
    g.add(it)
  }, { r: [0, 0.1, 0] })
/** These two have a map of her colours beside the picture. */
export const COATED = ['sleeping-dog', 'her-dog']
