import { useRef, useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CapsuleCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import type { CharacterConfig } from './types'

interface Props {
  config: CharacterConfig
}

const KEY_MAP: Record<string, string> = {
  KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'run', ShiftRight: 'run',
  Space: 'jump',
}

/**
 * Kinematic capsule character with mouse-look + WASD.
 * Uses Rapier kinematic position controller for stable ground contact
 * and predictable movement on uneven terrain.
 */
export function CharacterController({ config }: Props) {
  const body = useRef<RapierRigidBody>(null)
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)

  const input = useMemo(() => ({
    forward: false, back: false, left: false, right: false,
    run: false, jump: false,
    yaw: config.yaw, pitch: 0,
    yVel: 0, grounded: true,
  }), [config.yaw])

  // Pointer lock + mouse look
  useEffect(() => {
    const dom = gl.domElement
    const onClick = () => dom.requestPointerLock()
    const onMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== dom) return
      input.yaw -= e.movementX * 0.0022
      input.pitch -= e.movementY * 0.0022
      input.pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, input.pitch))
    }
    const onKey = (down: boolean) => (e: KeyboardEvent) => {
      const k = KEY_MAP[e.code]
      if (k) (input as Record<string, unknown>)[k] = down
    }
    const kd = onKey(true), ku = onKey(false)
    dom.addEventListener('click', onClick)
    document.addEventListener('mousemove', onMove)
    document.addEventListener('keydown', kd)
    document.addEventListener('keyup', ku)
    return () => {
      dom.removeEventListener('click', onClick)
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('keydown', kd)
      document.removeEventListener('keyup', ku)
    }
  }, [gl, input])

  useFrame((_, dt) => {
    if (!body.current) return
    const speed = (input.run ? config.runSpeed : config.walkSpeed)
    const forward = new THREE.Vector3(-Math.sin(input.yaw), 0, -Math.cos(input.yaw))
    const right = new THREE.Vector3(Math.cos(input.yaw), 0, -Math.sin(input.yaw))
    const dir = new THREE.Vector3()
    if (input.forward) dir.add(forward)
    if (input.back) dir.sub(forward)
    if (input.right) dir.add(right)
    if (input.left) dir.sub(right)
    if (dir.lengthSq() > 0) dir.normalize().multiplyScalar(speed)

    // Simple gravity integration; collider keeps us above terrain
    input.yVel -= config.gravity * dt
    if (input.jump && input.grounded) {
      input.yVel = Math.sqrt(2 * config.gravity * config.jumpHeight)
      input.grounded = false
    }

    const t = body.current.translation()
    const next = {
      x: t.x + dir.x * dt,
      y: t.y + input.yVel * dt,
      z: t.z + dir.z * dt,
    }

    // Ground clamp using the biome's terrain function. Capsule args are
    // [halfHeight=0.6, radius=0.4] so the capsule extends 1.0 unit below
    // its centre — the capsule's *bottom* should rest on the terrain, so
    // its centre rides at groundY + 1.0.
    const CAPSULE_HALF_TOTAL = 1.0
    const groundY = config.groundHeight
      ? config.groundHeight(next.x, next.z)
      : 0
    const minY = groundY + CAPSULE_HALF_TOTAL
    if (next.y < minY) {
      next.y = minY
      input.yVel = 0
      input.grounded = true
    }
    body.current.setNextKinematicTranslation(next)

    // Camera follows capsule top
    camera.position.set(next.x, next.y + config.eyeHeight, next.z)
    const look = new THREE.Vector3(
      next.x - Math.sin(input.yaw) * Math.cos(input.pitch),
      next.y + config.eyeHeight + Math.sin(input.pitch),
      next.z - Math.cos(input.yaw) * Math.cos(input.pitch),
    )
    camera.lookAt(look)
  })

  return (
    <RigidBody
      ref={body}
      type="kinematicPosition"
      position={config.spawn}
      colliders={false}
      enabledRotations={[false, false, false]}
    >
      <CapsuleCollider args={[0.6, 0.4]} />
    </RigidBody>
  )
}
