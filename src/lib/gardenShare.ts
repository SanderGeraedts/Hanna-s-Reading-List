import { loadArt, artOf } from './garden/gardenImages'
import type { GardenScene } from './garden/mapThings'
import { paintGarden, scenePictures } from './garden/paintGarden'
import type { GardenWeather } from './garden/weather'
import { shareBlob } from './shareImage'

/**
 * The garden as a picture to keep or to send (D-0071 §4, T-0288 Design §10): the same painter as the
 * page, painted afresh once every picture is there, on a cream card with the title in the garden's mint
 * and one line. Used by Share on the garden page, by the garden album and by the season story.
 */

const PAPER = '#fff8ea'
const MINT = '#236246'
const INK = '#54456a'
const FONT = "'Nunito', ui-rounded, system-ui, sans-serif"

export interface GardenPictureSpec {
  scene: GardenScene
  title: string
  line: string
  night?: boolean
  weather?: GardenWeather
  /** px wide; the shared one by default */
  width?: number
}

/** The card's measures for a garden of this shape, all in px of the whole picture. */
export function cardOf(shape: { W: number; H: number }, width = shape.W > shape.H ? 1600 : 1080) {
  const k = width / (shape.W > shape.H ? 1600 : 1080)
  const pad = 40 * k
  const head = 158 * k
  const foot = 74 * k
  const w = width - pad * 2
  const h = (w * shape.H) / shape.W
  return { width, height: Math.round(head + h + foot), k, x: pad, y: head, w, h, foot }
}

/** Paints the card; null where the device can't draw. Waits for every picture of the garden first. */
export async function gardenPicture({ scene, title, line, night, weather, width }: GardenPictureSpec): Promise<Blob | null> {
  const card = cardOf(scene.shape, width)
  const canvas = document.createElement('canvas')
  canvas.width = card.width
  canvas.height = card.height
  const g = canvas.getContext('2d')
  const scale = card.w / scene.shape.W
  const painting = document.createElement('canvas')
  painting.width = Math.round(card.w)
  painting.height = Math.round(card.h)
  const p = painting.getContext('2d')
  if (!g || !p) return null
  const { first, later } = scenePictures(scene)
  await loadArt([...first, ...later])
  paintGarden(p, scene, artOf, { scale, night, weather })

  const { k } = card
  g.fillStyle = PAPER
  g.fillRect(0, 0, card.width, card.height)
  g.textBaseline = 'alphabetic'
  g.fillStyle = MINT
  g.font = `800 ${58 * k}px ${FONT}`
  g.fillText(title, card.x, 84 * k)
  g.fillStyle = INK
  g.font = `600 ${32 * k}px ${FONT}`
  g.fillText(line, card.x, 130 * k, card.w)
  // the painting with soft corners
  const r = 22 * k
  const { x, y, w, h } = card
  g.save()
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
  g.clip()
  g.drawImage(painting, x, y, w, h)
  g.restore()
  g.fillStyle = INK
  g.font = `600 ${26 * k}px ${FONT}`
  g.fillText('Hanna’s Reading List', card.x, card.height - 26 * k)
  // a painting as PNG weighs four times as much and looks the same
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9))
}

/** Paints the picture and shares it, or downloads it where sharing files isn't possible. */
export async function shareGarden(spec: GardenPictureSpec): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const blob = await gardenPicture(spec)
  if (!blob) throw new Error('Could not draw the picture')
  return shareBlob(blob, spec.title, spec.line)
}
