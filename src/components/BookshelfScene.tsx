import { ZOOM_MAX, clampZoom } from '#/lib/sceneMath'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { RefObject } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import type { Book, SortKey } from '#/lib/library'
import { SHELF, bookBodies, computeLayout, crownHeight, fitShelf, rowFloorY, rowTopY, topGap } from '#/lib/shelfLayout'
import { dropLayout, dropOrder } from '#/lib/shelfDrop'
import type { Drop } from '#/lib/shelfDrop'
import type { BookPose } from '#/lib/pose'
import { HAND_SIZE } from '#/lib/bookBuild'
import type { BookDims, DecorKind } from '#/lib/shelfLayout'
import { searchGlide } from '#/lib/searchGlide'
import { FOV, aimCamera, cameraZ, frameCase, newAim, parallaxTarget, topShareFor } from './cameraAim'
import { rowMiddleY, rowsToFill, shelfScrollY, viewStart } from '#/lib/tallCase'
import { LibraryLadder, ladderGrab } from './LibraryLadder'
import type { LadderAsks } from './LibraryLadder'
import { DROP_HALF, LADDER, bookSpot, ladderShows, ladderTarget, trayOrder } from '#/lib/libraryLadder'
import type { Spot } from '#/lib/libraryLadder'
import { usePhoneRoom } from './usePhoneRoom'
import type { PointerInput } from './cameraAim'
import {
  DEFAULT_INSPECT,
  headerShareOf,
  inspectPlacement,
  landscapeInspect,
  openScale,
  panelLeft,
  portraitInspect,
  reducedMotionCamera,
} from './inspectPlacement'
import type { InspectFrame, Placement } from './inspectPlacement'
import {
  buttonStep,
  clampPan,
  keyStep,
  keyTarget,
  arrowKeyDirection,
  mousePress,
  panEdges,
  sameEdges,
  scrollYOnTurn,
} from '#/lib/shelfPan'
import type { PanDirection, PanEdges } from '#/lib/shelfPan'
import { arrangementSeparators } from '#/lib/separators'
import type { ShelfLayout } from '#/lib/shelfLayout'
import { BookMesh, CLIP_OUT, RAINBOW, hasClip } from './BookMesh'
import { Decorations, FairyLights, ShelfPetContext, StillDecorations } from './Decorations'
import type { ShelfPetShows } from './creatures/ShelfPet'
import { BookNooks } from './BookNook'
import { EveningGlow } from './EveningGlow'
import { useSkyDots } from './StarSky'
import { SeriesDividers } from './SeriesDivider'
import { sleepReadIds } from '#/lib/sleepSeries'
import type { InspectTarget } from './BookMesh'
import { CASE_FRONT, WALL_FIRE, fireHole, ledgePlan, mantelAt, mugPlace, wallFront } from '#/lib/roomWall'
import type { WallHole } from '#/lib/roomWall'
import { WALL_PATTERN_H, WALL_WIDE, roomWallGeometry } from './roomWallGeometry'
import type { WallGlow } from './roomWallGeometry'
import { WallLedge } from './WallLedge'
import { FLOOR_TILE_METRES, FLOOR_TINT, WALLPAPER_REPEAT_M, WALL_TILE_M, floorTexture, wallPatternTexture, woodColour } from './textures'
import { lampShare } from '#/lib/daylight'
import { isNight, seasonOf, shelfLightLevel } from '#/lib/roomExtras'
import { keyLightPosition, roomLook, roomMoment, sunBeams } from '#/lib/roomMoment'
import type { RoomLook, RoomMoment } from '#/lib/roomMoment'
import { CLOUD_PUFFS, bookShelfLight, cloudSpot, halves } from '#/lib/bookcase'
import { Bookcase } from './Bookcase'
import { ShelfLightStrips } from './ShelfLight'
import { LAMP_AT, LAMP_SHADE_Y, RoomExtras, lampScale, lemonDecemberSpot, plantSpot } from './RoomExtras'
import { AlbumWallShelf, albumShelfSpot } from './AlbumWallShelf'
import { openAlbum } from './albums/openAlbum'
import { DogInRoom, dogGrab } from './dog/DogInRoom'
import { useDog } from './dog/DogContext'
import { CosyFloor, PILE_MAX, candleStand } from './CosyFloor'
import { EveningLights, RoomGlow, eveningLook, firePatch, drawnPatches, flameSpots, halos, lampPatch, shareOf, sunPatches } from './EveningLights'
import type { Halo } from './EveningLights'
import { cosyFloorLayout } from './cosyFloorSpot'
import { galleryCovers, upNextPile } from '#/lib/gallery'
import { HolidaySuitcase } from './HolidaySuitcase'
import { GardenVase, useVaseToday } from './garden/GardenVase'
import { ReadingStack } from './ReadingStack'
import { cameraLift, shelfNudges, stackCameraOffset, stackScrollY, stackSpan } from '#/lib/shelfNudges'
import { DEFAULT_ROOM, drawnDecor } from '#/lib/room'
import { ABOVE_CASE, CosyExtras } from './CosyExtras'
import { FIRE_BELOW_C, MUG, currentBook, fireLit, mugSpot, mugState, wreathShelfSpot } from '#/lib/cosyRoom'
import { shinesIn, windowView } from '#/lib/weather'
import { lookSeason, windowSeason } from '#/lib/seasonLook'
import { christmasDays, christmasRoom, christmasYear, litCandles, openDoors, roomDecorations, windowSnow } from '#/lib/christmas'
import { localDay } from '#/lib/library'
import { bedtimeLook, bedtimePreviewRead } from '#/lib/bedtime'
import type { LemonStage } from '#/lib/lemonTree'
import { justReadBook, neighbourTips } from '#/lib/shelfLife'
import type { EarnedBookend } from '#/lib/shelfLife'
import { Bookends, SlimCases } from './ShelfLife'
import { ShelfTreasures } from './ShelfTreasures'
import type { TreasurePlace } from '#/lib/shelfTreasures'
import type { ShelfArrangeMode } from './ShelfTreasures'
import { ChristmasRoom, WREATH_ROOM, cabinetInFireplaceSpot, wreathTopX } from './ChristmasRoom'
import { RoomTaps } from './RoomTaps'
import { lampLit, lampTap } from '#/lib/roomTaps'
import type { LampSwitch } from '#/lib/roomTaps'
import { CelebrationRoom, peeksAtFire, shoeSpot, standingPieces } from './CelebrationRoom'
import { ShelfPepernoten } from './ShelfPepernoten'
import { sintPreviewRead } from './SintCorner'
import { PEPERNOOT_FLOOR_CLEAR, pepernotenToday, rowsInView, sintRoomTouches } from '#/lib/sinterklaasShoe'
import type { SintRecord } from '#/lib/sintStore'
import { useCelebrationSettings } from './useCelebrations'
import { isOn, roomTouches } from '#/lib/celebrations'
import type { Weather } from '#/lib/weather'
import { DartsRoom, cabinetTop } from './darts/DartsRoom'
import type { DartsNightRoom, RoomTrophy } from './darts/DartsRoom'
import { DartsLookContext } from './darts/DartsLook'
import type { DartsLookState } from './darts/DartsLook'
import type { Board } from '#/lib/darts/board'
import type { Room as RoomChoice, WallPattern, Wallpaper } from '#/lib/room'
import { CassetteContext } from './podcasts/CassetteCorner'
import type { CassetteShows } from './podcasts/CassetteCorner'
import type { ToReadPart } from '#/lib/toRead'
import { rowAt } from '#/lib/shelfDrop'
import { PHONE_OR_TOUCH_QUERY, UPRIGHT_ASPECT, isPhoneLayout } from '#/lib/phoneLayout'

export interface SceneDarts {
  /** the darts look is on (dartsLookOn): her flights and the nook trophies */
  look: DartsLookState | null
  /** the room pieces, from the kick-off day */
  room: { board: Board; dart: string; trophies: RoomTrophy[]; night?: DartsNightRoom | null; dayRoom?: boolean; sign?: string | null; festive?: readonly string[] | null } | null
  onBoard: () => void
  onTrophy: (t: RoomTrophy | null) => void
}

/** The To read bookcase's parts, for the scene (T-0259). */
export interface ToReadShelf {
  /** `full`: the pile has 15 or more, its sign turns warm amber */
  parts: Array<{ part: ToReadPart; ids: string[]; sign: string; full?: boolean }>
  /** a book let go: in its own part `from === to` (`order` is the new arrangement), else a move between parts */
  onDrop: (id: string, from: ToReadPart, to: ToReadPart, order: string[]) => void
  /** a link to one part (an old Someday link): the view goes to that part's first shelf when the bookcase opens */
  focus?: ToReadPart
}

export interface BookshelfSceneProps {
  books: Book[]
  /** her whole shelf, whatever the filter (sleep reads too): what bedtime reads its pillow book from (T-0226) */
  shelf?: Book[]
  /**
   * The digital look (Hanna, 2 Dec): on the Digital bookcase or a digital-only filter (digitalView),
   * e-books stand as e-readers and audiobooks as CD cases; off, every book is a paper book.
   * Left out: the digital look.
   */
  digital?: boolean
  /**
   * The Someday bookcase's dreamy look (Hanna, 10 December 2026, T-0186): soft lilac wood, a
   * sky-blue back and little clouds and stars on top. Left out: her own wood.
   */
  dreamy?: boolean
  /**
   * The To read bookcase in parts (T-0259): the pile, the moonlit sleep reads (left out when none
   * waits) and the pale cloud Someday, top to bottom, each with its sign. A drop is handed to
   * `onDrop` (instead of onReorder) with the part it came from and the part it landed in.
   */
  toRead?: ToReadShelf | null
  /** what the shelf is filtered to and which bookcase shows (any string that changes with them): on a computer a change scrolls to its first book's shelf (D-0134) */
  viewKey?: string
  selectedId: string | null
  inspect: RefObject<InspectTarget>
  onSelect: (id: string | null) => void
  onReorder: (ids: string[]) => void
  /**
   * A book was dropped on a lying book or its pile (D-0073 §4): it joins the pile,
   * so it is laid flat. The only time a pose is set for her (D-0044 §9).
   */
  onLayFlat?: (id: string) => void
  /**
   * The pose the open book is really drawn in, each time that changes (D-0073 §3).
   * The panel says so when it is not the pose she picked, which is how she learns
   * that this bookcase has no shelf with room for it.
   */
  onPoseDrawn?: (pose: BookPose | null) => void
  /** the sort last applied to the shelf; 'status' puts book nooks between the groups */
  arrangement?: SortKey | null
  /** share of the screen height covered by the details sheet on phones (0..1) */
  sheet?: RefObject<number>
  /** a search is on: the ids of the books that match it (the rest dim) */
  highlight?: Set<string> | null
  /** how far zoomed in: 1 is the whole case, up to ZOOM_MAX */
  zoom?: number
  onZoom?: (zoom: number) => void
  /** height of the header over the top of the scene, in CSS px (phones keep the case below it) */
  topInset?: number
  /** her room: the wood, the wallpaper and the decorations (Make the room yours) */
  room?: RoomChoice
  /** the favourite creature on the shelf (T-0033), or null when none is picked */
  shelfPet?: ShelfPetShows | null
  /** darts (T-0151): the darts look, and the wall board and trophy cabinet from the kick-off day */
  darts?: SceneDarts | null
  /** the lemon tree (D-0131): its stage and lemons, worked out from all her books, and what a tap does */
  lemon?: { stage: LemonStage; lemons: number; onTap?: () => void } | null
  /** the streak candle on the window's sill (T-0195) */
  candle?: { lit: boolean; onTap: () => void } | null
  /** her podcasts (5 Dec 2026): a cassette player with a tape per podcast, its light on for a new episode */
  podcasts?: CassetteShows | null
  /** another page lies over the shelf: stop drawing it until it's shown again */
  paused?: boolean
  /** the browser dropped the 3D drawing (WebGL context lost), e.g. when a phone runs out of memory */
  onContextLost?: () => void
  /** called once, when the first picture of the room has been drawn */
  onDrawn?: () => void
  /** zoomed in: whether the shelf can move sideways and whether it is at an end; called when that changes */
  onPan?: (edges: PanEdges) => void
  /** the scene puts a function here that moves the shelf one ‹ › step to the left (-1) or right (1) */
  panControl?: RefObject<((direction: PanDirection) => void) | null>
  /** her town's weather for the weather window (useWeather), or null: the window shows day and night (D-0111) */
  weather?: Weather | null
  /** BOOKS B: something covers the shelf (the Add or scan dialog): new books wait to drop until it closes */
  holdDrops?: boolean
  /** BOOKS B: the bookends she has earned (earnedBookends), mixed in with the animal ones */
  bookends?: EarnedBookend[]
  /** her shelf treasures that stand on the shelf (shelfTreasures: the 12 newest), each after its book */
  treasures?: readonly TreasurePlace[]
  /**
   * Arrange treasures (Hanna, 5 Dec 2026): while it is on, a tap (or a press) on a treasure picks it
   * up, and a tap on a book, or letting go over one, puts the picked one right after that book.
   * Books don't open meanwhile and can't be dragged.
   */
  arrange?: ShelfArrangeMode | null
  /**
   * How strongly the fire glows, each time that changes: 0 when it is out, 1 in the evening, weaker on a cold day.
   * The page lays the fire's still amber glow over the room with it (T-0144 Design).
   */
  onFireGlow?: (glow: number) => void
  /** an upright phone that scrolls: whether the view is at the floor (her basket), called when that changes (T-0154 review) */
  onFloor?: (state: FloorState) => void
  /** the scene puts a function here that eases the shelf's scroll down to the floor or back up to the books */
  floorControl?: RefObject<((to: 'floor' | 'books') => void) | null>
  /**
   * The scene puts a function here for a pick in shelf search (T-0243): the view glides to the book
   * and then it comes out as on a tap. It returns false when the book isn't on this bookcase.
   */
  searchGlideControl?: RefObject<((id: string) => boolean) | null>
  /**
   * Her Sinterklaas weeks (Hanna, 5 December 2026): her record (shoe evenings, pepernoten) and what
   * a tap on a pepernoot does (that day's pepernoot `i`). Left out: no pepernoten, no shoe evenings.
   */
  sint?: { rec: SintRecord | undefined; onCollect: (day: string, i: number) => void } | null
}

