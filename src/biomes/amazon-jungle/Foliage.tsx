import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createWindMaterial, tickWindMaterial } from './shaders/wind'

/**
 * Procedural Amazon foliage. Density profiles are tuned to match real
 * rainforest stem counts (≈400–700/ha for trees, dense understory). Trees
 * have cylinder trunks + clustered canopy "blobs"; ground cover is small
 * fern bushes. All instanced via InstancedMesh for performance.
 *
 * To upgrade to photoreal:
 *   1. Download Amazon plant GLBs (Poly Haven, Sketchfab, Quixel etc.)
 *   2. Drop them in /public/assets/foliage/
 *   3. Use `useGLTF('/assets/foliage/<name>.glb')` and replace the
 *      geometries below; keep the InstancedMesh + wind material wiring.
 */

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface ScatterOpts {
  count: number
  radius: number
  riverHalfWidth: number
  scaleRange: [number, number]
  seed: number
}

function scatter(opts: ScatterOpts): THREE.Matrix4[] {
  const r = rng(opts.seed)
  const out: THREE.Matrix4[] = []
  const m = new THREE.Matrix4()
  const e = new THREE.Euler()
  const q = new THREE.Quaternion()
  const p = new THREE.Vector3()
  const s = new THREE.Vector3()
  while (out.length < opts.count) {
    const x = (r() * 2 - 1) * opts.radius
    const z = (r() * 2 - 1) * opts.radius
    if (Math.abs(z) < opts.riverHalfWidth) continue
    if (Math.sqrt(x * x + z * z) > opts.radius) continue
    p.set(x, 0, z)
    e.set(0, r() * Math.PI * 2, 0)
    q.setFromEuler(e)
    const sc = opts.scaleRange[0] + r() * (opts.scaleRange[1] - opts.scaleRange[0])
    s.setScalar(sc)
    m.compose(p, q, s)
    out.push(m.clone())
  }
  return out
}

function paintStiffness(geo: THREE.BufferGeometry, color: THREE.Color) {
  const count = geo.attributes.position.count
  const colors = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    colors[i * 3 + 0] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
}

const STIFF = new THREE.Color(1, 0, 0)
const FLEX = new THREE.Color(0, 1, 0)

function mergeBlobs(blobs: { pos: [number, number, number]; scale: [number, number, number] }[]): THREE.BufferGeometry {
  const geos = blobs.map((b) => {
    const s = new THREE.SphereGeometry(1, 12, 8)
    s.scale(...b.scale)
    s.translate(...b.pos)
    return s
  })
  return mergeGeometries(geos)
}

function palmFrondGeometry(): THREE.BufferGeometry {
  const fronds: THREE.BufferGeometry[] = []
  const n = 9
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2
    const f = new THREE.PlaneGeometry(2.6, 0.6, 4, 1)
    f.translate(1.3, 0, 0)
    f.rotateY(angle)
    f.rotateZ(-0.35)
    f.translate(0, 9, 0)
    fronds.push(f)
  }
  return mergeGeometries(fronds)
}

function mergeGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry()
  const positions: number[] = []
  const normals: number[] = []
  const indices: number[] = []
  let offset = 0
  for (const g of geos) {
    const pos = g.attributes.position
    const idx = g.index
    g.computeVertexNormals()
    const nrm = g.attributes.normal
    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i))
      normals.push(nrm.getX(i), nrm.getY(i), nrm.getZ(i))
    }
    if (idx) {
      for (let i = 0; i < idx.count; i++) indices.push(idx.getX(i) + offset)
    } else {
      for (let i = 0; i < pos.count; i++) indices.push(i + offset)
    }
    offset += pos.count
  }
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  out.setIndex(indices)
  return out
}

