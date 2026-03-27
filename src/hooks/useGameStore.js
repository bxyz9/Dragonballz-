import { create } from 'zustand'
import { BOSSES, PLANETS, TRANSFORMATIONS } from '../constants'

const useGameStore = create((set, get) => ({
  // Game state
  gamePhase: 'title', // title, playing, traveling, bossDefeated, victory
  currentPlanet: 0,

  // Player
  playerHealth: 100,
  playerMaxHealth: 100,
  playerKi: 100,
  playerMaxKi: 100,
  playerPowerLevel: 0,
  playerTransformation: 0,
  playerPosition: [0, 0, 0],
  playerSpeed: 5,
  playerDamage: 10,
  playerSkills: [], // acquired skills
  activeSkillIndex: -1, // -1 = default blast
  isCharging: false,
  isFlying: false,
  isDashing: false,
  playerHitFlash: 0,

  // Boss
  bossHealth: 150,
  bossMaxHealth: 150,
  bossActive: true,
  bossHitFlash: 0,

  // Effects
  projectiles: [],
  explosions: [],
  scorchMarks: [],
  skillAcquiredMsg: null,
  transformMsg: null,
  damageNumbers: [],

  // Combo
  comboCount: 0,
  comboTimer: 0,

  startGame: () => {
    const boss = BOSSES[0]
    set({
      gamePhase: 'playing',
      currentPlanet: 0,
      playerHealth: 100,
      playerMaxHealth: 100,
      playerKi: 100,
      playerMaxKi: 100,
      playerPowerLevel: 0,
      playerTransformation: 0,
      playerSkills: [],
      activeSkillIndex: -1,
      bossHealth: boss.health,
      bossMaxHealth: boss.health,
      bossActive: true,
      projectiles: [],
      explosions: [],
      scorchMarks: [],
      skillAcquiredMsg: null,
      transformMsg: null,
      isCharging: false,
      isFlying: false,
      comboCount: 0,
      comboTimer: 0,
    })
  },

  setPlayerPosition: (pos) => set({ playerPosition: pos }),
  setIsCharging: (v) => set({ isCharging: v }),
  setIsFlying: (v) => set((s) => ({ isFlying: !s.isFlying })),
  setIsDashing: (v) => set({ isDashing: v }),

  chargeKi: (dt) => set((s) => {
    if (!s.isCharging) return {}
    return { playerKi: Math.min(s.playerMaxKi, s.playerKi + 40 * dt) }
  }),

  damagePlayer: (amount) => set((s) => {
    const newHealth = Math.max(0, s.playerHealth - amount)
    if (newHealth <= 0) {
      return { playerHealth: 0, gamePhase: 'title', playerHitFlash: 0.3 }
    }
    return { playerHealth: newHealth, playerHitFlash: 0.3 }
  }),

  damageBoss: (amount) => {
    const state = get()
    const totalDmg = amount * TRANSFORMATIONS[state.playerTransformation].damageMult
    const newHealth = Math.max(0, state.bossHealth - totalDmg)
    const newPower = state.playerPowerLevel + Math.floor(totalDmg * 2)
    const newCombo = state.comboCount + 1

    // Check transformations
    let newTransform = state.playerTransformation
    let transformMsg = null
    for (let i = TRANSFORMATIONS.length - 1; i > state.playerTransformation; i--) {
      if (newPower >= TRANSFORMATIONS[i].powerThreshold) {
        newTransform = i
        transformMsg = `TRANSFORMATION: ${TRANSFORMATIONS[i].name}!`
        break
      }
    }

    const updates = {
      bossHealth: newHealth,
      playerPowerLevel: newPower,
      comboCount: newCombo,
      comboTimer: 2,
      bossHitFlash: 0.15,
      damageNumbers: [...state.damageNumbers, {
        id: Date.now() + Math.random(),
        value: Math.floor(totalDmg),
        position: [...state.playerPosition],
        time: 1.5,
      }],
    }

    if (newTransform !== state.playerTransformation) {
      updates.playerTransformation = newTransform
      updates.transformMsg = transformMsg
      updates.playerSpeed = 5 * TRANSFORMATIONS[newTransform].speedMult
    }

    if (newHealth <= 0) {
      const planet = state.currentPlanet
      const boss = BOSSES[planet]
      const newSkills = [...state.playerSkills, boss.skill]
      updates.bossActive = false
      updates.gamePhase = 'bossDefeated'
      updates.playerSkills = newSkills
      updates.activeSkillIndex = newSkills.length - 1
      updates.skillAcquiredMsg = `SKILL ACQUIRED: ${boss.skill.name}!`
    }

    set(updates)
  },

  nextPlanet: () => {
    const state = get()
    const next = state.currentPlanet + 1
    if (next >= PLANETS.length) {
      set({ gamePhase: 'victory' })
      return
    }
    const boss = BOSSES[next]
    set({
      currentPlanet: next,
      gamePhase: 'traveling',
      bossHealth: boss.health,
      bossMaxHealth: boss.health,
      bossActive: true,
      skillAcquiredMsg: null,
      comboCount: 0,
      playerHealth: Math.min(state.playerMaxHealth, state.playerHealth + 30),
      playerKi: state.playerMaxKi,
    })
    setTimeout(() => set({ gamePhase: 'playing' }), 3000)
  },

  addProjectile: (proj) => set((s) => ({
    projectiles: [...s.projectiles, { ...proj, id: Date.now() + Math.random() }]
  })),

  removeProjectile: (id) => set((s) => ({
    projectiles: s.projectiles.filter(p => p.id !== id)
  })),

  addExplosion: (pos, color, size) => set((s) => ({
    explosions: [...s.explosions, {
      id: Date.now() + Math.random(),
      position: [...pos],
      color: color || '#FF6600',
      size: size || 2,
      time: 0.8,
    }]
  })),

  addScorchMark: (pos) => set((s) => ({
    scorchMarks: [...s.scorchMarks.slice(-15), {
      id: Date.now() + Math.random(),
      position: [...pos],
      time: 10,
    }]
  })),

  cycleSkill: () => set((s) => {
    if (s.playerSkills.length === 0) return {}
    return { activeSkillIndex: (s.activeSkillIndex + 1) % s.playerSkills.length }
  }),

  useKi: (amount) => {
    const s = get()
    if (s.playerKi < amount) return false
    set({ playerKi: s.playerKi - amount })
    return true
  },

  tick: (dt) => set((s) => {
    const updates = {}

    // Decay hit flashes
    if (s.playerHitFlash > 0) updates.playerHitFlash = Math.max(0, s.playerHitFlash - dt)
    if (s.bossHitFlash > 0) updates.bossHitFlash = Math.max(0, s.bossHitFlash - dt)

    // Decay combo timer
    if (s.comboTimer > 0) {
      updates.comboTimer = Math.max(0, s.comboTimer - dt)
      if (updates.comboTimer <= 0) updates.comboCount = 0
    }

    // Decay explosions
    if (s.explosions.length > 0) {
      updates.explosions = s.explosions
        .map(e => ({ ...e, time: e.time - dt }))
        .filter(e => e.time > 0)
    }

    // Decay damage numbers
    if (s.damageNumbers.length > 0) {
      updates.damageNumbers = s.damageNumbers
        .map(d => ({ ...d, time: d.time - dt }))
        .filter(d => d.time > 0)
    }

    // Decay scorch marks
    if (s.scorchMarks.length > 0) {
      updates.scorchMarks = s.scorchMarks
        .map(m => ({ ...m, time: m.time - dt }))
        .filter(m => m.time > 0)
    }

    // Clear messages after delay
    if (s.skillAcquiredMsg && s.gamePhase === 'bossDefeated') {
      // keep showing
    }
    if (s.transformMsg) {
      updates.transformMsg = null // show once
    }

    return updates
  }),
}))

export default useGameStore
