import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { wallFront } from '#/lib/roomWall'
import { BOARD_ORDER, BULL } from '#/lib/darts/board'
import type { Board } from '#/lib/darts/board'
import { BOARD_COLOURS } from './Board'
import { DART_EDGE, DART_INK } from '#/lib/darts/dartColours'
import { boardDarts } from '#/lib/darts/boardDarts'
import type { Wood } from '#/lib/room'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { softBox } from '../soft'
import type { Piece } from '../soft'
import { mergeWooden, woodenMaterial } from '../woodPaint'

/**
 * The book room's darts pieces (T-0151 *Design* §2): a wall dartboard that
 * mirrors this year's board, and a trophy cabinet beside it. The board is one
 * plane with a drawn texture; the cabinet one merged frame, one glass pane and
 * one merged set of cups, so the pair costs a handful of draws (D-0045).
 */

export interface RoomTrophy {
  shelf: 'match' | 'tournament' | 'bookworm'
  /** for the details card */
  id: string
}

export const CABINET_PER_SHELF = { computer: 6, phone: 3 }

/** The trophies on view per shelf, and the "+4" left over. */
export function cabinetShelves(trophies: readonly RoomTrophy[], lite: boolean) {
  const max = lite ? CABINET_PER_SHELF.phone : CABINET_PER_SHELF.computer
  return (['match', 'tournament', 'bookworm'] as const).map((shelf) => {
    const all = trophies.filter((t) => t.shelf === shelf)
    return { shelf, shown: all.slice(0, max), more: Math.max(0, all.length - max) }
  })
}

function boardTexture(board: Board, dart: string) {
  const size = 256
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const t = new THREE.CanvasTexture(c)
  if (!g) return t
  const k = size / 2 / 104
  g.translate(size / 2, size / 2)
  g.scale(k, k)
  // a normal dartboard (Hanna, 29 November): a black rim, classic colours, silver wires
  g.fillStyle = BOARD_COLOURS.rim
  g.beginPath()
  g.arc(0, 0, 103.5, 0, Math.PI * 2)
  g.fill()
  const ring = (r1: number, r2: number, a1: number, a2: number, colour: string, on: boolean) => {
    void on
    g.fillStyle = colour
    g.beginPath()
    g.arc(0, 0, r2, a1, a2)
    g.arc(0, 0, r1, a2, a1, true)
    g.closePath()
    g.fill()
  }
  BOARD_ORDER.forEach((n, i) => {
    const s = board.segments[n - 1]
    const a1 = ((i * 18 - 9 - 90) * Math.PI) / 180
    const a2 = ((i * 18 + 9 - 90) * Math.PI) / 180
    const face = BOARD_COLOURS.face[i % 2]
    ring(15, 52, a1, a2, face, s.reached >= 1)
    ring(52, 61, a1, a2, BOARD_COLOURS.ring[i % 2], s.reached >= 3)
    ring(61, 89, a1, a2, face, s.reached >= 1)
    ring(89, 100, a1, a2, BOARD_COLOURS.ring[i % 2], s.reached >= 2)
  })
  const bull = board.segments[BULL]
  ring(0, 15, 0, Math.PI * 2, BOARD_COLOURS.outerBull, bull.reached >= 25)
  ring(0, 7, 0, Math.PI * 2, BOARD_COLOURS.bull, bull.reached >= 50)
  g.globalAlpha = 1
  // one dart per goal hit, as on the card (boardDarts): plum shaft with a cream edge, her
  // flight in a strong pastel with a dark outline
  for (const d of boardDarts(board, dart)) {
    g.save()
    g.translate(d.x, d.y)
    g.rotate((d.rotate * Math.PI) / 180)
    g.lineCap = 'round'
    g.strokeStyle = DART_EDGE
    g.lineWidth = 3.4
    g.beginPath(); g.moveTo(0, 0.6); g.lineTo(0, 12); g.stroke()
    g.strokeStyle = DART_INK
    g.lineWidth = 2
    g.beginPath(); g.moveTo(0, 0.6); g.lineTo(0, 12); g.stroke()
    g.beginPath(); g.moveTo(0, 9.5); g.lineTo(-5.4, 17.5); g.lineTo(0, 15.6); g.lineTo(5.4, 17.5); g.closePath()
    g.strokeStyle = DART_EDGE
    g.lineWidth = 2.8
    g.stroke()
    g.fillStyle = d.flight
    g.strokeStyle = DART_INK
    g.lineWidth = 1.1
    g.fill(); g.stroke()
    g.restore()
  }
  t.colorSpace = THREE.SRGBColorSpace
  t.needsUpdate = true
  return t
}