/** Where the upright phone's scroll is, for the 🐾 button: shown only when `portrait && scrolls`. */
export interface FloorState {
  portrait: boolean
  scrolls: boolean
  atFloor: boolean
}

// in sceneMath.ts, without three.js, for the page around the shelf (T-0271)
export { ZOOM_MAX, clampZoom }

/** whether she asked her device for less motion; the camera then jumps instead of gliding (T-0026) */
/** The phone's page bar height in px (0 where there is none), kept up to date on resize. */
/** On an upright phone the round 📖 button covers the screen's left this far (px), the round buttons its right. */
const PHONE_LEFT_COVER_PX = 80
const PHONE_RIGHT_COVER_PX = 80

function useBottomBar(): number {
  const [px, setPx] = useState(0)
  useEffect(() => {
    const measure = () => setPx(Math.round(document.querySelector('.bottom-bar')?.getBoundingClientRect().height ?? 0))
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])
  return px
}

function useReducedMotion() {
  const reduced = useRef(false)
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!m) return
    const on = () => {
      reduced.current = m.matches
    }
    on()
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return reduced
}

/**
 * Phones get a lighter version of the room: no shadows and at most 1.5
 * pixels per screen point, so a full shelf fits in a phone's graphics memory (#181) and
 * scrolling stays smooth.
 */
function useLite() {
  const [lite, setLite] = useState(false)
  useEffect(() => {
    const m = window.matchMedia(PHONE_OR_TOUCH_QUERY)
    const on = () => setLite(m.matches)
    on()
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return lite
}

/**
 * The clock the cosy room extras follow (D-0045): read in one place and
 * re-read every minute, so evening arrives by itself and midnight stays night.
 */
function useRoomClock(on: boolean) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    if (!on) return
    setNow(new Date())
    const t = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(t)
  }, [on])
  return now
}

/** what kind of pointer moved last, and whether a finger is on the screen (T-0037) */
function usePointerInput() {
  const input = useRef<PointerInput>({ kind: 'mouse', touching: false })
  useEffect(() => {
    const touches = new Set<number>()
    const seen = (e: PointerEvent) => {
      input.current.kind = e.pointerType
      if (e.pointerType === 'touch' && e.type === 'pointerdown') touches.add(e.pointerId)
      input.current.touching = touches.size > 0
    }
    const ended = (e: PointerEvent) => {
      touches.delete(e.pointerId)
      input.current.touching = touches.size > 0
    }
    // capture: the shelf's own handlers can't hide an event from it
    window.addEventListener('pointerdown', seen, true)
    window.addEventListener('pointermove', seen, true)
    window.addEventListener('pointerup', ended, true)
    window.addEventListener('pointercancel', ended, true)
    return () => {
      window.removeEventListener('pointerdown', seen, true)
      window.removeEventListener('pointermove', seen, true)
      window.removeEventListener('pointerup', ended, true)
      window.removeEventListener('pointercancel', ended, true)
    }
  }, [])
  return input
}

export function BookshelfScene(props: BookshelfSceneProps) {
  const lite = useLite()
  const room = props.room ?? DEFAULT_ROOM
  // the cosy room extras (D-0045): the clock only ticks while Day & night or the season is on
  const clock = useRoomClock(room.dayNight || room.seasonal || room.plant || room.weatherWindow || room.mug || room.frames || room.fireplace || !!props.sint)
  // the light follows the real day (D-0168); with Day & night off it is always the same
  const moment = useMemo(() => (room.dayNight ? roomMoment(clock) : null), [room.dayNight, clock])
  return (
    <>
    <Canvas
      // another page (Dashboard, Challenges, Calendar) covers the shelf: don't keep drawing it
      frameloop={props.paused ? 'never' : 'always'}
      shadows={lite ? false : 'soft'}
      // 1.5 pixels per screen point on a phone: sharp titles, still much lighter than the screen's own 2–3
      dpr={lite ? [1, 1.5] : [1, 2]}
      camera={{ fov: FOV, near: 0.05, far: 60, position: [0, 0.7, 4] }}
      gl={{ antialias: !lite, toneMapping: THREE.ACESFilmicToneMapping }}
      style={{ touchAction: 'none' }}
    >
      <color attach="background" args={['#2a1f18']} />
      <fog attach="fog" args={['#2a1f18', 6, 14]} />
      <ContextLoss onLost={props.onContextLost} />
      {props.onDrawn && <FirstPicture onDrawn={props.onDrawn} />}
      <Scene {...props} lite={lite} clock={clock} moment={moment} />
    </Canvas>
    <EveningGlow look={roomLook(moment)} phone={lite} />
    </>
  )
}

/** Says once that the room is drawn: at the second frame, so the first one is on the screen. */
function FirstPicture({ onDrawn }: { onDrawn: () => void }) {
  const frames = useRef(0)
  useFrame(() => {
    if (frames.current < 2 && ++frames.current === 2) onDrawn()
  })
  return null
}

/** Tells the page when the browser drops the 3D drawing, so it can say so instead of showing an empty room. */
function ContextLoss({ onLost }: { onLost?: () => void }) {
  const gl = useThree((s) => s.gl)
  useEffect(() => watchContextLoss(gl.domElement, () => onLost?.()), [gl, onLost])
  // in the dev server only: the renderer, so a check can read its draw calls and triangles (T-0227)
  useEffect(() => {
    if (import.meta.env.DEV) (window as unknown as { __shelfGl?: THREE.WebGLRenderer }).__shelfGl = gl
  }, [gl])
  return null
}

/** Calls `onLost` when the canvas loses its WebGL context; returns the clean-up. */
export function watchContextLoss(canvas: HTMLCanvasElement, onLost: () => void) {
  const lost = () => onLost()
  canvas.addEventListener('webglcontextlost', lost)
  return () => canvas.removeEventListener('webglcontextlost', lost)
}

interface DragState {
  id: string
  order: string[]
  /** the drop is on a lying book or its pile, so letting go lays this book flat (D-0073 §4) */
  lay?: boolean
  /** the To read part it would land in (T-0259), by its index in toRead.parts */
  part?: number
}

