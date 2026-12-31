import { nearestTurn } from '#/lib/sceneMath'
import { useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { RefObject } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import type { Book } from '#/lib/library'
import { hasMedal, localDay, timesRead } from '#/lib/library'
import { woodShift } from '#/lib/shelfLayout'
import type { BookBody, BookDims, Slot } from '#/lib/shelfLayout'
import { METALS, caseEdgeTexture, clothTexture, coverWearSheet, fabricTexture, shade, medalFaceTexture, medalLayout, medalTier, pageTextures, paintBack, paintEdges, onPhone, paintFallbackCover, paintSpine, plainTexture, toTexture } from './textures'
import { EREADER_STRAP_Y } from './textures'
import { casesOf, cdLook, coverRoughness, hasBoards, shelfKind, wearTier } from '#/lib/bookLooks'
import { COVER_FOLD, PAPER_U, spineOut } from '#/lib/bookBuild'
import { CLOTH, coverSheet, handParts, plainLook, takeShelfPiece } from './bookGeometry'
import type { BodyLook } from './bookGeometry'
import type { WearTier } from '#/lib/bookLooks'
import { dustLevel } from '#/lib/dust'
import { isUpNext } from '#/lib/upNext'
import { bowColor, bowSize, ribbonColor } from '#/lib/ribbonLook'
import { souvenirOf } from '#/lib/souvenirs'
import type { SouvenirKind } from '#/lib/souvenirs'
import { cleanEdges } from '#/lib/edges'
import { bookCheckout } from '#/lib/darts/bookmark'
import { inspectDistance } from './inspectPlacement'
import type { InspectFrame } from './inspectPlacement'
import { COVER_MAX_PX, coverSize, facesToPaint } from '#/lib/bookFaces'
import type { BookPose } from '#/lib/pose'
import { MATCH_GLOW } from '#/lib/shelfNudges'
import { SHELF_LIGHT } from '#/lib/roomExtras'
import { stepDrop, tipOffset } from '#/lib/shelfLife'
import { useReducedMotion } from './creatures/pose'
import type { Drop } from '#/lib/shelfLife'
import type { Flight } from '#/lib/darts/rewards'
import { DartsLookContext, FlightBookmark, dartsMedalMaterial } from './darts/DartsLook'
import { PHONE_OR_TOUCH_QUERY } from '#/lib/phoneLayout'

export interface InspectTarget {
  rotY: number
  rotX: number
}

export interface BookMeshProps {
  book: Book
  /** paperclip colour, for books being read */
  clipColor?: string
  /** a sleep read: a small moon on the spine */
  sleep?: boolean
  /**
   * Detailed books (D-0158): the book in its own shape; off, as one simple block. Follows the
   * room panel, not the device.
   */
  detailed?: boolean
  /** a phone (T-0003): medals without their rim, and a lighter shelf piece */
  lite?: boolean
  dims: BookDims
  /** its shape, paper and ribbon, worked out from her whole library (D-0158); none for a CD case or an e-reader */
  body?: BookBody
  slot: Slot
  selected: boolean
  dragging: boolean
  hovered: boolean
  /** a search is on: this book matches it (glows, stands out a little) or not (dims) */
  match?: 'glow' | 'dim' | null
  /** shelf nudges (D-0106): the warm glow of a book being read (0: none); a search wins over it */
  nudgeGlow?: number
  /** shelf nudges (D-0106): an unread book of a series she is reading, drawn see-through */
  gap?: boolean
  /** its series (key '' on its own), for the series number and the box-set bands on the spine */
  series?: { key: string; index?: number; base?: string }
  /**
   * The warm light strip under the shelf above (BOOKS A): a soft, even glow on the book on top of
   * the room's light, 0 for none. No light of its own: it lifts the book's own colours, so it
   * costs nothing per pixel on a phone.
   */
  shelfLight?: number
  /** souvenirs tucked in books (souvenirs.ts), from the 🎨 panel's switch */
  souvenirs?: boolean
  /** the case's inner width and middle post, which a souvenir stays out of */
  wood?: { innerWidth: number; post?: number }
  /** the digital look (Hanna, 2 Dec): an e-book as an e-reader, an audiobook as CD cases; off, a paper book */
  digital?: boolean
  /**
   * BOOKS B: taken out, its neighbours tip slightly into the gap (radians, positive: its top to
   * the left) and straighten when it goes back; 0 for none.
   */
  tip?: number
  /**
   * BOOKS B: a newly added book drops gently into its place from above, after this many seconds
   * (a batch scan's books fall one after another, like rain); undefined: it is just there.
   */
  drop?: number
  /** BOOKS B: tapping the shelf while books are still dropping lands them all at once */
  dropSkip?: RefObject<boolean>
  /** BOOKS B: while true (a dialog or another page covers the shelf), a new book waits to drop */
  dropHold?: RefObject<boolean>
  /** the Now-reading stack draws this book again with the same materials (shelfMaterials) */
  shared?: Map<string, THREE.Material[]>
  dragPoint: RefObject<THREE.Vector3>
  inspect: RefObject<InspectTarget>
  /** where the camera sits (not the animated camera, the resting one) */
  cameraBase: THREE.Vector3
  fov: number
  /** fraction of the view height the inspected book fills, and how far up and sideways it sits */
  inspectFrame: InspectFrame
  /** the ids of books put back and still flying home: this book is in it until it is back (T-0037) */
  flyingHome?: Set<string>
  onPointerDown: (e: ThreeEvent<PointerEvent>, id: string) => void
  onPointerMove: (e: ThreeEvent<PointerEvent>, id: string) => void
  onPointerUp: (e: ThreeEvent<PointerEvent>, id: string) => void
  onHover: (id: string | null) => void
}

const SPINE_OUT = Math.PI / 2
/** The longest side of the cover while she holds the book: twice the shelf's, for one book at a time. */
export const SHARP_COVER_PX = 2 * COVER_MAX_PX
/** An e-reader's screen on the front of its case: its share of the width and height, and how far up its centre sits. */
const SCREEN = { w: 0.8, h: 0.62, y: 0.08 }
/** The e-reader case's strap: its share of the height (as painted on the edge, paintEreaderSpine). */
const STRAP_H = 0.035
/** A CD case's hinge down the front's spine side, as a share of the width. */
const CD_HINGE = 0.11
let lidMat: THREE.MeshBasicMaterial | null = null
/**
 * The clear lid of a CD case (BOOKS A review): one see-through picture over the cover — a light,
 * slightly raised plastic rim round the edge and a couple of soft highlight streaks — and clear
 * everywhere else, so the cover underneath keeps its full colour and its title stays readable.
 * Unlit (the lid is a reflection), shared by every case, never disposed; drawn only while a case
 * is out or face-out, so it costs no draw on the shelf.
 */
export function lidMaterial() {
  if (lidMat) return lidMat
  const S = 256
  const c = document.createElement('canvas')
  c.width = c.height = S
  const ctx = c.getContext('2d')
  if (ctx) {
    // the rim: a bright outer line, a soft lighter band, and a hair of shadow inside it
    const rim = S * 0.035
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'
    ctx.fillRect(0, 0, S, rim)
    ctx.fillRect(0, S - rim, S, rim)
    ctx.fillRect(0, 0, rim, S)
    ctx.fillRect(S - rim, 0, rim, S)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)'
    ctx.fillRect(0, 0, S, 2)
    ctx.fillRect(0, 0, 2, S)
    ctx.strokeStyle = 'rgba(30, 40, 50, 0.25)'
    ctx.lineWidth = 1.5
    ctx.strokeRect(rim + 1, rim + 1, S - 2 * rim - 2, S - 2 * rim - 2)
    // highlight streaks across the plastic, from top right towards bottom left
    ctx.save()
    ctx.translate(S / 2, S / 2)
    ctx.rotate(-Math.PI / 5)
    for (const [x, w, a] of [
      [-S * 0.18, S * 0.16, 0.22],
      [S * 0.06, S * 0.05, 0.16],
    ] as const) {
      const g = ctx.createLinearGradient(x, 0, x + w, 0)
      g.addColorStop(0, 'rgba(255, 255, 255, 0)')
      g.addColorStop(0.5, `rgba(255, 255, 255, ${a})`)
      g.addColorStop(1, 'rgba(255, 255, 255, 0)')
      ctx.fillStyle = g
      ctx.fillRect(x, -S, w, S * 2)
    }
    ctx.restore()
  }
  lidMat = new THREE.MeshBasicMaterial({ map: toTexture(c), transparent: true, depthWrite: false, toneMapped: false })
  return lidMat
}
/** the small tilt a dragged book gets, round the book's own cover axis */
const TILT_AXIS = new THREE.Vector3(0, 0, 1)
const TAU = Math.PI * 2
const damp = THREE.MathUtils.damp
const smooth = THREE.MathUtils.smoothstep

/** While searching (#184): the glow a match gets on top of the shelf's lighting (kept with the nudges). */
export { MATCH_GLOW }
/** The reading glow's warm, honey colour (D-0106 §4), mixed into the books' own emissive. */
const HONEY = new THREE.Color('#ffc46b')
const WHITE = new THREE.Color('#ffffff')
/** How see-through a series gap is (D-0106 §5): about half. */
export const GAP_OPACITY = 0.5
/** While searching: how much a book that doesn't match dims (0.82 leaves it at 18%). */
export const MATCH_DIM = 0.82
/** While searching: how far a match comes forward off the shelf (a hover is 0.035). */
export const MATCH_FORWARD = 0.06

