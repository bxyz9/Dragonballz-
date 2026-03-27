import React, { useRef, useCallback, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import Player from './components/Player'
import Boss from './components/Boss'
import Planet from './components/Planet'
import { Projectiles, Explosions, ChargingEffect } from './components/Effects'
import useGameStore from './hooks/useGameStore'
import { PLANETS, BOSSES, TRANSFORMATIONS } from './constants'

export default function Game({ moveInput }) {
  const cameraRef = useRef()
  const { camera } = useThree()
  const meleeCooldown = useRef(0)

  useEffect(() => {
    cameraRef.current = camera
  }, [camera])

  // Game tick
  useFrame((state, dt) => {
    const s = useGameStore.getState()
    if (s.gamePhase !== 'playing' && s.gamePhase !== 'bossDefeated') return

    s.tick(dt)

    // Camera follow
    const playerPos = new THREE.Vector3(...s.playerPosition)
    if (playerPos.lengthSq() < 0.01) return

    const up = playerPos.clone().normalize()
    const planet = PLANETS[s.currentPlanet]

    // Check if any big attacks are active for camera pullback
    const bigAttack = s.projectiles.some(p => p.type === 'supernova' || (p.size && p.size > 1))
    const camDist = bigAttack ? 14 : 9
    const camHeight = bigAttack ? 6 : 4

    // 3rd person camera behind player
    const playerMesh = window.__playerMeshRef?.current
    if (playerMesh) {
      const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(playerMesh.quaternion)
      const camTarget = playerPos.clone()
        .add(up.clone().multiplyScalar(camHeight))
        .add(forward.clone().multiplyScalar(camDist))

      camera.position.lerp(camTarget, 4 * dt)
      const lookTarget = playerPos.clone().add(up.clone().multiplyScalar(1))
      camera.lookAt(lookTarget)
      camera.up.copy(up)
    }

    // Melee cooldown
    meleeCooldown.current = Math.max(0, meleeCooldown.current - dt)

    // Boss melee proximity damage to player
    const bossRef = window.__bossMeshRef?.current
    if (bossRef && s.bossActive) {
      const dist = playerPos.distanceTo(bossRef.position)
      if (dist < 3 && meleeCooldown.current <= 0) {
        // Boss hits player in melee range occasionally
      }
    }
  })

  // Player attack handler
  const handleAttack = useCallback(() => {
    const s = useGameStore.getState()
    if (s.gamePhase !== 'playing' || s.isCharging) return

    const playerMesh = window.__playerMeshRef?.current
    if (!playerMesh) return

    const pos = playerMesh.position.clone()
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(playerMesh.quaternion)
    const trans = TRANSFORMATIONS[s.playerTransformation]

    // Basic energy blast
    const spawnPos = pos.clone().add(forward.clone().multiplyScalar(1.5))
    const speed = 25

    useGameStore.getState().addProjectile({
      position: [spawnPos.x, spawnPos.y, spawnPos.z],
      velocity: [forward.x * speed, forward.y * speed, forward.z * speed],
      damage: s.playerDamage * trans.damageMult,
      color: trans.level >= 2 ? '#00BBFF' : '#FFAA00',
      owner: 'player',
      type: 'blast',
      size: 0.3,
      life: 2.5,
    })
  }, [])

  // Special attack handler
  const handleSpecial = useCallback(() => {
    const s = useGameStore.getState()
    if (s.gamePhase !== 'playing' || s.isCharging) return
    if (s.activeSkillIndex < 0 || !s.playerSkills[s.activeSkillIndex]) {
      // Default special - bigger blast, costs ki
      if (!useGameStore.getState().useKi(15)) return
      const playerMesh = window.__playerMeshRef?.current
      if (!playerMesh) return
      const pos = playerMesh.position.clone()
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(playerMesh.quaternion)
      const spawnPos = pos.clone().add(forward.clone().multiplyScalar(2))
      useGameStore.getState().addProjectile({
        position: [spawnPos.x, spawnPos.y, spawnPos.z],
        velocity: [forward.x * 20, forward.y * 20, forward.z * 20],
        damage: 25,
        color: '#FF8800',
        owner: 'player',
        type: 'blast',
        size: 0.6,
        life: 3,
      })
      return
    }

    const skill = s.playerSkills[s.activeSkillIndex]
    if (!useGameStore.getState().useKi(skill.kiCost)) return

    const playerMesh = window.__playerMeshRef?.current
    if (!playerMesh) return
    const pos = playerMesh.position.clone()
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(playerMesh.quaternion)

    if (skill.type === 'shockwave') {
      // Meteor Smash - close range AoE
      const spawnPos = pos.clone().add(forward.clone().multiplyScalar(3))
      useGameStore.getState().addExplosion(
        [spawnPos.x, spawnPos.y, spawnPos.z],
        skill.color,
        6
      )
      // Check if boss is in range
      const bossRef = window.__bossMeshRef?.current
      if (bossRef) {
        const dist = spawnPos.distanceTo(bossRef.position)
        if (dist < skill.range) {
          useGameStore.getState().damageBoss(skill.damage)
        }
      }
      useGameStore.getState().addScorchMark([spawnPos.x, spawnPos.y, spawnPos.z])
    } else if (skill.type === 'homing') {
      // Homing Ice Barrage - 5 homing projectiles
      for (let i = 0; i < skill.projectileCount; i++) {
        const angle = (i - 2) * 0.3
        const dir = forward.clone()
          .applyAxisAngle(pos.clone().normalize(), angle)
        const spawnPos = pos.clone().add(dir.clone().multiplyScalar(2))
        setTimeout(() => {
          useGameStore.getState().addProjectile({
            position: [spawnPos.x, spawnPos.y, spawnPos.z],
            velocity: [dir.x * 15, dir.y * 15, dir.z * 15],
            damage: skill.damage,
            color: skill.color,
            owner: 'player',
            type: 'homing',
            size: 0.25,
            life: 4,
          })
        }, i * 100)
      }
    } else if (skill.type === 'supernova') {
      // Supernova - massive slow ball
      const spawnPos = pos.clone().add(forward.clone().multiplyScalar(3))
      useGameStore.getState().addProjectile({
        position: [spawnPos.x, spawnPos.y, spawnPos.z],
        velocity: [forward.x * 6, forward.y * 6, forward.z * 6],
        damage: skill.damage,
        color: skill.color,
        owner: 'player',
        type: 'supernova',
        size: 2.5,
        life: 5,
      })
    }
  }, [])

  const handleCharge = useCallback(() => {
    useGameStore.getState().setIsCharging(true)
  }, [])

  const handleChargeEnd = useCallback(() => {
    useGameStore.getState().setIsCharging(false)
  }, [])

  const handleFly = useCallback(() => {
    useGameStore.getState().setIsFlying()
  }, [])

  const handleDash = useCallback(() => {
    const s = useGameStore.getState()
    if (s.gamePhase !== 'playing') return
    const playerMesh = window.__playerMeshRef?.current
    if (!playerMesh) return

    // Trigger afterimage
    if (window.__playerTriggerAfterimage) {
      window.__playerTriggerAfterimage()
    }

    // Teleport forward
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(playerMesh.quaternion)
    playerMesh.position.addScaledVector(forward, -6) // Dash forward
  }, [])

  // Expose boss ref
  useEffect(() => {
    // We need to expose boss mesh ref for hit detection
    // This is done inside Boss component
  }, [])

  const s = useGameStore()
  const planet = PLANETS[s.currentPlanet] || PLANETS[0]

  // Store handlers on window for Controls to access
  useEffect(() => {
    window.__gameHandlers = {
      attack: handleAttack,
      special: handleSpecial,
      charge: handleCharge,
      chargeEnd: handleChargeEnd,
      fly: handleFly,
      dash: handleDash,
    }
  }, [handleAttack, handleSpecial, handleCharge, handleChargeEnd, handleFly, handleDash])

  return (
    <>
      {/* Lighting */}
      <ambientLight color={planet.ambientColor} intensity={0.6} />
      <directionalLight
        position={[50, 80, 30]}
        intensity={1.2}
        color="#FFEEDD"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[0, 50, 0]} intensity={0.5} color="#FFFFFF" />

      {/* Stars background */}
      <Stars />

      {/* Planet */}
      <Planet />

      {/* Player */}
      <Player moveInput={moveInput} cameraRef={cameraRef} />

      {/* Boss */}
      <BossWrapper />

      {/* Effects */}
      <Projectiles />
      <Explosions />
      <ChargingEffect />
    </>
  )
}

function BossWrapper() {
  const bossRef = useRef()

  useEffect(() => {
    // We'll set window.__bossMeshRef inside Boss component
  }, [])

  return <Boss />
}

function Stars() {
  const ref = useRef()
  const geo = React.useMemo(() => {
    const g = new THREE.BufferGeometry()
    const arr = new Float32Array(1500)
    for (let i = 0; i < 1500; i++) {
      arr[i] = (Math.random() - 0.5) * 500
    }
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3))
    return g
  }, [])

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial color="#FFFFFF" size={0.5} sizeAttenuation />
    </points>
  )
}
