import { EffectComposer, Bloom, Vignette, HueSaturation, ToneMapping, GodRays } from '@react-three/postprocessing'
import { BlendFunction, KernelSize, ToneMappingMode } from 'postprocessing'
import { useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { PostFXPreset, SunConfig } from './types'

interface Props {
  preset: PostFXPreset
  sun: SunConfig
}

/**
 * Per-biome post-processing stack. Each biome ships its own preset, so the
 * "look" is data-driven — no engine code change needed to retune.
 */
export function PostFX({ preset, sun }: Props) {
  const { gl, scene } = useThree()
  const sunRef = useRef<THREE.Mesh>(null)

  // Apply tonemapping exposure on the renderer (composer handles its own ToneMapping pass too)
  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping
    gl.toneMappingExposure = preset.exposure
    scene.background ??= new THREE.Color('#000')
  }, [gl, scene, preset.exposure])

  const sunMesh = useMemo(() => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(2, 16, 16),
      new THREE.MeshBasicMaterial({ color: sun.color }),
    )
    m.position.set(...sun.position)
    return m
  }, [sun])

  return (
    <>
      {/* God-rays needs the sun mesh in-scene */}
      {preset.godRays && <primitive ref={sunRef} object={sunMesh} />}
      <EffectComposer multisampling={2} enableNormalPass={preset.ssao}>
        <Bloom
          intensity={preset.bloom.intensity}
          luminanceThreshold={preset.bloom.threshold}
          luminanceSmoothing={preset.bloom.smoothing}
          mipmapBlur
          kernelSize={KernelSize.LARGE}
        />
        {preset.godRays && sunRef.current ? (
          <GodRays
            sun={sunRef.current}
            blendFunction={BlendFunction.SCREEN}
            samples={60}
            density={0.96}
            decay={0.92}
            weight={0.4}
            exposure={0.5}
            clampMax={1.0}
            kernelSize={KernelSize.SMALL}
            blur
          />
        ) : (
          <></>
        )}
        <HueSaturation saturation={preset.saturation} />
        <Vignette eskil={false} offset={0.2} darkness={preset.vignette} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </>
  )
}