/**
 * The room's lit scoreboard (T-0152 Design §4), every day after the kick-off (Hanna, 3 December):
 * her score and her opponent's, with sets and legs; the oche mat and light only on a darts night.
 */
export interface DartsNightRoom {
  nick: string
  her: number
  worm: string
  theirs: number
  /** sets won in the match: hers, then her opponent's */
  sets?: [number, number]
  /** legs won in the set: hers, then her opponent's */
  legs?: [number, number]
  /** a darts day from 18:00: the oche mat and the soft light too */
  night?: boolean
  /** the genre of the night, in small letters along the top (Hanna, 29 November) */
  genre?: string
}

/** The scoreboard's columns on its 256 px canvas: sets and legs (middles), the score's right edge. */
export const SCORE_COLUMNS = { sets: 156, legs: 180, score: 242 } as const
/** Room for a name: from the left edge to just before the sets column. */
export const NAME_ROOM = SCORE_COLUMNS.sets - 12 - 14

/** The biggest font, 26 down to 18 px, at which the name fits `room` px (else 18, and it is cut). */
export function scoreboardFont(name: string, room: number, width: (font: number, s: string) => number): number {
  for (let f = 26; f > 18; f -= 2) if (width(f, name) <= room) return f
  return 18
}

/** The name cut with "…" until it fits `room` px at the current font. */
export function fitName(name: string, room: number, width: (s: string) => number): string {
  if (width(name) <= room) return name
  let s = Array.from(name)
  while (s.length > 1 && width(`${s.join('').trimEnd()}…`) > room) s = s.slice(0, -1)
  return `${s.join('').trimEnd()}…`
}

function scoreTexture(n: DartsNightRoom) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const g = c.getContext('2d')
  const t = new THREE.CanvasTexture(c)
  if (!g) return t
  g.fillStyle = '#3a2346'
  g.fillRect(0, 0, 256, 128)
  g.fillStyle = '#c9b3f0'
  const C = SCORE_COLUMNS
  const scored = !!(n.sets && n.legs)
  const line = (name: string, score: number, y: number, sets?: number, legs?: number) => {
    g.font = 'bold 26px sans-serif'
    g.textAlign = 'right'
    g.fillText(String(score), C.score, y)
    // the name never runs into the score (T-0152 review): smaller text first, then cut with "…"
    const room = scored ? NAME_ROOM : C.score - g.measureText(String(score)).width - 18 - 14
    if (scored) {
      // sets and legs, like the TV scoreboard (Hanna, 3 December)
      g.font = 'bold 20px sans-serif'
      g.textAlign = 'center'
      g.fillText(String(sets ?? 0), C.sets, y)
      g.fillText(String(legs ?? 0), C.legs, y)
    }
    g.textAlign = 'left'
    g.font = `bold ${scoreboardFont(name, room, (f, s) => ((g.font = `bold ${f}px sans-serif`), g.measureText(s).width))}px sans-serif`
    g.fillText(fitName(name, room, (s) => g.measureText(s).width), 14, y)
  }
  if (n.genre) {
    g.font = 'bold 15px sans-serif'
    g.textAlign = 'left'
    g.fillText(fitName(`Genre: ${n.genre} ×1.25`, scored ? NAME_ROOM : 228, (s) => g.measureText(s).width), 14, 22)
  }
  if (scored) {
    // the column heads along the top: S(ets), L(egs)
    g.font = 'bold 13px sans-serif'
    g.textAlign = 'center'
    g.fillText('S', C.sets, 22)
    g.fillText('L', C.legs, 22)
  }
  const top = n.genre || scored
  line(n.nick, n.her, top ? 66 : 52, n.sets?.[0], n.legs?.[0])
  line(n.worm, n.theirs, top ? 112 : 102, n.sets?.[1], n.legs?.[1])
  t.colorSpace = THREE.SRGBColorSpace
  t.needsUpdate = true
  return t
}

/** how far the oche mat reaches into the room (z); it begins at the wall */
const MAT_END = 1.42

