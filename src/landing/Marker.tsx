import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard, Html } from '@react-three/drei'
import * as THREE from 'three'
import { latLonToVec3 } from './coords'
import { ACCENT, ACCENT_SOFT } from '@/theme'

interface Props {
  lat: number
  lon: number
  label: string
  onClick: () => void
}

export function Marker({ lat, lon, label, onClick }: Props) {
  const [hover, setHover] = useState(false)
  const pos = useMemo(() => latLonToVec3(lat, lon, 1.02), [lat, lon])
  const ringRef = useRef<THREE.Mesh>(null)
  const ringMatRef = useRef<THREE.MeshBasicMaterial>(null)

  useFrame((s) => {
    const t = s.clock.elapsedTime
    const pulse = (Math.sin(t * 2.0) * 0.5 + 0.5)
    if (ringRef.current) ringRef.current.scale.setScalar(1 + pulse * 1.3)
    if (ringMatRef.current) ringMatRef.current.opacity = 0.55 * (1 - pulse) + 0.05
  })

  const color = hover ? ACCENT_SOFT : ACCENT

  return (
    <group position={pos}>
      <Billboard>
        {/* Pulsing halo */}
        <mesh ref={ringRef}>
          <ringGeometry args={[0.018, 0.028, 32]} />
          <meshBasicMaterial
            ref={ringMatRef}
            color={ACCENT}
            transparent
            opacity={0.5}
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        {/* The clickable dot */}
        <mesh
          onClick={(e) => { e.stopPropagation(); onClick() }}
          onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer' }}
          onPointerOut={() => { setHover(false); document.body.style.cursor = '' }}
        >
          <circleGeometry args={[hover ? 0.014 : 0.010, 24]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      </Billboard>

      {hover && (
        <Html
          position={[0, 0.04, 0]}
          center
          style={{ pointerEvents: 'none' }}
          distanceFactor={2.4}
        >
          <div style={labelStyle}>{label}</div>
        </Html>
      )}
    </group>
  )
}

const labelStyle: React.CSSProperties = {
  background: 'rgba(8, 12, 20, 0.78)',
  border: '1px solid rgba(143, 182, 196, 0.5)',
  color: ACCENT_SOFT,
  padding: '4px 10px',
  borderRadius: 4,
  fontSize: 11,
  letterSpacing: 1.5,
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
  fontFamily: 'inherit',
}