/**
 * How a book is lit: `fly` from 0 (on the shelf) to 1 (taken out, lit evenly),
 * `glow` and `dim` from 0 to 1 while a search is on. `emissive` is the glow on
 * top of the scene's light; `shade` the brightness of the lit colour.
 */
export function bookLight(fly: number, glow: number, dim: number) {
  return {
    emissive: fly + MATCH_GLOW * glow * (1 - fly),
    shade: (1 - fly) * (1 - MATCH_DIM * dim),
  }
}

/** The shelf light's warm LED colour, mixed into the books' emissive like the reading glow. */
const LED = new THREE.Color(SHELF_LIGHT.colour)
const glowTmp = new THREE.Color()

/**
 * The colour of a book's glow: white for the even light of a taken-out book or a search
 * match, honey for the reading glow, the LED's warm white for the shelf light, by share.
 */
export function glowColour(warmShare: number, ledShare: number, out = new THREE.Color()) {
  const white = Math.max(0, 1 - warmShare - ledShare)
  return out.setRGB(
    WHITE.r * white + HONEY.r * warmShare + LED.r * ledShare,
    WHITE.g * white + HONEY.g * warmShare + LED.g * ledShare,
    WHITE.b * white + HONEY.b * warmShare + LED.b * ledShare,
  )
}

let signedMat: THREE.MeshStandardMaterial | null = null
/** The gold "Signed" sticker: one small picture and material shared by every signed book, never disposed. */
function signedMaterial() {
  if (signedMat) return signedMat
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  if (ctx) {
    const g = ctx.createRadialGradient(48, 44, 6, 64, 64, 64)
    g.addColorStop(0, '#fff1b8')
    g.addColorStop(0.6, '#e2b544')
    g.addColorStop(1, '#a87a1c')
    ctx.fillStyle = g
    ctx.beginPath()
    // a scalloped edge, like a real sticker
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2
      const r = i % 2 ? 60 : 64
      ctx.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r)
    }
    ctx.fill()
    ctx.strokeStyle = 'rgba(110, 70, 10, 0.6)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(64, 64, 50, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#5a3a06'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'italic 700 30px Georgia, serif'
    ctx.fillText('Signed', 64, 66)
  }
  signedMat = new THREE.MeshStandardMaterial({ map: toTexture(c), transparent: true, roughness: 0.3, metalness: 0.35, emissive: 0xffffff, emissiveIntensity: 0.35 })
  signedMat.emissiveMap = signedMat.map
  return signedMat
}

/** Shift `angle` by whole turns so it is as close as possible to `ref`. */
/** The colour the pages' top edges take under dust. */
const DUST_GREY = new THREE.Color('#9e988c')

// in sceneMath.ts, without three.js (T-0271)
export { nearestTurn }

/**
 * `fill`: for a CD case or box set (Hanna, 1 Dec: no stretched covers), a cover narrower than the
 * case is set whole in the middle of the insert, the sides printed in this colour, instead of being
 * stretched to the case's near-square shape.
 */
function useCoverTexture(url: string | undefined, bookAspect: number, max = COVER_MAX_PX, fill?: string) {
  // url is only set once the book has been taken out (see facesToPaint)
  const [tex, setTex] = useState<THREE.Texture | null>(null)
  // the url whose image could not be loaded (then the painted stand-in shows)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!url) return
    let disposed = false
    let loaded: THREE.Texture | null = null
    new THREE.TextureLoader().load(
      url,
      (t) => {
        // big covers are drawn smaller first, so each takes little picture memory
        const src = t.image as HTMLImageElement
        const size = coverSize(src.width, src.height, max)
        if (size.width < src.width && typeof document !== 'undefined') {
          const c = document.createElement('canvas')
          c.width = size.width
          c.height = size.height
          c.getContext('2d')?.drawImage(src, 0, 0, size.width, size.height)
          // three.js uploads a canvas just like an image
          t.image = c as unknown as HTMLImageElement
        }
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 4
        // centre-crop covers that are wider than the book (e.g. square audiobook art)
        const img = t.image as { width: number; height: number }
        const imgAspect = img.width / img.height
        if (imgAspect > bookAspect * 1.04) {
          t.repeat.x = bookAspect / imgAspect
          t.offset.x = (1 - t.repeat.x) / 2
        } else if (fill && imgAspect < bookAspect * 0.96 && typeof document !== 'undefined') {
          const c = document.createElement('canvas')
          c.height = img.height
          c.width = Math.round(img.height * bookAspect)
          const ctx = c.getContext('2d')
          if (ctx) {
            ctx.fillStyle = fill
            ctx.fillRect(0, 0, c.width, c.height)
            ctx.drawImage(t.image as CanvasImageSource, (c.width - img.width) / 2, 0, img.width, img.height)
            t.image = c as unknown as HTMLImageElement
          }
        }
        if (disposed) return t.dispose()
        loaded = t
        setTex(t)
      },
      undefined,
      () => {
        if (disposed) return
        setTex(null)
        setFailedUrl(url)
      },
    )
    return () => {
      disposed = true
      loaded?.dispose()
      setTex(null)
    }
  }, [url, bookAspect, max, fill])
  return { tex, failed: !!url && failedUrl === url }
}

/** The small-screen query `onPhone` reads, so the spines repaint when the window crosses it. */
const SMALL_SCREEN = PHONE_OR_TOUCH_QUERY
function subscribeSmallScreen(change: () => void) {
  const m = window.matchMedia?.(SMALL_SCREEN)
  m?.addEventListener?.('change', change)
  return () => m?.removeEventListener?.('change', change)
}
/** Whether the spines are painted for a small screen (their titles are bigger there). */
function useSmallScreen() {
  return useSyncExternalStore(subscribeSmallScreen, onPhone, () => false)
}