function Scene({
  books,
  shelf,
  selectedId,
  inspect,
  onSelect,
  onReorder,
  onLayFlat,
  onPoseDrawn,
  arrangement,
  sheet,
  highlight = null,
  zoom = 1,
  onZoom,
  topInset = 0,
  room: roomChoice,
  paused = false,
  onPan,
  panControl,
  onFloor,
  floorControl,
  searchGlideControl,
  shelfPet = null,
  darts = null,
  lemon = null,
  candle = null,
  podcasts = null,
  lite = false,
  clock,
  weather = null,
  onFireGlow,
  bookends: earnedEnds,
  treasures,
  arrange = null,
  holdDrops = false,
  digital = true,
  dreamy = false,
  toRead = null,
  viewKey = '',
  sint = null,
  moment,
}: BookshelfSceneProps & { lite?: boolean; clock: Date; moment: RoomMoment | null }) {
  const [hovered, setHoveredState] = useState<string | null>(null)
  // a mouse drag on the empty wall is moving the shelf (T-0025); books don't lift under it meanwhile
  const [wallPanning, setWallPanningState] = useState(false)
  const wallPanRef = useRef(false)
  const setWallPanning = useCallback((on: boolean) => {
    wallPanRef.current = on
    if (!on) pointingStale.current = true
    setWallPanningState(on)
  }, [])
  // the shelf book under her pointer, for the ladder (D-0160). A pile book has the same id as its
  // shelf copy and both lift, so the pile reports through `setHovered` and only the shelf sets this
  const pointing = useRef<string | null>(null)
  /** she dragged the wall: what is under the pointer has to be looked up again */
  const pointingStale = useRef(false)
  const setHovered = useCallback((id: string | null) => {
    pointing.current = null
    if (id && wallPanRef.current) return
    setHoveredState(id)
  }, [])
  const setShelfHovered = useCallback(
    (id: string | null) => {
      setHovered(id)
      if (!wallPanRef.current) pointing.current = id
    },
    [setHovered],
  )
  const [drag, setDrag] = useState<DragState | null>(null)
  // handlers read the ref so back-to-back pointer events never see stale state
  const dragRef = useRef<DragState | null>(null)
  const updateDrag = useCallback((d: DragState | null) => {
    dragRef.current = d
    setDrag(d)
  }, [])
  const pending = useRef<{ id: string; x: number; y: number; t: number; touch: boolean } | null>(null)
  /** two fingers are, or were, on the screen: until both are off, neither is a press on a book */
  const pinching = useRef(false)
  const dragPoint = useRef(new THREE.Vector3())
  const gl = useThree((s) => s.gl)

  const byId = useMemo(() => new Map(books.map((b) => [b.id, b])), [books])
  const ordered = useMemo(
    () =>
      drag
        ? drag.order
            .map((id) => byId.get(id))
            .filter((b): b is Book => !!b)
            // dropping it on a pile lays it down, so show it lying there before she lets go
            .map((b) => (drag.lay && b.id === drag.id ? { ...b, pose: 'flat' as const } : b))
        : books,
    [drag, books, byId],
  )
  // every book's shape and size, worked out once from her WHOLE library, so it is the same on every bookcase (D-0158)
  const library = shelf ?? books
  const bodies = useMemo(() => bookBodies(library), [library])
  const clipColors = useMemo(() => rainbowClips(books), [books])
  const reducedMotion = useReducedMotion()
  const sleepIds = useMemo(() => sleepReadIds(books), [books])
  const size = useThree((s) => s.size)
  const aspect = size.width / Math.max(1, size.height)
  const portrait = aspect < UPRIGHT_ASPECT
  // the phone's narrow case, or the case built against the wall wherever the ladder may stand (D-0160, D-0161)
  const phone = usePhoneRoom() || portrait
  const builtIn = !phone
  /** the cornice the computer's view takes in; a phone's framing leaves its low crown out, as before */
  const crownInView = builtIn ? crownHeight(true) : 0
  // one object, updated in place every frame as the sheet is dragged
  const inspectFrame = useMemo<InspectFrame>(() => ({ ...DEFAULT_INSPECT }), [])
  const headerShare = headerShareOf(topInset, size.height)
  // a phone held sideways keeps the sheet (T-0270)
  const touch = useMemo(() => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches, [])
  useFrame(() => {
    // the open book's paper clip, as a share of its height: the framing makes room for it (T-0037)
    const openBook = selectedId ? byId.get(selectedId) : undefined
    const openH = (selectedId && layout.dims.get(selectedId)?.h) || 0
    const clip = openBook && openH > 0 && hasClip(openBook) ? CLIP_OUT / openH : 0
    // a pocket book is smaller in her hand than a tall hardcover (D-0158); the camera reads the same frame
    const openBody = selectedId ? layout.bodies.get(selectedId) : undefined
    const hand = openBody ? HAND_SIZE[openBody.shape] : 1
    // and a tall one is drawn nearer and smaller, so it looks the same without the camera stepping far back
    inspectFrame.scale = openScale(openH, hand)
    if (portrait) {
      portraitInspect(inspectFrame, sheet?.current ?? 0.45, aspect, headerShare, clip)
      inspectFrame.fill *= hand
      return
    }
    // not portrait: clear of the panel at the side, or of the sheet on a small screen (T-0037)
    const { width, height } = size
    const isSheet = isPhoneLayout(width, height, touch)
    landscapeInspect(
      inspectFrame,
      {
        width,
        height,
        top: headerShare * height,
        right: isSheet ? width : panelLeft(width),
        bottom: isSheet ? height * (1 - (sheet?.current ?? 0.45)) : height,
      },
      clip,
    )
    inspectFrame.fill *= hand
  })
  const separators = useMemo(() => arrangementSeparators(ordered, arrangement), [arrangement, ordered])
  // on a darts day the darts corner takes the fireplace's place (Hanna, 29 November): the room is
  // drawn as if the fireplace were off, her setting stays as it is
  const dayRoom = !!darts?.room?.dayRoom
  const room = useMemo(() => {
    const r = roomChoice ?? DEFAULT_ROOM
    return dayRoom && r.fireplace ? { ...r, fireplace: false } : r
  }, [roomChoice, dayRoom])
  // in December the lemon tree stands left of her basket: the computer's view takes it in
  const lemonLeft = !!room.plant && room.seasonal && christmasRoom(clock)
  // the case's width: the phone's narrow case, or on a computer a fixed width where the spines read
  // (25–30 books a shelf), with at least as many shelves as fill the view from the floor strip to
  // the header; more books add shelves, never width (D-0134)
  const fit = useMemo(() => {
    const base = fitShelf(ordered, aspect, separators, digital, size.width, builtIn)
    if (portrait) return { ...base, digital, bodies }
    const f = frameCase(base.innerWidth + SHELF.side * 2, 0, aspect, false, 1, topInset / Math.max(1, size.height), { stack: 0, widthPx: size.width, lemonLeft })
    const minRows = rowsToFill({ floorY: f.floorY ?? 0, viewH: f.viewH, topShare: topShareFor(topInset / Math.max(1, size.height)), rowHeight: SHELF.rowHeight, board: SHELF.board, base: SHELF.base, crown: crownInView, least: base.minRows })
    return { ...base, minRows, digital, bodies }
  }, [ordered, aspect, separators, digital, bodies, size.width, size.height, portrait, topInset, lemonLeft, builtIn, crownInView])
  // the decorations only (not the wood or Detailed books), so switching those moves nothing
  // eslint-disable-next-line react-hooks/exhaustive-deps
  // her podcasts' cassette player comes right after the shelf pet, so it always gets a shelf
  const hasTapes = !!podcasts?.tapes.length
  const decorKinds = useMemo<DecorKind[]>(
    () => [...(shelfPet ? (['shelf-pet'] as const) : []), ...(hasTapes ? (['cassette'] as const) : []), ...drawnDecor(room)],
    [room.decor, room.mug, shelfPet, hasTapes],
  )
  // life on the shelf (BOOKS B): her just-read book face-out for a week, gap piles, leaning books,
  // bookends and slim CD cases, all worked out by the layout when drawn (never saved, D-0044)
  const lifeDay = localDay(clock)
  const justRead = useMemo(() => justReadBook(books, lifeDay)?.id, [books, lifeDay])
  const earnedKey = (earnedEnds ?? []).join()
  const treasureKey = (treasures ?? []).map((t) => `${t.key ?? t.kind}:${t.kind}:${t.bookIds.join('+')}`).join()
  // Arrange treasures: read in the pointer handlers as it is now
  const arrangeRef = useRef(arrange)
  arrangeRef.current = arrange
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const life = useMemo(() => ({ justRead, earned: earnedEnds ?? [], treasures: treasures ?? [] }), [justRead, earnedKey, treasureKey])
  // the To read bookcase's parts (T-0259); while a book is lifted it counts in the part it would land in
  const dragId = drag?.id
  const dragPart = drag?.part
  const partIds = useMemo(() => {
    if (!toRead) return null
    const ids = toRead.parts.map((p) => p.ids.filter((id) => id !== dragId))
    if (dragId !== undefined) {
      const home = toRead.parts.findIndex((p) => p.ids.includes(dragId))
      const into = dragPart ?? home
      if (into >= 0) ids[into] = [...ids[into], dragId]
    }
    return ids
  }, [toRead, dragId, dragPart])
  const layout = useMemo(() => computeLayout(ordered, fit, separators, decorKinds, life, partIds), [ordered, fit, separators, decorKinds, life, partIds])
  // taken out: its neighbours on the shelf tip slightly into the gap (BOOKS B)
  const tips = useMemo(() => {
    const open = selectedId ? layout.slots.get(selectedId) : undefined
    if (!selectedId || !open || open.pose !== 'standing') return new Map<string, number>()
    const row = ordered
      .map((b) => ({ id: b.id, slot: layout.slots.get(b.id), d: layout.dims.get(b.id) }))
      .filter((r) => r.slot && r.d && r.slot.row === open.row && r.slot.pose === 'standing' && (r.id === selectedId || Math.abs(r.slot.lean ?? 0) < 0.01))
      .sort((a, b) => a.slot!.x - b.slot!.x)
      .map((r) => ({ id: r.id, t: r.d!.t, h: r.d!.h }))
    return neighbourTips(row, selectedId)
  }, [selectedId, layout, ordered])
  // a newly added book drops gently into its place; a batch falls one after another, like rain
  const seenIds = useRef<Set<string> | null>(null)
  const drops = useMemo(() => {
    const out = new Map<string, number>()
    const seen = seenIds.current
    if (seen) {
      const fresh = books.filter((b) => !seen.has(b.id) && Date.now() - (b.addedAt ?? 0) < 60_000).sort((a, b) => a.addedAt - b.addedAt)
      fresh.forEach((b, i) => out.set(b.id, i * 0.14))
    }
    seenIds.current = new Set(books.map((b) => b.id))
    return out
  }, [books])
  const dropSkip = useRef(false)
  // held while a dialog or another page covers the shelf (or the scene is paused), read every frame
  const dropHold = useRef(false)
  dropHold.current = holdDrops || paused
  useEffect(() => {
    dropSkip.current = false
  }, [drops])
  // tell the panel which pose the open book really got, so it can say when this bookcase
  // has no shelf with room for the one she picked (D-0073 §3)
  useEffect(() => {
    if (!onPoseDrawn) return
    onPoseDrawn(selectedId ? (layout.slots.get(selectedId)?.pose ?? null) : null)
  }, [onPoseDrawn, selectedId, layout])
  // Detailed books (D-0158): books in their own shapes, or the simple blocks, on any device
  const detailed = room.detailedBooks
  // the cosy room extras (D-0045): the clock comes from BookshelfScene, shared with the evening glow
  // how far the evening's lights are on: they come on in the last ten minutes before sunset (T-0286 review)
  const lamps = moment?.lamps ?? 0
  const night = lamps > 0
  const quiet = moment?.night ?? 0
  // the floor lamp's own switch (T-0287): only her tap changes it, it is not saved, and the evening gliding on
  // or off never lights a lamp she put out. One she lit by day follows the evening again once that has come
  const [lampSwitch, setLampSwitch] = useState<LampSwitch>(null)
  const lampOn = lampLit(lampSwitch, lamps)
  useEffect(() => {
    if (lamps === 1) setLampSwitch((s) => (s === 'on' ? null : s))
  }, [lamps])
  const look = useMemo(() => roomLook(moment), [moment])
  const hour = moment?.part ?? roomMoment(clock).part
  // bedtime (the tray and pillow, her dog asleep) keeps its own clock: from 19:00 to 07:00 (D-0168)
  const bedtime = room.dayNight && isNight(clock)
  const anyExtra = room.readingCorner || room.plant || room.seasonal
  // the lemon tree grows with the months her pile shrank (D-0131): a sprout until it is told otherwise
  const tree = lemon ?? { stage: 'sprout' as const, lemons: 0 }
  // the shelf nudges (D-0106): worked out in one pure function, the scene only reads its answer
  const nudges = useMemo(
    () => // the book she is reading: only its ribbon, no glow (Hanna, 17 December 2026)
      shelfNudges(books, { readingGlow: false, seriesGaps: room.seriesGaps, readingSpot: room.readingSpot }),
    [books, room.seriesGaps, room.readingSpot],
  )
  // the stack's books, and the room the camera leaves above the crown while it shows (D-0106 §6)
  const stackDims = useMemo(() => nudges.stack.map((id) => layout.dims.get(id)).filter((d): d is BookDims => !!d), [nudges.stack, layout.dims])
  // the rolling ladder (D-0134 §4): with her switch on, and never on a phone, where it stood in front
  // of her books (D-0160). Her Now-reading books ride on its tray, most recently read on top, so
  // no stack lies on top of the case: not with the switch off, and not on a phone either
  const ladderOn = ladderShows(room.ladder !== false, phone)
  const trayIds = useMemo(() => (ladderOn ? trayOrder(books, nudges.stack) : []), [ladderOn, books, nudges.stack])
  const pileHeight = useMemo(() => trayIds.reduce<number | null>((h, id) => (h ?? 0) + (layout.dims.get(id)?.t ?? 0), null), [trayIds, layout.dims])
  const noStack = ladderOn || phone || room.ladder === false
  const crownStack = noStack ? [] : nudges.stack
  const stackOffset = noStack ? 0 : stackCameraOffset(room.readingSpot, stackDims)
  // the Now-reading stack draws each of its books with the shelf book's own materials
  const sharedMaterials = useMemo(() => new Map<string, THREE.Material[]>(), [])
  const season = useMemo(() => seasonOf(clock), [clock])
  // the cosy book room (D-0111): the weather is one more input to the same clock, never read in a piece
  const anyCosy = room.weatherWindow || room.mug || room.frames || room.fireplace
  const view = useMemo(() => windowView({ town: room.weatherTown, weather, now: clock }), [room.weatherTown, weather, clock])
  // her star sky through the window at night (TODO LIST parts 12–13): tonight's season's stars
  const skyStars = useSkyDots(books)
  const fire = room.fireplace && fireLit({ now: clock, weatherWindow: room.weatherWindow, view })
  const colder = room.weatherWindow && view.live && view.tempC !== undefined && view.tempC < FIRE_BELOW_C
  // on a cold day it already burns; else it flares up as it gets dark
  const fireUp = colder ? 1 : Math.round(lampShare(clock) * 20) / 20
  const fireGlow = fire ? Math.max(colder ? 0.6 : 0, Math.round(lampShare(clock) * 20) / 20) : 0
  const onFireGlowRef = useRef(onFireGlow)
  onFireGlowRef.current = onFireGlow
  useEffect(() => onFireGlowRef.current?.(fireGlow), [fireGlow])
  useEffect(() => () => onFireGlowRef.current?.(0), [])
  const mug = mugState(clock)
  // bedtime (T-0226): every evening with Day & night on, by the room's own evening rule; the sleep read of the evening on a pillow
  const bedtimeKey = `${localDay(clock)}|${clock.getHours() >= 7}|${room.dayNight}`
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const bed = useMemo(() => bedtimeLook(shelf ?? books, clock, room.dayNight, bedtimePreviewRead()), [shelf, books, bedtimeKey, bedtime])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  // the gallery wall (T-0239): her best-rated covers from her whole shelf; they change when she rates or finishes one
  const whole = shelf ?? books
  const galleryBooks = useMemo(() => (room.frames ? galleryCovers(whole, portrait ? 1 : 3) : []), [room.frames, whole, portrait])
  const dogApi = useDog()
  const dogColours = dogApi?.met ? dogApi.colours : null
  // the cosy floor (T-0239): her first Up next books lie in a pile in front of the case
  // where it lies on a computer: clear of her dog's things and the season's pieces (cosyFloorSpot)
  const cosyAt = useMemo(() => cosyFloorLayout(Math.round(layout.caseWidth * 100) / 100, builtIn), [layout.caseWidth, builtIn])
  const pile = useMemo(() => (room.cosyFloor ? upNextPile(whole, portrait ? PILE_MAX.phone : PILE_MAX.desk) : []), [room.cosyFloor, whole, portrait])
  // warm evenings (T-0240): candles on the tea tray (three, two on a phone; on the blanket's right
  // end when there is no tray; the upright phone has neither, so no candles), lit with the fairy lights
  // in the evening. With Fairy lights & candles off none of it shows, at any hour (T-0240 review)
  const stand = useMemo(() => (room.cosyFloor && !portrait ? candleStand(cosyAt) : null), [room.cosyFloor, portrait, cosyAt])
  const evening = eveningLook({ on: room.eveningGlow, night, lite, stand: !!stand })
  const glowLit = evening.lit
  const candleN = evening.candles
  const candleFlames = useMemo(() => (stand ? flameSpots(stand, candleN) : []), [stand, candleN])
  const lampShade = useMemo((): [number, number, number] | null => {
    if (!room.readingCorner || portrait) return null
    const [x, , z] = LAMP_AT(layout.caseWidth / 2, SHELF.depth / 2, builtIn)
    return [x, LAMP_SHADE_Y * lampScale(builtIn), z]
  }, [room.readingCorner, portrait, layout.caseWidth, builtIn])
  // Christmas (D-0113): the doors, decorations and wreath from her reading days and the room's clock
  const xmasDay = localDay(clock)
  const xmas = room.seasonal && christmasRoom(clock)
  const candles = room.seasonal ? litCandles(xmasDay) : null
  const xmasDays = useMemo(() => (xmas ? christmasDays(books) : null), [xmas, books])
  const doorsOpen = xmasDays ? openDoors(xmasDays, christmasYear(xmasDay), xmasDay) : 0
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const xmasDecor = useMemo(() => (xmasDays ? roomDecorations(xmasDays, xmasDay) : []), [xmasDays, xmasDay])
  const snow = windowSnow(view, xmas)
  // the season outside the window (Hanna, 5 December 2026), from its first day; the Christmas snow comes on top
  const windowLook = useMemo(() => windowSeason(lookSeason(xmasDay), view), [xmasDay, view])
  // the celebration days (Hanna, 29 November 2026): small touches from the date and her device-side settings
  const celebrationSettings = useCelebrationSettings()
  const sintOn = !!sint && isOn('sinterklaas', celebrationSettings)
  // her Sinterklaas weeks (Hanna, 5 December 2026): the Pieten, and her shoe on a shoe evening and the morning after
  const touches = useMemo(() => [...new Set([...roomTouches(clock, celebrationSettings), ...sintRoomTouches(clock, sint?.rec, sintOn)])], [clock, celebrationSettings, sint?.rec, sintOn])
  // the pepernoten hiding between the books on a reading day in the Sinterklaas weeks
  const sintDay = localDay(clock)
  const readToday = useMemo(() => sintOn && (sintPreviewRead() || christmasDays(books).has(sintDay)), [sintOn, books, sintDay])
  const pepernoten = useMemo(() => (sintOn ? pepernotenToday(sintDay, readToday, sint?.rec) : []), [sintOn, sintDay, readToday, sint?.rec])
  // on 5 December her dog sits by the shoe (on a computer, where the shoe stands on the floor)
  const sintEve = sintOn && sintDay.slice(5) === '12-05'
  const reading = useMemo(() => (room.mug ? currentBook(books, sleepIds)?.id : undefined), [room.mug, books, sleepIds])

  // keep the case size stable while dragging so the camera doesn't jump around
  const stableLayout = useRef<ShelfLayout>(layout)
  if (!drag) stableLayout.current = layout
  const caseLayout = drag ? stableLayout.current : layout
  // on an upright phone in December the small lemon tree stands on top of the case: kept free there
  /** the crown's top, where things stand on the case */
  const crownTop = caseLayout.caseHeight + crownHeight(builtIn)
  const lemonTop = room.plant && xmas && portrait ? lemonDecemberSpot(caseLayout.caseWidth, caseLayout.caseHeight, true).at[0] : null
  // the Now-reading stack's edges on the crown: the mug and the Christmas pieces keep clear of it (T-0153)
  const stackEdges = useMemo(() => (crownStack.length > 0 ? stackSpan(caseLayout.innerWidth, stackDims) : null), [crownStack.length, caseLayout.innerWidth, stackDims])
  const mugSpotAt = useMemo(() => {
    const at = room.mug ? mugSpot(caseLayout, reading, stackEdges, builtIn) : null
    // a phone's shelves without room for the mug have none for the Advent wreath either: right of it on the case then
    return at && portrait && candles !== null && at.y >= caseLayout.caseHeight ? { ...at, x: Math.max(at.x, wreathTopX({ caseWidth: caseLayout.caseWidth }) + WREATH_ROOM + MUG.reach / 2) } : at
  }, [room.mug, caseLayout, reading, stackEdges, builtIn, portrait, candles])
  // the trophy cabinet in the fireplace's place (a darts day, or her fireplace off): the Advent wreath
  // stands on it and the stockings are put away, darts day or not (Hanna, 30 November)
  const cabinetAtFire = cabinetInFireplaceSpot({ dartsCorner: !!darts?.room, portrait, fireplace: !!room.fireplace })
  const cabinetTopAt = useMemo(() => (cabinetAtFire ? cabinetTop(caseLayout.caseWidth, lite, builtIn) : null), [cabinetAtFire, caseLayout.caseWidth, lite, builtIn])
  // nothing stands on the computer's crown (D-0166): what stood there has the mantel or a small ledge
  const vase = useVaseToday()
  const vaseOnLedge = !room.fireplace && !cabinetTopAt
  const pieten = touches.includes('sint-pieten')
  const pietAtFire = peeksAtFire({ fireplace: !!room.fireplace, dartsDay: dayRoom || cabinetAtFire })
  // the mug without room on the shelves (with a current book or without one): the crown's height tells
  const mugStands = mugPlace({ onTop: builtIn && !!mugSpotAt && mugSpotAt.y >= caseLayout.caseHeight, wreath: candles !== null, fireplace: !!room.fireplace, cabinet: !!cabinetTopAt, peekingPiet: pieten && pietAtFire })
  const ledge = useMemo(
    () =>
      builtIn
        ? ledgePlan(caseLayout.caseWidth, {
            big: standingPieces(touches),
            small: xmas ? xmasDecor.filter((d) => d.kind === 'stand').length : 0,
            piet: pieten,
            peek: pieten && !pietAtFire && !cabinetTopAt,
            wreath: candles !== null && !room.fireplace && !cabinetTopAt,
            mug: mugStands === 'ledge',
            vase: !!vase && vaseOnLedge,
          })
        : null,
    [builtIn, caseLayout.caseWidth, touches, xmas, xmasDecor, candles, room.fireplace, cabinetTopAt, pieten, pietAtFire, mugStands, vase, vaseOnLedge],
  )
  const mugAt = useMemo(() => {
    const at = mugStands === 'mantel' ? mantelAt(caseLayout.caseWidth, true) : mugStands === 'cabinet' ? cabinetTopAt : mugStands === 'ledge' ? ledge?.mug : null
    return at && mugSpotAt ? { ...mugSpotAt, x: at[0], y: at[1], z: at[2] } : mugSpotAt
  }, [mugStands, caseLayout.caseWidth, cabinetTopAt, ledge, mugSpotAt])
  const wallHole = useMemo(() => (builtIn && room.fireplace ? fireHole(caseLayout.caseWidth) : null), [builtIn, room.fireplace, caseLayout.caseWidth])
  // the light on wall and floor (D-0168), worked out as text first: it is only rebuilt when it really changes
  const beams = room.weatherWindow && shinesIn(view, room.weatherTown) ? sunBeams(moment) : null
  const lit = (h: Halo, share = lamps): Halo => ({ ...h, strength: shareOf(h.strength, share) })
  const patchKey = JSON.stringify(drawnPatches([
    ...(beams ? sunPatches({ beams, caseWidth: caseLayout.caseWidth, caseTop: crownTop, builtIn, portrait, darkWall: room.wallpaper === 'midnight' }) : []),
    ...(glowLit ? halos({ caseWidth: caseLayout.caseWidth, caseHeight: caseLayout.caseHeight, candles: candleFlames, builtIn, quiet }).map((h) => lit(h)) : []),
    ...(lampOn > 0 && lampShade ? [lit(lampPatch(lampShade, builtIn, quiet), lampOn)] : []),
    ...(night && fire && !portrait ? [lit(firePatch(caseLayout.caseWidth, builtIn, quiet))] : []),
  ]))
  const patches = useMemo(() => JSON.parse(patchKey) as Halo[], [patchKey])
  const soft = lamps * (1 - 0.58 * quiet)
  const wallGlowKey = JSON.stringify([
    ...(night && lampOn > 0 && lampShade ? [{ x: lampShade[0], y: lampShade[1], w: 0.62, h: 0.62, strength: 0.9 * soft }] : []),
    ...(night && fire && !portrait ? [{ x: caseLayout.caseWidth / 2 + (builtIn ? WALL_FIRE.x : 0.34), y: 0.8, w: 0.5, h: 0.55, strength: 0.6 * soft }] : []),
    ...(glowLit && portrait ? [{ x: 0, y: crownTop + 0.06, w: 0.62, h: 0.3, strength: 0.5 * soft }] : []),
    ...(beams && beams.afternoon > 0 && !portrait ? [{ x: -caseLayout.caseWidth / 2 - 0.62, y: 0.75, w: 0.6, h: 0.6, strength: 0.45 * beams.afternoon }] : []),
  ].map((g) => ({ ...g, strength: Math.round(g.strength * 100) / 100 })))
  const wallGlow = useMemo(() => JSON.parse(wallGlowKey) as WallGlow[], [wallGlowKey])
  const vaseAt = useMemo((): [number, number, number] => {
    if (!builtIn) return [-caseLayout.caseWidth / 2 + 0.09, crownTop, 0]
    if (room.fireplace) {
      const [x, y, z] = mantelAt(caseLayout.caseWidth, true)
      return [x + 0.135, y, z]
    }
    if (cabinetTopAt) return [cabinetTopAt[0] - 0.13, cabinetTopAt[1], cabinetTopAt[2]]
    return ledge?.vase ?? mantelAt(caseLayout.caseWidth, true)
  }, [builtIn, caseLayout.caseWidth, crownTop, room.fireplace, cabinetTopAt, ledge])
  // on an upright phone the Advent wreath lies on a shelf, clear of the books and the mug (Hanna, 29 November)
  const wreathShelf = useMemo(() => (portrait && candles !== null ? wreathShelfSpot(caseLayout, mugAt && mugAt.kind !== 'top' ? mugAt : null) : null), [portrait, candles, caseLayout, mugAt])
  // on an upright phone the camera leaves room above the case for the window or the single frame (T-0144 Design)
  const aboveCase = portrait && (room.weatherWindow || room.frames) ? ABOVE_CASE : 0

  const scroll = useRef<ScrollState>({ y: null, min: 0, max: 0, worldPerPx: 0, x: 0, xMax: 0, viewW: 0, roomX: 0, camZ: 0 })
  // books put back and still flying home (BookMesh keeps it): with reduced motion the camera waits for them
  const flyingHome = useMemo(() => new Set<string>(), [])
  const bottomInset = useBottomBar()
  const { base: cameraBase, placement, aim: cameraAimAt, pointerInput } = useCameraRig(caseLayout.caseWidth, caseLayout.caseHeight, {
    parallax: !selectedId,
    portrait,
    scroll,
    dragging: !!drag,
    zoom,
    topInset,
    bottomInset,
    open: (selectedId && layout.dims.get(selectedId)) || null,
    inspectFrame,
    flyingHome,
    // ONE lift on an upright phone (D-0106 §6 and its T-0153 note): the larger of the stack's room
    // and the cosy room's (window or frame above the case), never their sum
    stackOffset: cameraLift(stackOffset, aboveCase),
    // on a computer the view also takes in her basket's corner and the floor in front of the case (Hanna, 30 Nov)
    lemonLeft: !!room.plant && xmas,
    crown: crownInView,
    builtIn,
  })
  // the shelves in her first view (the tall computer case's bottom ones, an upright phone's top
  // ones), clear of the header and the page bar, and on a computer above the bottom one, which the
  // floor's pieces stand in front of: the pepernoten hide only there (Hanna, 5 December)
  const firstViewRows = (() => {
    const sc = scroll.current
    const viewH = sc.worldPerPx * size.height
    const y = portrait ? sc.max : viewStart(sc.min, sc.max, builtIn)
    return rowsInView(layout.rows, y - viewH / 2 + bottomInset * sc.worldPerPx, y + viewH / 2 - topInset * sc.worldPerPx, (r) => rowFloorY(r, layout.rows), portrait ? undefined : PEPERNOOT_FLOOR_CLEAR).join(',')
  })()
  const pepernootRows = useMemo(() => firstViewRows.split(',').map(Number), [firstViewRows])
  // …and not where something covers them in that view: the rolling ladder on a computer (it starts
  // at the case's left end, or at its right when the view starts at the top of a short scroll), the round buttons along an upright phone's edges
  const startsAtTop = scroll.current.max > scroll.current.min && viewStart(scroll.current.min, scroll.current.max, builtIn) === scroll.current.max
  const halfViewW = Math.round((scroll.current.worldPerPx * size.width * 500)) / 1000
  const pxW = scroll.current.worldPerPx
  const pepernootHidden = useMemo<Array<[number, number]>>(() => {
    if (portrait) return [[-Infinity, -halfViewW + PHONE_LEFT_COVER_PX * pxW], [halfViewW - PHONE_RIGHT_COVER_PX * pxW, Infinity]]
    if (!ladderOn) return []
    const x = ladderTarget({ innerWidth: caseLayout.innerWidth, share: startsAtTop ? 1 : 0 })
    return [[x - LADDER.w / 2 - 0.04, x + LADDER.w / 2 + 0.04]]
    // the stretches only change with the view's width
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [portrait, halfViewW, ladderOn, caseLayout.innerWidth, startsAtTop])
  // the zoom as the input handlers see it, without re-adding them on every change
  const zoomRef = useRef(zoom)
  zoomRef.current = zoom
  const onZoomRef = useRef(onZoom)
  onZoomRef.current = onZoom

  /** what she opened or found just now, for the ladder: set together with where the view goes */
  const wantNow = useRef<string | null>(null)
  // scroll (and, zoomed in, pan) the view to a book; false when it isn't on this bookcase
  const viewBook = (id: string | undefined) => {
    const slot = id ? layout.slots.get(id) : undefined
    const dims = id ? layout.dims.get(id) : undefined
    const s = scroll.current
    if (!slot || !dims) return false
    wantNow.current = id!
    // a computer shows the book's whole shelf (D-0134); an upright phone its top, as before
    if (s.max > s.min) {
      s.y = portrait ? THREE.MathUtils.clamp(slot.y + dims.h / 2, s.min, s.max) : shelfScrollY(rowMiddleY(slot.row, layout.rows), s.min, s.max)
      s.moved = true
    }
    if (s.xMax > 0) s.x = THREE.MathUtils.clamp(slot.x, -s.xMax, s.xMax)
    return true
  }
  const viewBookRef = useRef(viewBook)
  viewBookRef.current = viewBook
  // a new search: to the first book that matches
  useEffect(() => {
    if (!highlight || highlight.size === 0) return
    viewBook(ordered.find((b) => highlight.has(b.id))?.id)
    // only when the search changes, not when the shelf moves under it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlight])
  // a pick in the search list (T-0243): glide to the book, then it comes out as on a tap (within
  // 900 ms); with reduced motion the view jumps there and it comes out at once
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect
  const glideJump = useRef(false)
  const glide = useMemo(
    () =>
      searchGlide({
        aimAt: (id) => viewBookRef.current(id),
        jump: () => {
          glideJump.current = true
        },
        open: (id) => onSelectRef.current(id),
        reduced: () => reducedMotion.current,
        now: () => performance.now(),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const selectedRef = useRef(selectedId)
  selectedRef.current = selectedId
  useEffect(() => {
    if (!searchGlideControl) return
    // the page closes an open book just before the pick; that close doesn't drop it
    searchGlideControl.current = (id) => glide.pick(id, selectedRef.current !== null)
    return () => {
      searchGlideControl.current = null
      glide.cancel()
    }
  }, [searchGlideControl, glide])
  // a waiting pick is dropped when the shelf stops being drawn (another page), when a book is
  // opened or closed another way (a tap on the shelf), and on Escape: it never comes out later
  useEffect(() => {
    if (paused) glide.cancel()
  }, [paused, glide])
  useEffect(() => {
    glide.selected(selectedId)
  }, [selectedId, glide])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') glide.cancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [glide])
  // after the camera rig's frame: how far the eased view still is from where it is going
  useFrame(() => {
    const aim = cameraAimAt
    if (glideJump.current) {
      glideJump.current = false
      aim.lookX = cameraBase.x
      aim.lookY = cameraBase.y
    }
    glide.frame(Math.max(Math.abs((aim.lookX ?? cameraBase.x) - cameraBase.x), Math.abs((aim.lookY ?? cameraBase.y) - cameraBase.y)))
  })
  // on a computer (D-0134): opening a book scrolls the view to its shelf, and a new filter or
  // bookcase to the shelf of its first book; an upright phone keeps its own scroll
  const toShelfOf = useCallback(
    (id: string | undefined) => {
      const slot = id ? layout.slots.get(id) : undefined
      const s = scroll.current
      if (slot) wantNow.current = id!
      if (portrait || !slot || !(s.max > s.min)) return
      s.y = shelfScrollY(rowMiddleY(slot.row, layout.rows), s.min, s.max)
      s.moved = true
    },
    [layout, portrait],
  )
  useEffect(() => {
    if (selectedId) toShelfOf(selectedId)
    // only when a book is opened, not when the shelf moves under it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId])
  const firstView = useRef(viewKey)
  useEffect(() => {
    if (firstView.current === viewKey) return
    firstView.current = viewKey
    // a link to a part of To read (T-0259): that part's first shelf, on a phone too
    const focus = toRead?.focus ? toRead.parts.findIndex((p) => p.part === toRead.focus) : -1
    const s = scroll.current
    if (focus >= 0 && layout.parts?.[focus] && s.max > s.min) {
      s.y = shelfScrollY(rowMiddleY(layout.parts[focus].from, layout.rows), s.min, s.max)
      s.moved = true
      wantNow.current = toRead?.parts[focus].ids.find((id) => layout.slots.has(id)) ?? null
      return
    }
    toShelfOf(ordered.find((b) => layout.slots.has(b.id))?.id)
    // only when the filters or the bookcase change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey])

  // ---- moving along the zoomed-in shelf (T-0025) -----------------------------
  // `scroll.current.x` is the one source of the pan; the page hears when "can pan" or an end changes
  const [pan, setPan] = useState<PanEdges>({ canPan: false, atStart: false, atEnd: false })
  const panRef = useRef(pan)
  const onPanRef = useRef(onPan)
  onPanRef.current = onPan
  useFrame(() => {
    const s = scroll.current
    const edges = panEdges(s.x, s.xMax)
    if (sameEdges(edges, panRef.current)) return
    panRef.current = edges
    setPan(edges)
    onPanRef.current?.(edges)
  })
  // the 🐾 button on an upright phone (T-0154 review): down to the floor and back, eased by the camera;
  // the page hears when the view reaches or leaves the floor. Nothing scrolls by itself.
  const floorRef = useRef<FloorState>({ portrait: false, scrolls: false, atFloor: false })
  const onFloorRef = useRef(onFloor)
  onFloorRef.current = onFloor
  useFrame(() => {
    const s = scroll.current
    const scrolls = s.max > s.min
    const next = { portrait, scrolls, atFloor: scrolls && s.y !== null && s.y <= Math.max(s.min + (s.max - s.min) * 0.05, portrait ? s.min : viewStart(s.min, s.max, builtIn)) }
    const was = floorRef.current
    if (was.portrait === next.portrait && was.scrolls === next.scrolls && was.atFloor === next.atFloor) return
    floorRef.current = next
    onFloorRef.current?.(next)
  })
  useEffect(() => {
    if (!floorControl) return
    floorControl.current = (to) => {
      const s = scroll.current
      if (s.max > s.min) {
        s.y = to === 'floor' ? s.min : s.max
        s.moved = true
      }
    }
    return () => {
      floorControl.current = null
    }
  }, [floorControl])
  // the ‹ › buttons: three quarters of the visible width per press, eased by the camera
  useEffect(() => {
    if (!panControl) return
    panControl.current = (direction) => {
      const s = scroll.current
      s.x = clampPan(s.x + buttonStep(direction, s.viewW), s.xMax)
    }
    return () => {
      panControl.current = null
    }
  }, [panControl])
  // ← →: a fifth of the visible width, only while nothing else has the keyboard
  useEffect(() => {
    if (selectedId || paused) return
    const key = (e: KeyboardEvent) => {
      const s = scroll.current
      const direction = arrowKeyDirection({
        key: e.key,
        shiftKey: e.shiftKey,
        ctrlKey: e.ctrlKey,
        altKey: e.altKey,
        metaKey: e.metaKey,
        defaultPrevented: e.defaultPrevented,
        target: keyTarget(e.target, gl.domElement),
        bookOpen: !!selectedId,
        offShelf: paused,
        // the room panel, Make a wish, the quick update, the wrap-up, adding a book, …
        panelOpen: !!document.querySelector('[role="dialog"], dialog[open]'),
        canPan: panEdges(s.x, s.xMax).canPan,
      })
      if (direction === null) return
      e.preventDefault()
      s.x = clampPan(s.x + keyStep(direction, s.viewW), s.xMax)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [selectedId, paused, gl])

  // one place decides the cursor; with a book open the turn-the-book drag sets its own
  useEffect(() => {
    if (selectedId) return
    gl.domElement.style.cursor =
      drag || wallPanning ? 'grabbing' : hovered ? 'grab' : pan.canPan ? 'grab' : 'auto'
  }, [gl, hovered, drag, selectedId, wallPanning, pan.canPan])

  // ---- drag-to-reorder --------------------------------------------------
  const dragPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), [])
  const hit = useMemo(() => new THREE.Vector3(), [])

  /** Where the dragged book would land, and whether that is on a pile (`dropOrder`, D-0073 §4). */
  const insertionOrder = useCallback(
    (id: string, x: number, y: number): Drop => {
      const others = books.filter((b) => b.id !== id)
      const without = toRead ? toRead.parts.map((p) => p.ids.filter((x) => x !== id)) : null
      const layout = dropLayout(others, fit, caseLayout.rows, decorKinds, without)
      const drop = dropOrder(others, layout, id, x, y)
      if (!layout.parts) return drop
      // which part of To read the pointer is over (T-0259)
      const row = rowAt(layout, y)
      const part = layout.parts.findIndex((p) => row >= p.from && row <= p.to)
      return { ...drop, part: part < 0 ? layout.parts.length - 1 : part }
    },
    [books, caseLayout.rows, fit, decorKinds, toRead],
  )

  const onPointerDown = useCallback(
    (e: ThreeEvent<PointerEvent>, id: string) => {
      // a tap while new books are still falling lands them all at once (BOOKS B)
      dropSkip.current = true
      if (selectedId || e.button !== 0 || pinching.current) return
      // arranging treasures: a book is only where the picked treasure goes (on letting go)
      if (arrangeRef.current) {
        e.stopPropagation()
        pending.current = { id, x: e.nativeEvent.clientX, y: e.nativeEvent.clientY, t: performance.now(), touch: e.nativeEvent.pointerType !== 'mouse' }
        return
      }
      e.stopPropagation()
      ;(e.target as Element).setPointerCapture(e.pointerId)
      pending.current = {
        id,
        x: e.nativeEvent.clientX,
        y: e.nativeEvent.clientY,
        t: performance.now(),
        touch: e.nativeEvent.pointerType !== 'mouse',
      }
    },
    [selectedId],
  )

  const onPointerMove = useCallback(
    (e: ThreeEvent<PointerEvent>, id: string) => {
      // the view moved under a still pointer, or a wall drag just ended: this is the book there now
      if (pointing.current !== id && !dragRef.current && e.nativeEvent.pointerType !== 'touch') setShelfHovered(id)
      const p = pending.current
      if (!p || p.id !== id || arrangeRef.current) return
      const drag = dragRef.current
      const moved = Math.hypot(e.nativeEvent.clientX - p.x, e.nativeEvent.clientY - p.y)
      if (!drag && moved < 6) return
      // on touch screens a swipe scrolls the shelf; press and hold a book to move it
      if (!drag && p.touch && performance.now() - p.t < LONG_PRESS_MS) return
      e.stopPropagation()
      dragPlane.constant = -(SHELF.depth / 2 + 0.06)
      if (!e.ray.intersectPlane(dragPlane, hit)) return
      const lim = caseLayout.innerWidth / 2
      dragPoint.current.set(
        THREE.MathUtils.clamp(hit.x, -lim, lim),
        THREE.MathUtils.clamp(hit.y, 0.1, caseLayout.caseHeight),
        hit.z,
      )
      const { order, lay, part } = insertionOrder(id, hit.x, hit.y)
      if (!drag) setHovered(null)
      if (!drag || lay !== !!drag.lay || part !== drag.part || order.join() !== drag.order.join()) updateDrag({ id, order, lay, ...(part !== undefined && { part }) })
    },
    [dragPlane, hit, insertionOrder, caseLayout.caseHeight, caseLayout.innerWidth, updateDrag, setHovered, setShelfHovered],
  )

  const onPointerUp = useCallback(
    (e: ThreeEvent<PointerEvent>, id: string) => {
      const p = pending.current
      // arranging treasures: letting go over a book (a tap on it, or the end of a drag from a
      // treasure) puts the picked treasure right after it; a swipe that scrolled does nothing
      const a = arrangeRef.current
      if (a) {
        pending.current = null
        const swiped = p !== null && Math.hypot(e.nativeEvent.clientX - p.x, e.nativeEvent.clientY - p.y) > 12
        if (a.picked && !swiped) {
          e.stopPropagation()
          a.onDrop(id)
        }
        return
      }
      if (!p || p.id !== id) return
      ;(e.target as Element).releasePointerCapture?.(e.pointerId)
      pending.current = null
      const drag = dragRef.current
      updateDrag(null)
      if (drag && toRead) {
        // To read (T-0259): the page decides what a drop does, in its part or into another
        const from = toRead.parts.find((p) => p.ids.includes(drag.id))?.part
        const to = drag.part !== undefined ? toRead.parts[drag.part]?.part : from
        if (from && to) {
          toRead.onDrop(drag.id, from, to, drag.order)
          if (drag.lay && from === to) onLayFlat?.(drag.id)
        }
      } else if (drag) {
        onReorder(drag.order)
        // dropped on a pile: it lies down too, so it is really on the pile (D-0073 §4)
        if (drag.lay) onLayFlat?.(drag.id)
      } else onSelect(id)
    },
    [onReorder, onSelect, onLayFlat, updateDrag, toRead],
  )

  // ---- the ladder (D-0160): the scene only says what she wants, lib/libraryLadder decides --------
  const lookAgain = useThree((s) => s.events.update)
  const spotOf = (id: string) => {
    const slot = caseLayout.slots.get(id)
    const dims = caseLayout.dims.get(id)
    return slot && dims ? bookSpot(slot, dims) : null
  }
  /** the books on their way back, with their places: a quick second tap there opens the book again (T-0287) */
  const booksAway = () =>
    [...flyingHome].flatMap((id): Array<[string, Spot]> => {
      const spot = spotOf(id)
      return spot ? [[id, spot]] : []
    })
  const ladderAsks = useRef<LadderAsks>(null!)
  if (!ladderOn) wantNow.current = null
  ladderAsks.current = {
    takeNow: () => {
      const id = wantNow.current
      wantNow.current = null
      return id ? spotOf(id) : null
    },
    open: !!selectedId,
    finger: () => pointerInput.current.kind === 'touch',
    dropBook: () => {
      pending.current = null
    },
    drag: () => (dragRef.current ? dragPoint.current : null),
    under: (check) => {
      // a finger has no hover: resting on a book counts while it is down
      if (pointerInput.current.kind === 'touch') return pending.current?.touch ? pending.current.id : null
      // a still pointer sends no events: look again what is under it, unless it is pressed or not over the room
      if ((check || pointingStale.current) && !pending.current && !wallPanRef.current) {
        pointingStale.current = false
        if (gl.domElement.matches(':hover')) lookAgain?.()
      }
      return pointing.current
    },
    spotOf,
    dropSpot: (x, y) => {
      const middle = rowMiddleY(rowAt(caseLayout, y), caseLayout.rows)
      const half = (SHELF.rowHeight - SHELF.board) / 2
      return { x0: x - DROP_HALF, x1: x + DROP_HALF, y0: middle - half, y1: middle + half, out: 0 }
    },
    easing: (camera) =>
      Math.abs((cameraAimAt.lookX ?? cameraBase.x) - cameraBase.x) > 0.03 || Math.abs((cameraAimAt.lookY ?? cameraBase.y) - cameraBase.y) > 0.03 || Math.abs(camera.position.z - cameraBase.z) > 0.05,
  }

  // ---- scrolling: mouse wheel, or a swipe on touch screens -------------------
  useEffect(() => {
    if (selectedId) return
    const el = gl.domElement
    let swipe: { id: number; x: number; y: number; t: number; scrolling: boolean } | null = null
    // two fingers on the screen: pinch to zoom
    const touches = new Map<number, { x: number; y: number }>()
    let pinch: { dist: number; zoom: number } | null = null
    const gap = () => {
      const [a, b] = [...touches.values()]
      return Math.hypot(a.x - b.x, a.y - b.y)
    }
    const zoomTo = (z: number) => onZoomRef.current?.(clampZoom(z))
    const scrollBy = (px: number) => {
      const s = scroll.current
      if (s.y === null || s.max <= s.min) return
      s.y = THREE.MathUtils.clamp(s.y + px * s.worldPerPx, s.min, s.max)
      if (px !== 0) s.moved = true
    }
    // zoomed in: move sideways along the shelf
    const panBy = (px: number) => {
      const s = scroll.current
      if (s.xMax <= 0) return
      s.x = THREE.MathUtils.clamp(s.x - px * s.worldPerPx, -s.xMax, s.xMax)
    }
    const wheel = (e: WheelEvent) => {
      const unit = e.deltaMode === 1 ? 16 : 1
      // Ctrl+scroll, and a trackpad pinch (which comes as Ctrl+scroll): zoom
      if (e.ctrlKey) {
        e.preventDefault()
        zoomTo(zoomRef.current * Math.exp(-e.deltaY * unit * 0.01))
        return
      }
      const sideways = e.shiftKey ? e.deltaY : e.deltaX
      if (sideways && scroll.current.xMax > 0) {
        e.preventDefault()
        // scrolling to the right shows the books to the right (panBy follows a finger, so the other way round)
        panBy(-sideways * unit)
      }
      if (!e.shiftKey && e.deltaY && scroll.current.max > scroll.current.min) {
        e.preventDefault()
        scrollBy(-e.deltaY * unit)
      }
    }
    // a mouse press: decided at the first move past 6 px, once a book's own handler has had its say
    let press: { id: number; x: number; y: number; button: number; wall: boolean } | null = null
    const endWallPan = () => {
      if (!press) return
      if (press.wall) {
        if (el.hasPointerCapture(press.id)) el.releasePointerCapture(press.id)
        setWallPanning(false)
      }
      press = null
    }
    const mouseMove = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return
      // stroking her dog moves neither the room nor the page (T-0154)
      if (dogGrab.active || ladderGrab.active) return
      if (!press.wall) {
        const decided = mousePress({
          moved: Math.hypot(e.clientX - press.x, e.clientY - press.y),
          pending: !!pending.current || !!dragRef.current,
          button: press.button,
          // on a computer the wall drag also moves the view up and down a case taller than the screen (D-0134)
          canPan: panEdges(scroll.current.x, scroll.current.xMax).canPan || (!portrait && scroll.current.max > scroll.current.min),
          bookOpen: false,
        })
        if (decided === 'undecided') return
        if (decided !== 'wall') {
          // a book drag (exactly as before), or nothing
          press = null
          return
        }
        press.wall = true
        el.setPointerCapture(e.pointerId)
        setWallPanning(true)
        setHovered(null)
      }
      // like dragging a map: 1:1 with the mouse, sideways and, when the case is taller than the screen, up and down
      panBy(e.clientX - press.x)
      scrollBy(e.clientY - press.y)
      press.x = e.clientX
      press.y = e.clientY
    }
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        endWallPan()
        press = { id: e.pointerId, x: e.clientX, y: e.clientY, button: e.button, wall: false }
        return
      }
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (touches.size === 2) {
        // a second finger: a pinch, not a swipe or moving a book; the book under it hears of it after this
        pinching.current = true
        pinch = { dist: gap(), zoom: zoomRef.current }
        swipe = null
        pending.current = null
        if (dragRef.current) updateDrag(null)
        setHovered(null)
        return
      }
      pinching.current = touches.size > 1
      swipe = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), scrolling: false }
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return mouseMove(e)
      if (dogGrab.active || ladderGrab.active) return
      if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pinch && touches.size === 2) {
        zoomTo(pinch.zoom * (gap() / Math.max(1, pinch.dist)))
        return
      }
      if (!swipe || e.pointerId !== swipe.id || dragRef.current) return
      const dx = e.clientX - swipe.x
      const dy = e.clientY - swipe.y
      if (!swipe.scrolling) {
        // a press held still is the start of moving a book, not a swipe
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 8 || performance.now() - swipe.t > LONG_PRESS_MS) return
        swipe.scrolling = true
        pending.current = null // so lifting the finger doesn't open a book
        setHovered(null)
      }
      scrollBy(dy)
      panBy(dx)
      swipe.x = e.clientX
      swipe.y = e.clientY
    }
    const up = (e: PointerEvent) => {
      if (press && e.pointerId === press.id) endWallPan()
      touches.delete(e.pointerId)
      if (touches.size < 2) pinch = null
      if (swipe && e.pointerId === swipe.id) swipe = null
    }
    const lost = (e: PointerEvent) => {
      if (press?.wall && e.pointerId === press.id) endWallPan()
    }
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('pointerdown', down)
    el.addEventListener('lostpointercapture', lost)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      endWallPan()
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('lostpointercapture', lost)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [selectedId, gl, setHovered, setWallPanning, portrait])

  // ---- inspecting: drag anywhere to turn the book -------------------------
  useEffect(() => {
    if (!selectedId) return
    const el = gl.domElement
    let last: { x: number; y: number } | null = null
    const down = (e: PointerEvent) => {
      last = { x: e.clientX, y: e.clientY }
      el.setPointerCapture(e.pointerId)
      el.style.cursor = 'grabbing'
    }
    const move = (e: PointerEvent) => {
      if (!last) return
      const t = inspect.current
      t.rotY += (e.clientX - last.x) * 0.012
      t.rotX = THREE.MathUtils.clamp(t.rotX + (e.clientY - last.y) * 0.008, -0.9, 0.9)
      last = { x: e.clientX, y: e.clientY }
    }
    const up = () => {
      last = null
      el.style.cursor = 'grab'
    }
    el.style.cursor = 'grab'
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.style.cursor = 'auto'
    }
  }, [selectedId, gl, inspect])

  return (
    <DartsLookContext.Provider value={darts?.look ?? null}>
      <Lights caseHeight={caseLayout.caseHeight} caseWidth={caseLayout.caseWidth} cameraBase={cameraBase} lite={lite} look={look} />
      <Room wallpaper={room.wallpaper} pattern={room.wallPattern} crownTop={crownTop} innerWidth={builtIn ? caseLayout.innerWidth : null} hole={wallHole} glow={wallGlow} />
      {anyExtra && (
        <RoomExtras
          room={room}
          caseWidth={caseLayout.caseWidth}
          lamps={lamps}
          lampOn={lampOn}
          onLamp={() => setLampSwitch((s) => lampTap(s, lamps))}
          quiet={quiet}
          season={season}
          lite={lite}
          corner={!portrait}
          builtIn={builtIn}
          christmas={xmas}
          tree={tree}
          // in December the Christmas tree has its spot: the lemon tree moves aside and stays in view (Hanna, 2 Dec)
          plantAt={xmas ? lemonDecemberSpot(caseLayout.caseWidth, caseLayout.caseHeight, portrait, builtIn) : plantSpot(caseLayout.caseWidth, { fireplace: !!room.fireplace, dartsCorner: !!darts?.room, dayRoom, builtIn })}
        />
      )}
      {/* her album shelf on the left wall (Hanna, 5 Dec 2026): a tap opens the 📚 Albums page; on a computer only */}
      {!portrait && <AlbumWallShelf at={albumShelfSpot(caseLayout.caseWidth, builtIn)} onOpen={() => openAlbum()} lite={lite} />}
      {(xmas || candles !== null) && (
        <ChristmasRoom
          caseWidth={caseLayout.caseWidth}
          caseHeight={caseLayout.caseHeight}
          christmas={xmas}
          doorsOpen={doorsOpen}
          decorations={xmasDecor}
          candles={candles}
          fireplace={room.fireplace}
          weatherWindow={room.weatherWindow}
          portrait={portrait}
          builtIn={builtIn}
          corner={!portrait && room.readingCorner}
          cabinetTop={cabinetTopAt}
          dartsDay={dayRoom || cabinetAtFire}
          wreathShelf={wreathShelf}
          stack={stackEdges}
          lemonTop={lemonTop}
          ledge={ledge}
        />
      )}
      {touches.length > 0 && (
        <CelebrationRoom
          touches={touches}
          caseWidth={caseLayout.caseWidth}
          caseHeight={caseLayout.caseHeight}
          portrait={portrait}
          builtIn={builtIn}
          fireplace={room.fireplace}
          christmas={xmas}
          dartsDay={dayRoom || cabinetAtFire}
          cabinetTop={cabinetTopAt}
          stack={stackEdges}
          lemonTop={lemonTop}
          mugX={mugAt && mugAt.kind === 'top' ? mugAt.x : null}
          wreath={candles !== null}
          wreathShelf={!!wreathShelf}
          stackTop={stackDims.reduce((n, d) => n + d.t, 0)}
          ledge={ledge}
        />
      )}
      {anyCosy && (
        <CosyExtras
          room={room}
          caseWidth={caseLayout.caseWidth}
          caseHeight={caseLayout.caseHeight}
          view={view}
          hour={hour}
          // the window's sky follows the sun also with Day & night off
          dusk={Math.round(lampShare(clock) * 20) / 20}
          quiet={Math.round(roomMoment(clock).night * 20) / 20}
          tint={look.tint}
          fire={fire}
          fireUp={fireUp}
          mug={mug}
          mugAt={mugAt}
          gallery={{ covers: galleryBooks, dog: dogColours, onOpen: selectedId || drag || arrange ? null : onSelect, dartsNoFire: !!darts?.room && !room.fireplace }}
          portrait={portrait}
          builtIn={builtIn}
          lite={lite}
          still={lite || reducedMotion.current}
          corner={!portrait}
          snow={snow}
          stars={skyStars}
          season={windowLook}
          candle={candle}
        />
      )}
      <Bookcase layout={caseLayout} wood={room.wood} lamps={lamps} dreamy={dreamy} />
      {dreamy && <DreamyTop width={caseLayout.caseWidth} top={crownTop} depth={SHELF.depth} builtIn={builtIn} />}
      {ledge && ledge.boards.length > 0 && <WallLedge caseWidth={caseLayout.caseWidth} wallZ={wallFront(true)} plan={ledge} />}
      {toRead && caseLayout.parts && (
        <ToReadParts layout={caseLayout} parts={toRead.parts} lifted={!!drag} />
      )}
      <ShelfLightStrips rows={caseLayout.rows} innerWidth={caseLayout.innerWidth} post={caseLayout.post} lamps={lamps} />
      {/* her dog (T-0154): the basket where the armchair stood, left of the case (in front of its left foot on an upright phone) */}
      {/* she stays in her basket on a darts day too (Hanna, 11 December 2026, T-0193): no longer by the oche */}
      <DogInRoom
        books={books}
        caseWidth={caseLayout.caseWidth}
        front={SHELF.depth / 2}
        portrait={portrait}
        builtIn={builtIn}
        lite={lite}
        night={bedtime}
        onOpenBook={onSelect}
        // bedtime (T-0226): the small lamp on the tray only where the reading corner's floor lamp isn't in view
        bedtime={bed.on ? { book: bed.pillow?.color || (bed.pillow ? '#8e6b54' : null), lamp: portrait || !room.readingCorner } : null}
        shoe={sintEve && !portrait ? shoeSpot({ caseWidth: caseLayout.caseWidth, fireplace: room.fireplace, dartsDay: dayRoom || cabinetAtFire, cabinetTop: cabinetTopAt, christmas: xmas, builtIn }) : null}
      />
      {/* the cosy floor (T-0239): rug, blanket, tea and her Up next pile in front of the case */}
      {room.cosyFloor && (
        <CosyFloor
          wallpaper={room.wallpaper}
          portrait={portrait}
          bedtime={bed.on}
          upNext={pile}
          bodies={bodies}
          onOpen={selectedId || drag || arrange ? null : onSelect}
          layout={cosyAt}
          lite={lite}
          still={lite || reducedMotion.current}
          candles={candleN}
        />
      )}
      {/* warm evenings (T-0240): fairy lights on the wall above the case, candle flames, soft glow patches */}
      {evening.wall && (
      <EveningLights
        caseWidth={caseLayout.caseWidth}
        caseHeight={caseLayout.caseHeight}
        builtIn={builtIn}
        lit={glowLit ? lamps : 0}
        still={lite || reducedMotion.current}
        candles={candleFlames}
      />
      )}
      {/* the light on wall and floor (D-0168): sun or moon through the window, the lamp, the lights and the fire */}
      {patches.length > 0 && <RoomGlow patches={patches} />}
      {/* holiday mode (30 November 2026): a suitcase by the case's right foot while a holiday is on */}
      <HolidaySuitcase caseWidth={caseLayout.caseWidth} front={SHELF.depth / 2} />
      {/* the flower she picked in the garden today, in a vase (TODO LIST part 2, item 10a) */}
      <GardenVase what={vase} at={vaseAt} />
      {/* not on an upright phone, like the reading corner: nobody could see them there */}
      {darts?.room && !portrait && (
        <DartsRoom
          board={darts.room.board}
          dart={darts.room.dart}
          trophies={darts.room.trophies}
          caseWidth={caseLayout.caseWidth}
          wood={room.wood}
          lite={lite}
          onBoard={darts.onBoard}
          onTrophy={darts.onTrophy}
          night={darts.room.night}
          fireplace={!!room.fireplace}
          builtIn={builtIn}
          sign={darts.room.sign ?? null}
          festive={darts.room.festive ?? null}
        />
      )}
      <StillDecorations.Provider value={lite}>
        <ShelfPetContext.Provider value={shelfPet}>
          <CassetteContext.Provider value={podcasts}>
            <Decorations items={layout.decor} />
          </CassetteContext.Provider>
        </ShelfPetContext.Provider>
      <StillDecorations.Provider value={lite}>
        <BookNooks items={layout.nooks} />
      </StillDecorations.Provider>
      <SeriesDividers items={layout.dividers} />
      {layout.bookends && <Bookends items={layout.bookends} />}
      {layout.treasures && <ShelfTreasures items={layout.treasures} arrange={arrange} />}
      {pepernoten.length > 0 && sint && <ShelfPepernoten list={pepernoten} books={ordered} layout={layout} rows={pepernootRows} hidden={pepernootHidden} lite={lite} onCollect={(i) => sint.onCollect(sintDay, i)} />}
      {layout.companions && layout.companions.length > 0 && <SlimCases items={layout.companions} books={byId} onOpen={selectedId || drag || arrange ? null : onSelect} />}
        {/* the string in the case goes with the other fairy lights and the candles (T-0287) */}
        {room.eveningGlow && <FairyLights width={caseLayout.innerWidth} post={caseLayout.post} top={caseLayout.caseHeight} lamps={lamps} />}
      </StillDecorations.Provider>

      {crownStack.length > 0 && (
        <ReadingStack
          ids={crownStack}
          dims={layout.dims}
          bodies={layout.bodies}
          books={byId}
          lite={lite}
          top={crownTop}
          innerWidth={caseLayout.innerWidth}
          detailed={detailed}
          shared={sharedMaterials}
          hovered={hovered}
          onHover={setHovered}
          onOpen={selectedId || drag || arrange ? null : onSelect}
        />
      )}
      {/* the rolling ladder on a computer (D-0134 §4, D-0160), her Now-reading books on its tray */}
      {ladderOn && (
        <LibraryLadder
          caseHeight={caseLayout.caseHeight}
          innerWidth={caseLayout.innerWidth}
          wood={woodColour(room.wood)}
          scroll={scroll}
          zoom={zoom}
          asks={ladderAsks}
          pile={pileHeight}
          reduced={reducedMotion}
          tray={
            trayIds.length > 0 ? (
              <ReadingStack
                ids={trayIds}
                base={{ x: 0, y: 0 }}
                dims={layout.dims}
                bodies={layout.bodies}
                books={byId}
                lite={lite}
                top={crownTop}
                innerWidth={caseLayout.innerWidth}
                detailed={detailed}
                shared={sharedMaterials}
                hovered={hovered}
                onHover={setHovered}
                onOpen={selectedId || drag || arrange ? null : onSelect}
              />
            ) : undefined
          }
        />
      )}

      {ordered.map((book) => {
        const slot = layout.slots.get(book.id)
        const dims = layout.dims.get(book.id)
        if (!slot || !dims) return null
        return (
          <BookMesh
            key={book.id}
            book={book}
            detailed={detailed}
            lite={lite}
            clipColor={clipColors.get(book.id)}
            sleep={sleepIds.has(book.id)}
            series={layout.series?.get(book.id)}
            shelfLight={bookShelfLight(shelfLightLevel(lamps))}
            souvenirs={room.souvenirs}
            wood={layout}
            digital={digital}
            dims={dims}
            body={layout.bodies.get(book.id)}
            slot={slot}
            selected={book.id === selectedId}
            dragging={drag?.id === book.id}
            hovered={hovered === book.id}
            match={highlight ? (highlight.has(book.id) ? 'glow' : 'dim') : null}
            nudgeGlow={nudges.glow.get(book.id) ?? 0}
            gap={nudges.gaps.has(book.id)}
            tip={tips.get(book.id) ?? 0}
            drop={reducedMotion.current ? undefined : drops.get(book.id)}
            dropSkip={dropSkip}
            dropHold={dropHold}
            shared={sharedMaterials}
            dragPoint={dragPoint}
            inspect={inspect}
            cameraBase={cameraBase}
            fov={FOV}
            // on phones the details sheet covers the bottom: show the book above it
            inspectFrame={inspectFrame}
            flyingHome={flyingHome}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onHover={setShelfHovered}
          />
        )
      })}

      {/* everything answers a tap a little, and books always win it (T-0287) */}
      <RoomTaps on={!selectedId && !paused && !drag && !arrange} reduced={reducedMotion} away={booksAway} onOpen={onSelect} />
      <Backdrop active={!!selectedId} cameraBase={cameraBase} placement={placement} onClose={() => onSelect(null)} />
    </DartsLookContext.Provider>
  )
}

interface ScrollState {
  /** camera height the shelf is scrolled to (null until first framed: start at the top) */
  y: number | null
  min: number
  max: number
  /** world units per screen pixel at the bookcase, for 1:1 swiping */
  worldPerPx: number
  /** zoomed in: how far the camera has moved sideways, and how far it may */
  x: number
  xMax: number
  /** the camera at rest: how far it stands beside the pan to take in the room, and its z at her zoom */
  roomX: number
  camZ: number
  /** width of the view at the bookcase, in world units (a ‹ › press moves 3/4 of it) */
  viewW: number
  /** she (or a search, a filter, an opened book) moved the view: until then a computer stays at the floor strip (D-0134) */
  moved?: boolean
}

const LONG_PRESS_MS = 350

/**
 * Frames the bookcase. On wide screens the whole case fits; on a phone held
 * upright it is framed to the width of the screen and the camera scrolls up
 * and down it instead of shrinking it to fit.
 */
function useCameraRig(
  caseWidth: number,
  caseHeight: number,
  opts: {
    parallax: boolean
    portrait: boolean
    scroll: RefObject<ScrollState>
    dragging: boolean
    zoom: number
    topInset: number
    /** the page bar's height on a phone (px): the scroll's bottom reaches that much more floor */
    bottomInset?: number
    /** the size of the book taken out, or null */
    open: BookDims | null
    /** how much of the view it fills and how far up it sits (follows the phone's sheet) */
    inspectFrame: InspectFrame
    /** books put back and still flying home */
    flyingHome: Set<string>
    /** the Now-reading stack's room above the crown (D-0106 §6): 0 whenever the stack doesn't show */
    stackOffset: number
    /** in December the lemon tree stands left of her basket: the computer's view takes it in */
    lemonLeft?: boolean
    /** how much of the crown the top of the scroll takes in */
    crown?: number
    /** the computer's case against the wall: a short scroll starts at its top (viewStart) */
    builtIn: boolean
  },
) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const base = useMemo(() => new THREE.Vector3(), [])
  /** where the camera looks (the pan and the shelf height) and its tilt, eased between frames */
  const aim = useMemo(newAim, [])
  const parallax = useMemo(() => ({ x: 0, y: 0 }), [])
  /** where the open book and the dimming stand; kept after closing, so both fade out where they were */
  const placement = useMemo<Placement>(() => ({ cameraZ: 0, bookZ: 0, backdropZ: 0 }), [])
  const reducedMotion = useReducedMotion()
  const wasOpen = useRef<BookDims | null>(null)
  /** reduced motion: the camera was stepped back or held in the last frame */
  const held = useRef(false)
  /** whether the last frame was portrait: when it changes while a book is out, snap back to the top row (T-0044, F8) */
  const lastPortrait = useRef(opts.portrait)
  /** the stack's offset in the last render, so the view stays at the top when it changes */
  const lastStackOffset = useRef(opts.stackOffset)
  const pointerInput = usePointerInput()

  const aspect = size.width / Math.max(1, size.height)
  // how much of the view the header takes; on a phone the scrolling case uses topGap instead
  const headerShare = opts.portrait ? 0 : opts.topInset / Math.max(1, size.height)
  // on a computer the room round the case is in view too: her basket (and in December the lemon tree) on the
  // left, the bowl, toys and suitcase on the floor, with the Now-reading stack's lift (Hanna, 30 Nov)
  const roomView = opts.portrait ? undefined : { stack: opts.stackOffset, crown: opts.crown, widthPx: size.width, lemonLeft: !!opts.lemonLeft }
  const { toCase, viewH, xMax, fitsH, x: roomX, scroll: tallRange } = frameCase(caseWidth, caseHeight, aspect, opts.portrait, opts.zoom, headerShare, roomView)
  // the camera at her zoom; while a book is out it may step back from here (T-0026)
  const zoomZ = cameraZ(toCase)
  base.z = zoomZ

  const s = opts.scroll.current
  s.worldPerPx = viewH / Math.max(1, size.height)
  s.roomX = roomX
  s.camZ = zoomZ
  s.viewW = s.worldPerPx * size.width
  // zoomed in, the camera can move sideways as far as the case reaches
  s.xMax = xMax
  s.x = clampPan(s.x, s.xMax)
  // the pages' wallpaper uses the same stripe width on screen as the 3D wall:
  // one stripe is half a repeat, seen at the wall (a little further than the case)
  const stripePx = ((WALLPAPER_REPEAT_M / 2) / s.worldPerPx) * (toCase / (toCase + SHELF.depth))
  useEffect(() => {
    if (Number.isFinite(stripePx) && stripePx > 4) {
      document.documentElement.style.setProperty('--wall-stripe-px', `${Math.round(stripePx)}px`)
    }
  }, [stripePx])
  // the Now-reading stack (D-0106 §6): while it shows, the top of the view moves up by its height,
  // so the header doesn't cover it and the shelf starts that much lower; a vertical shift only
  const stackOffset = opts.stackOffset
  const oldMax = s.max
  const oldOffset = lastStackOffset.current
  lastStackOffset.current = stackOffset
  if (tallRange) {
    // a computer (D-0134): from the floor strip, every floor piece in view, up to the case's top
    // under the header (raised by the Now-reading stack); one height when it all fits
    s.min = tallRange.min
    s.max = tallRange.max
  } else if (fitsH) {
    // everything fits: the case sits with the header's own margin above it, so the bar above
    // the shelf (T-0051) never covers the top shelf. With a short header this is the 14% the
    // room has always had, and the case lands where it always did.
    s.min = s.max = caseHeight - viewH * (0.5 - topShareFor(headerShare)) + stackOffset
  } else {
    // bottom: a strip of floor below the case; on an upright phone the strip also clears the page
    // bar, so her basket's front rim stays above it (T-0154 review). The scroll's range, not a lift.
    s.min = viewH * 0.42 - (opts.portrait ? ((opts.bottomInset ?? 0) + 16) * s.worldPerPx : 0)
    // top: clear of the header's real height on every screen (#181). A computer zoomed in scrolls
    // too, and the bar above the shelf (T-0051) makes the header tall enough there as well.
    s.max = caseHeight - viewH * 0.5 + topGap(viewH, s.worldPerPx, opts.topInset) + stackOffset
  }
  // at the top while the stack shows (or as it comes and goes): stay at the top, also when the
  // header grows after the first frame, so the header never covers the stack (T-0138 send-back)
  s.y = stackScrollY({ y: s.y, oldMax, newMax: s.max, oldOffset, offset: stackOffset })
  // when the phone turns with a book out, snap the shelf behind back to the top row she opened
  // the book at (T-0044, F8): the landscape in between could have left `s.y` at the middle
  s.y = scrollYOnTurn({ currentY: s.y, wasPortrait: lastPortrait.current, portrait: opts.portrait, open: !!opts.open, top: s.max })
  lastPortrait.current = opts.portrait
  // the first view: an upright phone at the top shelf; a computer at the bottom shelves, with her
  // basket and the room on the floor in view (D-0134), kept there while the shelf loads and grows
  // until she moves the view herself; a small library whose scroll is short starts at its top
  if (tallRange && !s.moved) s.y = viewStart(s.min, s.max, opts.builtIn)
  s.y = s.y === null ? s.max : THREE.MathUtils.clamp(s.y, s.min, s.max)
  base.set(s.x + roomX, s.y, base.z)

  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05)
    const c = state.camera
    const sc = opts.scroll.current
    // dragging a book near the top or bottom edge scrolls the shelf
    if (opts.dragging && sc.y !== null && sc.max > sc.min) {
      const edge = state.pointer.y
      const speed = edge > 0.7 ? (edge - 0.7) / 0.3 : edge < -0.7 ? (edge + 0.7) / 0.3 : 0
      sc.y = THREE.MathUtils.clamp(sc.y + speed * 1.2 * d, sc.min, sc.max)
      if (speed !== 0) sc.moved = true
    }
    // zoomed in, dragging a book near the left or right edge pans, so it can go anywhere (T-0025)
    if (opts.dragging && panEdges(sc.x, sc.xMax).canPan) {
      const edge = state.pointer.x
      const speed = edge > 0.7 ? (edge - 0.7) / 0.3 : edge < -0.7 ? (edge + 0.7) / 0.3 : 0
      sc.x = clampPan(sc.x + speed * 1.2 * d, sc.xMax)
    }
    if (sc.y !== null) base.y = sc.y
    base.x = sc.x + roomX
    // a book is out: step back as far as it and the dimming need to stand in front of the case;
    // the pan and the scroll stay, so closing it brings back exactly her zoom and pan
    const open = opts.open
    base.z = zoomZ
    if (open) {
      const scale = opts.inspectFrame.scale ?? 1
      Object.assign(
        placement,
        inspectPlacement({
          cameraZ: zoomZ,
          caseFront: SHELF.depth / 2,
          bookH: open.h * scale,
          bookW: open.w * scale,
          bookT: open.t * scale,
          fill: opts.inspectFrame.fill,
          fov: FOV,
        }),
      )
      base.z = placement.cameraZ
    }
    // a touch of parallax following the mouse: it moves the camera, never the aim (no bobbing);
    // on a touch screen it goes back to the centre once the finger lifts (T-0037)
    Object.assign(parallax, parallaxTarget(state.pointer, pointerInput.current, opts.parallax))
    aimCamera(c, base, aim, parallax, dt)
    // reduced motion: no gliding back and forth; the camera is there in the frame the book comes out,
    // stays back while a put-back book flies home, and is back at her zoom in the frame it is home (T-0037)
    const step = reducedMotionCamera({
      reduced: reducedMotion.current,
      open: !!open,
      flyingHome: !!wasOpen.current || opts.flyingHome.size > 0,
      held: held.current,
    })
    if (step === 'back' || step === 'zoom') c.position.z = base.z
    else if (step === 'hold') c.position.z = placement.cameraZ
    held.current = step === 'back' || step === 'hold'
    wasOpen.current = open
  })

  useEffect(() => {
    camera.position.copy(base)
    camera.lookAt(base.x, base.y, 0)
    // jump there on first mount; afterwards the frame loop eases toward the target
  }, [camera])

  return { base, placement, aim, pointerInput }
}

