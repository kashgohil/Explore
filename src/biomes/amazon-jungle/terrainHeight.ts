/**
 * Single source of truth for Amazon terrain elevation. Used by Terrain.tsx
 * to displace the geometry, and by CharacterController via the biome's
 * `groundHeight` config to keep the player's feet on the mesh.
 */
export function amazonTerrainHeight(x: number, z: number): number {
  const r = Math.sqrt(x * x + z * z)
  const river = Math.exp(-(z * z) / 12) * -1.4
  const bumps =
    Math.sin(x * 0.18) * 0.18 +
    Math.cos(z * 0.21) * 0.22 +
    Math.sin((x + z) * 0.07) * 0.35
  const edge = Math.max(0, (r - 80) * -0.05)
  return bumps + river + edge
}
