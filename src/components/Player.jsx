import React, { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useGameStore from '../hooks/useGameStore'
import { PLANETS, TRANSFORMATIONS } from '../constants'

const _v = new THREE.Vector3()
const _q = new THREE.Quaternion()
const _up = new THREE.Vector3()
const _forward = new THREE.Vector3()
const _right = new THREE.Vector3()

export default function Player({ moveInput, cameraRef }) {
  const meshRef = useRef()
  const auraRef = useRef()
  const afterimageRef = useRef()
  const afterimageTimer = useRef(0)

  const store = useGameStore

  useFrame((state, dt) => {
    if (!meshRef.current) return
    const s = store.getState()
    if (s.gamePhase !== 'playing') return

    const planet = PLANETS[s.currentPlanet]
    const planetRadius = planet.radius
    const playerHeight = planetRadius + 1.5
    const flyHeight = planetRadius + 8

    const mesh = meshRef.current
    const pos = mesh.position

    // Surface normal (up direction from planet center)
    _up.copy(pos).normalize()
    if (_up.lengthSq() < 0.01) _up.set(0, 1, 0)

    // Get camera-relative directions
    if (cameraRef.current) {
      const cam = cameraRef.current
      _forward.set(0, 0, -1).applyQuaternion(cam.quaternion)
      _forward.sub(_up.clone().multiplyScalar(_forward.dot(_up))).normalize()
      _right.crossVectors(_forward, _up).normalize()
    } else {
      _forward.set(0, 0, -1)
      _right.set(1, 0, 0)
    }

    // Movement
    const mx = moveInput.current?.x || 0
    const my = moveInput.current?.y || 0
    const trans = TRANSFORMATIONS[s.playerTransformation]

    if (!s.isCharging && (Math.abs(mx) > 0.1 || Math.abs(my) > 0.1)) {
      const speed = s.playerSpeed * trans.speedMult * dt
      // Joystick: x = left/right, y = up/down (inverted for forward)
      _v.set(0, 0, 0)
        .addScaledVector(_right, mx * speed)
        .addScaledVector(_forward, -my * speed)

      pos.add(_v)

      // Face movement direction
      if (_v.lengthSq() > 0.0001) {
        const targetQ = new THREE.Quaternion()
        const lookMat = new THREE.Matrix4().lookAt(
          pos,
          pos.clone().add(_v),
          _up
        )
        targetQ.setFromRotationMatrix(lookMat)
        mesh.quaternion.slerp(targetQ, 8 * dt)
      }
    }

    // Keep on planet surface (or flying)
    const targetR = s.isFlying ? flyHeight : playerHeight
    const currentR = pos.length()
    if (currentR > 0.01) {
      pos.normalize().multiplyScalar(THREE.MathUtils.lerp(currentR, targetR, 6 * dt))
    } else {
      pos.set(0, targetR, 0)
    }

    // Orient to planet surface
    const surfaceUp = pos.clone().normalize()
    const currentUp = new THREE.Vector3(0, 1, 0).applyQuaternion(mesh.quaternion)
    const correctionQ = new THREE.Quaternion().setFromUnitVectors(currentUp, surfaceUp)
    mesh.quaternion.premultiply(correctionQ)

    // Update store position
    s.setPlayerPosition([pos.x, pos.y, pos.z])

    // Charge ki
    s.chargeKi(dt)

    // Aura effect
    if (auraRef.current) {
      const auraScale = s.isCharging ? 2.5 + Math.sin(state.clock.elapsedTime * 10) * 0.5 : 1.2
      auraRef.current.scale.setScalar(auraScale)
      auraRef.current.material.opacity = s.isCharging ? 0.4 : (trans.level > 0 ? 0.15 : 0)
      auraRef.current.material.color.set(trans.auraColor)
    }

    // Hit flash
    if (meshRef.current.children[0]) {
      const bodyMat = meshRef.current.children[0].material
      if (s.playerHitFlash > 0) {
        bodyMat.emissive.set('#FF0000')
        bodyMat.emissiveIntensity = s.playerHitFlash * 5
      } else {
        bodyMat.emissive.set(trans.level > 0 ? trans.auraColor : '#000000')
        bodyMat.emissiveIntensity = trans.level > 0 ? 0.3 : 0
      }
    }

    // Afterimage decay
    if (afterimageRef.current) {
      afterimageTimer.current = Math.max(0, afterimageTimer.current - dt)
      afterimageRef.current.visible = afterimageTimer.current > 0
      if (afterimageRef.current.visible) {
        afterimageRef.current.material.opacity = afterimageTimer.current * 2
      }
    }
  })

  // Dash trigger - set afterimage
  const triggerAfterimage = () => {
    if (afterimageRef.current && meshRef.current) {
      afterimageRef.current.position.copy(meshRef.current.position)
      afterimageRef.current.quaternion.copy(meshRef.current.quaternion)
      afterimageTimer.current = 0.4
    }
  }

  // Expose triggerAfterimage via ref trick
  React.useEffect(() => {
    window.__playerTriggerAfterimage = triggerAfterimage
    window.__playerMeshRef = meshRef
  })

  return (
    <>
      {/* Player capsule */}
      <group ref={meshRef} position={[0, 31.5, 0]}>
        {/* Body */}
        <mesh castShadow>
          <capsuleGeometry args={[0.4, 1, 8, 16]} />
          <meshStandardMaterial color="#3366FF" metalness={0.3} roughness={0.4} />
        </mesh>
        {/* Head accent */}
        <mesh position={[0, 0.9, 0]}>
          <sphereGeometry args={[0.25, 8, 8]} />
          <meshStandardMaterial color="#FFDD44" metalness={0.5} roughness={0.3} />
        </mesh>
        {/* Aura sphere */}
        <mesh ref={auraRef}>
          <sphereGeometry args={[1.5, 16, 16]} />
          <meshBasicMaterial color="#FFD700" transparent opacity={0} side={THREE.BackSide} />
        </mesh>
      </group>

      {/* Afterimage ghost */}
      <mesh ref={afterimageRef} visible={false}>
        <capsuleGeometry args={[0.4, 1, 8, 16]} />
        <meshBasicMaterial color="#66AAFF" transparent opacity={0.5} />
      </mesh>
    </>
  )
}
