import React from 'react'
import useGameStore from '../hooks/useGameStore'
import { BOSSES, TRANSFORMATIONS } from '../constants'

const barContainerStyle = {
  width: '100%',
  height: 10,
  background: 'rgba(0,0,0,0.6)',
  borderRadius: 5,
  overflow: 'hidden',
  border: '1px solid rgba(255,255,255,0.2)',
}

function Bar({ value, max, color, label, width = '100%' }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div style={{ width, marginBottom: 3 }}>
      {label && (
        <div style={{ fontSize: 9, color: '#ccc', marginBottom: 1, textShadow: '0 0 3px #000' }}>
          {label}: {Math.floor(value)}/{max}
        </div>
      )}
      <div style={barContainerStyle}>
        <div style={{
          width: `${pct}%`,
          height: '100%',
          background: `linear-gradient(90deg, ${color}, ${color}88)`,
          transition: 'width 0.15s ease',
          boxShadow: `0 0 6px ${color}88`,
        }} />
      </div>
    </div>
  )
}

export default function HUD() {
  const s = useGameStore()
  const boss = BOSSES[s.currentPlanet] || BOSSES[0]
  const trans = TRANSFORMATIONS[s.playerTransformation]
  const activeSkill = s.activeSkillIndex >= 0 ? s.playerSkills[s.activeSkillIndex] : null

  if (s.gamePhase === 'title') {
    return (
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        background: 'radial-gradient(ellipse at center, #110022 0%, #000000 70%)',
        zIndex: 200,
        fontFamily: 'system-ui, sans-serif',
      }}>
        <div style={{
          fontSize: 36, fontWeight: 900, color: '#FFD700',
          textShadow: '0 0 20px #FF6600, 0 0 40px #FF4400',
          letterSpacing: 3,
          marginBottom: 10,
        }}>
          DBZ
        </div>
        <div style={{
          fontSize: 18, fontWeight: 700, color: '#FF8800',
          textShadow: '0 0 10px #FF4400',
          letterSpacing: 6,
          marginBottom: 40,
        }}>
          PLANET HOPPER
        </div>
        <div
          onTouchStart={() => useGameStore.getState().startGame()}
          onClick={() => useGameStore.getState().startGame()}
          style={{
            padding: '14px 40px',
            background: 'linear-gradient(180deg, #FF6600, #CC3300)',
            borderRadius: 8,
            color: '#fff',
            fontSize: 18,
            fontWeight: 700,
            cursor: 'pointer',
            border: '2px solid #FF8800',
            boxShadow: '0 0 20px #FF440066',
            textShadow: '0 1px 3px #000',
          }}
        >
          TAP TO START
        </div>
        <div style={{ marginTop: 20, color: '#666', fontSize: 11, textAlign: 'center', padding: '0 20px' }}>
          Joystick: Move | ATK: Attack | SPEC: Special Skill<br/>
          KI: Charge Energy | FLY: Toggle Flight | DASH: Dodge
        </div>
      </div>
    )
  }

  if (s.gamePhase === 'victory') {
    return (
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        background: 'radial-gradient(ellipse at center, #001122 0%, #000000 70%)',
        zIndex: 200,
        fontFamily: 'system-ui, sans-serif',
      }}>
        <div style={{
          fontSize: 32, fontWeight: 900, color: '#FFD700',
          textShadow: '0 0 20px #FFD700, 0 0 40px #FF8800',
          marginBottom: 10,
        }}>
          VICTORY!
        </div>
        <div style={{ color: '#88BBFF', fontSize: 16, marginBottom: 8 }}>
          All Bosses Defeated
        </div>
        <div style={{ color: '#FFD700', fontSize: 20, marginBottom: 30 }}>
          Power Level: {s.playerPowerLevel.toLocaleString()}
        </div>
        <div
          onTouchStart={() => useGameStore.getState().startGame()}
          onClick={() => useGameStore.getState().startGame()}
          style={{
            padding: '12px 30px',
            background: 'linear-gradient(180deg, #4488FF, #2244AA)',
            borderRadius: 8,
            color: '#fff',
            fontSize: 16,
            fontWeight: 700,
            cursor: 'pointer',
            border: '2px solid #6699FF',
          }}
        >
          PLAY AGAIN
        </div>
      </div>
    )
  }

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0,
      zIndex: 150,
      pointerEvents: 'none',
      fontFamily: 'system-ui, sans-serif',
      padding: '8px 12px',
    }}>
      {/* Player HUD - top left */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <div style={{ flex: 1, maxWidth: 160 }}>
          <div style={{ fontSize: 10, color: '#88BBFF', fontWeight: 700, marginBottom: 2 }}>
            PLAYER {trans.level > 0 ? `[${trans.name}]` : ''}
          </div>
          <Bar value={s.playerHealth} max={s.playerMaxHealth} color="#44FF44" label="HP" />
          <Bar value={s.playerKi} max={s.playerMaxKi} color="#44BBFF" label="KI" />
          <div style={{ fontSize: 9, color: '#FFD700', marginTop: 2, textShadow: '0 0 5px #FF880066' }}>
            PWR: {s.playerPowerLevel.toLocaleString()}
          </div>
          {activeSkill && (
            <div style={{ fontSize: 9, color: '#BB88FF', marginTop: 1 }}>
              SKILL: {activeSkill.name}
            </div>
          )}
        </div>

        {/* Boss HUD - top right */}
        {s.bossActive && (
          <div style={{ flex: 1, maxWidth: 160, textAlign: 'right' }}>
            <div style={{ fontSize: 10, color: '#FF6644', fontWeight: 700, marginBottom: 2 }}>
              {boss.name}
            </div>
            <Bar value={s.bossHealth} max={s.bossMaxHealth} color="#FF4444" label="HP" />
            <div style={{ fontSize: 9, color: '#FF8866', marginTop: 1 }}>
              Skill: {boss.skill.name}
            </div>
          </div>
        )}
      </div>

      {/* Combo counter */}
      {s.comboCount > 1 && (
        <div style={{
          position: 'absolute',
          top: 80,
          left: '50%',
          transform: 'translateX(-50%)',
          fontSize: 16,
          fontWeight: 900,
          color: '#FFD700',
          textShadow: '0 0 10px #FF8800, 0 0 20px #FF4400',
        }}>
          {s.comboCount} COMBO!
        </div>
      )}

      {/* Skill acquired message */}
      {s.skillAcquiredMsg && s.gamePhase === 'bossDefeated' && (
        <div style={{
          position: 'fixed',
          top: '35%',
          left: '50%',
          transform: 'translateX(-50%)',
          textAlign: 'center',
          pointerEvents: 'auto',
        }}>
          <div style={{
            fontSize: 20,
            fontWeight: 900,
            color: '#BB88FF',
            textShadow: '0 0 15px #8844FF, 0 0 30px #6622CC',
            marginBottom: 15,
          }}>
            {s.skillAcquiredMsg}
          </div>
          <div
            onTouchStart={() => useGameStore.getState().nextPlanet()}
            onClick={() => useGameStore.getState().nextPlanet()}
            style={{
              display: 'inline-block',
              padding: '10px 24px',
              background: 'linear-gradient(180deg, #8844FF, #5522AA)',
              borderRadius: 8,
              color: '#fff',
              fontSize: 14,
              fontWeight: 700,
              cursor: 'pointer',
              border: '2px solid #AA66FF',
              boxShadow: '0 0 15px #8844FF66',
            }}
          >
            NEXT PLANET →
          </div>
        </div>
      )}

      {/* Transformation message */}
      {s.transformMsg && (
        <div style={{
          position: 'fixed',
          top: '25%',
          left: '50%',
          transform: 'translateX(-50%)',
          fontSize: 22,
          fontWeight: 900,
          color: trans.auraColor,
          textShadow: `0 0 20px ${trans.auraColor}, 0 0 40px ${trans.auraColor}`,
          animation: 'pulse 0.5s ease-in-out',
          whiteSpace: 'nowrap',
        }}>
          {s.transformMsg}
        </div>
      )}

      {/* Traveling message */}
      {s.gamePhase === 'traveling' && (
        <div style={{
          position: 'fixed',
          top: '40%',
          left: '50%',
          transform: 'translateX(-50%)',
          textAlign: 'center',
        }}>
          <div style={{
            fontSize: 18,
            fontWeight: 700,
            color: '#FFD700',
            textShadow: '0 0 15px #FF8800',
          }}>
            TRAVELING TO NEXT PLANET...
          </div>
        </div>
      )}
    </div>
  )
}