export function Foliage() {
  const matsRef = useRef<THREE.MeshStandardMaterial[]>([])

  const layers = useMemo(() => {
    // Trunk geometries
    const trunkTall = new THREE.CylinderGeometry(0.35, 0.6, 22, 10, 1, true)
    trunkTall.translate(0, 11, 0)
    paintStiffness(trunkTall, STIFF)

    const trunkMid = new THREE.CylinderGeometry(0.22, 0.4, 12, 8, 1, true)
    trunkMid.translate(0, 6, 0)
    paintStiffness(trunkMid, STIFF)

    const palmTrunk = new THREE.CylinderGeometry(0.18, 0.22, 9, 8, 1, true)
    palmTrunk.translate(0, 4.5, 0)
    paintStiffness(palmTrunk, STIFF)

    // Canopies — broad flat for emergents, denser for mid-canopy
    const crownTall = mergeBlobs([
      { pos: [0, 22, 0], scale: [6, 2.2, 6] },
      { pos: [2, 21, 1], scale: [3.5, 1.8, 3.5] },
      { pos: [-2, 21.5, -1.5], scale: [3.8, 1.6, 3.8] },
    ])
    paintStiffness(crownTall, FLEX)

    const crownMid = mergeBlobs([
      { pos: [0, 12, 0], scale: [3.4, 2.6, 3.4] },
      { pos: [1.4, 11.4, 0.8], scale: [2.2, 1.8, 2.2] },
      { pos: [-1.2, 11.2, -0.7], scale: [2.0, 1.6, 2.0] },
    ])
    paintStiffness(crownMid, FLEX)

    const palmCrown = palmFrondGeometry()
    paintStiffness(palmCrown, FLEX)

    const fern = mergeBlobs([
      { pos: [0, 0.45, 0], scale: [0.9, 0.35, 0.9] },
      { pos: [0.3, 0.55, 0.2], scale: [0.6, 0.3, 0.6] },
      { pos: [-0.25, 0.4, -0.15], scale: [0.55, 0.28, 0.55] },
    ])
    paintStiffness(fern, FLEX)

    // Materials — varied trunk tones (kapok-grey vs dark-bark) and canopy
    // hues (deep emerald, bright moss, yellow-green) so the forest doesn't
    // read as one cloned tree. Wind shader sways everything by height.
    const trunkDark = createWindMaterial(
      new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: 0.95 }),
      { amplitude: 0.04, frequency: 0.5 },
    )
    const trunkLight = createWindMaterial(
      new THREE.MeshStandardMaterial({ color: '#5a4836', roughness: 0.92 }),
      { amplitude: 0.04, frequency: 0.5 },
    )
    const canopyDark = createWindMaterial(
      new THREE.MeshStandardMaterial({ color: '#1f3818', roughness: 0.85 }),
      { amplitude: 0.18, frequency: 0.7 },
    )
    const canopyLight = createWindMaterial(
      new THREE.MeshStandardMaterial({ color: '#4d7e36', roughness: 0.8 }),
      { amplitude: 0.22, frequency: 0.9 },
    )
    const canopyAccent = createWindMaterial(
      new THREE.MeshStandardMaterial({ color: '#6b9437', roughness: 0.78 }),
      { amplitude: 0.2, frequency: 0.85 },
    )
    const palmMat = createWindMaterial(
      new THREE.MeshStandardMaterial({ color: '#356f2a', roughness: 0.7, side: THREE.DoubleSide }),
      { amplitude: 0.3, frequency: 1.1 },
    )
    const fernMat = createWindMaterial(
      new THREE.MeshStandardMaterial({ color: '#4a7a36', roughness: 0.8 }),
      { amplitude: 0.25, frequency: 1.4 },
    )
    matsRef.current = [trunkDark, trunkLight, canopyDark, canopyLight, canopyAccent, palmMat, fernMat]

    // Layouts — Amazon-like density. Two scatters per layer (different
    // seeds) so we can paint with two different canopy materials, breaking
    // the single-color skyline that makes procedural foliage look fake.
    const tallA = scatter({ count: 30, radius: 95, riverHalfWidth: 6, scaleRange: [0.95, 1.5], seed: 1 })
    const tallB = scatter({ count: 30, radius: 95, riverHalfWidth: 6, scaleRange: [0.85, 1.3], seed: 11 })
    const midA = scatter({ count: 110, radius: 95, riverHalfWidth: 6, scaleRange: [0.75, 1.2], seed: 2 })
    const midB = scatter({ count: 110, radius: 95, riverHalfWidth: 6, scaleRange: [0.7, 1.15], seed: 22 })
    const palms = scatter({ count: 90, radius: 90, riverHalfWidth: 5, scaleRange: [0.8, 1.3], seed: 3 })
    const ferns = scatter({ count: 600, radius: 85, riverHalfWidth: 5.5, scaleRange: [0.5, 1.4], seed: 4 })

    return {
      tallA: { trunk: trunkTall, crown: crownTall, transforms: tallA },
      tallB: { trunk: trunkTall, crown: crownTall, transforms: tallB },
      midA: { trunk: trunkMid, crown: crownMid, transforms: midA },
      midB: { trunk: trunkMid, crown: crownMid, transforms: midB },
      palm: { trunk: palmTrunk, crown: palmCrown, transforms: palms },
      fern: { geo: fern, transforms: ferns },
      mats: { trunkDark, trunkLight, canopyDark, canopyLight, canopyAccent, palmMat, fernMat },
    }
  }, [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    matsRef.current.forEach((m) => tickWindMaterial(m, t))
  })

  return (
    <group>
      {/* Emergent canopy — two material mixes for skyline variation */}
      <Layer geom={layers.tallA.trunk} mat={layers.mats.trunkDark} ts={layers.tallA.transforms} castShadow />
      <Layer geom={layers.tallA.crown} mat={layers.mats.canopyDark} ts={layers.tallA.transforms} castShadow />
      <Layer geom={layers.tallB.trunk} mat={layers.mats.trunkLight} ts={layers.tallB.transforms} castShadow />
      <Layer geom={layers.tallB.crown} mat={layers.mats.canopyAccent} ts={layers.tallB.transforms} castShadow />
      {/* Mid canopy */}
      <Layer geom={layers.midA.trunk} mat={layers.mats.trunkDark} ts={layers.midA.transforms} castShadow />
      <Layer geom={layers.midA.crown} mat={layers.mats.canopyLight} ts={layers.midA.transforms} castShadow />
      <Layer geom={layers.midB.trunk} mat={layers.mats.trunkLight} ts={layers.midB.transforms} castShadow />
      <Layer geom={layers.midB.crown} mat={layers.mats.canopyDark} ts={layers.midB.transforms} castShadow />
      {/* Palms */}
      <Layer geom={layers.palm.trunk} mat={layers.mats.trunkLight} ts={layers.palm.transforms} />
      <Layer geom={layers.palm.crown} mat={layers.mats.palmMat} ts={layers.palm.transforms} />
      {/* Ground ferns */}
      <Layer geom={layers.fern.geo} mat={layers.mats.fernMat} ts={layers.fern.transforms} receiveShadow />
    </group>
  )
}

function Layer({
  geom, mat, ts, castShadow, receiveShadow,
}: {
  geom: THREE.BufferGeometry
  mat: THREE.Material
  ts: THREE.Matrix4[]
  castShadow?: boolean
  receiveShadow?: boolean
}) {
  const setRef = (m: THREE.InstancedMesh | null) => {
    if (!m) return
    ts.forEach((mat, i) => m.setMatrixAt(i, mat))
    m.instanceMatrix.needsUpdate = true
  }
  return (
    <instancedMesh
      ref={setRef}
      args={[geom, mat, ts.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    />
  )
}
