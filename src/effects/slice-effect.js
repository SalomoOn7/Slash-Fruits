/**
 * slice-effect.js — Visual effects when a fruit/bomb is sliced
 * Includes: juice particles burst + split halves flying apart
 */
import * as THREE from 'three';
import { scene } from '../core/scene.js';
import { EFFECTS_CONFIG } from '../utils/constants.js';
import { randomRange } from '../utils/math-utils.js';

const activeEffects = [];

// Flash overlay for bomb hits
let flashMesh = null;
let flashAlpha = 0;

export function initEffects() {
  // Create screen flash mesh (attached to camera later or rendered as full screen quad)
  const flashGeo = new THREE.PlaneGeometry(100, 100);
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xff0000,
    transparent: true,
    opacity: 0,
    depthTest: false,
    depthWrite: false
  });
  flashMesh = new THREE.Mesh(flashGeo, flashMat);
  flashMesh.position.z = -0.1; // Close to camera
  flashMesh.renderOrder = 999;
}

/**
 * Spawn slice effect at a fruit's position.
 */
export function spawnSliceEffect(position, fruitType, sliceDir) {
  const color = fruitType.juiceColor;
  const innerColor = fruitType.innerColor;
  const radius = fruitType.radius;

  // ─── Juice Particles ────────────────────────────────
  spawnJuiceParticles(position, color, radius);

  // ─── Split Halves ───────────────────────────────────
  spawnSplitHalves(position, innerColor, fruitType.color, radius, sliceDir);
}

/**
 * Spawn bomb explosion effect.
 */
export function spawnBombEffect(position, camera) {
  // Red/orange explosion particles
  const count = 30;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const velocities = [];

  // Trigger Screen Flash
  if (camera && !flashMesh.parent) {
    camera.add(flashMesh);
  }
  flashAlpha = 1.0;

  for (let i = 0; i < count; i++) {
    positions[i * 3] = position.x;
    positions[i * 3 + 1] = position.y;
    positions[i * 3 + 2] = position.z;

    const t = Math.random();
    const c = new THREE.Color().lerpColors(
      new THREE.Color(0xff2200), new THREE.Color(0xffaa00), t
    );
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;

    velocities.push(new THREE.Vector3(
      (Math.random() - 0.5) * 6,
      (Math.random() - 0.5) * 6,
      (Math.random() - 0.5) * 6
    ));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.04,
    vertexColors: true,
    transparent: true,
    opacity: 1.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);

  activeEffects.push({
    type: 'particles',
    mesh: points,
    velocities,
    age: 0,
    lifetime: 0.8,
  });
}

/**
 * Spawn floating combo text effect.
 */
export function spawnComboTextEffect(position, text) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FFD700';
  ctx.font = 'bold 48px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  // Add stroke for visibility
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 4;
  ctx.strokeText(text, 128, 64);
  ctx.fillText(text, 128, 64);

  const texture = new THREE.CanvasTexture(canvas);
  const geo = new THREE.PlaneGeometry(0.5, 0.25);
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(position);
  mesh.position.y += 0.2; // Start slightly above fruit
  scene.add(mesh);

  activeEffects.push({
    type: 'text',
    mesh: mesh,
    age: 0,
    lifetime: 1.0, // Lives for 1 second
  });
}

function spawnJuiceParticles(position, color, radius) {
  const count = EFFECTS_CONFIG.juiceParticleCount;
  const positions = new Float32Array(count * 3);
  const velocities = [];

  for (let i = 0; i < count; i++) {
    positions[i * 3] = position.x;
    positions[i * 3 + 1] = position.y;
    positions[i * 3 + 2] = position.z;

    velocities.push(new THREE.Vector3(
      (Math.random() - 0.5) * EFFECTS_CONFIG.juiceParticleSpeed,
      (Math.random() - 0.5) * EFFECTS_CONFIG.juiceParticleSpeed,
      (Math.random() - 0.5) * EFFECTS_CONFIG.juiceParticleSpeed
    ));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: color,
    size: EFFECTS_CONFIG.juiceParticleSize,
    transparent: true,
    opacity: 1.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);

  activeEffects.push({
    type: 'particles',
    mesh: points,
    velocities,
    age: 0,
    lifetime: EFFECTS_CONFIG.juiceParticleLifetime,
  });
}

