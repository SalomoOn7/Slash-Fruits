/**
 * constants.js — Game configuration & tuning values
 * Central place for all magic numbers and game parameters.
 */

// ─── Fruit Types ────────────────────────────────────────
export const FRUIT_TYPES = [
  {
    name: 'watermelon',
    emoji: '🍉',
    color: 0x2ecc71,
    innerColor: 0xff6b6b,
    juiceColor: 0xff4757,
    radius: 0.12,
    score: 10,
    mass: 1.2,
  },
  {
    name: 'orange',
    emoji: '🍊',
    color: 0xff9f43,
    innerColor: 0xffa502,
    juiceColor: 0xffbe76,
    radius: 0.08,
    score: 15,
    mass: 0.8,
  },
  {
    name: 'apple',
    emoji: '🍎',
    color: 0xee5a24,
    innerColor: 0xffeaa7,
    juiceColor: 0xfab1a0,
    radius: 0.07,
    score: 15,
    mass: 0.7,
  },
  {
    name: 'banana',
    emoji: '🍌',
    color: 0xffd32a,
    innerColor: 0xfff9ae,
    juiceColor: 0xfdcb6e,
    radius: 0.06,
    score: 20,
    mass: 0.5,
  },
  {
    name: 'grape',
    emoji: '🍇',
    color: 0x6c5ce7,
    innerColor: 0xa29bfe,
    juiceColor: 0x9b59b6,
    radius: 0.05,
    score: 25,
    mass: 0.3,
  },
  {
    name: 'kiwi',
    emoji: '🥝',
    color: 0x7d5a3c,
    innerColor: 0x6ab04c,
    juiceColor: 0xbadc58,
    radius: 0.06,
    score: 20,
    mass: 0.4,
  },
];

// ─── Bomb Config ────────────────────────────────────────
export const BOMB_CONFIG = {
  color: 0x1a1a2e,
  glowColor: 0xff0000,
  radius: 0.09,
  fuseParticleCount: 8,
};

// ─── Spawn Config ───────────────────────────────────────
export const SPAWN_CONFIG = {
  /** Spawn area: semicircle in front of player */
  spawnArcAngle: (100 * Math.PI) / 180,            // 100° arc
  spawnDistance: 1.45,                 // meters from player center (further away for better reaction time)
  spawnHeightMin: 1.0,               // spawn around chest level
  spawnHeightMax: 1.4,               // spawn around face level

  /** Launch velocities */
  launchVelocityYMin: 4.0,           // gentle upward toss
  launchVelocityYMax: 6.0,           // higher toss
  launchVelocityXRange: 0.6,         // narrow horizontal spread
  launchVelocityZRange: 0.1,         // keep depth very tight

  /** Wave timing */
  initialWaveInterval: 1.8,          // seconds between waves
  minWaveInterval: 0.6,              // fastest wave interval
  waveSizeMin: 1,                    // fruits per wave (start)
  waveSizeMax: 6,                    // fruits per wave (max)

  /** Difficulty scaling (tuned for 60s game) */
  difficultyIncreaseInterval: 15,    // seconds between difficulty bumps
  waveIntervalDecay: 0.85,           // multiply interval each bump
  waveSizeGrowth: 1,                 // add fruits per bump

  /** Bomb probability */
  bombChanceBase: 0.10,              // 10% chance at start
  bombChanceMax: 0.30,               // 30% max
  bombChanceGrowth: 0.05,            // increase per difficulty bump
};

// ─── Physics ────────────────────────────────────────────
export const PHYSICS = {
  gravity: -9.8,                     // m/s²
  despawnY: -3.0,                    // destroy fruit below this Y
  rotationSpeedMin: 1.0,             // rad/s
  rotationSpeedMax: 5.0,             // rad/s
};

// ─── Slicer / Swipe Detection ───────────────────────────
export const SLICER_CONFIG = {
  velocityThreshold: 1.5,            // m/s — minimum swipe speed to register
  sliceCooldown: 0.05,               // seconds between slices on same fruit
  raycastFarMultiplier: 1.2,         // extend ray slightly beyond distance moved
};

// ─── Trail / Blade ──────────────────────────────────────
export const BLADE_CONFIG = {
  length: 0.85,                      // meters
  width: 0.015,                      // meters
  color: 0x00d2ff,                   // neon blue
  glowColor: 0x00aaff,
  trailSegments: 20,                 // number of trail segments
  trailLifetime: 0.15,               // seconds before trail fades
};

// ─── Scoring ────────────────────────────────────────────
export const SCORE_CONFIG = {
  comboWindow: 2.0,                  // seconds to maintain combo
  maxComboMultiplier: 5,
  fruitMissedPenalty: 0,             // no penalty for missed fruit (only bombs kill)
  bombSlicedPenalty: 1,              // lives lost per bomb sliced
  initialLives: 2,                   // only 2 lives!
  gameDuration: 60,                  // 1 minute game time
};

// ─── Visual Effects ─────────────────────────────────────
export const EFFECTS_CONFIG = {
  juiceParticleCount: 20,
  juiceParticleSpeed: 3.0,           // m/s
  juiceParticleLifetime: 1.2,        // seconds
  juiceParticleSize: 0.02,           // meters

  splitForce: 2.0,                   // m/s — force pushing halves apart
  splitRotationSpeed: 8.0,           // rad/s
  splitLifetime: 1.5,                // seconds before cleanup

  comboTextScale: 0.15,              // base scale for combo text
  comboTextAnimDuration: 0.5,        // seconds
};

// ─── Object Pool Sizes ──────────────────────────────────
export const POOL_CONFIG = {
  maxFruits: 30,
  maxBombs: 10,
  maxParticleSystems: 15,
  maxSplitHalves: 30,
};

// ─── Audio ──────────────────────────────────────────────
export const AUDIO_CONFIG = {
  masterVolume: 0.7,
  sfxVolume: 0.8,
  musicVolume: 0.3,
};

// ─── HUD ────────────────────────────────────────────────
export const HUD_CONFIG = {
  /** Position relative to headset */
  offsetY: 0.8,                      // meters above eye level
  offsetZ: -2.0,                     // meters in front
  followSpeed: 2.0,                  // smooth follow lerp speed
};
