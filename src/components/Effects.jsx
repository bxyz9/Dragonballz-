import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useGameStore from '../hooks/useGameStore'
import { PLANETS } from '../constants'

// Projectile system
export function Projectiles() {
  const groupRef = useRef()
  const store = useGameStore

  useFrame((state, dt) => {
    const s = store.getState()
    if (s.gamePhase !== 'playing') return

    const toRemove = []
    const playerPos = new THREE.Vector3(...s.playerPosition)
    const bossRef = window.__bossMeshRef?.current

    s.projectiles.forEach((proj) => {
      proj.life -= dt

      // Move projectile
      proj.position[0] += proj.velocity[0] * dt
      proj.position[1] += proj.velocity[1] * dt
      proj.position[2] += proj.velocity[2] * dt

      const projPos = new THREE.Vector3(...proj.position)

      // Homing behavior
      if (proj.type === 'homing' && bossRef) {
        const target = proj.owner === 'player'
          ? bossRef.position.clone()
          : playerPos.clone()
        const dir = target.sub(projPos).normalize()
        const homingStrength = 8
        proj.velocity[0] += dir.x * homingStrength * dt
        proj.velocity[1] += dir.y * homingStrength * dt
        proj.velocity[2] += dir.z * homingStrength * dt
        // Clamp speed
        const vel = new THREE.Vector3(...proj.velocity)
        if (vel.length() > 20) {
          vel.normalize().multiplyScalar(20)
          proj.velocity = [vel.x, vel.y, vel.z]
        }
      }

      // Check life
      if (proj.life <= 0) {
        toRemove.push(proj.id)
        return
      }

      // Check planet collision
      const planetR = PLANETS[s.currentPlanet]?.radius || 30
      if (projPos.length() < planetR + 0.5) {
        toRemove.push(proj.id)
        s.addExplosion(proj.position, proj.color, proj.size * 3)
        s.addScorchMark(proj.position)
        return
      }

      // Hit detection
      if (proj.owner === 'player' && bossRef) {
        const dist = projPos.distanceTo(bossRef.position)
        if (dist < 3) {
          toRemove.push(proj.id)
          s.damageBoss(proj.damage)
          s.addExplosion(proj.position, proj.color, proj.size * 4)
          return
        }
      }

      if (proj.owner === 'boss') {
        const dist = projPos.distanceTo(playerPos)
        if (dist < 2) {
          toRemove.push(proj.id)
          s.damagePlayer(proj.damage)
          s.addExplosion(proj.position, '#FF0000', 2)
          return
        }
      }

      // Supernova AoE - damages on proximity
      if (proj.type === 'supernova') {
        if (proj.owner === 'player' && bossRef) {
          const dist = projPos.distanceTo(bossRef.position)
          if (dist < proj.size * 3) {
            s.damageBoss(proj.damage * dt)
          }
        }
      }
    })

    toRemove.forEach((id) => s.removeProjectile(id))
  })

  const projectiles = useGameStore((s) => s.projectiles)

  return (
    <group ref={groupRef}>
      {projectiles.map((proj) => (
        <mesh key={proj.id} position={proj.position}>
          <sphereGeometry args={[proj.size || 0.3, 8, 8]} />
          <meshBasicMaterial color={proj.color} />
          <pointLight color={proj.color} intensity={3} distance={8} />
        </mesh>
      ))}
    </group>
  )
}

// Explosions
export function Explosions() {
  const explosions = useGameStore((s) => s.explosions)

  return (
    <>
      {explosions.map((exp) => {
        const scale = (1 - exp.time / 0.8) * exp.size
        return (
          <mesh key={exp.id} position={exp.position}>
            <sphereGeometry args={[1, 12, 12]} />
            <meshBasicMaterial
              color={exp.color}
              transparent
              opacity={exp.time}
            />
            <pointLight
              color={exp.color}
              intensity={exp.time * 10}
              distance={15}
            />
            <mesh scale={[scale, scale, scale]}>
              <sphereGeometry args={[1, 8, 8]} />
              <meshBasicMaterial
                color="#FFFFFF"
                transparent
                opacity={exp.time * 0.5}
              />
            </mesh>
          </mesh>
        )
      })}
    </>
  )
}

// Damage numbers
export function DamageNumbers() {
  const damageNumbers = useGameStore((s) => s.damageNumbers)
  // These will be rendered in the HUD overlay instead
  return null
}

// Charging particles effect
export function ChargingEffect() {
  const groupRef = useRef()
  const particles = useRef([])
  const s = useGameStore()

  useFrame((state, dt) => {
    if (!groupRef.current) return
    const store = useGameStore.getState()
    groupRef.current.position.set(...store.playerPosition)

    if (store.isCharging) {
      // Add particles
      if (particles.current.length < 30) {
        const angle = Math.random() * Math.PI * 2
        const dist = 3 + Math.random() * 2
        particles.current.push({
          offset: new THREE.Vector3(
            Math.cos(angle) * dist,
            (Math.random() - 0.5) * 4,
            Math.sin(angle) * dist
          ),
          speed: 2 + Math.random() * 3,
          life: 1,
        })
      }
    }

    // Update particles
    particles.current = particles.current.filter((p) => {
      p.offset.multiplyScalar(1 - p.speed * dt * 0.3)
      p.life -= dt
      return p.life > 0
    })
  })

  return (
    <group ref={groupRef}>
      {s.isCharging && particles.current.map((p, i) => (
        <mesh key={i} position={p.offset}>
          <sphereGeometry args={[0.1, 4, 4]} />
          <meshBasicMaterial color="#FFD700" transparent opacity={p.life} />
        </mesh>
      ))}
    </group>
  )
}
