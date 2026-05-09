import { useMemo } from 'react'
import * as THREE from 'three'
import { RigidBody } from '@react-three/rapier'
import { amazonTerrainHeight } from './terrainHeight'

/**
 * Wet rainforest floor — dark loamy mud with patches of fallen leaves.
 * We modulate vertex colour with low-frequency noise to break up the flat
 * tone (browns → greenish-brown → near-black in puddles), then apply a
 * single high-roughness PBR material. This avoids any external texture
 * dependency that could 404.
 *
 * Drop a real PBR set (diff/normal/rough) into /public/assets/terrain/
 * and switch to useTexture() for production-grade detail.
 */
const COLORS = {
  mud: new THREE.Color('#3a2a1c'),
  litter: new THREE.Color('#4a3a20'),
  moss: new THREE.Color('#2a3a1c'),
  puddle: new THREE.Color('#0d0d08'),
}

function noise2(x: number, z: number, scale: number, offset = 0) {
  return (
    Math.sin((x + offset) * scale) * 0.5 +
    Math.cos((z - offset) * scale * 1.3) * 0.5
  )
}

export function Terrain() {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(220, 220, 180, 180)
    g.rotateX(-Math.PI / 2)

    // Heightfield with a carved river channel along z=0. Heights come from
    // the shared `amazonTerrainHeight` so the character controller's ground
    // clamp uses *exactly* the same surface the mesh was built from.
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i)
      pos.setY(i, amazonTerrainHeight(x, z))
    }
    g.computeVertexNormals()

    // Vertex colours: blend mud/litter/moss/puddle by world position noise
    const colors = new Float32Array(pos.count * 3)
    const tmp = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i)
      const n1 = noise2(x, z, 0.1) * 0.5 + 0.5            // 0..1
      const n2 = noise2(x, z, 0.4, 13) * 0.5 + 0.5
      tmp.copy(COLORS.mud).lerp(COLORS.litter, n1)
      tmp.lerp(COLORS.moss, n2 * 0.5)
      // Anything below baseline → wet puddle / river-adjacent darker mud
      if (y < -0.3) tmp.lerp(COLORS.puddle, Math.min(1, (-y - 0.3) * 1.2))
      colors[i * 3 + 0] = tmp.r
      colors[i * 3 + 1] = tmp.g
      colors[i * 3 + 2] = tmp.b
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return g
  }, [])

  const material = useMemo(() => new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0,
  }), [])

  return (
    <RigidBody type="fixed" colliders="trimesh">
      <mesh geometry={geometry} material={material} receiveShadow />
    </RigidBody>
  )
}
