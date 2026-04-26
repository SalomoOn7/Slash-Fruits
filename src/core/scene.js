/**
 * scene.js — Three.js Scene, Camera, Renderer, and Lighting setup
 */
import * as THREE from 'three';

/** The main Three.js scene */
export const scene = new THREE.Scene();

/** Perspective camera (used for non-VR preview; WebXR overrides in VR) */
export const camera = new THREE.PerspectiveCamera(
  70,
  window.innerWidth / window.innerHeight,
  0.01,
  100
);
camera.position.set(0, 1.6, 3); // Standing height, slightly back

/** WebGL Renderer */
export const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
});

/**
 * Initialize the renderer and scene environment.
 * Call this once at startup.
 */
export function initScene(container) {
  // ─── Renderer Config ────────────────────────────────
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Enable WebXR
  renderer.xr.enabled = true;

  // Append canvas to container
  container.appendChild(renderer.domElement);

  // ─── Lighting ───────────────────────────────────────

  // Ambient light — soft overall illumination
  const ambientLight = new THREE.AmbientLight(0x404060, 0.6);
  scene.add(ambientLight);

  // Hemisphere light — sky/ground color blending
  const hemiLight = new THREE.HemisphereLight(0x7ec8e3, 0x3a2e5c, 0.5);
  hemiLight.position.set(0, 10, 0);
  scene.add(hemiLight);

  // Directional light — main "sun" with shadows
  const dirLight = new THREE.DirectionalLight(0xfff4e6, 1.0);
  dirLight.position.set(5, 8, 5);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 1024;
  dirLight.shadow.mapSize.height = 1024;
  dirLight.shadow.camera.near = 0.5;
  dirLight.shadow.camera.far = 25;
  dirLight.shadow.camera.left = -5;
  dirLight.shadow.camera.right = 5;
  dirLight.shadow.camera.top = 5;
  dirLight.shadow.camera.bottom = -5;
  scene.add(dirLight);

  // Accent point light — warm glow below
  const accentLight = new THREE.PointLight(0xff6b35, 0.4, 10);
  accentLight.position.set(0, -1, 0);
  scene.add(accentLight);

  // ─── Background / Skybox ────────────────────────────
  setupBackground();

  // ─── Resize Handler ─────────────────────────────────
  window.addEventListener('resize', onWindowResize);

  return { scene, camera, renderer };
}

/**
 * Create a wooden cutting board background and ambient particles.
 */
function setupBackground() {
  // Create wood texture using canvas
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  
  // Base wood color
  ctx.fillStyle = '#C19A6B';
  ctx.fillRect(0, 0, 512, 512);
  
  // Wood grain lines
  for (let i = 0; i < 200; i++) {
    ctx.beginPath();
    const x = Math.random() * 512;
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(
      x + (Math.random() - 0.5) * 50, 170,
      x + (Math.random() - 0.5) * 50, 340,
      x + (Math.random() - 0.5) * 20, 512
    );
    ctx.lineWidth = Math.random() * 3 + 1;
    ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(139, 90, 43, 0.4)' : 'rgba(160, 82, 45, 0.3)';
    ctx.stroke();
  }
  
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 2);

  // Background wall (cutting board)
  const wallGeo = new THREE.PlaneGeometry(40, 25);
  const wallMat = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.9,
    metalness: 0.05,
  });
  const wallMesh = new THREE.Mesh(wallGeo, wallMat);
  wallMesh.position.set(0, 2, -6);
  scene.add(wallMesh);

  // Floor (optional to ground the player)
  const floorGeo = new THREE.PlaneGeometry(40, 40);
  const floorMesh = new THREE.Mesh(floorGeo, wallMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, -1, 0);
  scene.add(floorMesh);

  // Ambient floating particles for depth
  const particleCount = 200;
  const positions = new Float32Array(particleCount * 3);
  const sizes = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 30;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 20;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 30;
    sizes[i] = Math.random() * 0.08 + 0.02;
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particleGeo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

  const particleMat = new THREE.PointsMaterial({
    color: 0xffeebb, // warmer particles
    size: 0.05,
    transparent: true,
    opacity: 0.4,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const particleSystem = new THREE.Points(particleGeo, particleMat);
  particleSystem.userData.isAmbientParticles = true;
  scene.add(particleSystem);

  // Subtle fog matching the wood theme
  scene.fog = new THREE.FogExp2(0x2a1a10, 0.02);
}

/**
 * Handle window resize (non-VR only; XR handles its own viewport).
 */
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