export function BookMesh(props: BookMeshProps) {
  const darts = useContext(DartsLookContext)
  const {
    book,
    dims,
    body,
    slot,
    selected,
    dragging,
    hovered,
    match = null,
    dragPoint,
    inspect,
    cameraBase,
    fov,
    inspectFrame,
    sleep = false,
    detailed = true,
    lite = false,
    flyingHome,
    nudgeGlow = 0,
    gap = false,
    shared,
    series,
    shelfLight = 0,
    souvenirs = false,
    wood,
    digital = true,
    tip = 0,
    drop,
    dropSkip,
    dropHold,
  } = props
  // what stands there: a paper book, an audiobook's CD case or an e-reader in its case (BOOKS A)
  const kind = shelfKind(book, digital)
  const cased = kind !== 'paper'
  // the Up next ribbon: drawn while the book is in Up next, and while it unties after (only then)
  // a sleep read in Up next from before is skipped: no ribbon (Hanna, 3 December 2026)
  const upNext = isUpNext(book) && !sleep
  const [ribbon, setRibbon] = useState(upNext)
  // a souvenir tucked between the pages (souvenirs.ts), when the switch is on
  const souvenir = useMemo(() => (souvenirs ? souvenirOf(book, digital) : undefined), [souvenirs, book, digital])
  if (upNext && !ribbon) setRibbon(true)
  // a long listen (over 10 hours) stands in a cardboard box set, not a clear case (Hanna, 1 Dec)
  const box = kind === 'cd' && cdLook(book) === 'boxset'
  // worn and loved by times read (T-0227): the whole book, not only its spine
  const tier: WearTier = kind === 'paper' ? wearTier(book) : 'fresh'
  const group = useRef<THREE.Group>(null)
  const stillMotion = useReducedMotion()

  // ---- textures ---------------------------------------------------------
  // the back and the cover are only needed once the book has been taken out, and kept after that
  const [takenOut, setTakenOut] = useState(selected)
  if (selected && !takenOut) setTakenOut(true)
  // out of the shelf right now, or still flying back: the full parts; on the shelf, the light piece
  const [out, setOut] = useState(selected)
  if (selected && !out) setOut(true)
  // a CD case or an e-reader is a plain block, on the shelf two draws like any book
  const look = bookLook({ detailed: detailed && !cased, takenOut: out })
  // its shape, unless it is a simple block (Detailed books off) or not a paper book at all
  const shape = detailed && !cased ? (body?.shape ?? 'paperback') : undefined
  // face-out (D-0044): the cover is wanted while the book is on the shelf, not only when out
  const faceOut = slot.pose === 'faceout'
  const coverAspect = kind === 'ereader' ? (dims.w * SCREEN.w) / (dims.h * SCREEN.h) : dims.w / dims.h
  const { tex: shelfCover, failed: coverFailed } = useCoverTexture(takenOut || faceOut ? book.coverUrl : undefined, coverAspect, undefined, kind === 'cd' ? book.color : undefined)
  // sharper covers (BOOKS A): while she holds the book, the cover again at up to SHARP_COVER_PX, freed
  // when it goes back; until it has loaded, or when it can't be loaded, the usual one shows
  const { tex: sharpCover } = useCoverTexture(selected && !coverFailed ? book.coverUrl : undefined, coverAspect, SHARP_COVER_PX, kind === 'cd' ? book.color : undefined)
  const cover = (selected && sharpCover) || shelfCover
  const paint = facesToPaint({ coverUrl: book.coverUrl, coverFailed, takenOut, faceOut })
  // repaint only when something visible changes
  const looks = [book.title, book.authors.join(), book.color, book.accent, book.status, book.readCount, book.finished?.length, book.language, book.description, book.isbn, book.pages, book.minutes, book.formats?.join(), book.format, book.genres?.join(), book.year, book.wish, book.price, book.storytelId, dims.w, dims.h, dims.t]
  // eslint-disable-next-line react-hooks/exhaustive-deps
  // dust on a book that waited long on her pile (dust.ts): on its spine and on its top
  const today = localDay()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const dust = useMemo(() => dustLevel(book, today), [book, today])
  // the spine's title is painted bigger on a small screen: repaint when the window crosses it
  const smallScreen = useSmallScreen()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const spineTex = useMemo(() => paintSpine(book, dims, sleep, series, dust, digital, shape), [...looks, shape, sleep, series?.key, series?.index, series?.base, dust, digital, smallScreen])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const backTex = useMemo(() => (paint.back ? paintBack(book, dims, series, digital) : null), [...looks, paint.back, series?.base, digital])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fallbackTex = useMemo(() => (paint.fallback ? paintFallbackCover(book, dims, series, digital, shape) : null), [...looks, paint.fallback, series?.base, digital, shape])
  useEffect(() => () => spineTex.dispose(), [spineTex])
  useEffect(() => () => backTex?.dispose(), [backTex])
  useEffect(() => () => fallbackTex?.dispose(), [fallbackTex])
  const plain = plainTexture(book.color)
  const painted = { spine: spineTex, back: backTex ?? plain, fallback: fallbackTex ?? plain }

  // her own page edges (#98), or the plain paper every book shares
  const edgesKey = JSON.stringify(cleanEdges(book.edges) ?? null)
  const edges = useMemo(() => {
    const e = cleanEdges(JSON.parse(edgesKey))
    return e ? paintEdges(e, dims, book.id) : null
  }, [edgesKey, dims, book.id])
  useEffect(
    () => () => {
      edges?.fore.dispose()
      edges?.topBottom.dispose()
    },
    [edges],
  )

  // rough-cut pages, unless she gave the book edges of her own (D-0158)
  const rough = !!shape && !edges && !!body?.rough
  const paperKind = body?.paper ?? 'cream'
  // the ribbon's tail hangs out while it stands straight on the shelf or is in her hand, and only
  // when it has no other ribbon: one at a time (the clip's marker, the Up next bow)
  const straight = slot.pose === 'standing' && Math.abs(slot.lean ?? 0) < 0.02
  const tail = !!shape && !!body?.ribbon?.ribbon && (out || straight) && !hasClip(book) && !ribbon
  const bodyLook = useMemo((): BodyLook => ({ ...plainLook(shape, tier), rough, tail, ...(body?.ribbon && { colour: body.ribbon.colour }) }), [shape, tier, rough, tail, body?.ribbon?.colour])
  // dust settles on the top edge only (T-0227)
  const tint = useMemo(() => new THREE.Color('#ffffff').lerp(DUST_GREY, dust * 0.2), [dust])
  const roughness = coverRoughness(book, digital)
  const materials = useMemo(() => {
    // a CD case's clear plastic edges, an e-reader case's fabric, or the book's pages
    const pages =
      box
        ? { fore: plainTexture(shade(book.color, -0.12)), topBottom: plainTexture(shade(book.color, -0.12)) }
        : kind === 'cd'
        ? { fore: caseEdgeTexture(casesOf(book), true), topBottom: caseEdgeTexture(casesOf(book), false) }
        : kind === 'ereader'
          ? { fore: fabricTexture(book.color), topBottom: fabricTexture(book.color) }
          : (edges ?? pageTextures(paperKind, rough))
    const paper = box ? { roughness: 0.85, metalness: 0 } : kind === 'cd' ? { roughness: 0.05, metalness: 0.08 } : kind === 'ereader' ? { roughness: 0.95, metalness: 0 } : { roughness: 0.95, metalness: 0 }
    // by format: glossy card, a glossy dust jacket, leather, a library's plastic cover, a CD's plastic, fabric
    // matte paper and cloth, no shine (T-0227)
    const coverMat = { roughness, metalness: 0 }
    // BoxGeometry face order: +x, -x, +y, -y, +z, -z
    // local frame: front cover +z, spine -x, fore-edge +x
    // Each face also carries its picture as an emissive map. On the shelf that
    // glow is off; taken out to look at, it takes over from the lighting, so
    // the book shows its own colours from every side with no shading (#99).
    const face = (map: THREE.Texture, look: typeof paper) =>
      new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0, ...look })
    const fore = face(pages.fore, paper)
    const topBottom = face(pages.topBottom, paper)
    if (kind === 'paper' && dust > 0) topBottom.userData.tint = tint
    const spine = face(painted.spine, coverMat)
    // an e-reader's case is fabric front and back; its cover shows on the screen (see below)
    const fabric = kind === 'ereader' ? face(fabricTexture(book.color), paper) : null
    // a CD's cover sits under the clear lid: matte itself, so no highlight washes it out (the lid shines)
    const front = fabric ?? face(cover ?? painted.fallback, kind === 'cd' ? { roughness: 0.7, metalness: 0 } : coverMat)
    const back = fabric ?? face(painted.back, coverMat)
    const screen = kind === 'ereader' ? face(cover ?? painted.fallback, { roughness: 0.45, metalness: 0 }) : null
    const strap = kind === 'ereader' ? face(plainTexture(shade(book.color, -0.45)), paper) : null
    // the e-reader's dark bezel round its screen; the CD case's dark hinge down the front's spine side
    const trim = cased && !box ? face(plainTexture(kind === 'cd' ? '#262b31' : '#1c1d20'), { roughness: kind === 'cd' ? 0.2 : 0.5, metalness: 0 }) : null
    // the boards' thin edges and the hinge: the same cloth or paper as the covers and the spine, at
    // the same scale (T-0227; world-scale UVs, see handParts); a CD case's or e-reader's its spine
    const edge = kind === 'paper' ? face(clothTexture(book, series, digital), coverMat) : face(painted.spine, coverMat)
    return {
      all: [fore, topBottom, spine, front, back, edge, ...(screen ? [screen] : []), ...(strap ? [strap] : []), ...(trim ? [trim] : [])],
      screen,
      strap,
      trim,
      cover: front,
      // per part of a book in her hand (handParts)
      pages: [fore, topBottom],
      front: [edge, front],
      back: [edge, back],
      spine: [edge, spine],
      // the simple block: fore-edge, spine, top, bottom, front, back
      block: [fore, spine, topBottom, topBottom, front, back],
      // on the shelf, the simple block or the merged piece: the paper, then the
      // cover (see shelfBlock and shelfPiece)
      shelf: [topBottom, spine],
    }
    // painted is a new object every render: depend on the textures in it
    // eslint-disable-next-line react-hooks/exhaustive-deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spineTex, backTex, fallbackTex, plain, cover, edges, kind, box, tint, dust, roughness, book.color, tier, paperKind, rough, series?.base, digital])
  useEffect(() => () => materials.all.forEach((m) => m.dispose()), [materials])
  // the Now-reading stack draws this book with these very materials: same spine, same glow, no new textures
  useEffect(() => {
    if (!shared) return
    shared.set(book.id, materials.shelf)
    return () => {
      if (shared.get(book.id) === materials.shelf) shared.delete(book.id)
    }
  }, [shared, book.id, materials])

  // every paper book has its own shape (D-0158). On the shelf it is one merged piece of two draws;
  // only the book that is out gets the separate parts, with a little more to them.
  const parts = useMemo(() => {
    if (look === 'block') return { block: outBlock(dims, !cased) }
    if (look === 'shelf-block') return { shelfBlock: shelfBlock(dims, !cased) }
    if (look === 'shelf-hardcover') return { shelfPiece: takeShelfPiece(dims, bodyLook, lite) }
    return { hand: handParts(dims, bodyLook) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dims.w, dims.h, dims.t, look, bodyLook, lite, cased])
  useEffect(
    () => () => {
      parts.block?.dispose()
      parts.shelfBlock?.dispose()
      parts.shelfPiece?.release()
      if (parts.hand) Object.values(parts.hand).forEach((g) => g.dispose())
    },
    [parts],
  )
  const hc = parts.hand
  // the front as one thin sheet: a face-out book's cover, and what lies over the cover (its wear, its shade)
  const coverPlane = useMemo(
    () => (!faceOut && !out ? null : shape ? coverSheet(dims, bodyLook, out) : new THREE.PlaneGeometry(dims.w, dims.h).translate(0, 0, dims.t / 2)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [faceOut, out, dims.w, dims.h, dims.t, shape, bodyLook],
  )
  // how far the medal and the Up next bow stand in front of the spine
  const pinned = shape ? spineOut(dims, shape, tier) : 0
  useEffect(() => () => coverPlane?.dispose(), [coverPlane])


  // ---- animation --------------------------------------------------------
  const anim = useRef({
    shelf: new THREE.Vector3(slot.x, slot.y, slot.z),
    drag: new THREE.Vector3(slot.x, slot.y, slot.z),
    dragAmt: 0,
    hover: 0,
    progress: 0,
    rotY: SPINE_OUT,
    glow: 0,
    dim: 0,
    warm: 0,
    see: 0,
    rotX: 0,
    wasSelected: false,
    // how big it is drawn once it is out (openScale)
    outScale: 1,
    // BOOKS B: the sideways lean drawn now (the slot's own lean plus a neighbour's tip), the tip
    // alone, and how high above its place a new book still is, with the wait before it falls
    lean: slot.lean ?? 0,
    tip: 0,
    drop: { height: drop !== undefined ? DROP_HEIGHT : 0, wait: drop ?? 0, speed: 0 } as Drop,
  })
  const tmp = useMemo(() => ({ base: new THREE.Vector3(), target: new THREE.Vector3() }), [])
  // the pose's resting turn, and scratch for blending it with the take-out turn
  const rest = useMemo(() => poseQuaternion(slot.pose), [slot.pose])
  const turn = useMemo(() => ({ euler: new THREE.Euler(), inspect: new THREE.Quaternion(), tilt: new THREE.Quaternion(), lean: new THREE.Quaternion() }), [])
  // a book removed or re-keyed mid-flight is no longer on its way home
  useEffect(() => () => void flyingHome?.delete(book.id), [flyingHome, book.id])

  useFrame((state, rawDt) => {
    const g = group.current
    if (!g) return
    const dt = Math.min(rawDt, 0.05)
    const a = anim.current

    damp3(a.shelf, slot.x, slot.y, slot.z, 9, dt)
    if (dragging) a.drag.lerp(dragPoint.current, 1 - Math.exp(-25 * dt))
    else a.drag.copy(a.shelf)
    a.dragAmt = damp(a.dragAmt, dragging ? 1 : 0, 12, dt)
    // a hover slides the book gently forward, as if pulled out a little (T-0227); not with reduced motion
    a.hover = damp(a.hover, hovered && !dragging && !selected && !stillMotion ? 1 : 0, 6, dt)
    a.glow = damp(a.glow, match === 'glow' && !selected ? 1 : 0, 8, dt)
    a.dim = damp(a.dim, match === 'dim' && !selected ? 1 : 0, 8, dt)
    // shelf nudges (D-0106): a search wins over the reading glow, and a matching or taken-out gap is solid
    a.warm = damp(a.warm, match || selected ? 0 : nudgeGlow, 8, dt)
    a.see = damp(a.see, gap && match !== 'glow' && !selected ? 1 : 0, 8, dt)
    a.progress = damp(a.progress, selected ? 1 : 0, selected ? 3.2 : 4.5, dt)

    if (selected) {
      a.rotY = damp(a.rotY, inspect.current.rotY, 7, dt)
      a.rotX = damp(a.rotX, inspect.current.rotX, 7, dt)
    } else {
      if (a.wasSelected) a.rotY = nearestTurn(a.rotY, SPINE_OUT)
      a.rotY = damp(a.rotY, SPINE_OUT, 6, dt)
      a.rotX = damp(a.rotX, 0, 6, dt)
    }
    a.wasSelected = selected

    // pulled straight out of the shelf first, then flown to the camera
    const p = a.progress
    const out = smooth(p, 0, 0.35)
    const fly = smooth(p, 0.2, 1)
    tmp.base.lerpVectors(a.shelf, a.drag, a.dragAmt)
    tmp.base.z += 0.035 * a.hover + 0.28 * out + MATCH_FORWARD * a.glow

    // while out: `dist` in front of the camera's target (which steps back so this is in front of the
    // case, T-0026), where the book fills `fill` of the view height. Flying home it keeps the last
    // spot, so it doesn't jump when the camera eases back to her zoom.
    if (selected) {
      a.outScale = inspectFrame.scale ?? 1
      const dist = inspectDistance(dims.h * a.outScale, inspectFrame.fill, fov)
      const viewHeight = 2 * dist * Math.tan(THREE.MathUtils.degToRad(fov / 2))
      const viewWidth = viewHeight * (state.camera as THREE.PerspectiveCamera).aspect
      tmp.target.set(cameraBase.x + viewWidth * inspectFrame.xShift, cameraBase.y + viewHeight * inspectFrame.yShift, cameraBase.z - dist)
    }
    // BOOKS B: a neighbour taken out: tip into the gap round the bottom corner on that side
    a.tip = damp(a.tip, selected || dragging ? 0 : tip, 7, dt)
    if (Math.abs(a.tip) > 1e-5) {
      const o = tipOffset(dims.t, dims.h, a.tip)
      tmp.base.x += o.dx
      tmp.base.y += o.dy
    }
    // a new book falling into its place: it waits its turn, then drops and settles
    if (a.drop.height > 0) {
      stepDrop(a.drop, dt, { held: !!dropHold?.current, skip: !!dropSkip?.current })
      tmp.base.y += a.drop.height
    }
    g.position.lerpVectors(tmp.base, tmp.target, fly)
    g.scale.setScalar(THREE.MathUtils.lerp(1, a.outScale, fly))

    if (slot.pose === 'standing') {
      g.rotation.set(
        a.rotX * fly,
        THREE.MathUtils.lerp(SPINE_OUT, a.rotY, fly),
        -0.12 * a.dragAmt,
      )
    } else {
      // posed: rest in the pose, and turn into exactly the standing book's inspect
      // orientation as it flies out, so the take-out and the landing have no jump
      turn.euler.set(a.rotX * fly, THREE.MathUtils.lerp(SPINE_OUT, a.rotY, fly), 0, 'XYZ')
      turn.inspect.setFromEuler(turn.euler)
      turn.tilt.setFromAxisAngle(TILT_AXIS, -0.12 * a.dragAmt)
      g.quaternion.copy(rest).multiply(turn.tilt).slerp(turn.inspect, fly)
    }
    // BOOKS B: leaning (its slot's lean, worked out by the layout) and a neighbour's tip, round the
    // shelf's depth; gone as the book is picked up or flies out
    a.lean = damp(a.lean, slot.lean ?? 0, 9, dt)
    const lean = (a.lean + a.tip) * (1 - fly) * (1 - a.dragAmt)
    if (Math.abs(lean) > 1e-5) g.quaternion.premultiply(turn.lean.setFromAxisAngle(TILT_AXIS, lean))

    // fade from lit to evenly lit as the book flies out (and back as it returns);
    // a search match glows, the other books dim
    const { emissive: lit, shade } = bookLight(fly, a.glow, a.dim)
    // the reading glow (D-0106 §4): the same emissive, a warm honey share of it, gone as the book flies out
    const warm = a.warm * (1 - fly)
    // the warm shelf light (BOOKS A): a soft lift of the book's own colours, gone as it flies out
    // and dimmed with the book while a search is on
    const led = shelfLight * shade
    const glowing = lit + warm + led
    const warmShare = glowing > 1e-4 ? warm / glowing : 0
    const ledShare = glowing > 1e-4 ? led / glowing : 0
    // a series gap (D-0106 §5): see-through, only this book's own materials
    const opacity = 1 - (1 - GAP_OPACITY) * a.see
    const see = opacity < 0.999
    const first = materials.all[0]
    if (
      Math.abs(first.emissiveIntensity - glowing) > 0.001 ||
      Math.abs((first.userData.shade ?? -1) - shade) > 0.001 ||
      Math.abs((first.userData.warmShare ?? 0) - warmShare) > 0.002 ||
      Math.abs((first.userData.ledShare ?? 0) - ledShare) > 0.002 ||
      Math.abs(first.opacity - opacity) > 0.001 ||
      first.transparent !== see
    ) {
      glowColour(warmShare, ledShare, glowTmp)
      for (const m of materials.all) {
        m.emissiveIntensity = glowing
        // old paper keeps its tint whether lit by the room or evenly when out
        const t = m.userData.tint as THREE.Color | undefined
        m.color.setScalar(shade)
        m.emissive.copy(glowTmp)
        if (t) {
          m.color.multiply(t)
          m.emissive.multiply(t)
        }
        m.userData.shade = shade
        m.userData.warmShare = warmShare
        m.userData.ledShare = ledShare
        m.opacity = opacity
        if (m.transparent !== see) {
          m.transparent = see
          m.needsUpdate = true
        }
      }
    }

    // back on the shelf: the light piece again
    if (!selected && out && a.progress < 0.001) setOut(false)
    // put back and not home yet: with reduced motion the camera waits for it (T-0037)
    if (flyingHome) {
      if (!selected && a.progress >= 0.001) flyingHome.add(book.id)
      else flyingHome.delete(book.id)
    }
  })

  // what every part of the book shares: shadows and being picked up
  const part = {
    // taken out to look at, the book is lit evenly: no shadow on it, and it
    // throws none onto the bookcase while it turns
    castShadow: !selected,
    receiveShadow: !selected,
    onPointerDown: (e: ThreeEvent<PointerEvent>) => props.onPointerDown(e, book.id),
    onPointerMove: (e: ThreeEvent<PointerEvent>) => props.onPointerMove(e, book.id),
    onPointerUp: (e: ThreeEvent<PointerEvent>) => props.onPointerUp(e, book.id),
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      props.onHover(book.id)
    },
    onPointerOut: () => props.onHover(null),
  }

  return (
    <group ref={group} userData={{ bookId: book.id }} position={[slot.x, slot.y, slot.z]} quaternion={[rest.x, rest.y, rest.z, rest.w]}>
      {/* on the shelf two draws (paper and spine) instead of six or more; out, every side with its picture */}
      {parts.block && <mesh {...part} material={materials.block} geometry={parts.block} />}
      {parts.shelfBlock && <mesh {...part} material={materials.shelf} geometry={parts.shelfBlock} />}
      {parts.shelfPiece && <mesh {...part} material={materials.shelf} geometry={parts.shelfPiece.geometry} />}
      {hc && (
        <>
          <mesh {...part} material={materials.pages} geometry={hc.pages} />
          <mesh {...part} material={materials.front} geometry={hc.front} />
          <mesh {...part} material={materials.back} geometry={hc.back} />
          <mesh {...part} material={materials.spine} geometry={hc.spine} />
        </>
      )}
      {/* face-out on the shelf (D-0044 §6): the cover as one thin plane over the front board,
          so the book keeps its light merged piece and costs one extra draw, not five */}
      {faceOut && !out && coverPlane && !materials.screen && <mesh {...part} geometry={coverPlane} material={materials.cover} position={[0, 0, 0.0008]} />}
      {/* in her hand it is lit evenly, so the hinge of a stiff cover and the curl of a soft one are shaded by hand */}
      {hc && shape && coverPlane && <mesh geometry={coverPlane} material={coverShade(hasBoards(shape))} position={[0, 0, 0.0004]} raycast={() => null} />}
      {/* a real cover photo shows the same wear as the rest of the book (T-0227): one shared sheet per wear step */}
      {cover && kind === 'paper' && (faceOut || out) && coverPlane && wearSheetMaterial(tier) && (
        <mesh geometry={coverPlane} material={wearSheetMaterial(tier)!} position={[0, 0, out ? 0.0008 : 0.0012]} raycast={() => null} />
      )}
      {/* an e-reader (BOOKS A): her cover on its screen and the case's elastic strap round it, only
          while it is out or face-out, so on the shelf it stays two draws */}
      {materials.screen && (out || faceOut) && (
        <>
          {materials.trim && (
            <mesh {...part} material={materials.trim} position={[0, dims.h * SCREEN.y, dims.t / 2 + 0.0004]}>
              <planeGeometry args={[dims.w * (SCREEN.w + 0.07), dims.h * (SCREEN.h + 0.07)]} />
            </mesh>
          )}
          <mesh {...part} material={materials.screen} position={[0, dims.h * SCREEN.y, dims.t / 2 + 0.0008]}>
            <planeGeometry args={[dims.w * SCREEN.w, dims.h * SCREEN.h]} />
          </mesh>
        </>
      )}
      {/* a CD case, out or face-out: the dark hinge down the front's spine side, and the clear lid's shine */}
      {kind === 'cd' && materials.trim && (out || faceOut) && (
        <>
          <mesh {...part} material={materials.trim} position={[-dims.w / 2 + (dims.w * CD_HINGE) / 2, 0, dims.t / 2 + 0.0007]}>
            <boxGeometry args={[dims.w * CD_HINGE, dims.h, 0.0014]} />
          </mesh>
          <mesh material={lidMaterial()} position={[0, 0, dims.t / 2 + 0.0016]} raycast={() => null}>
            <planeGeometry args={[dims.w, dims.h]} />
          </mesh>
        </>
      )}
      {materials.strap && out && (
        <mesh {...part} material={materials.strap} position={[0, dims.h * (0.5 - EREADER_STRAP_Y - STRAP_H / 2), 0]}>
          <boxGeometry args={[dims.w + 0.0016, dims.h * STRAP_H, dims.t + 0.0016]} />
        </mesh>
      )}
      {/* BOOKS B: a book she didn't finish keeps an old bookmark sticking out where she stopped */}
      {book.status === 'dnf' && kind === 'paper' && <OldBookmark dims={dims} progress={book.progress ?? 0} />}
      {souvenir && <TuckedSouvenir dims={dims} kind={souvenir.kind} country={souvenir.country} seed={book.id} place={slot.pose === 'standing' && wood ? { x: slot.x, ...wood } : undefined} />}
      {ribbon && <UpNextRibbon dims={dims} pinned={pinned} color={book.color} on={upNext} onGone={() => setRibbon(false)} />}
      {hasClip(book) && (
        <Bookmark ribbon={kind === 'paper' ? satinRibbonColour(book.color) : undefined} dims={dims} progress={book.progress ?? 0} color={props.clipColor ?? RAINBOW[0]} flight={darts?.flight} checkout={bookCheckout(book)} />
      )}
      {/* a signed copy (BOOKS A): the gold sticker on the front cover, only while it is out or face-out */}
      {book.signed && kind === 'paper' && (out || faceOut) && (
        <mesh material={signedMaterial()} position={[dims.w * 0.28, dims.h * 0.36, dims.t / 2 + 0.0012]} raycast={() => null}>
          <circleGeometry args={[Math.min(dims.w, dims.h) * 0.11, 32]} />
        </mesh>
      )}
      {/* the rim follows the phone, not Detailed books (T-0034 design) */}
      {/* in front of a paperback's bowed spine or a hardcover's raised panel, which otherwise hid the medal's middle (Hanna, 23 Dec 2026) */}
      {hasMedal(book) && <Medal dims={dims} count={timesRead(book)} rim={!lite} darts={!!darts} out={pinned} />}
    </group>
  )
}

/**
 * How a book is turned on the shelf in each pose (D-0044 §4). The local frame is
 * front cover +z, spine −x, fore-edge +x, with the spine's lettering running
 * from +y down (English convention, see paintSpine).
 *
 * - **standing:** the spine faces her, the book is `t` wide along the shelf;
 * - **face-out:** the cover faces her, `w` wide along the shelf;
 * - **lying flat:** the spine faces her with its lettering reading left to right
 *   along the shelf (`h` wide) and the front cover upwards.
 */
export function poseBasis(pose: BookPose): THREE.Matrix4 {
  const m = new THREE.Matrix4()
  if (pose === 'faceout') return m
  // the title runs UP the spine (T-0227): lying flat, the spine's foot is on her left so it reads left to right (back cover up)
  if (pose === 'flat') return m.makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0))
  return m.makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0))
}

