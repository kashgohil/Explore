import { Canvas } from '@react-three/fiber'
import { OrbitControls, Stars } from '@react-three/drei'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'wouter'
import * as THREE from 'three'
import { Globe, TILT } from './Globe'
import { Marker } from './Marker'
import { Geofence } from './Geofence'
import { FocusController } from './FocusController'
import { DetailsPanel } from './DetailsPanel'
import { dovedInPose } from './pose'
import { BIOMES } from '@/biomes'
import { useApp } from '@/state/store'

interface Props {
  focusedBiomeId?: string
}

export function Landing({ focusedBiomeId }: Props) {
  const [, navigate] = useLocation()
  const allBiomes = Object.values(BIOMES).map((b) => b.config)
  const focused = focusedBiomeId ? BIOMES[focusedBiomeId]?.config ?? null : null

  // Reverse-dive arrival: HUD's Leave button stamps `arrivedFromBiomeId`
  // before navigating. We consume it once, then clear it.
  const arrivedFromBiomeId = useApp((s) => s.arrivedFromBiomeId)
  const setArrivedFromBiomeId = useApp((s) => s.setArrivedFromBiomeId)
  // Snapshot at first render so re-renders during the animation don't
  // reset the flag mid-flight.
  const arrivingFromBiome = useRef(
    !!focused && arrivedFromBiomeId === focused.id,
  ).current

  const [undiving, setUndiving] = useState(arrivingFromBiome)
  useEffect(() => {
    if (arrivingFromBiome) setArrivedFromBiomeId(null)
    // Animation runs for 1.4s; un-arm the flag once it's done so
    // subsequent /place ↔ / navigations use the normal ease.
    const id = setTimeout(() => setUndiving(false), 1400)
    return () => clearTimeout(id)
  }, [arrivingFromBiome, setArrivedFromBiomeId])

  // Initial Canvas camera: at the dove-in pose if we're staging a reverse
  // dive, otherwise the default overview pose.
  const initialCamera = useMemo(() => {
    if (arrivingFromBiome && focused) {
      const pose = dovedInPose(focused.location, TILT)
      return {
        position: [pose.camPos.x, pose.camPos.y, pose.camPos.z] as [number, number, number],
        fov: 30,
      }
    }
    return { position: [0, 0.4, 6.2] as [number, number, number], fov: 30 }
  }, [arrivingFromBiome, focused])

  // Outbound transition state.
  const [departing, setDeparting] = useState(false)
  useEffect(() => { setDeparting(false) }, [focusedBiomeId])

  const handleExplore = () => {
    if (!focused) return
    setDeparting(true)
    setTimeout(() => navigate(`/explore/${focused.id}`), 1400)
  }

  return (
    <div style={styles.root}>
      <Canvas
        dpr={[1, 2]}
        camera={initialCamera}
        gl={{ antialias: true, outputColorSpace: THREE.SRGBColorSpace }}
        style={{ position: 'absolute', inset: 0 }}
      >
        <color attach="background" args={['#02030a']} />
        <ambientLight intensity={0.9} />
        <directionalLight position={[2, 1.5, 5]} intensity={3.5} color="#fff6e8" />
        <directionalLight position={[-3, 1, -2]} intensity={0.9} color="#7aa6d8" />
        <Suspense fallback={null}>
          <Globe>
            {allBiomes.map((b) => (
              <Marker
                key={b.id}
                lat={b.location.lat}
                lon={b.location.lon}
                label={b.name}
                onClick={() => navigate(`/place/${b.id}`)}
              />
            ))}
            {focused && <Geofence polygon={focused.geofence} />}
          </Globe>
          <Stars radius={80} depth={40} count={4000} factor={3} fade speed={0.3} />
        </Suspense>
        <OrbitControls
          makeDefault
          enableZoom
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          rotateSpeed={0.45}
          zoomSpeed={0.6}
          minDistance={1.6}
          maxDistance={14}
          minPolarAngle={0.1}
          maxPolarAngle={Math.PI - 0.1}
        />
        <FocusController
          focus={focused ? focused.location : null}
          diving={departing}
          undiving={undiving}
          tiltZ={TILT.tiltZ}
          tipX={TILT.tipX}
        />
      </Canvas>

      {!focused && (
        <div style={styles.heroOverlay}>
          <div style={styles.kicker}>EXPLORE</div>
          <h1 style={styles.title}>The world, up close.</h1>
          <p style={styles.subtitle}>
            An educational journey through Earth's most distinctive places —
            ocean trenches, alpine peaks, ancient cities, and the rivers that shaped them.
          </p>
          <div style={styles.hint}>
            <span style={styles.dot} />
            Drag to rotate · Scroll to zoom · Click a marker to begin
          </div>
        </div>
      )}

      {focused && (
        <DetailsPanel
          biome={focused}
          onExplore={handleExplore}
          onBack={() => navigate('/')}
        />
      )}

      {/* Outbound dive overlay — fades to atmosphere as we plunge in.
          Same easing curve as the reverse-arrival cover (CSS easeOutCubic)
          so the wash decelerates with the camera and settles gently. */}
      <div
        style={{
          position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 100,
          background: focused?.fog.color ?? '#000',
          opacity: departing ? 1 : 0,
          transition: 'opacity 1.4s cubic-bezier(0.215, 0.61, 0.355, 1)',
        }}
      />

      {/* Reverse-dive overlay — opaque at mount (the biome's fog colour),
          fades out in lockstep with the camera easing back from dove-in
          to focused-overview. ease-out to match easeOutCubic. */}
      <ReverseDiveCover active={undiving} color={focused?.fog.color ?? '#000'} />
    </div>
  )
}

