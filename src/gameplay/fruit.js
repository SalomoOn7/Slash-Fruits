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
 * @returns {THREE.Group}
 */
export function createFruitMesh(typeOverride) {
  const initialType = typeOverride || randomItem(FRUIT_TYPES);
  
  const group = new THREE.Group();
  group.userData.fruitMeshes = {};

  FRUIT_TYPES.forEach(type => {
    let mesh;
    const loadedModel = loadedAssets.fruits[type.name];

    if (loadedModel) {
      // Use the custom 3D model
      mesh = loadedModel.clone();
      const box = new THREE.Box3().setFromObject(mesh);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z);
      const scale = (type.radius * 2) / maxDim;
      mesh.scale.set(scale, scale, scale);
      
      const pivot = new THREE.Group();
      mesh.position.set(0, 0, 0);
      pivot.add(mesh);
      mesh = pivot;

    } else {
      // Fallback: Procedural shapes based on fruit type
      let geometry;
      let isWatermelon = false;
      
      if (type.name === 'banana') {
        // Curved shape for banana
        class BananaCurve extends THREE.Curve {
          getPoint(t, optionalTarget = new THREE.Vector3()) {
            const x = (t - 0.5) * 0.2;
            const y = Math.sin(t * Math.PI) * 0.05;
            return optionalTarget.set(x, y, 0);
          }
        }
        geometry = new THREE.TubeGeometry(new BananaCurve(), 12, type.radius * 0.4, 8, false);
        geometry.center();
        geometry.scale(1.5, 1.5, 1.5);
      } else if (type.name === 'watermelon') {
        geometry = new THREE.SphereGeometry(type.radius, 16, 16);
        geometry.scale(1.2, 0.9, 1.0);
        isWatermelon = true;
      } else if (type.name === 'apple') {
        geometry = new THREE.SphereGeometry(type.radius, 16, 16);
        const pos = geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const y = pos.getY(i);
          if (y > type.radius * 0.5) pos.setY(i, y - type.radius * 0.1);
          else if (y < -type.radius * 0.5) pos.setY(i, y + type.radius * 0.1);
        }
        geometry.computeVertexNormals();
      } else if (type.name === 'kiwi') {
        geometry = new THREE.SphereGeometry(type.radius, 16, 12);
        geometry.scale(1.2, 0.8, 0.8);
      } else if (type.name === 'grape') {
        geometry = new THREE.SphereGeometry(type.radius, 12, 12);
        geometry.scale(1.0, 1.2, 1.0);
      } else {
        geometry = new THREE.SphereGeometry(type.radius, 16, 16);
      }

      const material = new THREE.MeshStandardMaterial({
        color: type.color,
        roughness: type.name === 'orange' || type.name === 'kiwi' ? 0.8 : 0.3,
        metalness: 0.1,
        flatShading: false,
      });

      // Procedural texture for watermelon stripes
      if (isWatermelon) {
         const canvas = document.createElement('canvas');
         canvas.width = 128; canvas.height = 128;
         const ctx = canvas.getContext('2d');
         ctx.fillStyle = '#2ecc71'; ctx.fillRect(0, 0, 128, 128);
         ctx.fillStyle = '#27ae60';
         for(let i=0; i<6; i++) ctx.fillRect(i * 21, 0, 10, 128);
         const tex = new THREE.CanvasTexture(canvas);
         material.map = tex;
         material.color = new THREE.Color(0xffffff); // Use texture color completely
      }

      mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true;

      // Extra details: Stems
      if (type.name === 'apple' || type.name === 'orange') {
        const stemGeo = new THREE.CylinderGeometry(type.radius * 0.05, type.radius * 0.05, type.radius * 0.3);
        const stemMat = new THREE.MeshStandardMaterial({ color: 0x4a3b2c });
        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.position.set(0, type.radius * 0.9, 0);
        mesh.add(stem);
      } else if (!isWatermelon && type.name !== 'kiwi' && type.name !== 'banana') {
        // Specular highlight for smooth shiny fruits
        const highlightGeo = new THREE.SphereGeometry(type.radius * 0.3, 8, 8);
        const highlightMat = new THREE.MeshStandardMaterial({
          color: 0xffffff, transparent: true, opacity: 0.3, roughness: 0.0, metalness: 0.0,
        });
        const highlight = new THREE.Mesh(highlightGeo, highlightMat);
        highlight.position.set(type.radius * 0.3, type.radius * 0.3, type.radius * 0.3);
        mesh.add(highlight);
      }
    }

    mesh.visible = (type.name === initialType.name);
    group.add(mesh);
    group.userData.fruitMeshes[type.name] = mesh;
  });

  group.userData.fruitType = initialType;
  group.userData.isFruit = true;
  group.userData.isBomb = false;
  group.userData.isSliced = false;

  // Physics state
  group.userData.velocity = new THREE.Vector3();
  group.userData.rotationAxis = new THREE.Vector3(
    Math.random() - 0.5,
    Math.random() - 0.5,
    Math.random() - 0.5
  ).normalize();
  group.userData.rotationSpeed = randomRange(PHYSICS.rotationSpeedMin, PHYSICS.rotationSpeedMax);

  return group;
}

/**
 * Reset a fruit group to be reused from the pool.
 * @param {THREE.Group} group
 */
export function resetFruit(group) {
  group.visible = false;
  group.userData.isSliced = false;
  group.userData.velocity.set(0, 0, 0);
  group.position.set(0, -10, 0); // Off-screen
  group.rotation.set(0, 0, 0);
  group.scale.set(1, 1, 1);

  // Reassign random type
  const type = randomItem(FRUIT_TYPES);
  group.userData.fruitType = type;
  
  // Toggle the right mesh
  for (const name in group.userData.fruitMeshes) {
    group.userData.fruitMeshes[name].visible = (name === type.name);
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
