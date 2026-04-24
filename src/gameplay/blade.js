/**
 * blade.js — Visual blade (katana) attached to VR controllers
 *
 * Creates a glowing blade mesh that extends from each controller grip,
 * with dynamic glow intensity based on movement speed.
 */
import * as THREE from 'three';
import { scene } from '../core/scene.js';
import { grips } from '../core/xr-session.js';
import { BLADE_CONFIG } from '../utils/constants.js';

/** Blade meshes for each hand */
const blades = {
  left: null,
  right: null,
};

/** Blade glow meshes */
const glows = {
  left: null,
  right: null,
};

/**
 * Create the blade visuals for both controllers.
 * Replaces the temporary indicator from xr-session.js.
 */
export function initBlades() {
  for (const hand of ['left', 'right']) {
    const grip = grips[hand];
    if (!grip) continue;

    // Remove temporary indicator
    const toRemove = [];
    grip.traverse((child) => {
      if (child.isMesh) toRemove.push(child);
    });
    toRemove.forEach((child) => grip.remove(child));

    // Create blade
    const blade = createBlade(hand);
    blades[hand] = blade;
    grip.add(blade);
  }

  console.log('[Blade] Blades initialized');
}

/**
 * Update blade glow intensity based on controller velocity.
 * Called from xr-session connected event for late-binding.
 */
export function attachBladeToGrip(hand) {
  const grip = grips[hand];
  if (!grip || blades[hand]) return;

  // Remove temporary indicator
  const toRemove = [];
  grip.traverse((child) => {
    if (child.isMesh) toRemove.push(child);
  });
  toRemove.forEach((child) => grip.remove(child));

  const blade = createBlade(hand);
  blades[hand] = blade;
  grip.add(blade);

  console.log(`[Blade] Blade attached to ${hand} controller`);
}

/**
 * Update blade glow based on movement velocity.
 * @param {'left'|'right'} hand
 * @param {number} velocity - m/s
 */
export function updateBladeGlow(hand, velocity) {
  const glow = glows[hand];
  if (!glow) return;

  // Intensity ramps from 0.3 (idle) to 2.0 (fast swipe)
  const intensity = THREE.MathUtils.lerp(0.3, 2.0, Math.min(velocity / 5.0, 1.0));
  glow.material.emissiveIntensity = intensity;
  glow.material.opacity = THREE.MathUtils.lerp(0.3, 0.8, Math.min(velocity / 5.0, 1.0));

  // Scale blade width slightly when moving fast
  const scaleX = THREE.MathUtils.lerp(1.0, 1.5, Math.min(velocity / 5.0, 1.0));
  glow.scale.x = scaleX;
}

/**
 * Create a single blade mesh group.
 */
function createBlade(hand) {
  const group = new THREE.Group();

  // ─── Main Blade ─────────────────────────────────────
  const bladeGeo = new THREE.BoxGeometry(
    BLADE_CONFIG.width,
    BLADE_CONFIG.length,
    BLADE_CONFIG.width * 0.3
  );
  // Offset so blade extends forward from grip
  bladeGeo.translate(0, BLADE_CONFIG.length / 2, 0);
  // Rotate so it points forward (along -Z)
  bladeGeo.rotateX(-Math.PI / 2);

  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xccddff,
    metalness: 0.95,
    roughness: 0.05,
    envMapIntensity: 1.5,
  });
  const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
  group.add(bladeMesh);

  // ─── Blade Glow (outer aura) ────────────────────────
  const glowGeo = new THREE.BoxGeometry(
    BLADE_CONFIG.width * 3,
    BLADE_CONFIG.length,
    BLADE_CONFIG.width * 2
  );
  glowGeo.translate(0, BLADE_CONFIG.length / 2, 0);
  glowGeo.rotateX(-Math.PI / 2);

  const isLeft = hand === 'left';
  const glowColor = isLeft ? 0xff4466 : BLADE_CONFIG.glowColor;

  const glowMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 0.5,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const glowMesh = new THREE.Mesh(glowGeo, glowMat);
  glows[hand] = glowMesh;
  group.add(glowMesh);

  // ─── Handle / Guard ─────────────────────────────────
  const guardGeo = new THREE.TorusGeometry(0.02, 0.005, 8, 16);
  guardGeo.rotateX(Math.PI / 2);
  const guardMat = new THREE.MeshStandardMaterial({
    color: 0xffd700,
    metalness: 0.9,
    roughness: 0.1,
    emissive: 0xffd700,
    emissiveIntensity: 0.2,
  });
  const guard = new THREE.Mesh(guardGeo, guardMat);
  group.add(guard);

  // ─── Point light at blade tip ───────────────────────
  const tipLight = new THREE.PointLight(glowColor, 0.3, 0.5);
  tipLight.position.set(0, 0, -BLADE_CONFIG.length);
  group.add(tipLight);

  return group;
}

/**
 * Get the blade group for a hand.
 */
export function getBlade(hand) {
  return blades[hand];
}
