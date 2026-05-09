import { useEffect, useState } from 'react'
import { useRoute, Redirect } from 'wouter'
import { Engine } from './engine/Engine'
import { HUD } from './ui/HUD'
import { Landing } from './landing/Landing'
import { BIOMES } from './biomes'
import { useApp } from './state/store'

export function App() {
  // /explore/:biomeId — the biome experience
  const [exploring, exploreParams] = useRoute<{ biomeId: string }>('/explore/:biomeId')

  // /place/:biomeId — landing with marker focused. We don't switch trees
  // between "/" and "/place/:id" so the Canvas (and camera state) stays
  // mounted and FocusController can animate from current view → focused view.
  const [, placeParams] = useRoute<{ biomeId: string }>('/place/:biomeId')

  if (exploring) return <ExploreRoute biomeId={exploreParams!.biomeId} />

  const focusedId = placeParams && BIOMES[placeParams.biomeId] ? placeParams.biomeId : undefined
  return <Landing focusedBiomeId={focusedId} />
}

function ExploreRoute({ biomeId }: { biomeId: string }) {
  const setBiome = useApp((s) => s.setBiome)
  const config = BIOMES[biomeId]?.config

  // Arrival fade — start covered in the biome's atmosphere colour (matching
  // Landing's outbound fade) and clear after the Engine has rendered a few
  // frames, so the dive feels continuous instead of "blank → biome".
  const [arriving, setArriving] = useState(true)
  useEffect(() => {
    // Hold the cover briefly, then fade out. The hold gives the Canvas time
    // to mount + Suspense to resolve before we reveal the scene.
    const id = setTimeout(() => setArriving(false), 250)
    return () => clearTimeout(id)
  }, [biomeId])

  useEffect(() => {
    if (BIOMES[biomeId]) setBiome(biomeId)
  }, [biomeId, setBiome])

  if (!config) return <Redirect to="/" />
  return (
    <>
      <Engine />
      <HUD />
      <div
        style={{
          position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 100,
          background: config.fog.color,
          opacity: arriving ? 1 : 0,
          transition: 'opacity 0.9s cubic-bezier(0.2, 0, 0.2, 1)',
        }}
      />
    </>
  )
}