/** The resting turn of a book in a pose, as a quaternion. */
export const poseQuaternion = (pose: BookPose): THREE.Quaternion => new THREE.Quaternion().setFromRotationMatrix(poseBasis(pose))

export type BookLook = 'shelf-hardcover' | 'hardcover' | 'shelf-block' | 'block'

/**
 * Which look a book gets (D-0158), on a phone or a computer alike: with
 * Detailed books its own shape, as one merged piece on the shelf and as its
 * separate parts (cover picture, painted back) while it is taken out; without,
 * the simple block, on the shelf or taken out.
 */
export function bookLook({ detailed, takenOut }: { detailed: boolean; takenOut: boolean }): BookLook {
  if (detailed) return takenOut ? 'hardcover' : 'shelf-hardcover'
  return takenOut ? 'block' : 'shelf-block'
}

/** The wear sheet over a real cover photo: one material per wear step, shared (coverWearSheet). */
const wearSheetMaterials = new Map<WearTier, THREE.MeshStandardMaterial | null>()
function wearSheetMaterial(tier: WearTier): THREE.MeshStandardMaterial | null {
  if (!wearSheetMaterials.has(tier)) {
    const map = coverWearSheet(tier)
    wearSheetMaterials.set(tier, map ? new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1, metalness: 0 }) : null)
  }
  return wearSheetMaterials.get(tier)!
}

