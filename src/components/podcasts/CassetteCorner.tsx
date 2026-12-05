import { createContext, useContext, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { openPodcasts } from '#/lib/podcasts/sheet'
import { toTexture } from '../textures'
import { tapeColour } from '#/lib/podcasts/store'

/** Her podcasts on the shelf: a tape per podcast (id and name), and whether the player's light glows. */
export interface CassetteShows {
  tapes: Array<{ id: string; name: string }>
  glow: boolean
}
export const CassetteContext = createContext<CassetteShows | null>(null)

/** The cassette player's footprint on the shelf (see shelfLayout's PODCAST_DECOR). */
export const CASSETTE_WIDTH = 0.21

const PLAYER = { w: 0.112, h: 0.072, d: 0.07, x: -0.05 }
const TAPE = { w: 0.084, h: 0.014, d: 0.054, x: 0.058 }

/**
 * The podcast corner (Hanna, 5 December 2026): a little retro cassette player with her podcasts'
 * tapes in a stack beside it. Its light glows when a podcast has a new episode; a tap on either
 * opens the podcast sheet. Origin: the bottom-centre of the footprint, facing the viewer (+z).
 */
export function CassetteCorner({ still }: { still: boolean }) {
  const shows = useContext(CassetteContext)
  if (!shows || !shows.tapes.length) return null
  const tap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 10) return
    e.stopPropagation()
    openPodcasts('list')
  }
  return (
    <group onClick={tap} name="podcast-corner">
      <Player glow={shows.glow} still={still} />
      <TapeStack tapes={shows.tapes} />
    </group>
  )
}

function Player({ glow, still }: { glow: boolean; still: boolean }) {
  const m = useMemo(
    () => ({
      body: new THREE.MeshStandardMaterial({ color: '#e8dcc4', roughness: 0.6 }),
      trim: new THREE.MeshStandardMaterial({ color: '#4c5a66', roughness: 0.5, metalness: 0.2 }),
      window: new THREE.MeshStandardMaterial({ color: '#1f2328', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 }),
      reel: new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.5 }),
      key: new THREE.MeshStandardMaterial({ color: '#9aa5ad', roughness: 0.4, metalness: 0.4 }),
      grille: new THREE.MeshStandardMaterial({ color: '#5e6b75', roughness: 0.9 }),
      light: new THREE.MeshStandardMaterial({ color: '#ffb347', emissive: '#ff9a1f', emissiveIntensity: 0, roughness: 0.3 }),
      halo: new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
    }),
    [],
  )
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m])
  useFrame((state) => {
    const on = glow ? (still ? 1.6 : 1.2 + Math.sin(state.clock.elapsedTime * 3) * 0.6) : 0
    m.light.emissiveIntensity = on
    m.halo.opacity = on * 0.22
    m.halo.visible = glow
    m.light.color.set(glow ? '#ffb347' : '#6b5a48')
  })
  const { w, h, d, x } = PLAYER
  const front = d / 2 + 0.0005
  return (
    <group position={[x, 0, 0]}>
      <mesh material={m.body} position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
      </mesh>
      {/* a dark band along the bottom */}
      <mesh material={m.trim} position={[0, 0.006, 0.0002]}>
        <boxGeometry args={[w + 0.002, 0.012, d + 0.002]} />
      </mesh>
      {/* the speaker grille on the left, the tape door on the right */}
      <mesh material={m.grille} position={[-w / 2 + 0.024, h / 2 + 0.003, front]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.017, 0.017, 0.002, 24]} />
      </mesh>
      <mesh material={m.window} position={[0.02, h / 2 + 0.004, front]}>
        <planeGeometry args={[0.058, 0.032]} />
      </mesh>
      {[-0.012, 0.012].map((rx) => (
        <mesh key={rx} material={m.reel} position={[0.02 + rx, h / 2 + 0.004, front + 0.0006]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0065, 0.0065, 0.001, 16]} />
        </mesh>
      ))}
      {/* piano keys on top */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} material={m.key} position={[-0.004 + i * 0.013, h + 0.003, d / 2 - 0.012]}>
          <boxGeometry args={[0.01, 0.006, 0.016]} />
        </mesh>
      ))}
      {/* the handle */}
      <mesh material={m.trim} position={[0, h + 0.002, -0.012]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.04, 0.0035, 8, 24, Math.PI]} />
      </mesh>
      {/* the new-episode light */}
      <mesh material={m.light} position={[-w / 2 + 0.05, h - 0.012, front + 0.002]}>
        <sphereGeometry args={[0.0065, 12, 10]} />
      </mesh>
      <mesh material={m.halo} position={[-w / 2 + 0.05, h - 0.012, front + 0.004]}>
        <sphereGeometry args={[0.016, 16, 12]} />
      </mesh>
    </group>
  )
}

