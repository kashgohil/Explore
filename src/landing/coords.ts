import * as THREE from 'three'
import type { GeoCoord } from '@/engine/types'

/** Geographic lat/lon → unit-sphere position (matches our texture mapping). */
export function latLonToVec3(lat: number, lon: number, r = 1): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - lat)
  const theta = THREE.MathUtils.degToRad(lon + 180)
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta),
  )
}

/** Densely sample a great-circle segment between two lat/lon points. */
export function sampleSegment(a: GeoCoord, b: GeoCoord, steps = 24, r = 1.012): THREE.Vector3[] {
  const out: THREE.Vector3[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const lat = a.lat + (b.lat - a.lat) * t
    const lon = a.lon + (b.lon - a.lon) * t
    out.push(latLonToVec3(lat, lon, r))
  }
  return out
}

/** Build a closed polyline on the sphere following a polygon's edges. */
export function polygonToPoints(poly: GeoCoord[], stepsPerEdge = 24, r = 1.012): THREE.Vector3[] {
  const out: THREE.Vector3[] = []
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const seg = sampleSegment(a, b, stepsPerEdge, r)
    if (i > 0) seg.shift() // avoid duplicate junction points
    out.push(...seg)
  }
  return out
}