const coverShades = new Map<boolean, THREE.MeshBasicMaterial>()
/**
 * The shade over the front of a book in her hand, one shared see-through picture per kind: a stiff
 * cover's hinge, a dark dip with a light edge beside the spine; a soft cover's fold there, much
 * fainter, and its free bottom corner curling up. Never disposed.
 */
function coverShade(boards: boolean): THREE.MeshBasicMaterial {
  let m = coverShades.get(boards)
  if (m) return m
  const [W, H] = [512, 512]
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')
  if (ctx) {
    // where the hinge lies on a cover of the usual width (HINGE in bookGeometry.ts)
    const [from, to] = [W * COVER_FOLD.from, W * COVER_FOLD.to]
    const g = ctx.createLinearGradient(from, 0, to, 0)
    const k = boards ? 1 : 0.35
    g.addColorStop(0, 'rgba(0, 0, 0, 0)')
    g.addColorStop(0.3, `rgba(0, 0, 0, ${0.34 * k})`)
    g.addColorStop(0.65, `rgba(0, 0, 0, ${0.1 * k})`)
    g.addColorStop(0.8, `rgba(255, 255, 255, ${0.3 * k})`)
    g.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = g
    ctx.fillRect(from, 0, to - from, H)
    if (!boards) {
      // the corner lifts towards her: light on the bend, a soft shadow where it starts
      const r = ctx.createRadialGradient(W, H, 0, W, H, W * 0.42)
      r.addColorStop(0, 'rgba(255, 255, 255, 0.3)')
      r.addColorStop(0.4, 'rgba(255, 255, 255, 0.12)')
      r.addColorStop(0.65, 'rgba(0, 0, 0, 0.055)')
      r.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = r
      ctx.fillRect(W * 0.5, H * 0.5, W * 0.5, H * 0.5)
    }
  }
  m = new THREE.MeshBasicMaterial({ map: toTexture(c), transparent: true, depthWrite: false, toneMapped: false })
  coverShades.set(boards, m)
  return m
}

/**
 * Page lines on every page edge (T-0227, Hanna 17 December 2026). On the shelf all the paper sides
 * share the top's picture, whose lines run across its v; on the fore-edge (BoxGeometry side 0, u
 * along z, v along y) that drew them lying down. Swapping u and v there stands them upright, one
 * line per page, like on the top and the bottom.
 */
export function foreEdgeLinesUpright(g: THREE.BufferGeometry) {
  const grp = g.groups.find((x) => x.materialIndex === 0)
  if (!grp) return g
  const uv = g.attributes.uv
  const done = new Set<number>()
  for (let k = grp.start; k < grp.start + grp.count; k++) {
    const i = g.index ? g.index.getX(k) : k
    if (done.has(i)) continue
    done.add(i)
    uv.setXY(i, uv.getY(i), uv.getX(i))
  }
  uv.needsUpdate = true
  return g
}

/**
 * A book's simple block for the shelf, drawn in two parts instead of six: the paper, then the
 * spine (BoxGeometry side 1, -x). `paper`: a paper book's pages take the pages' part of the paper
 * picture, not the strip of ribbon colours beside it, and its front and back are plain cover in the
 * spine's colour: books differ in height now, so they show above their neighbours, where paper on
 * them looked like a plank (T-0283). Any other block (a CD case, an e-reader) has only its spine apart.
 */
