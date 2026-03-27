import React, { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useGameStore from '../hooks/useGameStore'
import { BOSSES, PLANETS } from '../constants'

const _v = new THREE.Vector3()
const _toPlayer = new THREE.Vector3()
const _bossUp = new THREE.Vector3()

export default function Boss() {
  const meshRef = useRef()

  useEffect(() => {
    window.__bossMeshRef = meshRef
  }, [])
  const attackTimer = useRef(0)
  const moveAngle = useRef(0)
  const behaviorTimer = useRef(0)
  const behavior = useRef('chase') // chase, circle, retreat
  const store = useGameStore
  const teleportCooldown = useRef(0)

  useFrame((state, dt) => {
    if (!meshRef.current) return
    const s = store.getState()
    if (s.gamePhase !== 'playing' || !s.bossActive) {
      if (meshRef.current) meshRef.current.visible = false
      return
    }
    meshRef.current.visible = true

    const boss = BOSSES[s.currentPlanet]
    const planet = PLANETS[s.currentPlanet]
    const planetR = planet.radius
    const bossHeight = planetR + 2
    const pos = meshRef.current.position
    const playerPos = new THREE.Vector3(...s.playerPosition)

    // Initialize position if needed
    if (pos.lengthSq() < 1) {
      pos.set(0, 0, bossHeight)
    }

    // Boss AI behaviors
    behaviorTimer.current -= dt
    if (behaviorTimer.current <= 0) {
      const rand = Math.random()
      if (rand < 0.4) behavior.current = 'chase'
      else if (rand < 0.7) behavior.current = 'circle'
      else behavior.current = 'retreat'
      behaviorTimer.current = 2 + Math.random() * 2
    }

    // Direction to player
    _toPlayer.copy(playerPos).sub(pos)
    const distToPlayer = _toPlayer.length()
    _toPlayer.normalize()

    // Surface normal
    _bossUp.copy(pos).normalize()
    if (_bossUp.lengthSq() < 0.01) _bossUp.set(0, 1, 0)

    // Project movement to planet surface tangent
    const tangentDir = _toPlayer.clone().sub(
      _bossUp.clone().multiplyScalar(_toPlayer.dot(_bossUp))
    ).normalize()

    const perpDir = new THREE.Vector3().crossVectors(_bossUp, tangentDir).normalize()

    const speed = boss.speed * dt

    if (behavior.current === 'chase') {
      if (distToPlayer > 4) {
        pos.addScaledVector(tangentDir, speed)
      }
    } else if (behavior.current === 'circle') {
      moveAngle.current += dt * 2
      pos.addScaledVector(perpDir, speed * Math.sin(moveAngle.current))
      if (distToPlayer > 8) {
        pos.addScaledVector(tangentDir, speed * 0.5)
      }
    } else if (behavior.current === 'retreat') {
      pos.addScaledVector(tangentDir, -speed * 0.7)
    }

    // Ignis (boss 2) teleportation
    if (s.currentPlanet === 2) {
      teleportCooldown.current -= dt
      if (teleportCooldown.current <= 0 && distToPlayer < 6) {
        // Teleport behind player
        const behind = playerPos.clone().sub(tangentDir.clone().multiplyScalar(8))
        pos.copy(behind)
        teleportCooldown.current = 3 + Math.random() * 2
        store.getState().addExplosion([pos.x, pos.y, pos.z], '#FF4400', 1)
      }
    }

    // Keep on planet surface
    pos.normalize().multiplyScalar(bossHeight)

    // Face player
    if (distToPlayer > 0.5) {
      const lookMat = new THREE.Matrix4().lookAt(pos, playerPos, _bossUp)
      const targetQ = new THREE.Quaternion().setFromRotationMatrix(lookMat)
      meshRef.current.quaternion.slerp(targetQ, 5 * dt)
    }

    // Attack
    attackTimer.current -= dt
    if (attackTimer.current <= 0 && distToPlayer < 15) {
      attackTimer.current = boss.attackCooldown

      // Boss fires at player
      const dir = playerPos.clone().sub(pos).normalize()
      store.getState().addProjectile({
        position: [pos.x, pos.y, pos.z],
        velocity: [dir.x * 15, dir.y * 15, dir.z * 15],
        damage: boss.damage,
        color: boss.emissive,
        owner: 'boss',
        type: 'blast',
        size: 0.4,
        life: 3,
      })
    }

    // Melee hit check
    if (distToPlayer < 3) {
      // Boss melee - handled by proximity in Game
    }

    // Hit flash
    if (meshRef.current.children[0]) {
      const mat = meshRef.current.children[0].material
      if (s.bossHitFlash > 0) {
        mat.emissive.set('#FFFFFF')
        mat.emissiveIntensity = s.bossHitFlash * 8
      } else {
        mat.emissive.set(boss.emissive)
        mat.emissiveIntensity = 0.5
      }
    }
  })

  const s = useGameStore()
  const boss = BOSSES[s.currentPlanet] || BOSSES[0]

  return (
    <group ref={meshRef} position={[0, 0, 32]}>
      {boss.shape === 'box' && (
        <mesh castShadow>
          <boxGeometry args={boss.scale} />
          <meshStandardMaterial
            color={boss.color}
            emissive={boss.emissive}
            emissiveIntensity={0.5}
            metalness={0.4}
            roughness={0.3}
          />
        </mesh>
      )}
      {boss.shape === 'cylinder' && (
        <mesh castShadow>
          <cylinderGeometry args={[boss.scale[0], boss.scale[0] * 0.7, boss.scale[1], 12]} />
          <meshStandardMaterial
            color={boss.color}
            emissive={boss.emissive}
            emissiveIntensity={0.5}
            metalness={0.5}
            roughness={0.2}
          />
        </mesh>
      )}
      {boss.shape === 'star' && (
        <>
          <mesh castShadow rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[2, 2, 2]} />
            <meshStandardMaterial
              color={boss.color}
              emissive={boss.emissive}
              emissiveIntensity={0.5}
              metalness={0.6}
              roughness={0.2}
            />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[2, 2, 2]} />
            <meshStandardMaterial
              color={boss.color}
              emissive={boss.emissive}
              emissiveIntensity={0.5}
              metalness={0.6}
              roughness={0.2}
            />
          </mesh>
          <mesh castShadow rotation={[Math.PI / 4, 0, 0]}>
            <boxGeometry args={[2, 2, 2]} />
            <meshStandardMaterial
              color={boss.color}
              emissive={boss.emissive}
              emissiveIntensity={0.5}
              metalness={0.6}
              roughness={0.2}
            />
          </mesh>
        </>
      )}
      {/* Health indicator glow */}
      <pointLight
        color={boss.color}
        intensity={2}
        distance={10}
      />
    </group>
  )
}