/**
 * Renders an overlay that starts at full opacity and fades out as soon as
 * the component mounts. Mounting opaque (instead of transitioning from a
 * default-0 opacity) is critical — otherwise the very first paint shows
 * the fully-resolved scene and the cover misses its purpose.
 */
function ReverseDiveCover({ active, color }: { active: boolean; color: string }) {
  const [opacity, setOpacity] = useState(active ? 1 : 0)
  useEffect(() => {
    if (!active) return
    // Force a paint at opacity:1 first, then drop to 0 so the transition fires.
    const id = requestAnimationFrame(() => setOpacity(0))
    return () => cancelAnimationFrame(id)
  }, [active])
  if (!active && opacity === 0) return null
  return (
    <div
      style={{
        position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 100,
        background: color,
        opacity,
        // ease-out cubic — matches FocusController.easeOutCubic exactly.
        transition: 'opacity 1.4s cubic-bezier(0.215, 0.61, 0.355, 1)',
      }}
    />
  )
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    position: 'fixed', inset: 0, background: '#02030a',
    color: '#eef3ff', overflow: 'hidden',
  },
  heroOverlay: {
    position: 'absolute',
    top: 48, left: 56,
    maxWidth: 460, pointerEvents: 'none',
    textShadow: '0 1px 18px rgba(0,0,0,0.55)',
  },
  kicker: {
    fontSize: 12, letterSpacing: 6, opacity: 0.55,
    textTransform: 'uppercase', marginBottom: 18,
    fontFamily: 'var(--font-display)',
  },
  title: {
    fontFamily: 'var(--font-display)',
    fontSize: 'clamp(36px, 4vw, 60px)',
    fontWeight: 600, lineHeight: 1.02, margin: 0,
    letterSpacing: -1.2,
  },
  subtitle: {
    fontSize: 16, lineHeight: 1.65, opacity: 0.78, marginTop: 24,
    maxWidth: 460,
  },
  hint: {
    marginTop: 36,
    display: 'flex', alignItems: 'center', gap: 10,
    fontSize: 11, letterSpacing: 2.5, opacity: 0.55,
    textTransform: 'uppercase',
  },
  dot: {
    width: 6, height: 6, borderRadius: 999,
    background: 'var(--accent)', boxShadow: '0 0 8px var(--accent-glow)',
  },
}