export function shelfBlock(dims: BookDims, paper = true) {
  const g = foreEdgeLinesUpright(new THREE.BoxGeometry(dims.w, dims.h, dims.t))
  if (paper) {
    const uv = g.attributes.uv
    // all but the spine (side 1: corners 4 to 7)
    for (let i = 0; i < 16; i++) if (i < 4 || i > 7) uv.setX(i, uv.getX(i) * PAPER_U)
    // front and back (sides 4 and 5: corners 16 to 23)
    for (let i = 16; i < 24; i++) uv.setXY(i, ...CLOTH)
  }
  const index = g.index!.array
  // BoxGeometry with one segment: six indices per side, in side order +x, -x, +y, -y, +z, -z
  const side = (i: number) => Array.from(index.slice(i * 6, i * 6 + 6))
  g.setIndex([...side(0), ...side(2), ...side(3), ...side(4), ...side(5), ...side(1)])
  const pages = paper ? 18 : 30
  g.clearGroups()
  g.addGroup(0, pages, 0)
  g.addGroup(pages, 36 - pages, 1)
  return g
}

/** The simple block while it is out: its top and bottom take the pages' part of the paper picture. */
function outBlock(dims: BookDims, paper: boolean) {
  const g = new THREE.BoxGeometry(dims.w, dims.h, dims.t)
  const uv = g.attributes.uv
  // sides 2 and 3: corners 8 to 15
  if (paper) for (let i = 8; i < 16; i++) uv.setX(i, uv.getX(i) * PAPER_U)
  return g
}

function damp3(v: THREE.Vector3, x: number, y: number, z: number, lambda: number, dt: number) {
  v.set(damp(v.x, x, lambda, dt), damp(v.y, y, lambda, dt), damp(v.z, z, lambda, dt))
}

// ---------------------------------------------------------------------------
// Bookmark: a large coated paperclip clipped onto the page you are on. It
// stands upright in the plane of the pages and pokes out of the top edge, so
// from the shelf it reads as a pin sticking up at the reading position.
// ---------------------------------------------------------------------------

/** Paperclip colours, handed out in order to the books being read. */
export const RAINBOW = ['#e5484d', '#f2843a', '#f5c842', '#4fb365', '#3d8fe0', '#5b5bd6', '#a35bd0']

/** a book she is reading or has paused carries a paper clip on its page */
/** How high above its place a newly added book starts its drop (BOOKS B). */
export const DROP_HEIGHT = 0.5

let oldBookmark: { geometry: THREE.BoxGeometry; material: THREE.MeshStandardMaterial } | null = null
/**
 * The old bookmark of a book she didn't finish (BOOKS B): a faded paper strip sticking out of the
 * top of the pages where she stopped. One geometry and material shared by every such book, never
 * disposed; one draw per book.
 */
/** The size of each souvenir, and how far it sticks out above the pages (metres). */
const SOUVENIR: Record<SouvenirKind, { w: number; h: number; out: number }> = {
  postcard: { w: 0.075, h: 0.05, out: 0.03 },
  map: { w: 0.06, h: 0.06, out: 0.028 },
  flower: { w: 0.035, h: 0.06, out: 0.03 },
  receipt: { w: 0.025, h: 0.06, out: 0.022 },
}
const souvenirMats = new Map<string, THREE.MeshStandardMaterial>()

/** One small picture per kind (and per country for a postcard), shared and never disposed. */
function souvenirMaterial(kind: SouvenirKind, country?: string) {
  const key = kind === 'postcard' ? `postcard:${country ?? ''}` : kind
  const have = souvenirMats.get(key)
  if (have) return have
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const g = c.getContext('2d')
  if (g) paintSouvenir(g, kind, country)
  const mat = new THREE.MeshStandardMaterial({ map: toTexture(c), roughness: 0.9, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide })
  souvenirMats.set(key, mat)
  return mat
}