function NightPieces({ night, x, scoreY, wallZ, lite }: { night: DartsNightRoom; x: number; scoreY: number; wallZ: number; lite: boolean }) {
  const score = `${night.sets?.join('-')}|${night.legs?.join('-')}`
  const texture = useMemo(() => scoreTexture(night), [night.nick, night.her, night.worm, night.theirs, night.genre, score]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => texture.dispose(), [texture])
  // the scoreboard every day; the oche mat and the light only on a darts night (Hanna, 3 December)
  const lit = night.night !== false
  const matFrom = wallZ + 0.1
  return (
    <group>
      {/* the oche mat with its throw line, on the floor before the board */}
      {lit && (
        <mesh position={[x, 0.003, (matFrom + MAT_END) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.46, MAT_END - matFrom]} />
          <meshStandardMaterial color="#c9b3f0" roughness={0.95} />
        </mesh>
      )}
      {lit && (
        <mesh position={[x, 0.005, MAT_END - 0.1]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.46, 0.03]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      )}
      {/* the lit scoreboard straight under the board and its sign (Hanna, 29 November) */}
      <mesh position={[x, scoreY, wallZ + 0.012]}>
        <planeGeometry args={[0.34, SCORE_H]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      {/* a soft light on the board; a phone keeps to the mat and scoreboard (D-0045) */}
      {!lite && <pointLight position={[x, 1.45, wallZ + 0.45]} intensity={0.6} distance={1.6} color="#f3eaff" />}
    </group>
  )
}

/** The wall board's middle and radius (its height on the wall; the board itself is 0.16 across at scale 1). */
export const BOARD_Y = 1.25
export const BOARD_RADIUS = 0.16
export const CABINET = { x: 0.42, xByFire: 0.86, w: 0.36, h: 0.62, d: 0.16 }
/** The board's middle and the cabinet's, from the case's side; closer to the computer's case, whose wall stands nearer to her (D-0166). */
export const dartsAt = (builtIn: boolean): { x: number; xByFire: number } => (builtIn ? { x: 0.265, xByFire: 0.65 } : { x: CABINET.x, xByFire: CABINET.xByFire })
/** The tournament sign's strip and the scoreboard, straight under the board (Hanna, 29 November). */
export const SIGN_H = 0.05
export const SCORE_H = 0.17

/** The top of each of the cabinet's three shelves, from the floor. */
export const cabinetShelfTop = (row: number): number => 0.41 - row * 0.18

/** The cabinet in her case's wood: an open front with round edges, a back, three shelves, a moulding on top and a foot (T-0286 review). */
export function cabinetGeometry(): THREE.BufferGeometry {
  const { w, h, d } = CABINET
  const side = 0.026
  const top = 0.03
  const inner = w - 2 * side
  const foot = cabinetShelfTop(2)
  const flat: Piece[] = [
    { geometry: new RoundedBoxGeometry(w + 0.02, top, d + 0.016, 3, 0.012), color: '#ffffff', position: [0, h - top / 2, 0] },
    { geometry: softBox(inner, 0.03, 0.018, 0.006), color: '#f4ece6', position: [0, h - top - 0.014, d / 2 - 0.012] },
    ...[0, 1].map((row): Piece => ({ geometry: softBox(inner, 0.016, d - 0.02, 0.005), color: '#ffffff', position: [0, cabinetShelfTop(row) - 0.008, -0.002] })),
    // the lowest shelf lies on a closed foot with a round skirting
    { geometry: new RoundedBoxGeometry(w + 0.016, foot, d + 0.012, 2, 0.01), color: '#ece2db', position: [0, foot / 2, 0] },
  ]
  const upright: Piece[] = [
    { geometry: new THREE.PlaneGeometry(inner + 0.004, h - top - foot), color: '#a89c94', position: [0, (h - top + foot) / 2, -d / 2 + 0.012] },
    ...[-1, 1].map((s): Piece => ({ geometry: softBox(side, h - top - foot + 0.01, d, 0.009), color: '#f6f0ec', position: [(s * (w - side)) / 2, (h - top + foot) / 2, 0] })),
  ]
  return mergeWooden([], { along: flat, up: upright })
}

/** The top of the trophy cabinet when it stands in the fireplace's place: for the Advent wreath. */
export function cabinetTop(caseWidth: number, lite: boolean, builtIn = false): [number, number, number] {
  const scale = lite ? 0.8 : 1
  return [caseWidth / 2 + dartsAt(builtIn).x, CABINET.h * scale, wallFront(builtIn) + CABINET.d / 2 + 0.02]
}

/** Heights under the board: the sign's middle, then the scoreboard's middle. */
export function underBoard(scale: number): { sign: number; score: number } {
  const bottom = BOARD_Y - BOARD_RADIUS * scale - 0.015
  const sign = bottom - SIGN_H / 2
  return { sign, score: sign - SIGN_H / 2 - 0.012 - SCORE_H / 2 }
}

function signTexture(text: string) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 76
  const g = c.getContext('2d')
  const t = new THREE.CanvasTexture(c)
  if (!g) return t
  g.fillStyle = '#3a2346'
  g.fillRect(0, 0, 512, 76)
  g.fillStyle = '#f3e3a1'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  let f = 40
  do g.font = `bold ${f}px sans-serif`
  while (g.measureText(text).width > 480 && (f -= 2) > 20)
  g.fillText(text, 256, 40)
  t.colorSpace = THREE.SRGBColorSpace
  t.needsUpdate = true
  return t
}

