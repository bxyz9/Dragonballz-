import React, { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useGameStore from '../hooks/useGameStore'
import { PLANETS } from '../constants'

export default function Planet() {
  const meshRef = useRef()
  const s = useGameStore()
  const planet = PLANETS[s.currentPlanet] || PLANETS[0]

  return (
    <group>
      {/* Main planet sphere */}
      <mesh ref={meshRef} receiveShadow>
        <sphereGeometry args={[planet.radius, 64, 64]} />
        <meshStandardMaterial
          color={planet.color}
          roughness={0.8}
          metalness={0.1}
          emissive={planet.emissive}
          emissiveIntensity={0.1}
        />
      </mesh>

      {/* Atmosphere glow */}
      <mesh>
        <sphereGeometry args={[planet.radius + 0.5, 32, 32]} />
        <meshBasicMaterial
          color={planet.groundColor}
          transparent
          opacity={0.05}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Scorch marks */}
      <ScorchMarks planetRadius={planet.radius} />
    </group>
  )
}

function ScorchMarks({ planetRadius }) {
  const scorchMarks = useGameStore((s) => s.scorchMarks)

  return (
    <>
      {scorchMarks.map((mark) => {
        const pos = new THREE.Vector3(...mark.position)
        const normal = pos.clone().normalize()
        // Place slightly above surface
        const surfacePos = normal.clone().multiplyScalar(planetRadius + 0.05)
        const q = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 0, 1),
          normal
        )

        return (
          <mesh
            key={mark.id}
            position={surfacePos}
            quaternion={q}
          >
            <circleGeometry args={[1.5, 16]} />
            <meshBasicMaterial
              color="#111111"
              transparent
              opacity={Math.min(0.7, mark.time * 0.1)}
              depthWrite={false}
            />
          </mesh>
        )
      })}
    </>
  )
}