function spawnSplitHalves(position, innerColor, outerColor, radius, sliceDir) {
  for (let i = 0; i < 2; i++) {
    const halfGeo = new THREE.SphereGeometry(radius, 12, 8, 0, Math.PI);
    const materials = [
      new THREE.MeshStandardMaterial({ color: outerColor, roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ color: innerColor, roughness: 0.6, side: THREE.BackSide }),
    ];

    const half = new THREE.Mesh(halfGeo, materials[0]);

    // Inner face
    const innerHalf = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 12),
      new THREE.MeshStandardMaterial({ color: innerColor, roughness: 0.6 })
    );
    half.add(innerHalf);

    // Position at fruit location
    half.position.copy(position);

    // Flip second half
    const dir = i === 0 ? 1 : -1;
    half.rotation.y = i * Math.PI;

    scene.add(half);

    const velocity = sliceDir.clone().multiplyScalar(dir * EFFECTS_CONFIG.splitForce);
    velocity.y += randomRange(1, 2);

    activeEffects.push({
      type: 'split',
      mesh: half,
      velocity,
      rotSpeed: new THREE.Vector3(
        randomRange(-EFFECTS_CONFIG.splitRotationSpeed, EFFECTS_CONFIG.splitRotationSpeed),
        randomRange(-EFFECTS_CONFIG.splitRotationSpeed, EFFECTS_CONFIG.splitRotationSpeed),
        randomRange(-EFFECTS_CONFIG.splitRotationSpeed, EFFECTS_CONFIG.splitRotationSpeed)
      ),
      age: 0,
      lifetime: EFFECTS_CONFIG.splitLifetime,
    });
  }
}

/**
 * Update all active effects — call every frame.
 */
export function updateEffects(dt) {
  for (let i = activeEffects.length - 1; i >= 0; i--) {
    const effect = activeEffects[i];
    effect.age += dt;

    if (effect.age >= effect.lifetime) {
      scene.remove(effect.mesh);
      if (effect.mesh.geometry) effect.mesh.geometry.dispose();
      if (effect.mesh.material) {
        if (Array.isArray(effect.mesh.material)) {
          effect.mesh.material.forEach(m => m.dispose());
        } else {
          effect.mesh.material.dispose();
        }
      }
      activeEffects.splice(i, 1);
      continue;
    }

    const t = effect.age / effect.lifetime;

    if (effect.type === 'particles') {
      const posAttr = effect.mesh.geometry.getAttribute('position');
      for (let j = 0; j < effect.velocities.length; j++) {
        const v = effect.velocities[j];
        v.y -= 9.8 * dt;
        posAttr.setX(j, posAttr.getX(j) + v.x * dt);
        posAttr.setY(j, posAttr.getY(j) + v.y * dt);
        posAttr.setZ(j, posAttr.getZ(j) + v.z * dt);
      }
      posAttr.needsUpdate = true;
      effect.mesh.material.opacity = 1.0 - t;
    }

    if (effect.type === 'split') {
      effect.velocity.y -= 9.8 * dt;
      effect.mesh.position.add(effect.velocity.clone().multiplyScalar(dt));
      effect.mesh.rotation.x += effect.rotSpeed.x * dt;
      effect.mesh.rotation.y += effect.rotSpeed.y * dt;
      effect.mesh.rotation.z += effect.rotSpeed.z * dt;
      effect.mesh.scale.setScalar(1.0 - t * 0.5);
      if (effect.mesh.material.opacity !== undefined) {
        effect.mesh.material.opacity = 1.0 - t;
        effect.mesh.material.transparent = true;
      }
    }

    if (effect.type === 'text') {
      effect.mesh.position.y += dt * 0.5; // Float up
      effect.mesh.scale.setScalar(1.0 + t * 0.5); // Grow slightly
      if (effect.mesh.material.opacity !== undefined) {
        effect.mesh.material.opacity = 1.0 - Math.pow(t, 2); // Fade out faster at end
      }
      // Always face the camera
      if (scene.children.length > 0) {
        const camera = scene.children.find(c => c.isPerspectiveCamera);
        if (camera) {
          effect.mesh.lookAt(camera.position);
        }
      }
    }
  }

  // Update screen flash
  if (flashAlpha > 0 && flashMesh) {
    flashAlpha -= dt * 2.0; // Fade out over 0.5s
    if (flashAlpha < 0) flashAlpha = 0;
    flashMesh.material.opacity = flashAlpha * 0.8;
    if (flashAlpha === 0 && flashMesh.parent) {
      flashMesh.parent.remove(flashMesh);
    }
  }
}

export function clearEffects() {
  for (const effect of activeEffects) {
    scene.remove(effect.mesh);
    if (effect.mesh.geometry) effect.mesh.geometry.dispose();
  }
  activeEffects.length = 0;
}