/** The top tape's name label, painted once per name. */
function useLabel(name: string, colour: string) {
  const tex = useMemo(() => {
    if (typeof document === 'undefined') return null
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 160
    const g = c.getContext('2d')
    if (!g) return null
    g.fillStyle = '#2a2d33'
    g.fillRect(0, 0, 256, 160)
    g.fillStyle = '#f6f1e6'
    g.fillRect(14, 14, 228, 86)
    g.fillStyle = colour
    g.fillRect(14, 74, 228, 26)
    g.fillStyle = '#2a2a2a'
    g.font = '600 30px system-ui, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    let text = name
    while (text.length > 3 && g.measureText(text).width > 216) text = text.slice(0, -2)
    g.fillText(text === name ? name : `${text.trimEnd()}…`, 128, 46)
    // the two reel holes
    g.fillStyle = '#111'
    for (const cx of [86, 170]) {
      g.beginPath()
      g.arc(cx, 128, 14, 0, Math.PI * 2)
      g.fill()
    }
    return toTexture(c)
  }, [name, colour])
  useEffect(() => () => tex?.dispose(), [tex])
  return tex
}

function TapeStack({ tapes }: { tapes: CassetteShows['tapes'] }) {
  const shell = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2a2d33', roughness: 0.35 }), [])
  const colours = useMemo(() => tapes.map((t) => new THREE.MeshStandardMaterial({ color: tapeColour(t.id), roughness: 0.6 })), [tapes.map((t) => t.id).join()])
  useEffect(() => () => shell.dispose(), [shell])
  useEffect(() => () => colours.forEach((c) => c.dispose()), [colours])
  const top = tapes[tapes.length - 1]
  const label = useLabel(top.name, tapeColour(top.id))
  const labelMat = useMemo(() => (label ? new THREE.MeshStandardMaterial({ map: label, roughness: 0.7 }) : null), [label])
  useEffect(() => () => labelMat?.dispose(), [labelMat])
  return (
    <group position={[TAPE.x, 0, 0.004]}>
      {tapes.map((t, i) => {
        const turn = ((i * 37) % 7) / 7 - 0.5
        return (
          <group key={t.id} position={[turn * 0.006, TAPE.h / 2 + i * (TAPE.h + 0.0008), 0]} rotation={[0, turn * 0.22, 0]}>
            <mesh material={shell} castShadow receiveShadow>
              <boxGeometry args={[TAPE.w, TAPE.h, TAPE.d]} />
            </mesh>
            {/* the coloured label strip along the front edge */}
            <mesh material={colours[i]} position={[0, 0, TAPE.d / 2 + 0.0004]}>
              <planeGeometry args={[TAPE.w * 0.86, TAPE.h * 0.6]} />
            </mesh>
            {i === tapes.length - 1 && labelMat && (
              <mesh material={labelMat} position={[0, TAPE.h / 2 + 0.0004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[TAPE.w * 0.96, TAPE.d * 0.96]} />
              </mesh>
            )}
          </group>
        )
      })}
    </group>
  )
}
