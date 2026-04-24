/**
 * fruit-spawner.js — Wave-based spawn system with object pooling
 */
import * as THREE from 'three';
import { scene } from '../core/scene.js';
import { SPAWN_CONFIG, POOL_CONFIG } from '../utils/constants.js';
import { randomRange, randomInt } from '../utils/math-utils.js';
import { ObjectPool } from '../utils/object-pool.js';
import { createFruitMesh, resetFruit, launchFruit, updateFruit } from './fruit.js';
import { createBombMesh, resetBomb, launchBomb, updateBomb } from './bomb.js';
import { addSliceableObject, removeSliceableObject } from './slicer.js';
import { playSound } from '../audio/audio-manager.js';

let fruitPool = null;
let bombPool = null;
let waveTimer = 0;
let currentWaveInterval = SPAWN_CONFIG.initialWaveInterval;
let currentWaveSizeMax = 3;
let currentBombChance = SPAWN_CONFIG.bombChanceBase;
let difficultyTimer = 0;
let difficultyLevel = 0;
let onFruitMissedCallback = null;

export function initSpawner() {
  fruitPool = new ObjectPool(
    () => { const m = createFruitMesh(); scene.add(m); return m; },
    (m) => { resetFruit(m); removeSliceableObject(m); },
    POOL_CONFIG.maxFruits
  );
  bombPool = new ObjectPool(
    () => { const g = createBombMesh(); scene.add(g); return g; },
    (g) => { resetBomb(g); removeSliceableObject(g); },
    POOL_CONFIG.maxBombs
  );
  console.log('[Spawner] Initialized');
}

export function onFruitMissed(callback) { onFruitMissedCallback = callback; }

export function updateSpawner(dt) {
  difficultyTimer += dt;
  if (difficultyTimer >= SPAWN_CONFIG.difficultyIncreaseInterval) {
    difficultyTimer -= SPAWN_CONFIG.difficultyIncreaseInterval;
    difficultyLevel++;
    currentWaveInterval = Math.max(SPAWN_CONFIG.minWaveInterval, currentWaveInterval * SPAWN_CONFIG.waveIntervalDecay);
    currentWaveSizeMax = Math.min(SPAWN_CONFIG.waveSizeMax, currentWaveSizeMax + SPAWN_CONFIG.waveSizeGrowth);
    currentBombChance = Math.min(SPAWN_CONFIG.bombChanceMax, currentBombChance + SPAWN_CONFIG.bombChanceGrowth);
  }

  waveTimer += dt;
  if (waveTimer >= currentWaveInterval) {
    waveTimer -= currentWaveInterval;
    const waveSize = randomInt(SPAWN_CONFIG.waveSizeMin, currentWaveSizeMax);
    for (let i = 0; i < waveSize; i++) {
      if (Math.random() < currentBombChance) { spawnBomb(); } else { spawnFruit(); }
    }
  }

  // Update active fruits
  const fruitsToRelease = [];
  for (const fruit of fruitPool.getActive()) {
    if (updateFruit(fruit, dt)) {
      fruitsToRelease.push(fruit);
      if (!fruit.userData.isSliced) {
        if (onFruitMissedCallback) onFruitMissedCallback(fruit);
        playSound('miss');
      }
    }
  }
  fruitsToRelease.forEach(f => fruitPool.release(f));

  // Update active bombs
  const bombsToRelease = [];
  for (const bomb of bombPool.getActive()) {
    if (updateBomb(bomb, dt)) { bombsToRelease.push(bomb); }
  }
  bombsToRelease.forEach(b => bombPool.release(b));
}

function spawnFruit() {
  const fruit = fruitPool.acquire();
  if (!fruit) return;
  const { position, velocity } = getSpawnParams();
  launchFruit(fruit, position, velocity);
  addSliceableObject(fruit);
}

function spawnBomb() {
  const bomb = bombPool.acquire();
  if (!bomb) return;
  const { position, velocity } = getSpawnParams();
  launchBomb(bomb, position, velocity);
  bomb.children[0].userData.parentBomb = bomb;
  bomb.children[0].userData.isBomb = true;
  addSliceableObject(bomb.children[0]);
}

function getSpawnParams() {
  const angle = randomRange(-SPAWN_CONFIG.spawnArcAngle / 2, SPAWN_CONFIG.spawnArcAngle / 2);
  const position = new THREE.Vector3(
    Math.sin(angle) * SPAWN_CONFIG.spawnDistance,
    randomRange(SPAWN_CONFIG.spawnHeightMin, SPAWN_CONFIG.spawnHeightMax),
    -Math.cos(angle) * SPAWN_CONFIG.spawnDistance
  );
  const velocity = new THREE.Vector3(
    randomRange(-SPAWN_CONFIG.launchVelocityXRange, SPAWN_CONFIG.launchVelocityXRange),
    randomRange(SPAWN_CONFIG.launchVelocityYMin, SPAWN_CONFIG.launchVelocityYMax),
    randomRange(-SPAWN_CONFIG.launchVelocityZRange, SPAWN_CONFIG.launchVelocityZRange)
  );
  velocity.x -= position.x * 0.3;
  velocity.z -= position.z * 0.2;
  return { position, velocity };
}

export function resetSpawner() {
  fruitPool.releaseAll();
  bombPool.releaseAll();
  waveTimer = 0;
  currentWaveInterval = SPAWN_CONFIG.initialWaveInterval;
  currentWaveSizeMax = 3;
  currentBombChance = SPAWN_CONFIG.bombChanceBase;
  difficultyTimer = 0;
  difficultyLevel = 0;
}

export function getFruitPool() { return fruitPool; }
export function getBombPool() { return bombPool; }
