import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { SHELF } from '#/lib/shelfLayout'
import { BOARD_ORDER, BULL } from '#/lib/darts/board'
import type { Board } from '#/lib/darts/board'
import { BOARD_COLOURS } from './Board'
import { DART_EDGE, DART_INK } from '#/lib/darts/dartColours'
import { boardDarts } from '#/lib/darts/boardDarts'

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

/** The darts night's lit scoreboard (T-0152 Design §4): her score and her opponent's. */
export interface DartsNightRoom {
  nick: string
  her: number
  worm: string
  theirs: number
  /** the genre of the night, in small letters along the top (Hanna, 29 November) */
  genre?: string
}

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
  const line = (name: string, score: number, y: number) => {
    g.font = 'bold 26px sans-serif'
    g.textAlign = 'right'
    g.fillText(String(score), 242, y)
    // the name never runs into the score (T-0152 review): smaller text first, then cut with "…"
    const room = 242 - g.measureText(String(score)).width - 18 - 14
    g.textAlign = 'left'
    g.font = `bold ${scoreboardFont(name, room, (f, s) => ((g.font = `bold ${f}px sans-serif`), g.measureText(s).width))}px sans-serif`
    g.fillText(fitName(name, room, (s) => g.measureText(s).width), 14, y)
  }
  if (n.genre) {
    g.font = 'bold 15px sans-serif'
    g.textAlign = 'left'
    g.fillText(fitName(`Genre: ${n.genre} ×1.25`, 228, (s) => g.measureText(s).width), 14, 22)
  }
  line(n.nick, n.her, n.genre ? 66 : 52)
  line(n.worm, n.theirs, n.genre ? 112 : 102)
  t.colorSpace = THREE.SRGBColorSpace
  t.needsUpdate = true
  return t
}

function NightPieces({ night, x, scoreY, wallZ, lite }: { night: DartsNightRoom; x: number; scoreY: number; wallZ: number; lite: boolean }) {
  const texture = useMemo(() => scoreTexture(night), [night.nick, night.her, night.worm, night.theirs, night.genre]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <group>
      {/* the oche mat with its throw line, on the floor before the board */}
      <mesh position={[x, 0.003, wallZ + 0.85]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.46, 1.5]} />
        <meshStandardMaterial color="#c9b3f0" roughness={0.95} />
      </mesh>
      <mesh position={[x, 0.005, wallZ + 1.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.46, 0.03]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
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
/** The tournament sign's strip and the scoreboard, straight under the board (Hanna, 29 November). */
export const SIGN_H = 0.05
export const SCORE_H = 0.17

/** The top of the trophy cabinet when it stands in the fireplace's place: for the Advent wreath. */
export function cabinetTop(caseWidth: number, lite: boolean): [number, number, number] {
  const scale = lite ? 0.8 : 1
  return [caseWidth / 2 + CABINET.x, CABINET.h * scale, -SHELF.depth / 2 - 0.02 + CABINET.d / 2 + 0.02]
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
  sign = null,
}: {
  /** the sign under the board on a darts day: the tournament's name, or "Darts night" (dartsDaySign) */
  sign?: string | null
  /** the cosy room's fireplace is on (T-0144): it takes the spot right of the case */
  fireplace?: boolean
  /** a darts night from 18:00 (T-0152): the oche mat, the lit scoreboard, a soft light */
  night?: DartsNightRoom | null
  board: Board
  dart: string
  trophies: readonly RoomTrophy[]
  caseWidth: number
  /** her chosen wood colour */
  wood: string
  lite: boolean
  onBoard: () => void
  /** a trophy, or null for a tap on the empty cabinet */
  onTrophy: (t: RoomTrophy | null) => void
}) {
  const texture = useMemo(() => boardTexture(board, dart), [board, dart])
  useEffect(() => () => texture.dispose(), [texture])
  const scale = lite ? 0.8 : 1
  const side = caseWidth / 2
  const wallZ = -SHELF.depth / 2 - 0.02
  const shelves = cabinetShelves(trophies, lite)
  const W = 0.36
  const H = 0.62
  const D = 0.16
  const cups = useMemo(() => {
    const out: Array<{ t: RoomTrophy; x: number; y: number }> = []
    shelves.forEach((s, row) => {
      const n = s.shown.length
      s.shown.forEach((t, i) => out.push({ t, x: -W / 2 + ((i + 1) * W) / (n + 1), y: H - 0.2 - row * 0.19 }))
    })
    return out
  }, [shelves]) // eslint-disable-line react-hooks/exhaustive-deps
  const hover = (title: string) => ({
    onPointerOver: () => (document.body.title = title),
    onPointerOut: () => (document.body.title = ''),
  })
  return (
    <group>
      {night && <NightPieces night={night} x={side + CABINET.x} scoreY={underBoard(scale).score} wallZ={wallZ} lite={lite} />}
      {sign && <Sign text={sign} x={side + CABINET.x} y={underBoard(scale).sign} wallZ={wallZ} />}
      <mesh
        position={[side + CABINET.x, BOARD_Y, wallZ + 0.012]}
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
      <group position={[side + (fireplace ? CABINET.xByFire : CABINET.x), 0, wallZ + D / 2 + 0.02]} scale={scale}>
        <mesh
          position={[0, H / 2, 0]}
          onClick={(e) => {
            e.stopPropagation()
            if (e.delta < 5 && trophies.length === 0) onTrophy(null)
          }}
        >
          <boxGeometry args={[W, H, D]} />
          <meshStandardMaterial color={wood} roughness={0.7} />
        </mesh>
        {cups.map(({ t, x, y }) => (
          <mesh
            key={t.id}
            position={[x, y, D / 2 + 0.005]}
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
        <mesh position={[0, H / 2, D / 2 + 0.03]} renderOrder={2}>
          <planeGeometry args={[W - 0.02, H - 0.04]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.12} roughness={0.1} depthWrite={false} />
        </mesh>
      </group>
    </group>
  )
}