// ensure re-export for consumers (BookshelfScene.tsx)
export type { ShelfPetShows } from './creatures/ShelfPet'

/**
 * A cosy reading-room light: warm and soft, with gentle shadows, and a
 * reading lamp at the top left that makes gold details (medals, gilded signs)
 * catch the light. Phones get smaller, sharper-edged shadows (lite).
 */
function Lights({
  caseHeight,
  caseWidth,
  cameraBase,
  lite,
  look,
}: {
  caseHeight: number
  caseWidth: number
  cameraBase: THREE.Vector3
  lite: boolean
  /** what every light does at this moment (roomMoment, D-0168); the spines must still read, so a test adds the numbers up (T-0140) */
  look: RoomLook
}) {
  const keyLight = useRef<THREE.DirectionalLight>(null)
  // the shadow frustum follows the bookcase height; three.js needs telling when it changes
  useEffect(() => {
    keyLight.current?.shadow.camera.updateProjectionMatrix()
  }, [caseHeight])
  return (
    <>
      <hemisphereLight args={[look.sky.colour, look.sky.ground, look.sky.power]} />
      <ambientLight intensity={look.ambient.power} color={look.ambient.colour} />
      <directionalLight
        ref={keyLight}
        position={keyLightPosition(caseHeight, look)}
        intensity={look.key.power}
        color={look.key.colour}
        castShadow
        shadow-mapSize={lite ? [1024, 1024] : [2048, 2048]}
        // Bias is a fraction of the shadow camera's depth range, so keep that range
        // tight around the bookcase: with the default 0.5–500 m, even a tiny bias
        // shifts shadows by decimetres and they float away from what casts them.
        shadow-camera-near={1}
        shadow-camera-far={10}
        shadow-bias={-0.0001}
        shadow-normalBias={0.01}
        shadow-radius={lite ? 3 : 7}
        shadow-camera-left={-1.5}
        shadow-camera-right={1.5}
        shadow-camera-top={caseHeight + 0.6}
        shadow-camera-bottom={-1.2}
      />
      {/* on a phone every light costs work on every pixel: only the main light there */}
      {!lite && (
        <>
          {/* the reading lamp: warm, from the top left, without shadows of its own */}
          <pointLight
            // never higher than over a five-shelf case: the tall computer case (D-0134) keeps its lower shelves lit
            position={[-caseWidth / 2 - 0.25, Math.min(caseHeight, 2.25) + 0.35, 1.1]}
            intensity={look.lamp.power}
            distance={5}
            decay={1.6}
            color={look.lamp.colour}
          />
          {/* soft light near the viewer so an inspected book is well lit */}
          <pointLight
            position={[cameraBase.x - 0.4, cameraBase.y + 0.5, cameraBase.z - 0.2]}
            intensity={look.viewer.power}
            distance={4}
            color={look.viewer.colour}
          />
        </>
      )}
    </>
  )
}

