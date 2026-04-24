/**
 * xr-session.js — WebXR session management & controller setup
 *
 * Handles:
 * - Controller acquisition (both hands)
 * - Grip space tracking
 * - Input source event binding
 * - Haptic feedback utility
 */
import * as THREE from 'three';
import { renderer, scene } from './scene.js';
import { BLADE_CONFIG } from '../utils/constants.js';

/** Controller objects (ray spaces) */
export const controllers = {
  left: null,
  right: null,
};

/** Controller grip spaces (for attaching blade mesh) */
export const grips = {
  left: null,
  right: null,
};

/** Active XR input sources mapped by handedness */
export const inputSources = {
  left: null,
  right: null,
};

/** Callbacks registered by other modules */
const eventCallbacks = {
  onSelectStart: [],
  onSelectEnd: [],
  onSqueezeStart: [],
  onSqueezeEnd: [],
  onConnected: [],
  onDisconnected: [],
};

/**
 * Initialize WebXR controllers.
 * Call this after the renderer is created.
 */
export function initXRControllers() {
  // ─── Setup both controllers ─────────────────────────
  for (let i = 0; i < 2; i++) {
    const controller = renderer.xr.getController(i);
    const grip = renderer.xr.getControllerGrip(i);

    // Controller events
    controller.addEventListener('selectstart', onSelectStart);
    controller.addEventListener('selectend', onSelectEnd);
    controller.addEventListener('squeezestart', onSqueezeStart);
    controller.addEventListener('squeezeend', onSqueezeEnd);
    controller.addEventListener('connected', (event) => onConnected(event, i));
    controller.addEventListener('disconnected', (event) => onDisconnected(event, i));

    // Add visual indicator (temporary — will be replaced by blade in Fase 2)
    const indicatorGeo = new THREE.CylinderGeometry(0.005, 0.005, BLADE_CONFIG.length, 8);
    indicatorGeo.translate(0, BLADE_CONFIG.length / 2, 0);
    indicatorGeo.rotateX(-Math.PI / 2);
    const indicatorMat = new THREE.MeshStandardMaterial({
      color: BLADE_CONFIG.color,
      emissive: BLADE_CONFIG.glowColor,
      emissiveIntensity: 0.5,
      metalness: 0.8,
      roughness: 0.2,
    });
    const indicator = new THREE.Mesh(indicatorGeo, indicatorMat);
    grip.add(indicator);

    // Add glow ring at controller base
    const ringGeo = new THREE.TorusGeometry(0.02, 0.004, 8, 24);
    const ringMat = new THREE.MeshStandardMaterial({
      color: BLADE_CONFIG.color,
      emissive: BLADE_CONFIG.glowColor,
      emissiveIntensity: 1.0,
      transparent: true,
      opacity: 0.7,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    grip.add(ring);

    scene.add(controller);
    scene.add(grip);
  }

  console.log('[XR] Controllers initialized');
}

// ─── Event Handlers ───────────────────────────────────

function onConnected(event, index) {
  const inputSource = event.data;
  const handedness = inputSource.handedness; // 'left', 'right', or 'none'

  console.log(`[XR] Controller connected: ${handedness} (index ${index})`);

  if (handedness === 'left' || handedness === 'right') {
    controllers[handedness] = renderer.xr.getController(index);
    grips[handedness] = renderer.xr.getControllerGrip(index);
    inputSources[handedness] = inputSource;
  } else {
    // Fallback: treat first as right, second as left
    if (!controllers.right) {
      controllers.right = renderer.xr.getController(index);
      grips.right = renderer.xr.getControllerGrip(index);
      inputSources.right = inputSource;
    } else {
      controllers.left = renderer.xr.getController(index);
      grips.left = renderer.xr.getControllerGrip(index);
      inputSources.left = inputSource;
    }
  }

  eventCallbacks.onConnected.forEach((cb) => cb(inputSource, index));
}

function onDisconnected(event, index) {
  console.log(`[XR] Controller disconnected: index ${index}`);

  // Clear references
  for (const hand of ['left', 'right']) {
    if (controllers[hand] === renderer.xr.getController(index)) {
      controllers[hand] = null;
      grips[hand] = null;
      inputSources[hand] = null;
    }
  }

  eventCallbacks.onDisconnected.forEach((cb) => cb(event.data, index));
}

function onSelectStart(event) {
  eventCallbacks.onSelectStart.forEach((cb) => cb(event));
}

function onSelectEnd(event) {
  eventCallbacks.onSelectEnd.forEach((cb) => cb(event));
}

function onSqueezeStart(event) {
  eventCallbacks.onSqueezeStart.forEach((cb) => cb(event));
}

function onSqueezeEnd(event) {
  eventCallbacks.onSqueezeEnd.forEach((cb) => cb(event));
}

// ─── Public API ───────────────────────────────────────

/**
 * Register a callback for XR controller events.
 * @param {'onSelectStart'|'onSelectEnd'|'onSqueezeStart'|'onSqueezeEnd'|'onConnected'|'onDisconnected'} eventName
 * @param {Function} callback
 */
export function onXREvent(eventName, callback) {
  if (eventCallbacks[eventName]) {
    eventCallbacks[eventName].push(callback);
  }
}

/**
 * Trigger haptic feedback on a controller.
 * @param {'left'|'right'} hand
 * @param {number} intensity - 0.0 to 1.0
 * @param {number} duration - milliseconds
 */
export function triggerHaptic(hand, intensity = 0.6, duration = 80) {
  const source = inputSources[hand];
  if (!source) return;

  const gamepad = source.gamepad;
  if (!gamepad) return;

  if (gamepad.hapticActuators && gamepad.hapticActuators[0]) {
    gamepad.hapticActuators[0].pulse(intensity, duration);
  } else if (gamepad.vibrationActuator) {
    gamepad.vibrationActuator.playEffect('dual-rumble', {
      startDelay: 0,
      duration,
      weakMagnitude: intensity,
      strongMagnitude: intensity,
    });
  }
}

/**
 * Get the world position of a controller.
 * @param {'left'|'right'} hand
 * @param {THREE.Vector3} target - Vector3 to store position in
 * @returns {THREE.Vector3|null}
 */
export function getControllerWorldPosition(hand, target) {
  const grip = grips[hand];
  if (!grip) return null;
  grip.getWorldPosition(target);
  return target;
}

/**
 * Get the world quaternion of a controller.
 * @param {'left'|'right'} hand
 * @param {THREE.Quaternion} target
 * @returns {THREE.Quaternion|null}
 */
export function getControllerWorldQuaternion(hand, target) {
  const grip = grips[hand];
  if (!grip) return null;
  grip.getWorldQuaternion(target);
  return target;
}
