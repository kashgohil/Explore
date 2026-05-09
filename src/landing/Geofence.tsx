import { useMemo } from 'react'
import { Line } from '@react-three/drei'
import type { GeoCoord } from '@/engine/types'
import { polygonToPoints } from './coords'
import { ACCENT } from '@/theme'

interface Props { polygon: GeoCoord[] }

/**
 * A glowing polyline outline of an area on the globe surface. Drei's <Line>
 * uses meshline under the hood so width stays in screen pixels. Drawn at
 * radius 1.014 so it sits above the cloud layer.
 */
export function Geofence({ polygon }: Props) {
  const points = useMemo(() => polygonToPoints(polygon, 6, 1.014), [polygon])
  return (
    <Line
      points={points}
      color={ACCENT}
      lineWidth={2}
      dashed
      dashScale={40}
      dashSize={1}
      gapSize={0.4}
      transparent
      opacity={0.95}
      depthWrite={false}
      toneMapped={false}
    />
  )
}