function paintSouvenir(g: CanvasRenderingContext2D, kind: SouvenirKind, country?: string) {
  const S = 128
  if (kind === 'postcard') {
    // a picture side (a sky in one of five colours by country, a sun, hills), a white border, a stamp
    let h = 0
    for (const ch of country ?? '') h = (h * 31 + ch.charCodeAt(0)) >>> 0
    const skies = ['#a9d4f0', '#f6c9a8', '#c7b8ee', '#b5e3c8', '#f3b7c8']
    g.fillStyle = '#fbf7ee'
    g.fillRect(0, 0, S, S)
    g.fillStyle = skies[h % skies.length]
    g.fillRect(8, 8, S - 16, S - 16)
    g.fillStyle = '#ffe9a6'
    g.beginPath()
    g.arc(S * 0.3, S * 0.38, 12, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#7fb38d'
    g.beginPath()
    g.moveTo(8, S - 8)
    g.quadraticCurveTo(S * 0.35, S * 0.45, S * 0.6, S * 0.75)
    g.quadraticCurveTo(S * 0.8, S * 0.55, S - 8, S * 0.7)
    g.lineTo(S - 8, S - 8)
    g.fill()
    g.fillStyle = '#e88a8a'
    g.fillRect(S - 34, 14, 20, 24)
    g.strokeStyle = '#ffffff'
    g.setLineDash([2, 2])
    g.strokeRect(S - 34, 14, 20, 24)
    return
  }
  if (kind === 'map') {
    // old parchment with torn edges, a dotted route and a red cross
    g.fillStyle = '#e8d3a2'
    g.beginPath()
    g.moveTo(4, 10)
    for (let x = 4; x <= S - 4; x += 12) g.lineTo(x, 4 + ((x * 7) % 11))
    g.lineTo(S - 6, S - 6)
    for (let x = S - 6; x >= 4; x -= 10) g.lineTo(x, S - 4 - ((x * 5) % 9))
    g.closePath()
    g.fill()
    g.strokeStyle = '#8a6a3a'
    g.lineWidth = 3
    g.setLineDash([5, 5])
    g.beginPath()
    g.moveTo(20, 100)
    g.bezierCurveTo(50, 40, 80, 110, 108, 30)
    g.stroke()
    g.setLineDash([])
    g.strokeStyle = '#a33f3f'
    g.beginPath()
    g.moveTo(100, 22)
    g.lineTo(116, 38)
    g.moveTo(116, 22)
    g.lineTo(100, 38)
    g.stroke()
    return
  }
  if (kind === 'flower') {
    // a pressed flower on nothing (see-through): a thin stem, two leaves, lilac petals
    g.strokeStyle = '#7fa36b'
    g.lineWidth = 4
    g.beginPath()
    g.moveTo(S / 2, S)
    g.quadraticCurveTo(S * 0.45, S * 0.6, S / 2, S * 0.32)
    g.stroke()
    g.fillStyle = '#93b97c'
    g.beginPath()
    g.ellipse(S * 0.38, S * 0.7, 14, 6, -0.6, 0, Math.PI * 2)
    g.ellipse(S * 0.6, S * 0.6, 14, 6, 0.6, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#d9b8f0'
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      g.beginPath()
      g.ellipse(S / 2 + Math.cos(a) * 14, S * 0.26 + Math.sin(a) * 14, 13, 8, a, 0, Math.PI * 2)
      g.fill()
    }
    g.fillStyle = '#f6d77a'
    g.beginPath()
    g.arc(S / 2, S * 0.26, 7, 0, Math.PI * 2)
    g.fill()
    return
  }
  // a tiny bookshop receipt: white paper, printed lines and a total
  g.fillStyle = '#fdfcf7'
  g.fillRect(0, 0, S, S)
  g.fillStyle = '#9a9a9a'
  for (let y = 18; y < S - 20; y += 14) g.fillRect(14, y, y % 28 ? S - 50 : S - 28, 5)
  g.fillStyle = '#555'
  g.fillRect(14, S - 18, S - 28, 7)
}

/**
 * A souvenir tucked between the pages (souvenirs.ts), sticking out above them so it shows over
 * the row, a little crooked and in its own spot for each book.
 */
function TuckedSouvenir({ dims, kind, country, seed, place }: { dims: BookDims; kind: SouvenirKind; country?: string; seed: string; place?: SouvenirPlace }) {
  const { x, y, z, tilt } = souvenirSpot(dims, kind, seed, place)
  const s = SOUVENIR[kind]
  return (
    <mesh material={souvenirMaterial(kind, country)} position={[x, y, z]} rotation={[0, Math.PI / 2, tilt]} raycast={() => null}>
      <planeGeometry args={[s.w, s.h]} />
    </mesh>
  )
}

/** Where a standing book stands along the shelf, and the wood its souvenir keeps out of. */
export interface SouvenirPlace {
  x: number
  innerWidth: number
  post?: number
}

/** A souvenir's middle in its book, its tilt, and how far it reaches to either side along the shelf. */
export function souvenirSpot(dims: BookDims, kind: SouvenirKind, seed: string, place?: SouvenirPlace) {
  const s = SOUVENIR[kind]
  let h = 0
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const r = (h % 1000) / 1000
  const span = Math.max(0, dims.t / 2 - 0.004)
  const z = THREE.MathUtils.lerp(span, -span, 0.3 + r * 0.4)
  const x = THREE.MathUtils.clamp(dims.w * (0.05 + r * 0.25), -dims.w / 2 + s.w / 2, dims.w / 2 - s.w / 2)
  const tilt = (r - 0.5) * 0.25
  const half = (s.w / 2) * Math.cos(tilt) + (s.h / 2) * Math.sin(Math.abs(tilt))
  // a card wider than a thin book beside the middle post slides along the shelf, out of the wood (D-0161)
  const shift = place ? woodShift(place.x + z, half, place.innerWidth, place.post) : 0
  return { x, y: dims.h / 2 - s.h / 2 + s.out, z: z + shift, tilt, half }
}

/** How long the Up next ribbon takes to untie when she starts the book (seconds). */
const UNTIE_S = 0.9

const noRay = () => null

/** A strip of ribbon from rows of three points (left edge, middle, right edge), as a mesh. */
function stripGeometry(rows: readonly (readonly [number, number, number])[][]) {
  const pos: number[] = []
  for (const row of rows) for (const p of row) pos.push(p[0], p[1], p[2])
  const index: number[] = []
  for (let i = 0; i < rows.length - 1; i++) {
    for (let j = 0; j < 2; j++) {
      const a = i * 3 + j
      const b = a + 3
      index.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/**
 * A bow loop (Hanna's gift-bow picture, 2 December): a flat ribbon folded into a loop, reaching
 * `l` out along +x from the knot and back, `depth` deep (front to back, z from 0 to 2 depth). The
 * ribbon's width runs up and down; it widens towards the loop's outer end (`flare`) and its edges
 * curl outwards there (`cup`), so the loop looks broad and slightly cupped.
 */
function bowLoopGeometry(l: number, depth: number, w: number, flare: number, cup: number) {
  const n = 18
  const rows: [number, number, number][][] = []
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2
    const x = (l * (1 - Math.cos(a))) / 2
    const z = depth * (1 + Math.sin(a))
    // outward from the loop's middle, in the x-z plane: the way the edges curl
    const tx = (l * Math.sin(a)) / 2
    const tz = depth * Math.cos(a)
    const tl = Math.hypot(tx, tz) || 1
    let nx = tz / tl
    let nz = -tx / tl
    if (nx * (x - l / 2) + nz * (z - depth) < 0) {
      nx = -nx
      nz = -nz
    }
    const f = x / l
    const half = (w * (1 + (flare - 1) * f)) / 2
    rows.push(
      [-1, 0, 1].map((v) => {
        const c = cup * v * v * f
        return [x + nx * c, v * half, z + nz * c] as [number, number, number]
      }),
    )
  }
  return stripGeometry(rows)
}

/**
 * A ribbon tail: a flat strip hanging `l` down from the knot, widening a touch, curving back from
 * `zTop` (in front, under the knot) to lie against the spine, its end cut in a V (swallowtail).
 */
function tailGeometry(w: number, l: number, notch: number, zTop: number) {
  const n = 8
  const rows: [number, number, number][][] = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const half = (w * (1 + 0.15 * u)) / 2
    const z = zTop * (1 - u) * (1 - u) + w * 0.12 * Math.sin(Math.PI * 2 * u)
    rows.push([
      [-half, -l * u, z],
      [0, -(l - notch) * u, z],
      [half, -l * u, z],
    ])
  }
  return stripGeometry(rows)
}

/** The knot: a short, wide band wrapped round the bow's middle, rounded at the front. */
function knotGeometry(w: number, h: number) {
  const g = new THREE.CylinderGeometry(h / 2, h / 2, w, 12, 1, true, -Math.PI * 0.62, Math.PI * 1.24)
  // its axis across the spine (x), its rounded side facing out
  g.rotateZ(Math.PI / 2)
  g.scale(1, 1, 0.7)
  return g
}

/**
 * The Up next ribbon (Hanna, 29 November; bow redone 2 December): a satin ribbon tied round the
 * book like a present, in a pastel that stands out from the spine (`ribbonColor`), with a proper
 * bow on the spine: two flattened loops, a small knot and two tails with notched ends. When the
 * book leaves Up next (she starts it), the ribbon unties: the bow loosens and the band slides off
 * and fades, then it is gone.
 */
function UpNextRibbon({ dims, pinned, color, on, onGone }: { dims: BookDims; /** how far the spine stands out in front of the book's size */ pinned: number; color: string; on: boolean; onGone: () => void }) {
  const group = useRef<THREE.Group>(null)
  const bowGroup = useRef<THREE.Group>(null)
  const t = useRef(0)
  const material = useMemo(() => {
    const c = ribbonColor(color)
    // satin: smooth and a little glossy, with a soft sheen along the folds
    return new THREE.MeshPhysicalMaterial({
      color: c,
      roughness: 0.34,
      metalness: 0,
      sheen: 1,
      sheenRoughness: 0.35,
      sheenColor: new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.6),
      clearcoat: 0.25,
      clearcoatRoughness: 0.4,
      side: THREE.DoubleSide,
      transparent: true,
    })
  }, [color])
  // the bow in its own, deeper pastel so it shows against the band (Hanna, 2 December)
  const bowMaterial = useMemo(() => {
    const m = material.clone()
    m.color = new THREE.Color(bowColor(color))
    m.sheenColor = new THREE.Color(bowColor(color)).lerp(new THREE.Color('#ffffff'), 0.5)
    return m
  }, [material, color])
  useEffect(() => () => bowMaterial.dispose(), [bowMaterial])
  // the inner folds a shade deeper still, so the second loop layer shows
  const foldMaterial = useMemo(() => {
    const m = bowMaterial.clone()
    m.color = bowMaterial.color.clone().multiplyScalar(0.86)
    return m
  }, [bowMaterial])
  useEffect(() => () => foldMaterial.dispose(), [foldMaterial])
  const b = bowSize(dims.t)
  const geo = useMemo(() => {
    const loop = bowLoopGeometry(b.loopL, b.loopDepth, b.ribbonW, b.loopFlare, b.cup)
    const inner = bowLoopGeometry(b.loopL * b.inner, b.loopDepth * 0.6, b.ribbonW * b.inner, b.loopFlare, b.cup * b.inner)
    const knot = knotGeometry(b.knotW, b.knotH)
    const tail = tailGeometry(b.tailW, b.tailL, b.notch, b.loopDepth * 1.3)
    return { loop, inner, knot, tail }
  }, [b.loopL, b.loopDepth, b.ribbonW, b.loopFlare, b.cup, b.inner, b.knotW, b.knotH, b.tailW, b.tailL, b.notch])
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo])
  useFrame((_, dt) => {
    const g = group.current
    const bw = bowGroup.current
    if (!g || on) {
      t.current = 0
      if (g) {
        g.scale.set(1, 1, 1)
        g.position.y = 0
        material.opacity = 1
        bowMaterial.opacity = 1
        foldMaterial.opacity = 1
      }
      if (bw) {
        bw.scale.setScalar(1)
        bw.rotation.z = 0
      }
      return
    }
    t.current = Math.min(UNTIE_S, t.current + dt)
    const k = t.current / UNTIE_S
    // the bow loosens (grows a little and tips), the band slides down and fades
    if (bw) {
      bw.scale.setScalar(1 + k * 0.35)
      bw.rotation.z = k * 0.5
    }
    g.scale.set(1 + k * 0.25, 1 - k * 0.6, 1 + k * 0.25)
    g.position.y = -k * dims.h * 0.25
    material.opacity = 1 - k
    bowMaterial.opacity = 1 - k
    foldMaterial.opacity = 1 - k
    if (k >= 1) onGone()
  })
  const y = -dims.h * 0.14
  const band = Math.min(0.016, dims.h * 0.06)
  const d = b.loopDepth
  return (
    <group ref={group}>
      <mesh material={material} position={[-pinned / 2, y, 0]} raycast={noRay}>
        <boxGeometry args={[dims.w + 0.004 + pinned, band, dims.t + 0.004]} />
      </mesh>
      {/* the bow on the spine, in its own space: x across the spine, y up, z out of it */}
      <group position={[-dims.w / 2 - 0.004 - pinned, y, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <group ref={bowGroup}>
          {[-1, 1].map((s) => (
            <group key={s}>
              {/* a loop: a flat ribbon folded out sideways and a little up, broad and cupped at its end,
                  with a smaller loop folded in front of it (mirrored on the left) */}
              <group position={[s * b.loopStart, 0, 0]} rotation={[0, 0, s * b.loopTilt]} scale={[s, 1, 1]}>
                <mesh geometry={geo.loop} material={bowMaterial} raycast={noRay} />
                <mesh geometry={geo.inner} material={foldMaterial} position={[0, b.ribbonW * 0.04, d * 0.95]} rotation={[0, 0, 0.1]} raycast={noRay} />
              </group>
              {/* a long tail, swinging out (an inverted V), its swallowtail end at the bottom */}
              <mesh geometry={geo.tail} material={bowMaterial} position={[s * b.knotW * 0.2, -b.knotH * 0.15, 0]} rotation={[0, 0, s * b.tailSwing]} raycast={noRay} />
            </group>
          ))}
          {/* the knot: ribbon wrapped round the middle, in front of the loops */}
          <mesh geometry={geo.knot} material={bowMaterial} position={[0, 0, d * 1.7]} raycast={noRay} />

        </group>
      </group>
    </group>
  )
}

function OldBookmark({ dims, progress }: { dims: BookDims; progress: number }) {
  oldBookmark ??= {
    geometry: new THREE.BoxGeometry(0.02, 0.07, 0.0007),
    material: new THREE.MeshStandardMaterial({ color: '#c98f7a', roughness: 0.95, side: THREE.DoubleSide }),
  }
  // local frame: front cover at +z; page 1 just behind it, the last page just before the back
  const span = Math.max(0, dims.t / 2 - 0.003)
  const z = THREE.MathUtils.lerp(span, -span, THREE.MathUtils.clamp(progress, 0.05, 0.95))
  return (
    <mesh
      geometry={oldBookmark.geometry}
      material={oldBookmark.material}
      // near the spine, so it shows above the row; the part sticking out bent round towards her (seen
      // edge-on between the pages it would be a hairline), and a little crooked, as an old bookmark is
      position={[-dims.w / 2 + 0.03, dims.h / 2 - 0.005, z]}
      rotation={[0, 1.05, 0.1]}
      raycast={() => null}
    />
  )
}

export const hasClip = (book: Book) => book.status === 'reading' || book.status === 'paused'

const CLIP = {
  width: 0.02,
  height: 0.07,
  wire: 0.0015, // tube radius
  out: 0.042, // how far it sticks out above the pages
  fromSpine: 0.012, // gap between the spine and the clip's outer leg
}
/** how far the paper clip sticks out above the pages: the opened book's framing makes room for it (T-0037) */
export const CLIP_OUT = CLIP.out

/**
 * Gem-style paperclip as one continuous wire, in units of the clip width.
 * Legs at x = +0.2, -0.3, +0.5, -0.5 joined by three U-turns.
 */
function paperclipPoints(width: number, height: number) {
  const hgt = height / width
  const pts: THREE.Vector3[] = []
  const line = (x: number, y0: number, y1: number) => {
    const n = Math.max(2, Math.ceil(Math.abs(y1 - y0) * 6))
    for (let i = 0; i < n; i++) pts.push(new THREE.Vector3(x, y0 + ((y1 - y0) * i) / n, 0))
  }
  // half-turn from angle a0 to a1 round (cx, cy)
  const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => {
    const n = 14
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n
      pts.push(new THREE.Vector3(cx + r * Math.cos(a), cy + r * Math.sin(a), 0))
    }
  }
  const outerTop = hgt - 0.5
  const innerTop = outerTop - 0.32
  line(0.2, 0.95, innerTop) // innermost leg, up
  arc(-0.05, innerTop, 0.25, 0, Math.PI) // small top turn
  line(-0.3, innerTop, 0.4) // down
  arc(0.1, 0.4, 0.4, Math.PI, TAU) // wide bottom turn
  line(0.5, 0.4, outerTop) // up the outside
  arc(0, outerTop, 0.5, 0, Math.PI) // big top turn
  line(-0.5, outerTop, 0.75) // down the outside, ending short
  pts.push(new THREE.Vector3(-0.5, 0.75, 0))
  return pts.map((p) => p.multiplyScalar(width))
}

