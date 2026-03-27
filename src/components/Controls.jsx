import React, { useRef, useCallback, useEffect, useState } from 'react'

const JOYSTICK_SIZE = 120
const JOYSTICK_KNOB = 50
const BUTTON_SIZE = 60

export default function Controls({ onMove, onAttack, onSpecial, onCharge, onChargeEnd, onFly, onDash }) {
  const joystickRef = useRef(null)
  const joystickTouchId = useRef(null)
  const joystickCenter = useRef({ x: 0, y: 0 })
  const moveVector = useRef({ x: 0, y: 0 })
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 })
  const [joystickActive, setJoystickActive] = useState(false)
  const lastTapTime = useRef(0)
  const animFrame = useRef(null)

  // Continuously emit move vector
  useEffect(() => {
    const loop = () => {
      onMove(moveVector.current.x, moveVector.current.y)
      animFrame.current = requestAnimationFrame(loop)
    }
    animFrame.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(animFrame.current)
  }, [onMove])

  const handleJoystickStart = useCallback((e) => {
    const touch = e.changedTouches[0]
    joystickTouchId.current = touch.identifier
    const rect = joystickRef.current.getBoundingClientRect()
    joystickCenter.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    }
    setJoystickActive(true)

    // Double-tap detection for dash
    const now = Date.now()
    if (now - lastTapTime.current < 300) {
      onDash()
    }
    lastTapTime.current = now
  }, [onDash])

  const handleJoystickMove = useCallback((e) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i]
      if (touch.identifier === joystickTouchId.current) {
        const dx = touch.clientX - joystickCenter.current.x
        const dy = touch.clientY - joystickCenter.current.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        const maxDist = JOYSTICK_SIZE / 2
        const clampedDist = Math.min(dist, maxDist)
        const angle = Math.atan2(dy, dx)

        const nx = (clampedDist / maxDist) * Math.cos(angle)
        const ny = (clampedDist / maxDist) * Math.sin(angle)

        moveVector.current = { x: nx, y: ny }
        setKnobPos({
          x: clampedDist * Math.cos(angle),
          y: clampedDist * Math.sin(angle),
        })
      }
    }
  }, [])

  const handleJoystickEnd = useCallback((e) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joystickTouchId.current) {
        joystickTouchId.current = null
        moveVector.current = { x: 0, y: 0 }
        setKnobPos({ x: 0, y: 0 })
        setJoystickActive(false)
      }
    }
  }, [])

  const btnStyle = (color, bottom, right) => ({
    position: 'absolute',
    bottom,
    right,
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: '50%',
    background: `radial-gradient(circle at 40% 40%, ${color}88, ${color}44)`,
    border: `2px solid ${color}AA`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
    textShadow: '0 0 4px #000',
    userSelect: 'none',
    touchAction: 'none',
    WebkitTapHighlightColor: 'transparent',
    textAlign: 'center',
    lineHeight: '1.1',
  })

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      pointerEvents: 'none',
      zIndex: 100,
    }}>
      {/* Joystick */}
      <div
        ref={joystickRef}
        onTouchStart={handleJoystickStart}
        onTouchMove={handleJoystickMove}
        onTouchEnd={handleJoystickEnd}
        onTouchCancel={handleJoystickEnd}
        style={{
          position: 'absolute',
          bottom: 40,
          left: 30,
          width: JOYSTICK_SIZE,
          height: JOYSTICK_SIZE,
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.1)',
          border: '2px solid rgba(255,255,255,0.25)',
          pointerEvents: 'auto',
          touchAction: 'none',
        }}
      >
        <div style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: JOYSTICK_KNOB,
          height: JOYSTICK_KNOB,
          borderRadius: '50%',
          background: joystickActive
            ? 'radial-gradient(circle at 40% 40%, rgba(255,220,100,0.8), rgba(255,180,50,0.4))'
            : 'radial-gradient(circle at 40% 40%, rgba(255,255,255,0.5), rgba(255,255,255,0.15))',
          transform: `translate(calc(-50% + ${knobPos.x}px), calc(-50% + ${knobPos.y}px))`,
          transition: joystickActive ? 'none' : 'transform 0.15s ease-out',
          boxShadow: joystickActive ? '0 0 15px rgba(255,200,50,0.5)' : 'none',
        }} />
      </div>

      {/* Action Buttons */}
      <div
        onTouchStart={(e) => { e.stopPropagation(); onAttack() }}
        style={{ ...btnStyle('#FF4444', 50, 30), pointerEvents: 'auto' }}
      >ATK</div>

      <div
        onTouchStart={(e) => { e.stopPropagation(); onSpecial() }}
        style={{ ...btnStyle('#8844FF', 120, 80), pointerEvents: 'auto' }}
      >SPEC</div>

      <div
        onTouchStart={(e) => { e.stopPropagation(); onCharge() }}
        onTouchEnd={(e) => { e.stopPropagation(); onChargeEnd() }}
        onTouchCancel={(e) => { e.stopPropagation(); onChargeEnd() }}
        style={{ ...btnStyle('#44DD44', 50, 110), pointerEvents: 'auto' }}
      >KI</div>

      <div
        onTouchStart={(e) => { e.stopPropagation(); onFly() }}
        style={{ ...btnStyle('#44AAFF', 120, 10), pointerEvents: 'auto' }}
      >FLY</div>

      {/* Dash button - small, above joystick */}
      <div
        onTouchStart={(e) => { e.stopPropagation(); onDash() }}
        style={{
          ...btnStyle('#FFAA00', 170, undefined),
          left: 55,
          right: 'auto',
          width: 48,
          height: 48,
          fontSize: 10,
          pointerEvents: 'auto',
        }}
      >DASH</div>
    </div>
  )
}
