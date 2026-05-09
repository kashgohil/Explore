import type { ReactNode } from 'react'

export type Vec3 = [number, number, number]

export interface FogConfig {
  color: string
  near: number
  far: number
  density?: number
}

export interface SunConfig {
  position: Vec3
  color: string
  intensity: number
  /** Color of ambient/sky hemisphere fill */
  ambientColor: string
  ambientIntensity: number
}

export interface PostFXPreset {
  bloom: { intensity: number; threshold: number; smoothing: number }
  ssao: boolean
  godRays: boolean
  vignette: number
  /** [r,g,b] multiplicative color grade */
  colorGrade: Vec3
  /** -1..1 saturation offset */
  saturation: number
  /** filmic tonemapping exposure */
  exposure: number
}

export interface AudioConfig {
  /** URL of looping ambience track (optional during scaffolding) */
  ambience?: string
  volume: number
}

export interface CharacterConfig {
  /** Spawn position */
  spawn: Vec3
  /** Initial yaw in radians */
  yaw: number
  walkSpeed: number
  runSpeed: number
  jumpHeight: number
  /** Eye height of the camera above the capsule center */
  eyeHeight: number
  gravity: number
  /** Optional ground-height query. Without this the player would clip into
   *  any non-flat terrain. Returns world Y of the ground at (x, z). */
  groundHeight?: (x: number, z: number) => number
}

export interface GeoCoord { lat: number; lon: number }

export interface BiomeConfig {
  id: string
  name: string
  /** Short educational description shown in HUD */
  description: string
  /** Longer copy shown in the landing details panel */
  longDescription: string
  /** Short factual bullets for the details panel */
  facts: string[]
  /** Marker centre on the globe */
  location: GeoCoord
  /** Polygon outlining the area on the globe (counter-clockwise, will be closed automatically) */
  geofence: GeoCoord[]
  fog: FogConfig
  sun: SunConfig
  postFX: PostFXPreset
  audio: AudioConfig
  character: CharacterConfig
}

export interface BiomeModule {
  config: BiomeConfig
  /** The 3D content of the biome (terrain, foliage, water, etc) */
  Scene: () => ReactNode
}