/** The crowd's signs, drawn side by side on one banner texture (one draw for all of them). */
function crowdTexture(signs: readonly string[]) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 128
  const g = c.getContext('2d')
  const t = new THREE.CanvasTexture(c)
  if (!g) return t
  const colours = ['#f6c6d6', '#f7e08a', '#b5e3d0', '#bcdcf5', '#c8b6e2', '#ffd3b5']
  const w = 1024 / signs.length
  signs.forEach((text, i) => {
    const x = i * w + 6
    const y = i % 2 ? 22 : 8
    g.fillStyle = colours[i % colours.length]
    g.fillRect(x, y, w - 12, 96)
    g.fillStyle = '#3a2346'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    let f = 34
    do g.font = `bold ${f}px sans-serif`
    while (g.measureText(text).width > w - 24 && (f -= 2) > 14)
    g.fillText(text, x + (w - 12) / 2, y + 48)
  })
  t.colorSpace = THREE.SRGBColorSpace
  t.needsUpdate = true
  return t
}

const BULB_COLOURS = ['#f7e08a', '#f6c6d6', '#b5e3d0', '#bcdcf5', '#c8b6e2']

/**
 * The Worlds final's festive darts hall (Hanna, 29 November 2026): a string of party lights over
 * the board, the crowd's signs on the wall beside it and two coloured stage lights. A handful of
 * draws: the bulbs are one instanced mesh, the signs one banner; a phone gets no extra lights (D-0045).
 */
function FestivePieces({ signs, x, wallZ, lite, k = 1 }: { signs: readonly string[]; x: number; wallZ: number; lite: boolean; /** how wide it all is */ k?: number }) {
  const texture = useMemo(() => crowdTexture(signs), [signs.join('|')]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => texture.dispose(), [texture])
  const BULBS = 15
  const bulbs = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), BULBS)
    const o = new THREE.Object3D()
    const col = new THREE.Color()
    for (let i = 0; i < BULBS; i++) {
      const t = i / (BULBS - 1)
      // a soft sag between two hooks
      o.position.set(x + (t - 0.5) * 1.1 * k, BOARD_Y + 0.36 - Math.sin(t * Math.PI) * 0.07, wallZ + 0.03)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      m.setColorAt(i, col.set(BULB_COLOURS[i % BULB_COLOURS.length]))
    }
    return m
  }, [x, wallZ, k])
  useEffect(
    () => () => {
      bulbs.geometry.dispose()
      ;(bulbs.material as THREE.Material).dispose()
    },
    [bulbs],
  )
  return (
    <group>
      <primitive object={bulbs} />
      {/* the crowd's signs, on the wall above the cabinet */}
      <mesh position={[x, BOARD_Y + 0.26, wallZ + 0.011]}>
        <planeGeometry args={[0.9 * k, 0.11 * k]} />
        <meshBasicMaterial map={texture} toneMapped={false} transparent />
      </mesh>
      {!lite && (
        <>
          <pointLight position={[x - 0.5, 1.7, wallZ + 0.6]} intensity={0.5} distance={2} color="#f6c6d6" />
          <pointLight position={[x + 0.5, 1.7, wallZ + 0.6]} intensity={0.5} distance={2} color="#bcdcf5" />
        </>
      )}
    </group>
  )
}

function Sign({ text, x, y, wallZ }: { text: string; x: number; y: number; wallZ: number }) {
  const texture = useMemo(() => signTexture(text), [text])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <mesh position={[x, y, wallZ + 0.012]}>
      <planeGeometry args={[0.34, SIGN_H]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  )
}

