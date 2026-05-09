import type { BiomeConfig } from '@/engine/types'
import { AMAZON_GEOFENCE } from './geofence'
import { amazonTerrainHeight } from './terrainHeight'

/**
 * Amazon basin reference targets:
 *  - Equatorial sun, near-vertical at midday → high overhead light, short shadows
 *  - Heavy humidity → strong volumetric light shafts and dense fog
 *  - Canopy filters direct light → mostly green-tinted ambient bounce
 *  - Color palette: deep emerald, mossy yellow-green, wet brown earth
 */
export const config: BiomeConfig = {
  id: 'amazon-jungle',
  name: 'Amazon Rainforest',
  description:
    'The Amazon basin holds the largest tropical rainforest on Earth. Travel along a tributary of the Rio Negro through emergent kapok trees, dense understory ferns, and the slow black water of the river.',
  longDescription:
    'Spanning nine countries and 5.5 million square kilometres, the Amazon is home to one in ten of every species on Earth. You will walk a tributary of the Rio Negro — its tannin-stained black water reflecting the canopy — through emergent kapok, açaí palms, and the dense understory that defines the basin.',
  facts: [
    'Largest rainforest on Earth — 5,500,000 km²',
    'Holds ~10% of all known species',
    'The Amazon River discharges 209,000 m³/s into the Atlantic',
    'Canopy is roughly 30–45 m tall, with emergents to 60 m',
  ],
  location: { lat: -3.5, lon: -62.0 },
  geofence: AMAZON_GEOFENCE,
  fog: {
    color: '#7da37a',
    near: 8,
    far: 95,
  },
  sun: {
    // Near-overhead equatorial sun, slightly tilted for nicer god rays
    position: [22, 60, 14],
    color: '#fff2d6',
    intensity: 1.8,
    ambientColor: '#9fc69a',
    // HDRI environment now provides most of the ambient bounce — keep just
    // a touch of green-tinted hemisphere fill for under-canopy areas.
    ambientIntensity: 0.18,
  },
  postFX: {
    bloom: { intensity: 0.55, threshold: 0.85, smoothing: 0.2 },
    ssao: true,
    godRays: true,
    vignette: 0.45,
    colorGrade: [1.0, 1.05, 0.92], // gentle green push
    saturation: 0.12,
    exposure: 1.05,
  },
  audio: {
    // Drop a CC0 rainforest ambience into /public/audio/amazon-ambience.ogg
    ambience: undefined,
    volume: 0.6,
  },
  character: {
    // Spawn on the riverbank a few metres back from the water, looking
    // toward the channel. The clamp will pull Y down to ground+1.0 on the
    // first frame regardless of what we pick here — we just want X/Z right.
    spawn: [0, 3, 12],
    yaw: 0, // forward = (0, 0, -1) → face the river at z=0 from z=12
    walkSpeed: 2.4,
    runSpeed: 4.6,
    jumpHeight: 0.9,
    eyeHeight: 0.7,
    gravity: 18,
    groundHeight: amazonTerrainHeight,
  },
}