const FLOOR_SIZE = 2 * WALL_WIDE

/** A standard material that lays the tile's motifs over the vertex colours (the tile is see-through between them). */
function wallMaterial(tile: THREE.Texture): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map: tile, vertexColors: true, roughness: 1 })
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '').replace(
      '#include <color_fragment>',
      // the tile is premultiplied: its colour where it has a motif, the wall's colour elsewhere
      'vec4 tile = texture2D( map, vMapUv );\n\tdiffuseColor.rgb = diffuseColor.rgb * vColor.rgb * ( 1.0 - tile.a ) + tile.rgb;',
    )
  }
  m.customProgramCacheKey = () => 'wall-tile'
  return m
}

/** The floor and the wall; on a computer (`innerWidth`: the case's) the wall has the bookcase's alcove and the ceiling in it, still one draw (D-0166). */
function Room({ wallpaper, pattern, crownTop, innerWidth, hole, glow }: { wallpaper: Wallpaper; pattern: WallPattern; crownTop: number; innerWidth: number | null; hole: WallHole | null; glow: readonly WallGlow[] }) {
  const wallGeo = useMemo(() => roomWallGeometry({ wallpaper, crownTop, innerWidth, hole, glow }), [wallpaper, crownTop, innerWidth, hole, glow])
  const wallMat = useMemo(() => {
    const t = wallPatternTexture(wallpaper, pattern)
    t.repeat.set((2 * WALL_WIDE) / WALL_TILE_M, WALL_PATTERN_H / WALL_TILE_M)
    return wallMaterial(t)
  }, [wallpaper, pattern])
  useEffect(
    () => () => {
      wallGeo.dispose()
      wallMat.map?.dispose()
      wallMat.dispose()
    },
    [wallGeo, wallMat],
  )
  const floor = useMemo(() => {
    const t = floorTexture()
    // boards run away from the viewer
    t.center.set(0.5, 0.5)
    t.rotation = Math.PI / 2
    t.repeat.set(FLOOR_SIZE / FLOOR_TILE_METRES, FLOOR_SIZE / FLOOR_TILE_METRES)
    return t
  }, [])
  useEffect(() => () => floor.dispose(), [floor])
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[FLOOR_SIZE, FLOOR_SIZE]} />
        {/* warm floorboards (T-0239 Design §2) */}
        <meshStandardMaterial map={floor} color={FLOOR_TINT} roughness={0.55} />
      </mesh>
      <mesh name="room-wall" receiveShadow geometry={wallGeo} material={wallMat} />
    </>
  )
}

