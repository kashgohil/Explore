import * as THREE from 'three'
import type { GeoCoord } from '@/engine/types'
import { latLonToVec3 } from './coords'

export interface CameraPose {
  camPos: THREE.Vector3
  lookTarget: THREE.Vector3
}

export interface Tilt {
  tiltZ: number
  tipX: number
}

/** Lateral pan that shifts the globe off-centre, leaving the bottom-right
 *  area free for the details panel. Applied identically to camera and
 *  target so it never affects look direction. */
const PAN = 0.5

export const FOCUSED_DIST = 5.0
/** Dive endpoint distance — small enough that the surface fills the frame
 *  but large enough to avoid heavy perspective swing. The fade overlay
 *  takes over visually well before this point matters in detail. */
export const DOVED_IN_DIST = 1.55
export const DEFAULT_CAM = new THREE.Vector3(0, 0.4, 6.2)
export const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0)

function tiltMatrix({ tipX, tiltZ }: Tilt): THREE.Matrix4 {
  return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tipX, 0, tiltZ))
}

/**
 * Build a camera pose at a given radial distance for a given marker.
 *
 * The camera sits at `markerNormal * dist + right * PAN`, looking at
 * `markerWorld + right * PAN`. Critically: there is no vertical offset on
 * either camera or target, so `(target − camera) === markerNormal*(1−dist)`
 * — a single fixed direction that doesn't change with `dist`. That means
 * dist transitions are pure dollies with zero tilt.
 *
 * (Earlier versions had a `Y_LIFT` offset on the camera only — that gave
 * a slight overhead angle in the focused view but caused the camera to
 * pitch downward as it approached the surface. The pitch was concentrated
 * at the end of the dive, reading as a pan right before the cover hit
 * full opacity. Removing the lift fixes it.)
 */
export function computePose(focus: GeoCoord, tilt: Tilt, dist: number): CameraPose {
  const local = latLonToVec3(focus.lat, focus.lon, 1)
  const markerWorld = local.clone().applyMatrix4(tiltMatrix(tilt))
  const markerNormal = markerWorld.clone().normalize()

  const right = new THREE.Vector3(1, 0, 0)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(markerNormal.x, markerNormal.z))

  const panOffset = right.clone().multiplyScalar(PAN)
  const camPos = markerNormal.clone().multiplyScalar(dist).add(panOffset)
  const lookTarget = markerWorld.clone().add(panOffset)

  return { camPos, lookTarget }
}

export const focusedPose = (f: GeoCoord, tilt: Tilt): CameraPose =>
  computePose(f, tilt, FOCUSED_DIST)

export const dovedInPose = (f: GeoCoord, tilt: Tilt): CameraPose =>
  computePose(f, tilt, DOVED_IN_DIST)