export function DartsRoom({
  board,
  dart,
  trophies,
  caseWidth,
  wood,
  lite,
  onBoard,
  onTrophy,
  night,
  fireplace = false,
  builtIn = false,
  sign = null,
  festive = null,
}: {
  /** the Worlds final night (worldsFinal.ts): the crowd's signs; null on any other day */
  festive?: readonly string[] | null
  /** the sign under the board on a darts day: the tournament's name, or "Darts night" (dartsDaySign) */
  sign?: string | null
  /** a computer: the case stands in its alcove, the wall before it (D-0166) */
  builtIn?: boolean
  /** the cosy room's fireplace is on (T-0144): it takes the spot right of the case */
  fireplace?: boolean
  /** a darts night from 18:00 (T-0152): the oche mat, the lit scoreboard, a soft light */
  night?: DartsNightRoom | null
  board: Board
  dart: string
  trophies: readonly RoomTrophy[]
  caseWidth: number
  /** her case's wood */
  wood: Wood
  lite: boolean
  onBoard: () => void
  /** a trophy, or null for a tap on the empty cabinet */
  onTrophy: (t: RoomTrophy | null) => void
}) {
  const texture = useMemo(() => boardTexture(board, dart), [board, dart])
  useEffect(() => () => texture.dispose(), [texture])
  const scale = lite ? 0.8 : 1
  const side = caseWidth / 2
  const wallZ = wallFront(builtIn)
  const at = dartsAt(builtIn)
  const shelves = cabinetShelves(trophies, lite)
  const W = 0.36
  const H = 0.62
  const D = 0.16
  const cabinet = useMemo(() => cabinetGeometry(), [])
  useEffect(() => () => cabinet.dispose(), [cabinet])
  const cabinetWood = useMemo(() => woodenMaterial(wood), [wood])
  useEffect(() => () => cabinetWood.dispose(), [cabinetWood])
  const cups = useMemo(() => {
    const out: Array<{ t: RoomTrophy; x: number; y: number }> = []
    shelves.forEach((s, row) => {
      const n = s.shown.length
      s.shown.forEach((t, i) => out.push({ t, x: -W / 2 + ((i + 1) * W) / (n + 1), y: cabinetShelfTop(row) + (t.shelf === 'tournament' ? 0.045 : 0.03) }))
    })
    return out
  }, [shelves]) // eslint-disable-line react-hooks/exhaustive-deps
  const hover = (title: string) => ({
    onPointerOver: () => (document.body.title = title),
    onPointerOut: () => (document.body.title = ''),
  })
  return (
    <group>
      {night && <NightPieces night={night} x={side + at.x} scoreY={underBoard(scale).score} wallZ={wallZ} lite={lite} />}
      {sign && <Sign text={sign} x={side + at.x} y={underBoard(scale).sign} wallZ={wallZ} />}
      {festive && festive.length > 0 && <FestivePieces signs={festive} x={side + (builtIn ? 0.42 : at.x)} wallZ={wallZ} lite={lite} k={builtIn ? 0.55 : 1} />}
      <mesh
        position={[side + at.x, BOARD_Y, wallZ + 0.012]}
        scale={scale}
        onClick={(e) => {
          e.stopPropagation()
          if (e.delta < 5) onBoard()
        }}
        {...(lite ? {} : hover(`Dartboard ${board.year} · ${board.score}`))}
      >
        <circleGeometry args={[BOARD_RADIUS, 40]} />
        <meshStandardMaterial map={texture} roughness={0.9} />
      </mesh>
      {/* beside the fireplace when it is on (it stands right of the case too), so the cabinet never hides in it */}
      <group position={[side + (fireplace ? at.xByFire : at.x), 0, wallZ + D / 2 + 0.02]} scale={scale}>
        <mesh
          geometry={cabinet}
          material={cabinetWood}
          onClick={(e) => {
            e.stopPropagation()
            if (e.delta < 5 && trophies.length === 0) onTrophy(null)
          }}
        >
        </mesh>
        {cups.map(({ t, x, y }) => (
          <mesh
            key={t.id}
            position={[x, y, D / 2 - 0.045]}
            onClick={(e) => {
              e.stopPropagation()
              if (e.delta < 5) onTrophy(t)
            }}
          >
            {/* a tournament won (T-0152) stands taller, a wide cup on a stem */}
            {t.shelf === 'tournament' ? <cylinderGeometry args={[0.03, 0.008, 0.09, 12]} /> : <cylinderGeometry args={[0.022, 0.012, 0.06, 10]} />}
            <meshStandardMaterial color={t.shelf === 'bookworm' ? '#b5e3d0' : '#e9c46a'} metalness={0.5} roughness={0.35} />
          </mesh>
        ))}
        <mesh position={[0, (H - 0.03 + cabinetShelfTop(2)) / 2, D / 2 - 0.004]} renderOrder={2}>
          <planeGeometry args={[W - 0.052, H - 0.03 - cabinetShelfTop(2)]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.12} roughness={0.1} depthWrite={false} />
        </mesh>
      </group>
    </group>
  )
}