/** The back of each To read part (T-0259): her own wood for the pile, a night sky for the sleep reads, a pale sky for Someday. */
const PART_BACK: Record<ToReadPart, string | null> = { pile: null, sleep: '#2b3566', someday: '#cfe3fa' }
/** Someday's shelves: the dreamy lilac (T-0186), about 15 % paler */
const SOMEDAY_EDGE = '#e6dcff'
/** a few tiny stars on the night back, as [x share of the width, depth below the shelf above] */
const NIGHT_STARS: Array<[number, number]> = [
  [-0.4, 0.05],
  [-0.12, 0.09],
  [0.14, 0.04],
  [0.3, 0.1],
]

/** A part's sign as a little wooden plate: its picture and its width / height. */
function signTexture(text: string): { texture: THREE.CanvasTexture; aspect: number } {
  const h = 96
  const font = '600 54px system-ui, -apple-system, "Segoe UI", sans-serif'
  const probe = document.createElement('canvas').getContext('2d')!
  probe.font = font
  const w = Math.ceil(probe.measureText(text).width + 56)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#e9d3ae'
  ctx.beginPath()
  ctx.roundRect(2, 2, w - 4, h - 4, 18)
  ctx.fill()
  ctx.strokeStyle = '#8a6440'
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.font = font
  ctx.fillStyle = '#4a2f1a'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 28, h / 2 + 3)
  const texture = new THREE.CanvasTexture(c)
  texture.colorSpace = THREE.SRGBColorSpace
  return { texture, aspect: w / h }
}

