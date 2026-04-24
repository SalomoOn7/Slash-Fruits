/**
 * slicer.js — Swipe detection + continuous collision detection
 *
 * Core algorithm:
 * 1. Every frame, track controller position (current & previous)
 * 2. Calculate velocity = distance / deltaTime
 * 3. If velocity > threshold → cast ray from prev → current position
 * 4. Check intersection with all active sliceable objects
 * 5. Trigger slice callback with hit info
 */
import * as THREE from 'three';
import { grips, triggerHaptic } from '../core/xr-session.js';
import { SLICER_CONFIG, BLADE_CONFIG } from '../utils/constants.js';
import { updateBladeGlow } from './blade.js';

/** Raycaster for collision detection */
const raycaster = new THREE.Raycaster();

/** Per-hand tracking state */
const handState = {
  left: {
    prevPos: new THREE.Vector3(),
    currentPos: new THREE.Vector3(),
    prevTip: new THREE.Vector3(),
    currentTip: new THREE.Vector3(),
    hasPrev: false,
    velocity: 0,
  },
  right: {
    prevPos: new THREE.Vector3(),
    currentPos: new THREE.Vector3(),
    prevTip: new THREE.Vector3(),
    currentTip: new THREE.Vector3(),
    hasPrev: false,
    velocity: 0,
  },
};

/** List of active objects that can be sliced */
let sliceableObjects = [];

/** Callback when a slice is detected */
let onSliceCallback = null;

/** Cooldown tracking per object (prevent double-slicing) */
const sliceCooldowns = new Map();

/**
 * Register the slice callback.
 * @param {Function} callback - (hitObject, sliceDirection, velocity, hand) => void
 */
export function onSlice(callback) {
  onSliceCallback = callback;
}

/**
 * Set the list of objects that can be sliced.
 * @param {THREE.Object3D[]} objects
 */
export function setSliceableObjects(objects) {
  sliceableObjects = objects;
}

/**
 * Add a single object to the sliceable list.
 * @param {THREE.Object3D} obj
 */
export function addSliceableObject(obj) {
  if (!sliceableObjects.includes(obj)) {
    sliceableObjects.push(obj);
  }
}

/**
 * Remove an object from the sliceable list.
 * @param {THREE.Object3D} obj
 */
export function removeSliceableObject(obj) {
  const idx = sliceableObjects.indexOf(obj);
  if (idx !== -1) {
    sliceableObjects.splice(idx, 1);
  }
  sliceCooldowns.delete(obj.uuid);
}

/**
 * Clear all sliceable objects (e.g., on game reset).
 */
export function clearSliceableObjects() {
  sliceableObjects = [];
  sliceCooldowns.clear();
}

/**
 * Update slicer — call this every frame from the game loop.
 * @param {number} deltaTime
 */
export function updateSlicer(deltaTime) {
  // Clean up expired cooldowns
  const now = performance.now() / 1000;
  for (const [uuid, expiry] of sliceCooldowns) {
    if (now > expiry) {
      sliceCooldowns.delete(uuid);
    }
  }

  // Process each hand
  for (const hand of ['left', 'right']) {
    const grip = grips[hand];
    if (!grip) continue;

    const state = handState[hand];

    // Get current world position of controller grip
    grip.getWorldPosition(state.currentPos);

    // Get current world position of blade tip (local Z is negative)
    const tipLocal = new THREE.Vector3(0, 0, -BLADE_CONFIG.length * 0.8); // 80% down the blade is the sweet spot
    state.currentTip.copy(tipLocal).applyMatrix4(grip.matrixWorld);

    if (state.hasPrev) {
      // Calculate velocity based on tip movement (which is faster during a swing)
      const distance = state.currentTip.distanceTo(state.prevTip);
      state.velocity = distance / Math.max(deltaTime, 0.001);

      // Update blade glow based on velocity
      updateBladeGlow(hand, state.velocity);

      // Only check for slices if moving fast enough
      if (state.velocity > SLICER_CONFIG.velocityThreshold && sliceableObjects.length > 0) {
        checkSliceIntersection(hand, state, deltaTime);
      }
    }

    // Store current as previous for next frame
    state.prevPos.copy(state.currentPos);
    state.prevTip.copy(state.currentTip);
    state.hasPrev = true;
  }
}

/**
 * Check if the controller's movement swept through any sliceable objects.
 */
function checkSliceIntersection(hand, state, deltaTime) {
  // Raycast from previous tip to current tip (represents the blade swing path)
  const direction = new THREE.Vector3().subVectors(state.currentTip, state.prevTip);
  const distance = direction.length();

  if (distance < 0.001) return;

  // Setup raycaster from previous tip toward current tip
  raycaster.set(state.prevTip, direction.normalize());
  raycaster.far = distance * SLICER_CONFIG.raycastFarMultiplier;
  raycaster.near = 0;

  // Set raycaster threshold so it has a "thickness" equivalent to the blade length
  // We simulate a sweeping plane by doing sphere casts or distance checks, but 
  // since standard raycaster is infinitely thin, we will do a supplemental distance check.
  
  // Test against all sliceable objects using bounding spheres as a fallback 
  // for when the ray barely misses the geometric mesh but passes through the object radius.
  
  const hits = [];
  
  // 1. Precise mesh intersection (catches exact hits)
  const intersects = raycaster.intersectObjects(sliceableObjects, false);
  for (const hit of intersects) {
    if (!hits.includes(hit.object)) hits.push(hit.object);
  }
  
  // 2. Thick line segment intersection (catches glancing blows / blade edge)
  // We model the blade swing as a line from prevTip to currentTip, but actually the blade 
  // is a line from grip to tip. A full sweep is a 3D quad. 
  // For simplicity and ease-of-play, we just check distance from object center to the prevTip->currentTip line.
  const line = new THREE.Line3(state.prevTip, state.currentTip);
  const closestPoint = new THREE.Vector3();
  
  for (const obj of sliceableObjects) {
    if (hits.includes(obj)) continue; // Already hit
    
    const objRadius = obj.geometry?.parameters?.radius || 0.15;
    const tolerance = objRadius + 0.15; // Generous hitbox 
    
    // Check distance from object center to the tip's motion line
    line.closestPointToPoint(obj.position, true, closestPoint);
    const distToLine = obj.position.distanceTo(closestPoint);
    
    if (distToLine < tolerance) {
      hits.push(obj);
    }
  }

  for (const obj of hits) {

    // Check cooldown
    if (sliceCooldowns.has(obj.uuid)) continue;

    // Set cooldown to prevent re-slicing
    const now = performance.now() / 1000;
    sliceCooldowns.set(obj.uuid, now + SLICER_CONFIG.sliceCooldown);

    // Calculate slice direction (perpendicular to movement)
    const sliceDir = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    sliceDir.crossVectors(direction, up).normalize();

    // Trigger haptic feedback
    triggerHaptic(hand, 0.6, 80);

    // Fire callback
    if (onSliceCallback) {
      onSliceCallback(obj, sliceDir, state.velocity, hand);
    }
  }
}

/**
 * Reset slicer state (e.g., when game restarts).
 */
export function resetSlicer() {
  for (const hand of ['left', 'right']) {
    handState[hand].hasPrev = false;
    handState[hand].velocity = 0;
  }
  sliceCooldowns.clear();
}

/**
 * Get current velocity of a hand.
 * @param {'left'|'right'} hand
 * @returns {number} velocity in m/s
 */
export function getHandVelocity(hand) {
  return handState[hand]?.velocity || 0;
}
