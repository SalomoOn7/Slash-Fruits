/**
 * game-loop.js — Main animation loop
 *
 * Manages the central update cycle with delta time calculation.
 * Other systems register their update functions here.
 */
import { renderer, scene, camera } from './scene.js';

/** Registered update callbacks */
const updateCallbacks = [];

/** Clock for delta time */
let lastTime = 0;

/** Whether the game loop is actively running gameplay updates */
let isPlaying = false;

/**
 * Register an update callback to be called every frame.
 * @param {Function} callback - (deltaTime: number, elapsedTime: number) => void
 */
export function registerUpdate(callback) {
  updateCallbacks.push(callback);
}

/**
 * Unregister an update callback.
 * @param {Function} callback
 */
export function unregisterUpdate(callback) {
  const index = updateCallbacks.indexOf(callback);
  if (index !== -1) {
    updateCallbacks.splice(index, 1);
  }
}

/**
 * Start accepting gameplay updates.
 */
export function startGameplay() {
  isPlaying = true;
  lastTime = 0;
  console.log('[Loop] Gameplay started');
}

/**
 * Pause gameplay updates (render loop continues).
 */
export function pauseGameplay() {
  isPlaying = false;
  console.log('[Loop] Gameplay paused');
}

/**
 * Is the gameplay loop active?
 */
export function isGameplayActive() {
  return isPlaying;
}

/**
 * Start the main render loop using WebXR's animation loop.
 * This should be called once after everything is initialized.
 */
export function startRenderLoop() {
  renderer.setAnimationLoop(onFrame);
  console.log('[Loop] Render loop started');
}

/**
 * The per-frame callback. Called by Three.js / WebXR.
 * @param {number} time - High-resolution timestamp in ms
 * @param {XRFrame} frame - The XR frame (null if not in VR)
 */
function onFrame(time, frame) {
  // Calculate delta time (cap at 100ms to prevent huge jumps)
  const deltaTime = lastTime === 0 ? 0.016 : Math.min((time - lastTime) / 1000, 0.1);
  lastTime = time;

  const elapsedTime = time / 1000;

  // Animate ambient particles (always runs, even in menu)
  animateAmbientParticles(elapsedTime);

  // Run gameplay updates only if playing
  if (isPlaying) {
    for (let i = 0; i < updateCallbacks.length; i++) {
      updateCallbacks[i](deltaTime, elapsedTime);
    }
  }

  // Render the scene
  renderer.render(scene, camera);
}

/**
 * Slowly rotate ambient background particles for atmosphere.
 */
function animateAmbientParticles(time) {
  scene.traverse((child) => {
    if (child.userData.isAmbientParticles) {
      child.rotation.y = time * 0.02;
      child.rotation.x = Math.sin(time * 0.01) * 0.1;
    }
  });
}