function PartSign({ text, x, y, z, height, maxWidth, lit, warm }: { text: string; x: number; y: number; z: number; height: number; maxWidth: number; lit: boolean; warm?: boolean }) {
  const { texture, aspect } = useMemo(() => signTexture(text), [text])
  useEffect(() => () => texture.dispose(), [texture])
  const w = Math.min(maxWidth, height * aspect)
  const h = w / aspect
  return (
    <mesh position={[x + w / 2, y - h / 2, z]} renderOrder={2}>
      <planeGeometry args={[w, h]} />
      {/* while a book is lifted every sign brightens as a drop target; warm amber when the pile is full */}
      <meshBasicMaterial map={texture} color={lit ? '#ffffff' : warm ? '#ffd27a' : '#e6ddd2'} toneMapped={false} />
    </mesh>
  )
}

/**
 * The To read bookcase's three parts (T-0259, Hanna 24 December 2026): a sign on each part, a
 * thicker plank between them, the moonlit night back (tiny stars, a felt crescent moon) behind the
 * waiting sleep reads, and pale clouds and a pale sky for Someday. Cheap for her phone: a handful
 * of plain meshes, no lights, no shadows, no animation.
 */
function ToReadParts({ layout, parts, lifted }: { layout: ShelfLayout; parts: ToReadShelf['parts']; lifted: boolean }) {
  const { rows, innerWidth: W, post } = layout
  const D = SHELF.depth
  // the lilac shelf edges and the planks between the parts: one piece per half, clear of the middle post (D-0161)
  const lips = useMemo(() => {
    const lip = (h: number, d: number) => mergeGeometries(halves(W, post).map(([l, r]) => new THREE.BoxGeometry(r - l, h, d).translate((l + r) / 2, 0, 0)), false)
    return { edge: lip(SHELF.board + 0.001, 0.004), plank: lip(SHELF.board * 1.8, 0.012) }
  }, [W, post])
  useEffect(() => () => Object.values(lips).forEach((g) => g.dispose()), [lips])
  const puff = useMemo(() => new THREE.SphereGeometry(1, 10, 6), [])
  const star = useMemo(() => new THREE.OctahedronGeometry(1, 0), [])
  useEffect(() => () => puff.dispose(), [puff])
  useEffect(() => () => star.dispose(), [star])
  const cloudMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e6dcff', emissiveIntensity: 0.35, roughness: 1 }), [])
  const starMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), [])
  useEffect(() => () => cloudMat.dispose(), [cloudMat])
  useEffect(() => () => starMat.dispose(), [starMat])
  const ranges = layout.parts ?? []
  // the sign's height in the world: readable on a phone's narrow case and a computer's wide one
  const signH = Math.min(0.05, Math.max(0.036, W * 0.075))
  return (
    <group>
      {ranges.map((range, i) => {
        const p = parts[i]
        if (!p) return null
        // the part's inside: from the floor of its last shelf up to the board over its first
        const bottom = rowFloorY(range.to, rows)
        const top = rowTopY(range.from, rows)
        const back = PART_BACK[p.part]
        const shelvesIn = Array.from({ length: range.to - range.from + 1 }, (_, k) => range.from + k)
        return (
          <group key={p.part}>
            {back && (
              <mesh position={[0, (top + bottom) / 2, -D / 2 + 0.0112]}>
                <planeGeometry args={[W, top - bottom + SHELF.board]} />
                <meshStandardMaterial color={back} roughness={0.95} emissive={p.part === 'sleep' ? '#1b2457' : '#000000'} emissiveIntensity={p.part === 'sleep' ? 0.35 : 0} />
              </mesh>
            )}
            {p.part === 'sleep' &&
              shelvesIn.map((r) => {
                const shelfTop = rowTopY(r, rows)
                return NIGHT_STARS.map(([share, down], k) => (
                  <mesh key={`star-${r}-${k}`} geometry={star} material={starMat} position={[share * W, shelfTop - down, -D / 2 + 0.014]} scale={[0.008, 0.012, 0.002]} />
                ))
              })}
            {p.part === 'sleep' && (
              // a felt crescent moon at the right end of the first night shelf: a pale disc, half hidden by the night
              <group position={[W / 2 - 0.06, top - 0.07, -D / 2 + 0.014]}>
                <mesh>
                  <circleGeometry args={[0.03, 20]} />
                  <meshStandardMaterial color="#f6e7b0" emissive="#f3dc8a" emissiveIntensity={0.45} roughness={1} />
                </mesh>
                <mesh position={[0.013, 0.008, 0.001]}>
                  <circleGeometry args={[0.026, 20]} />
                  <meshStandardMaterial color={PART_BACK.sleep!} emissive="#1b2457" emissiveIntensity={0.35} roughness={0.95} />
                </mesh>
              </group>
            )}
            {p.part === 'someday' &&
              shelvesIn.map((r) => (
                // the shelves' front edges in the pale dreamy lilac
                <mesh key={`edge-${r}`} position={[0, rowFloorY(r, rows) - SHELF.board / 2, D / 2 + 0.002]} geometry={lips.edge}>
                  <meshStandardMaterial color={SOMEDAY_EDGE} roughness={0.7} />
                </mesh>
              ))}
            {i > 0 && (
              // a thicker divider plank over the part: a lip on the board's front
              <mesh position={[0, top + SHELF.board / 2, D / 2 + 0.006]} geometry={lips.plank}>
                <meshStandardMaterial color={p.part === 'someday' ? SOMEDAY_EDGE : '#a27a55'} roughness={0.6} />
              </mesh>
            )}
            {i > 0 &&
              p.part === 'someday' &&
              CLOUD_PUFFS.map(([share, puffs], c) => {
                // DreamyTop's little clouds, small, along the divider plank's front, clear of the middle post
                const at = cloudSpot(share, puffs, W, post)
                return puffs.map(([radius, dx, dy], k) => {
                  const r = radius * 0.45
                  return <mesh key={`cloud-${c}-${k}`} geometry={puff} material={cloudMat} position={[at + dx * 0.5, top + SHELF.board + dy * 0.5, D / 2 + 0.014]} scale={[r, r * 0.8, r * 0.6]} />
                })
              })}
            <PartSign
              text={p.sign}
              x={-W / 2 + 0.012}
              // the pile's sign hangs a little lower: the rolling ladder's rail runs along the top
              y={top - (i === 0 ? 0.045 : 0.002)}
              z={D / 2 + 0.016}
              height={signH}
              // on a computer it stays in its half, before the middle post (D-0161)
              maxWidth={post ? (W - post) / 2 - 0.04 : W * 0.7}
              lit={lifted}
              warm={!!p.full}
            />
          </group>
        )
      })}
    </group>
  )
}

