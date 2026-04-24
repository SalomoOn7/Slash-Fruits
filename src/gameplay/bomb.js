/**
 * bomb.js — Bomb obstacle class
 *
 * Bombs look dangerous: dark sphere with red glow, pulsing fuse particles.
 * If sliced → player loses a life. Must be avoided!
 */
import * as THREE from 'three';
import { BOMB_CONFIG, PHYSICS } from '../utils/constants.js';
import { randomRange } from '../utils/math-utils.js';
import { loadedAssets } from '../core/asset-loader.js';

/**
 * Create a bomb mesh.
 * @returns {THREE.Group}
 */
export function createBombMesh() {
  const group = new THREE.Group();

  let body;
  if (loadedAssets.bomb) {
    body = loadedAssets.bomb.clone();
    
    const box = new THREE.Box3().setFromObject(body);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = (BOMB_CONFIG.radius * 2) / maxDim;
    body.scale.set(scale, scale, scale);
    group.add(body);
  } else {
    // Main bomb body — dark sphere
    const bodyGeo = new THREE.SphereGeometry(BOMB_CONFIG.radius, 16, 12);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: BOMB_CONFIG.color,
      roughness: 0.3,
      metalness: 0.7,
      emissive: 0x110000,
      emissiveIntensity: 0.3,
    });
    body = new THREE.Mesh(bodyGeo, bodyMat);
    body.castShadow = true;
    group.add(body);

    // Warning icon — "X" cross on the bomb
    const crossMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const bar1Geo = new THREE.BoxGeometry(BOMB_CONFIG.radius * 0.8, 0.008, 0.008);
    const bar1 = new THREE.Mesh(bar1Geo, crossMat);
    bar1.rotation.z = Math.PI / 4;
    bar1.position.z = BOMB_CONFIG.radius * 1.01;
    group.add(bar1);

    const bar2Geo = new THREE.BoxGeometry(BOMB_CONFIG.radius * 0.8, 0.008, 0.008);
    const bar2 = new THREE.Mesh(bar2Geo, crossMat);
    bar2.rotation.z = -Math.PI / 4;
    bar2.position.z = BOMB_CONFIG.radius * 1.01;
    group.add(bar2);
  }

  // Red danger glow aura
  const glowGeo = new THREE.SphereGeometry(BOMB_CONFIG.radius * 1.4, 12, 8);
  const glowMat = new THREE.MeshBasicMaterial({
    color: BOMB_CONFIG.glowColor,
    transparent: true,
    opacity: 0.15,
    side: THREE.BackSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const glow = new THREE.Mesh(glowGeo, glowMat);
  group.add(glow);

  // Fuse "spark" — small bright point on top
  const fuseGeo = new THREE.SphereGeometry(0.015, 8, 8);
  const fuseMat = new THREE.MeshBasicMaterial({
    color: 0xff4400,
    emissive: 0xff4400,
  });
  const fuse = new THREE.Mesh(fuseGeo, fuseMat);
  fuse.position.set(0, BOMB_CONFIG.radius * 0.9, 0);
  group.add(fuse);

  // Fuse point light
  const fuseLight = new THREE.PointLight(0xff4400, 0.5, 0.5);
  fuseLight.position.copy(fuse.position);
  group.add(fuseLight);

  // We don't add the cross icon if it's a loaded model since it probably has its own texture

  // Store bomb data
  group.userData.isBomb = true;
  group.userData.isFruit = false;
  group.userData.isSliced = false;
  group.userData.velocity = new THREE.Vector3();
  group.userData.rotationAxis = new THREE.Vector3(
    Math.random() - 0.5,
    Math.random() - 0.5,
    Math.random() - 0.5
  ).normalize();
  group.userData.rotationSpeed = randomRange(PHYSICS.rotationSpeedMin, PHYSICS.rotationSpeedMax);
  group.userData.pulseTime = 0;

  // Store glow reference for pulsing
  group.userData._glowMesh = glow;
  group.userData._fuseMesh = fuse;

  return group;
}

/**
 * Reset a bomb for pool reuse.
 * @param {THREE.Group} group
 */
export function resetBomb(group) {
  group.visible = false;
  group.userData.isSliced = false;
  group.userData.velocity.set(0, 0, 0);
  group.position.set(0, -10, 0);
  group.rotation.set(0, 0, 0);
  group.userData.pulseTime = 0;
}

/**
 * Launch a bomb with trajectory.
 * @param {THREE.Group} group
 * @param {THREE.Vector3} position
 * @param {THREE.Vector3} velocity
 */
export function launchBomb(group, position, velocity) {
  group.position.copy(position);
  group.userData.velocity.copy(velocity);
  group.userData.isSliced = false;
  group.visible = true;
  group.userData.pulseTime = 0;

  group.userData.rotationAxis.set(
    Math.random() - 0.5,
    Math.random() - 0.5,
    Math.random() - 0.5
  ).normalize();
  group.userData.rotationSpeed = randomRange(PHYSICS.rotationSpeedMin, PHYSICS.rotationSpeedMax);
}

/**
 * Update bomb physics + pulsing glow.
 * @param {THREE.Group} group
 * @param {number} dt
 * @returns {boolean} true if should despawn
 */
export function updateBomb(group, dt) {
  if (!group.visible || group.userData.isSliced) return false;

  const vel = group.userData.velocity;

  // Gravity
  vel.y += PHYSICS.gravity * dt;

  // Position
  group.position.x += vel.x * dt;
  group.position.y += vel.y * dt;
  group.position.z += vel.z * dt;

  // Spin
  const axis = group.userData.rotationAxis;
  const speed = group.userData.rotationSpeed;
  group.rotateOnAxis(axis, speed * dt);

  // Pulsing glow effect
  group.userData.pulseTime += dt;
  const pulse = Math.sin(group.userData.pulseTime * 8) * 0.5 + 0.5;
  const glowMesh = group.userData._glowMesh;
  if (glowMesh) {
    glowMesh.material.opacity = 0.1 + pulse * 0.2;
    glowMesh.scale.setScalar(1.0 + pulse * 0.15);
  }

  // Fuse spark flicker
  const fuseMesh = group.userData._fuseMesh;
  if (fuseMesh) {
    fuseMesh.material.color.setHex(pulse > 0.5 ? 0xff6600 : 0xff2200);
  }

  // Despawn check
  if (group.position.y < PHYSICS.despawnY) {
    return true;
  }

  return false;
}
