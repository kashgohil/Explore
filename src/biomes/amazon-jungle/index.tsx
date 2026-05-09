import { Sky, Environment } from '@react-three/drei'
import { Suspense } from 'react'
import type { BiomeModule } from '@/engine/types'
import { config } from './config'
import { Terrain } from './Terrain'
import { River } from './River'
import { Foliage } from './Foliage'

/**
 * Drei's <Environment preset="forest" /> loads a built-in HDRI from the
 * drei-assets repo (raw.githubusercontent.com) — reliably hot-linkable, no
 * 404s. It bounces realistic green-tinted ambient light into shaded leaf
 * undersides and onto the river. background={false} means we still see
 * the procedural <Sky>.
 */
function Scene() {
  return (
    <>
      <Suspense fallback={null}>
        <Environment preset="forest" background={false} />
      </Suspense>
      <Sky
        sunPosition={config.sun.position}
        turbidity={6}
        rayleigh={1.4}
        mieCoefficient={0.015}
        mieDirectionalG={0.85}
      />
      <Terrain />
      <River />
      <Foliage />
    </>
  )
}

export const module: BiomeModule = { config, Scene }