/** [x as a share of the width, height above the crown] for each little star */
const DREAM_STARS: Array<[number, number]> = [
  [-0.44, 0.1],
  [-0.15, 0.13],
  [0.2, 0.11],
  [0.47, 0.14],
]

/**
 * Little clouds and stars on top of the Someday bookcase (Hanna, 10 December 2026, T-0186); on a computer,
 * whose case reaches the ceiling, they hang before its frieze (D-0166). Cheap
 * for her phone: one geometry and one material each for the clouds and the stars, no shadows, no animation.
 */
function DreamyTop({ width, top, depth, builtIn }: { width: number; top: number; depth: number; builtIn: boolean }) {
  const puff = useMemo(() => new THREE.SphereGeometry(1, 12, 8), [])
  const star = useMemo(() => new THREE.OctahedronGeometry(1, 0), [])
  useEffect(() => () => puff.dispose(), [puff])
  useEffect(() => () => star.dispose(), [star])
  const cloudMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e6dcff', emissiveIntensity: 0.35, roughness: 1 }), [])
  const starMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffe28a', emissive: '#ffd34d', emissiveIntensity: 0.8, roughness: 0.4 }), [])
  useEffect(() => () => cloudMat.dispose(), [cloudMat])
  useEffect(() => () => starMat.dispose(), [starMat])
  // before the frieze: smaller, and flat against the wood
  const k = builtIn ? 0.62 : 1
  const base = builtIn ? top - 0.135 : top
  const z = builtIn ? CASE_FRONT + 0.04 : depth * 0.05
  return (
    <group>
      {CLOUD_PUFFS.map(([share, puffs], c) =>
        puffs.map(([r, dx, dy], i) => (
          <mesh key={`cloud-${c}-${i}`} geometry={puff} material={cloudMat} position={[share * width + dx * k, base + (r * 0.75 + dy) * k, z]} scale={[r * k, r * 0.8 * k, r * (builtIn ? 0.45 : 0.9)]} />
        )),
      )}
      {DREAM_STARS.map(([share, h], i) => (
        <mesh key={`star-${i}`} geometry={star} material={starMat} position={[share * width, base + h * k, z]} scale={[0.016, 0.026, 0.008]} />
      ))}
    </group>
  )
}

/** Dims the room while a book is pulled out; clicking it puts the book back. */
function Backdrop({
  active,
  cameraBase,
  placement,
  onClose,
}: {
  active: boolean
  cameraBase: THREE.Vector3
  /** where the open book stands: the dimming goes between it and the case (T-0026) */
  placement: Placement
  onClose: () => void
}) {
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  const mesh = useRef<THREE.Mesh>(null)
  useFrame((_, dt) => {
    if (!mat.current || !mesh.current) return
    mat.current.opacity = THREE.MathUtils.damp(mat.current.opacity, active ? 0.62 : 0, 5, Math.min(dt, 0.05))
    mesh.current.visible = mat.current.opacity > 0.01
    mesh.current.position.set(cameraBase.x, cameraBase.y, placement.backdropZ)
  })
  return (
    <mesh
      ref={mesh}
      visible={false}
      renderOrder={10}
      raycast={active ? THREE.Mesh.prototype.raycast : () => null}
      onClick={(e) => {
        e.stopPropagation()
        // only when the backdrop itself was clicked (not the book in front of it),
        // and not at the end of a rotate-drag
        if (e.intersections[0]?.object === mesh.current && e.delta < 5) onClose()
      }}
    >
      <planeGeometry args={[20, 20]} />
      <meshBasicMaterial ref={mat} color="#140d08" transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}

/**
 * Each book being read gets the next rainbow colour, in the order they were
 * added, so a book keeps its clip colour when the shelf is sorted or rearranged.
 */
function rainbowClips(books: Book[]) {
  const reading = books
    .filter((b) => b.status === 'reading' || b.status === 'paused')
    .sort((a, b) => (a.addedAt < b.addedAt ? -1 : a.addedAt > b.addedAt ? 1 : a.id.localeCompare(b.id)))
  return new Map(reading.map((b, i) => [b.id, RAINBOW[i % RAINBOW.length]]))
}


