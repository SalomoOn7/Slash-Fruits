/**
 * asset-loader.js — Asynchronous loading of 3D models (GLTF/GLB)
 */
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

// Cache for loaded geometry/materials
export const loadedAssets = {
  fruits: {},
  bomb: null
};

/**
 * Attempt to load an optional GLB model.
 * @param {string} url - Path to the .glb file
 * @returns {Promise<THREE.Object3D|null>} - Returns the loaded object or null if failed
 */
export async function loadGLB(url) {
  return new Promise((resolve) => {
    loader.load(
      url,
      (gltf) => {
        console.log(`[AssetLoader] Loaded: ${url}`);
        
        // Find the first mesh in the scene
        let mesh = null;
        gltf.scene.traverse((child) => {
          if (child.isMesh && !mesh) {
            mesh = child.clone();
          }
        });
        
        resolve(mesh);
      },
      undefined,
      (error) => {
        // Suppress error since these are optional assets
        // console.warn(`[AssetLoader] Optional asset not found: ${url}`);
        resolve(null);
      }
    );
  });
}

/**
 * Load all optional game models.
 * If they exist in public/models/, they will be used. Otherwise, procedural shapes are used.
 */
export async function loadAllAssets() {
  // Load bomb
  loadedAssets.bomb = await loadGLB('/models/bomb.glb');
  
  // Load fruits
  const fruitNames = ['watermelon', 'orange', 'apple', 'banana', 'grape', 'kiwi'];
  for (const name of fruitNames) {
    loadedAssets.fruits[name] = await loadGLB(`/models/${name}.glb`);
  }
}
