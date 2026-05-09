import { Canvas } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { Suspense, useEffect } from 'react'
import * as THREE from 'three'
import { CharacterController } from './CharacterController'
import { PostFX } from './PostFX'
import { startAmbience, stopAmbience } from './Audio'
import { BIOMES } from '@/biomes'
import { useApp } from '@/state/store'

export function Engine() {
  const biomeId = useApp((s) => s.currentBiomeId)
  const setLoaded = useApp((s) => s.setLoaded)
  const biome = BIOMES[biomeId]
  if (!biome) throw new Error(`Unknown biome: ${biomeId}`)

  const { config, Scene } = biome

  useEffect(() => {
    startAmbience(config.audio)
    return () => stopAmbience()
  }, [config.audio])

  useEffect(() => { setLoaded(true) }, [biomeId, setLoaded])

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{
        antialias: false,
        powerPreference: 'high-performance',
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      camera={{ fov: 65, near: 0.1, far: 800, position: config.character.spawn }}
      onCreated={({ scene }) => {
        scene.fog = new THREE.Fog(config.fog.color, config.fog.near, config.fog.far)
        scene.background = new THREE.Color(config.fog.color)
      }}
    >
      <Suspense fallback={null}>
        {/* Lighting */}
        <hemisphereLight
          color={config.sun.ambientColor}
          groundColor="#0a1208"
          intensity={config.sun.ambientIntensity}
        />
        <directionalLight
          position={config.sun.position}
          color={config.sun.color}
          intensity={config.sun.intensity}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-near={1}
          shadow-camera-far={120}
          shadow-camera-left={-60}
          shadow-camera-right={60}
          shadow-camera-top={60}
          shadow-camera-bottom={-60}
          shadow-bias={-0.0005}
        />

        <Physics gravity={[0, -config.character.gravity, 0]} timeStep="vary">
          <Scene />
          <CharacterController config={config.character} />
        </Physics>

        <PostFX preset={config.postFX} sun={config.sun} />
      </Suspense>
    </Canvas>
  )
}