function paperclipGeometry() {
  const curve = new THREE.CatmullRomCurve3(paperclipPoints(CLIP.width, CLIP.height), false, 'centripetal')
  return new THREE.TubeGeometry(curve, 220, CLIP.wire, 8, false)
}

/**
 * The satin ribbon marker of the book she is reading (T-0227, Hanna 17 December 2026): a short
 * tail peeking out of the top of the pages next to the clip, its end cut in a V. One shared
 * geometry and a material per colour, so a reading book draws one mesh more.
 */
let ribbonGeometry: THREE.BufferGeometry | null = null
function satinRibbonGeometry(): THREE.BufferGeometry {
  if (ribbonGeometry) return ribbonGeometry
  const w = 0.007
  const h = 0.03
  const shape = new THREE.Shape()
  shape.moveTo(-w / 2, 0)
  shape.lineTo(w / 2, 0)
  shape.lineTo(w / 2, h)
  shape.lineTo(0, h - w * 0.7)
  shape.lineTo(-w / 2, h)
  shape.closePath()
  ribbonGeometry = new THREE.ShapeGeometry(shape)
  return ribbonGeometry
}
const ribbonMaterials = new Map<string, THREE.MeshStandardMaterial>()
function satinRibbonMaterial(color: string): THREE.MeshStandardMaterial {
  let m = ribbonMaterials.get(color)
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide })
    ribbonMaterials.set(color, m)
  }
  return m
}
/** The ribbon's colour: a deep satin red, or a deep blue on a red-ish book so it shows. */
export function satinRibbonColour(bookColour: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(bookColour)
  if (!m) return '#9c2f45'
  const n = parseInt(m[1], 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return r > 140 && r > g * 1.6 && r > b * 1.6 ? '#2f4a8c' : '#9c2f45'
}

function Bookmark({
  ribbon,
  dims,
  progress,
  color,
  flight,
  checkout,
}: {
  /** the satin ribbon marker's colour (satinRibbonColour) */
  ribbon?: string
  dims: BookDims
  progress: number
  color: string
  /** the darts look (D-0119): a small flight in her flights instead of the paperclip */
  flight?: Flight
  /** darts (T-0150 Design §7): the checkout for the pages left, on a small plum tag */
  checkout?: string | null
}) {
  const group = useRef<THREE.Group>(null)
  const geometry = useMemo(paperclipGeometry, [])
  const material = useMemo(
    // plastic-coated wire: glossy with a hint of metal
    () => new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.25 }),
    [color],
  )
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  // local frame: front cover at +z, back cover at -z; page 1 sits just behind the front cover
  const inset = CLIP.wire + 0.003
  const span = Math.max(0, dims.t / 2 - inset)
  const targetZ = THREE.MathUtils.lerp(span, -span, THREE.MathUtils.clamp(progress, 0, 1))
  // clip's outer leg near the spine, top poking out above the pages
  const x = -dims.w / 2 + CLIP.fromSpine + CLIP.width / 2
  const y = dims.h / 2 + CLIP.out - CLIP.height

  useFrame((_, dt) => {
    const g = group.current
    if (g) g.position.z = THREE.MathUtils.damp(g.position.z, targetZ, 8, Math.min(dt, 0.05))
  })

  return (
    <group ref={group} position={[0, 0, targetZ]}>
      {flight ? (
        <FlightBookmark x={x} y={dims.h / 2 + 0.008} z={0} flight={flight} />
      ) : (
        <mesh castShadow geometry={geometry} material={material} position={[x, y, 0]} />
      )}
      {ribbon && (
        // a little further from the spine than the clip, its tail leaning out over the pages
        <mesh
          geometry={satinRibbonGeometry()}
          material={satinRibbonMaterial(ribbon)}
          position={[x + CLIP.width * 0.9 + 0.006, dims.h / 2 - 0.004, 0.0015]}
          rotation={[-0.35, 0, -0.18]}
          raycast={() => null}
        />
      )}
      {checkout && <CheckoutTag text={checkout} x={x} y={dims.h / 2 + CLIP.out} />}
    </group>
  )
}

/**
 * The checkout tag (T-0150 Design §7): plum with cream text, hanging beside the clip just below its
 * top, facing the front cover like the zoomed book does, so it stays in the zoomed view (the
 * framing keeps room for the clip, CLIP_OUT) and reads like the cover's author line on a phone.
 */
const TAG = { w: 0.085, h: 0.028 }
function CheckoutTag({ text, x, y }: { text: string; x: number; y: number }) {
  const material = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 608
    c.height = 200
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#3a2346'
    ctx.beginPath()
    ctx.roundRect(4, 4, 600, 192, 34)
    ctx.fill()
    ctx.fillStyle = '#f4ead9'
    ctx.font = '700 112px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 304, 106, 568)
    return new THREE.MeshBasicMaterial({ map: toTexture(c), transparent: true, side: THREE.DoubleSide })
  }, [text])
  useEffect(() => () => {
    material.map?.dispose()
    material.dispose()
  }, [material])
  return (
    <mesh material={material} position={[x + CLIP.width / 2 + 0.003 + TAG.w / 2, y - 0.003 - TAG.h / 2, 0.0005]}>
      <planeGeometry args={[TAG.w, TAG.h]} />
    </mesh>
  )
}

// ---------------------------------------------------------------------------
// Medal: a bronze, silver or gold medal (read once, twice, three times or more) pinned to the bottom of the spine of a finished book.
// Its ribbon is painted on the spine texture (see paintSpine); the medal
// itself is a thin gold disc standing just proud of the spine.
// ---------------------------------------------------------------------------

const MEDAL_DEPTH = 0.0018

const medalMaterials = new Map<string, { face: THREE.MeshStandardMaterial; rim: THREE.MeshStandardMaterial }>()
export function getMedalMaterials(count: number) {
  // shared by every medal with the same metal and number, never disposed
  const tier = medalTier(count)
  const key = `${tier}:${count}`
  let mats = medalMaterials.get(key)
  if (!mats) {
    mats = {
      face: new THREE.MeshStandardMaterial({
        map: medalFaceTexture(tier, count),
        metalness: 0.55,
        roughness: 0.32,
        emissive: METALS[tier].dark,
        emissiveIntensity: 0.25,
      }),
      rim: new THREE.MeshStandardMaterial({ color: METALS[tier].rim, metalness: 0.7, roughness: 0.3 }),
    }
    medalMaterials.set(key, mats)
  }
  return mats
}

function Medal({ dims, count, rim = true, darts = false, out = 0 }: { dims: BookDims; count: number; rim?: boolean; darts?: boolean; out?: number }) {
  const { r, fromBottom } = medalLayout(dims)
  const metal = getMedalMaterials(count)
  // the darts look (D-0119): a tiny dartboard, outer ring once, inner ring twice, bullseye 3+
  const mats = darts ? { rim: metal.rim, face: dartsMedalMaterial(count) } : metal
  return (
    // spine is the -x face; the disc faces outwards along -x
    <group position={[-dims.w / 2 - out, -dims.h / 2 + fromBottom, 0]}>
      {/* on a phone just the face: the thin rim is one more draw for every finished book */}
      {rim && (
        <mesh castShadow material={mats.rim} position={[-MEDAL_DEPTH / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[r, r, MEDAL_DEPTH, 40, 1, true]} />
        </mesh>
      )}
      <mesh material={mats.face} position={[-MEDAL_DEPTH, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <circleGeometry args={[r, 40]} />
      </mesh>
    </group>
  )
}

