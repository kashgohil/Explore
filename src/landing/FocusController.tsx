import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { GeoCoord } from '@/engine/types'
import {
  DEFAULT_CAM, DEFAULT_TARGET,
  focusedPose, dovedInPose,
  type Tilt,
} from './pose'

interface Props {
  /** Geographic point to focus on; null = return to default landing view */
  focus: GeoCoord | null
  /** Outbound dive: zoom toward the surface, used before route → /explore/:id */
  diving?: boolean
  /** Reverse dive: starts at the dove-in pose and eases out to the focused
   *  view, used when arriving on /place/:id from the biome. */
  undiving?: boolean
  tiltZ: number
  tipX: number
}

const DURATION = 1.4
const DIVE_DURATION = 1.4

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)

/**
 * Drives the camera + OrbitControls target via a timed ease.
 *
 *   focus null                  → ease in/out to overview
 *   focus pt, diving=false      → ease in/out to focused-overview
 *   focus pt, diving=true       → ease IN to dove-in pose (forward dive)
 *   focus pt, undiving=true     → ease OUT from dove-in to focused (reverse)
 */
export function FocusController({ focus, diving = false, undiving = false, tiltZ, tipX }: Props) {
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls) as unknown as {
    target: THREE.Vector3
    update: () => void
    enabled: boolean
  } | null

  const tilt: Tilt = useMemo(() => ({ tiltZ, tipX }), [tiltZ, tipX])

  // Compute the *destination* pose based on flags
  const desired = useMemo(() => {
    if (!focus) return null
    if (diving) return dovedInPose(focus, tilt)
    return focusedPose(focus, tilt)
  }, [focus, diving, tilt])

  // Snapshot of where we were when the transition started.
  const anim = useRef<{
    startedAt: number
    fromCam: THREE.Vector3
    fromTarget: THREE.Vector3
    toCam: THREE.Vector3
    toTarget: THREE.Vector3
    easing: (t: number) => number
    duration: number
  } | null>(null)

  useEffect(() => {
    const toCam = desired ? desired.camPos.clone() : DEFAULT_CAM.clone()
    const toTarget = desired ? desired.lookTarget.clone() : DEFAULT_TARGET.clone()
    // Both diving and undiving use easeOutCubic so the camera settles
    // gently into its destination pose. Using easeInCubic for the dive
    // means the camera is moving fastest at the very end — that high-
    // velocity finish reads as a sudden pan as the surface fills the
    // frame. Decelerating instead makes both directions feel like the
    // same calm glide, just opposite ends.
    const easing = diving || undiving ? easeOutCubic : easeInOutCubic
    const duration = diving || undiving ? DIVE_DURATION : DURATION
    anim.current = {
      startedAt: performance.now() / 1000,
      fromCam: camera.position.clone(),
      fromTarget: controls ? controls.target.clone() : new THREE.Vector3(),
      toCam,
      toTarget,
      easing,
      duration,
    }
  }, [desired, diving, undiving, camera, controls])

  // OrbitControls: enabled only when not focused and not animating in/out.
  useEffect(() => {
    if (controls) controls.enabled = !focus
  }, [controls, focus])

  useFrame(() => {
    const a = anim.current
    if (!a) return
    const elapsed = performance.now() / 1000 - a.startedAt
    const t = Math.min(elapsed / a.duration, 1)
    const e = a.easing(t)

    camera.position.lerpVectors(a.fromCam, a.toCam, e)
    if (controls) {
      controls.target.lerpVectors(a.fromTarget, a.toTarget, e)
      controls.update()
    } else {
      const tmp = new THREE.Vector3().lerpVectors(a.fromTarget, a.toTarget, e)
      camera.lookAt(tmp)
    }

    if (t >= 1) anim.current = null
  })

  return null
}
