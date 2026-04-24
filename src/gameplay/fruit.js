/**
 * fruit.js — Fruit class with procedural mesh and parabolic trajectory
 *
 * Each fruit has:
 * - A sphere mesh with outer color and inner color (visible when sliced)
 * - Parabolic physics (velocity + gravity)
 * - Spin animation
 * - Sliceable state management
 */
import * as THREE from 'three';
import { FRUIT_TYPES, PHYSICS } from '../utils/constants.js';
import { randomRange, randomItem } from '../utils/math-utils.js';
import { loadedAssets } from '../core/asset-loader.js';

/**
 * Create a fruit mesh.
 * @param {object} [typeOverride] - Specific fruit type from FRUIT_TYPES, or random
 * @returns {THREE.Mesh}
 */
export function createFruitMesh(typeOverride) {
  const type = typeOverride || randomItem(FRUIT_TYPES);

  let mesh;
  const loadedModel = loadedAssets.fruits[type.name];

  if (loadedModel) {
    // Use the custom 3D model
    mesh = loadedModel.clone();
    
    // Scale it to match the expected physics radius roughly
    const box = new THREE.Box3().setFromObject(mesh);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = (type.radius * 2) / maxDim;
    mesh.scale.set(scale, scale, scale);
    
    // Create a pivot group so physics rotation works cleanly
    const group = new THREE.Group();
    mesh.position.set(0, 0, 0); // Center
    group.add(mesh);
    mesh = group;

  } else {
    // Fallback: Procedural sphere
    const geometry = new THREE.SphereGeometry(type.radius, 16, 12);
    const material = new THREE.MeshStandardMaterial({
      color: type.color,
      roughness: 0.4,
      metalness: 0.1,
      flatShading: false,
    });

    mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;

    // Add a small specular highlight sphere (makes it look juicy)
    const highlightGeo = new THREE.SphereGeometry(type.radius * 0.3, 8, 8);
    const highlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.3,
      roughness: 0.0,
      metalness: 0.0,
    });
    const highlight = new THREE.Mesh(highlightGeo, highlightMat);
    highlight.position.set(type.radius * 0.3, type.radius * 0.3, type.radius * 0.3);
    mesh.add(highlight);
  }

  // Store fruit data on the mesh for later access
  mesh.userData.fruitType = type;
  mesh.userData.isFruit = true;
  mesh.userData.isBomb = false;
  mesh.userData.isSliced = false;

  // Physics state
  mesh.userData.velocity = new THREE.Vector3();
  mesh.userData.rotationAxis = new THREE.Vector3(
    Math.random() - 0.5,
    Math.random() - 0.5,
    Math.random() - 0.5
  ).normalize();
  mesh.userData.rotationSpeed = randomRange(PHYSICS.rotationSpeedMin, PHYSICS.rotationSpeedMax);

  return mesh;
}

/**
 * Reset a fruit mesh to be reused from the pool.
 * @param {THREE.Mesh} mesh
 */
export function resetFruit(mesh) {
  mesh.visible = false;
  mesh.userData.isSliced = false;
  mesh.userData.velocity.set(0, 0, 0);
  mesh.position.set(0, -10, 0); // Off-screen
  mesh.rotation.set(0, 0, 0);
  mesh.scale.set(1, 1, 1);

  // Reassign random type
  const type = randomItem(FRUIT_TYPES);
  mesh.userData.fruitType = type;
  
  // If it's a procedural mesh, update color. If it's a GLB, color is baked in.
  if (mesh.isMesh && mesh.material && mesh.material.color) {
    mesh.material.color.setHex(type.color);
  }
}

/**
 * Launch a fruit with parabolic trajectory parameters.
 * @param {THREE.Mesh} mesh
 * @param {THREE.Vector3} position - Start position
 * @param {THREE.Vector3} velocity - Initial velocity
 */
export function launchFruit(mesh, position, velocity) {
  mesh.position.copy(position);
  mesh.userData.velocity.copy(velocity);
  mesh.userData.isSliced = false;
  mesh.visible = true;

  // Randomize rotation
  mesh.userData.rotationAxis.set(
    Math.random() - 0.5,
    Math.random() - 0.5,
    Math.random() - 0.5
  ).normalize();
  mesh.userData.rotationSpeed = randomRange(PHYSICS.rotationSpeedMin, PHYSICS.rotationSpeedMax);
}

/**
 * Update a fruit's physics (position, rotation, gravity).
 * @param {THREE.Mesh} mesh
 * @param {number} dt - Delta time in seconds
 * @returns {boolean} - True if fruit should be despawned (fell below threshold)
 */
export function updateFruit(mesh, dt) {
  if (!mesh.visible || mesh.userData.isSliced) return false;

  const vel = mesh.userData.velocity;

  // Apply gravity
  vel.y += PHYSICS.gravity * dt;

  // Update position
  mesh.position.x += vel.x * dt;
  mesh.position.y += vel.y * dt;
  mesh.position.z += vel.z * dt;

  // Spin
  const axis = mesh.userData.rotationAxis;
  const speed = mesh.userData.rotationSpeed;
  mesh.rotateOnAxis(axis, speed * dt);

  // Check despawn
  if (mesh.position.y < PHYSICS.despawnY) {
    return true; // Signal to despawn
  }

  return false;
}
