import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * Photoreal Earth using NASA-derived textures hotlinked from the official
 * three.js examples CDN. These are the same Blue Marble + bathymetry +
 * cloud + normal maps used in countless three.js demos — CORS-friendly,
 * 2048×1024, free to use.
 *
 *   Color:     earth_atmos_2048.jpg   (Blue Marble + bathymetry)
 *   Normals:   earth_normal_2048.jpg
 *   Specular:  earth_specular_2048.jpg (oceans only)
 *   Clouds:    earth_clouds_1024.png   (alpha; only 1024 is published)
 *
 * If we want to swap to higher-res later, Solar System Scope textures
 * (CC BY 4.0) provide 8k versions — drop them in /public/textures/earth/
 * and switch the URLs below.
 */
const TEX = 'https://threejs.org/examples/textures/planets/'

/** Earth's real axial tilt is 23.44°. We also tip slightly forward so the
 * camera reads the tilt at a glance rather than seeing the equator head-on. */
export const TILT = {
  tiltZ: THREE.MathUtils.degToRad(23.44),
  tipX: THREE.MathUtils.degToRad(-12),
}

export function Globe({ children }: { children?: ReactNode }) {
  const cloudsRef = useRef<THREE.Mesh>(null)

  const [colorMap, normalMap, specMap, cloudMap] = useLoader(THREE.TextureLoader, [
    `${TEX}earth_atmos_2048.jpg`,
    `${TEX}earth_normal_2048.jpg`,
    `${TEX}earth_specular_2048.jpg`,
    `${TEX}earth_clouds_1024.png`,
  ])

  useMemo(() => {
    colorMap.colorSpace = THREE.SRGBColorSpace
    cloudMap.colorSpace = THREE.SRGBColorSpace
  }, [colorMap, cloudMap])

  // Tilt angles are exported so FocusController can compute marker positions
  // in the same world frame.
  const { tiltZ, tipX } = TILT

  // Earth doesn't auto-spin — the user drives rotation via OrbitControls.
  // Clouds drift very slowly to keep the planet feeling alive.
  useFrame((_, dt) => {
    if (cloudsRef.current) cloudsRef.current.rotation.y += dt * 0.012
  })

  return (
    <group rotation={[tipX, 0, tiltZ]}>
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[1, 96, 96]} />
        <meshStandardMaterial
          map={colorMap}
          normalMap={normalMap}
          normalScale={new THREE.Vector2(0.6, 0.6)}
          roughnessMap={specMap}
          roughness={0.85}
          metalness={0.0}
          emissiveMap={colorMap}
          emissive={new THREE.Color('#ffffff')}
          emissiveIntensity={0.25}
        />
      </mesh>

      <mesh ref={cloudsRef}>
        <sphereGeometry args={[1.012, 80, 80]} />
        <meshPhongMaterial
          map={cloudMap}
          transparent
          opacity={0.7}
          depthWrite={false}
        />
      </mesh>

      <Atmosphere />
      {children}
    </group>
  )
}

/** Additive fresnel rim — sells the "blue marble" silhouette glow. */
function Atmosphere() {
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uColor: { value: new THREE.Color('#6cb7ff') },
        uPower: { value: 3.0 },
        uIntensity: { value: 0.9 },
      },
      vertexShader: /* glsl */`
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vView  = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */`
        uniform vec3 uColor;
        uniform float uPower;
        uniform float uIntensity;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          float rim = pow(1.0 - abs(dot(vNormal, vView)), uPower);
          gl_FragColor = vec4(uColor * rim * uIntensity, rim);
        }
      `,
    })
  }, [])

  return (
    <mesh material={material}>
      <sphereGeometry args={[1.09, 64, 64]} />
    </mesh>
  )
}
