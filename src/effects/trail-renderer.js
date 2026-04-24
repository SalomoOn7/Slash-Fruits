/**
 * trail-renderer.js — Controller motion trail / ribbon effect
 *
 * Creates a ribbon mesh that follows each controller's blade tip,
 * fading out over time for a dynamic "slash arc" visual effect.
 */
import * as THREE from 'three';
import { grips } from '../core/xr-session.js';
import { scene } from '../core/scene.js';
import { BLADE_CONFIG } from '../utils/constants.js';

/** Trail meshes per hand */
const trails = {
  left: null,
  right: null,
};

/** Trail state per hand */
const trailState = {
  left: { positions: [], widths: [], ages: [], headIndex: 0 },
  right: { positions: [], widths: [], ages: [], headIndex: 0 },
};

const MAX_SEGMENTS = BLADE_CONFIG.trailSegments;
const TRAIL_LIFETIME = BLADE_CONFIG.trailLifetime;

/**
 * Initialize trail renderers for both controllers.
 */
export function initTrails() {
  for (const hand of ['left', 'right']) {
    const trail = createTrail(hand);
    trails[hand] = trail;
    scene.add(trail);

    // Initialize state arrays
    const state = trailState[hand];
    for (let i = 0; i < MAX_SEGMENTS; i++) {
      state.positions.push(new THREE.Vector3());
      state.widths.push(0);
      state.ages.push(TRAIL_LIFETIME + 1); // Start expired
    }
  }

  console.log('[Trail] Trail renderers initialized');
}

/**
 * Create a trail mesh using BufferGeometry.
 * The trail is a triangle strip that connects blade tip positions across frames.
 */
function createTrail(hand) {
  const vertexCount = MAX_SEGMENTS * 2; // Two vertices per segment (left/right of center)
  const positions = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 4); // RGBA
  const indices = [];

  // Build triangle strip indices
  for (let i = 0; i < MAX_SEGMENTS - 1; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2;
    const d = (i + 1) * 2 + 1;

    indices.push(a, b, c);
    indices.push(b, d, c);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4));
  geometry.setIndex(indices);

  const isLeft = hand === 'left';
  const baseColor = isLeft ? new THREE.Color(0xff4466) : new THREE.Color(BLADE_CONFIG.color);

  const material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false; // Always render trail
  mesh.renderOrder = 10; // Render on top

  // Store base color for updates
  mesh.userData.baseColor = baseColor;

  return mesh;
}

/**
 * Update trail renderers — call every frame.
 * @param {number} deltaTime
 */
export function updateTrails(deltaTime) {
  for (const hand of ['left', 'right']) {
    const grip = grips[hand];
    const trail = trails[hand];
    const state = trailState[hand];

    if (!grip || !trail) continue;

    // Get blade tip position (offset from grip)
    const tipPos = new THREE.Vector3(0, 0, -BLADE_CONFIG.length);
    grip.localToWorld(tipPos);

    // Get blade "up" direction for trail width
    const bladeUp = new THREE.Vector3(1, 0, 0);
    grip.localToWorld(bladeUp);
    bladeUp.sub(grip.getWorldPosition(new THREE.Vector3())).normalize();

    // Shift all segments back (age them)
    for (let i = MAX_SEGMENTS - 1; i > 0; i--) {
      state.positions[i].copy(state.positions[i - 1]);
      state.widths[i] = state.widths[i - 1];
      state.ages[i] = state.ages[i - 1] + deltaTime;
    }

    // Set newest segment
    state.positions[0].copy(tipPos);
    state.widths[0] = BLADE_CONFIG.width * 4; // Trail is wider than blade
    state.ages[0] = 0;

    // Update geometry
    const posAttr = trail.geometry.getAttribute('position');
    const colAttr = trail.geometry.getAttribute('color');
    const baseColor = trail.userData.baseColor;

    for (let i = 0; i < MAX_SEGMENTS; i++) {
      const pos = state.positions[i];
      const age = state.ages[i];
      const t = Math.min(age / TRAIL_LIFETIME, 1.0); // 0 = new, 1 = expired

      // Width tapers off with age
      const width = state.widths[i] * (1.0 - t) * 0.5;

      // Left vertex
      const li = i * 2;
      posAttr.setXYZ(li, pos.x - bladeUp.x * width, pos.y - bladeUp.y * width, pos.z - bladeUp.z * width);

      // Right vertex
      const ri = i * 2 + 1;
      posAttr.setXYZ(ri, pos.x + bladeUp.x * width, pos.y + bladeUp.y * width, pos.z + bladeUp.z * width);

      // Color: fade alpha with age
      const alpha = Math.max(0, 1.0 - t);
      const brightness = 1.0 - t * 0.5;

      colAttr.setXYZW(li, baseColor.r * brightness, baseColor.g * brightness, baseColor.b * brightness, alpha * 0.8);
      colAttr.setXYZW(ri, baseColor.r * brightness, baseColor.g * brightness, baseColor.b * brightness, alpha * 0.8);
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    trail.geometry.computeBoundingSphere();
  }
}

/**
 * Reset all trails (e.g., on game restart).
 */
export function resetTrails() {
  for (const hand of ['left', 'right']) {
    const state = trailState[hand];
    for (let i = 0; i < MAX_SEGMENTS; i++) {
      state.positions[i].set(0, 0, 0);
      state.widths[i] = 0;
      state.ages[i] = TRAIL_LIFETIME + 1;
    }
  }
}
