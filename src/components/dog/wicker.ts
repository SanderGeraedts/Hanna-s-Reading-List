import * as THREE from 'three'

/**
 * The basket's weave as one small drawn picture (T-0286 review): coils of twisted strands with dark gaps
 * between them, over them the plaited rim, and a plain white band for everything on the basket that is not
 * woven, so it all stays one draw. It repeats round the basket; a smooth wall under it is enough, which is
 * lighter than weaving with corners and looks thicker, on a phone too.
 */

/** Coils from the floor to the rim, and strands in one turn of a coil and of the rim. */
export const WEAVE = { coils: 7, strands: 36, plaits: 27 } as const
/** strands of a coil in the picture (and three of the rim): it is laid round the basket nine times */
const ACROSS = 4
const RIM_ACROSS = 3
export const WEAVE_TURNS = WEAVE.strands / ACROSS
/** where each part lies in the picture's height, and the middle of the plain band */
export const WEAVE_BANDS = { coils: [0, 0.72], rim: [0.74, 0.9], plain: 0.96 } as const

type Rgb = [number, number, number]
const LIGHT: Rgb[] = [[226, 187, 124], [215, 171, 105]]
const DARK: Rgb = [158, 113, 56]
const RIM_LIGHT: Rgb = [233, 199, 140]
const RIM_DARK: Rgb = [184, 136, 80]

/** The picture's colour and how high the weave stands (0 to 1) at `u` round and `v` up, both 0 to 1; `gap`: how much light is left between two coils (less on a phone, where they are small). */
export function weaveAt(u: number, v: number, gap = 0.45): { colour: Rgb; height: number } {
  const { coils, rim } = WEAVE_BANDS
  if (v >= (rim[1] + WEAVE_BANDS.plain) / 2) return { colour: [255, 255, 255], height: 1 }
  const onRim = v >= (coils[1] + rim[0]) / 2
  const at = onRim ? Math.min(1, Math.max(0, (v - rim[0]) / (rim[1] - rim[0]))) : Math.min(0.9999, v / coils[1]) * WEAVE.coils
  const coil = onRim ? 0 : Math.floor(at)
  // b: from the coil's lower edge (-1) to its upper edge (1)
  const b = (onRim ? at : at - coil) * 2 - 1
  const turn = u * 2 * Math.PI * (onRim ? RIM_ACROSS : ACROSS)
  // the strands run aslant over the coil, each coil's half a strand off the next one's
  const wave = 0.5 + 0.5 * Math.sin(turn + (onRim ? 0 : coil * 0.66) + b * 1.9)
  const round = Math.sqrt(Math.max(0, 1 - b * b))
  const height = (onRim ? 0.75 + 0.25 * round : round) * (0.42 + 0.58 * wave)
  const [light, dark] = onRim ? [RIM_LIGHT, RIM_DARK] : [LIGHT[coil % 2], DARK]
  const mix = wave ** 0.7
  // dark in the gap between two coils, lighter where a strand faces up
  const shade = (onRim ? 1 : gap + (1 - gap) * Math.min(1, round * 1.5)) * (0.95 + 0.09 * b)
  return { colour: light.map((l, i) => Math.min(255, (dark[i] + (l - dark[i]) * mix) * shade)) as Rgb, height }
}

function texture(w: number, h: number, at: (x: number, y: number) => readonly number[]): THREE.DataTexture {
  const data = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set([...at(x, y).map(Math.round), 255], (y * w + x) * 4)
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat)
  t.wrapS = THREE.RepeatWrapping
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

export interface WeavePictures {
  map: THREE.DataTexture
  normalMap: THREE.DataTexture | null
}
const drawn: { low?: WeavePictures; high?: WeavePictures } = {}

/** The weave's colours, and on a computer the way its strands stand out (a phone's is painted in the colours alone); drawn once. */
export function weaveTextures(low: boolean): WeavePictures {
  return (drawn[low ? 'low' : 'high'] ??= drawWeave(low))
}

function drawWeave(low: boolean): WeavePictures {
  const [w, h] = low ? [128, 256] : [256, 512]
  const map = texture(w, h, (x, y) => weaveAt((x + 0.5) / w, (y + 0.5) / h, low ? 0.25 : 0.45).colour)
  map.colorSpace = THREE.SRGBColorSpace
  if (low) return { map, normalMap: null }
  const height = (x: number, y: number) => weaveAt((((x + w) % w) + 0.5) / w, (Math.min(h - 1, Math.max(0, y)) + 0.5) / h).height
  const normalMap = texture(w, h, (x, y) => {
    const n = [(height(x - 1, y) - height(x + 1, y)) * 7, (height(x, y - 1) - height(x, y + 1)) * 7, 1]
    const l = Math.hypot(...n)
    return n.map((v) => (v / l + 1) * 127.5)
  })
  return { map, normalMap }
}
