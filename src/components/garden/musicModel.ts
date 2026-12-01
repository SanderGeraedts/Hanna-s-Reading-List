import * as THREE from 'three'
import type { MusicPlaces } from '#/lib/garden/musicView'
import { MUSICIAN_SIZE, seats3d } from '#/lib/garden/musicView'
import { FAMILY_OF, FAMILY_TINT, HER_TINT } from '#/lib/music/instruments'
import { heldInstrumentGeometry, musicianGeometry } from '../music/musicModels'
import { gardenMaterial, mergeParts } from './plantModel'

/**
 * The bandstand and the orchestra in the 3D garden (T-0156 Design A6, B1, D-0127 §5). The
 * musicians and instruments are the Fable-made models (`musicModels.ts`); here they are only
 * placed. The whole orchestra is one merged geometry (one draw call) and the bandstand another,
 * so a full orchestra costs two draw calls and about 1,700 triangles, inside D-0051's budget.
 */

const at = (x: number, y: number, z: number, s = 1, ry = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s))

const open = <G extends THREE.BufferGeometry>(g: G) => (g.index ? g.toNonIndexed() : g)

/** A small round pastel bandstand: mint steps, a cream floor, cream posts, a lilac roof, a gold note on top. */
export function bandstandGeometry(r: number): THREE.BufferGeometry {
  const parts: Array<{ geometry: THREE.BufferGeometry; colour: string; matrix: THREE.Matrix4 }> = []
  // mint steps and the cream floor: open-bottomed cylinders
  parts.push({ geometry: open(new THREE.CylinderGeometry(r * 1.08, r * 1.12, 0.05, 10, 1, false)), colour: '#a8dcc4', matrix: at(0, 0.025, 0) })
  parts.push({ geometry: open(new THREE.CylinderGeometry(r, r, 0.06, 10, 1, false)), colour: '#f7efe0', matrix: at(0, 0.08, 0) })
  // six cream posts round the back and sides (the front left open, so the orchestra shows)
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + (Math.PI * (i + 0.5)) / 6 - Math.PI / 12
    const post = open(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 4, 1, true))
    parts.push({ geometry: post, colour: '#f7efe0', matrix: at(Math.cos(a) * r * 0.92, 0.47, Math.sin(a) * r * 0.92) })
  }
  // the lilac roof over the back half only, lifted, so the garden camera sees the orchestra under
  // it (UX review: a whole cone hid the seats); its underside too, as the back half is seen from the front
  const roof = new THREE.ConeGeometry(r * 1.12, 0.3, 10, 1, true, Math.PI / 2, Math.PI)
  parts.push({ geometry: open(roof), colour: '#b9a3d8', matrix: at(0, 0.98, 0) })
  const under = new THREE.ConeGeometry(r * 1.1, 0.29, 10, 1, true, Math.PI / 2, Math.PI)
  under.scale(-1, 1, 1)
  parts.push({ geometry: open(under), colour: '#9d84c6', matrix: at(0, 0.975, 0) })
  // a tiny gold note on top
  parts.push({ geometry: open(new THREE.OctahedronGeometry(0.06)), colour: '#e2b53c', matrix: at(0, 1.17, 0) })
  for (const p of parts) p.geometry.deleteAttribute('uv')
  return mergeParts(parts)
}

/** The orchestra's places, seats and instruments merged into one geometry. */
export function orchestraGeometry(places: MusicPlaces): THREE.BufferGeometry | null {
  const seats = seats3d(places)
  if (!seats.length) return null
  const parts: Array<{ geometry: THREE.BufferGeometry; colour: string; matrix: THREE.Matrix4 }> = []
  const lift = places.bandstand ? 0.11 : 0
  for (const s of seats) {
    const her = s.id === 'her'
    const instrument = s.musician?.instrument ?? 'oboe'
    const tint = her ? HER_TINT : FAMILY_TINT[FAMILY_OF[instrument]]
    // facing the camera (+z), turned a little towards the bandstand's middle
    const turn = places.bandstand ? Math.atan2(places.bandstand.x - s.x, 1.6) * 0.6 : 0
    const m = at(s.x, s.inside ? lift : 0, s.z, MUSICIAN_SIZE, turn)
    parts.push({ geometry: musicianGeometry(tint, her ? { cushion: '#b9a3d8' } : undefined), colour: tint, matrix: m })
    parts.push({ geometry: heldInstrumentGeometry(instrument), colour: '#ffffff', matrix: m })
  }
  const merged = mergeParts(parts)
  for (const p of parts) p.geometry.dispose()
  return merged
}

/** The music group for the garden: the bandstand and the orchestra; null when there is neither. */
export function buildMusic(places: MusicPlaces | null): THREE.Group | null {
  if (!places) return null
  const group = new THREE.Group()
  group.name = 'music'
  if (places.bandstand) {
    const stand = new THREE.Mesh(bandstandGeometry(places.bandstand.r), gardenMaterial)
    stand.position.set(places.bandstand.x, 0, places.bandstand.z)
    stand.name = 'bandstand'
    group.add(stand)
  }
  const band = orchestraGeometry(places)
  if (band) {
    const mesh = new THREE.Mesh(band, gardenMaterial)
    mesh.name = 'orchestra'
    group.add(mesh)
  }
  return group
}
