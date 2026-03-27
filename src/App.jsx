import React, { useRef, useCallback, Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import Game from './Game'
import Controls from './components/Controls'
import HUD from './components/HUD'
import useGameStore from './hooks/useGameStore'

export default function App() {
  const moveInput = useRef({ x: 0, y: 0 })

  const onMove = useCallback((x, y) => {
    moveInput.current = { x, y }
  }, [])

  const onAttack = useCallback(() => {
    window.__gameHandlers?.attack()
  }, [])

  const onSpecial = useCallback(() => {
    window.__gameHandlers?.special()
  }, [])

  const onCharge = useCallback(() => {
    window.__gameHandlers?.charge()
  }, [])

  const onChargeEnd = useCallback(() => {
    window.__gameHandlers?.chargeEnd()
  }, [])

  const onFly = useCallback(() => {
    window.__gameHandlers?.fly()
  }, [])

  const onDash = useCallback(() => {
    window.__gameHandlers?.dash()
  }, [])

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
      <Canvas
        shadows
        camera={{ fov: 60, near: 0.1, far: 500, position: [0, 35, 12] }}
        gl={{ antialias: true, alpha: false }}
        style={{ width: '100%', height: '100%' }}
        onCreated={({ gl }) => {
          gl.setClearColor('#000000')
          gl.toneMapping = 2 // ACESFilmic
          gl.toneMappingExposure = 1.2
        }}
      >
        <Suspense fallback={null}>
          <Game moveInput={moveInput} />
        </Suspense>
      </Canvas>
      <HUD />
      <Controls
        onMove={onMove}
        onAttack={onAttack}
        onSpecial={onSpecial}
        onCharge={onCharge}
        onChargeEnd={onChargeEnd}
        onFly={onFly}
        onDash={onDash}
      />
    </div>
  )
}
