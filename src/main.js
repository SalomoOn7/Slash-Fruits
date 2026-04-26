/**
 * main.js — Entry point for Fruit Slice VR
 *
 * Wires together all game systems:
 * Scene → XR Controllers → Blade → Slicer → Spawner → Score → HUD → Menu
 */
import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { initScene, renderer, camera } from './core/scene.js';
import { initXRControllers, onXREvent, triggerHaptic } from './core/xr-session.js';
import { startRenderLoop, startGameplay, pauseGameplay, registerUpdate } from './core/game-loop.js';
import { attachBladeToGrip } from './gameplay/blade.js';
import { updateSlicer, onSlice, clearSliceableObjects, resetSlicer } from './gameplay/slicer.js';
import { initTrails, updateTrails, resetTrails } from './effects/trail-renderer.js';
import { initSpawner, updateSpawner, resetSpawner, getFruitPool, getBombPool } from './gameplay/fruit-spawner.js';
import {
  addScore, loseLife, updateTimer, resetScore,
  onScoreChange, onComboChange, onLivesChange, onGameOver, onTimerChange,
  isGameFinished, getMultiplier
} from './gameplay/score-manager.js';
import { initEffects, spawnSliceEffect, spawnBombEffect, updateEffects, clearEffects, spawnComboTextEffect } from './effects/slice-effect.js';
import { initAudio, startMusic, stopMusic, playSound } from './audio/audio-manager.js';
import { loadAllAssets } from './core/asset-loader.js';
import { initHUD, updateHUDScore, updateHUDCombo, updateHUDLives, updateHUDTimer, updateHUDTick, resetHUD, setHUDVisible } from './ui/hud.js';
import { initMenus, showStartMenu, hideAllMenus, showGameOver, onStartGame, onRestartGame, handleMenuSelect } from './ui/menu.js';

let gameStarted = false;

async function init() {
  const container = document.getElementById('app');

  // 1. Scene
  initScene(container);

  // 2. XR Controllers
  initXRControllers();

  // 3. VR Button
  const vrButton = VRButton.createButton(renderer);
  document.body.appendChild(vrButton);

  // 4. Initialize game systems
  initTrails();
  initSpawner();
  initHUD();
  initMenus();
  initEffects();
  initAudio();

  // 5. Attach blades when controllers connect
  onXREvent('onConnected', (inputSource, index) => {
    const hand = inputSource.handedness;
    if (hand === 'left' || hand === 'right') {
      attachBladeToGrip(hand);
    }
  });

  // 6. Menu interaction via select
  onXREvent('onSelectStart', (event) => {
    if (!gameStarted || isGameFinished()) {
      handleMenuSelect(0);
      handleMenuSelect(1);
    }
  });

  // 7. Wire slice detection callback
  onSlice((hitObject, sliceDir, velocity, hand) => {
    if (!gameStarted || isGameFinished()) return;

    const isBomb = hitObject.userData.isBomb;

    if (isBomb) {
      // Bomb sliced → lose life!
      const parentBomb = hitObject.userData.parentBomb || hitObject;
      parentBomb.userData.isSliced = true;
      parentBomb.visible = false;
      spawnBombEffect(hitObject.getWorldPosition(new THREE.Vector3()), camera);
      playSound('bomb');
      triggerHaptic(hand, 1.0, 200);
      loseLife('bomb');

      // Release bomb from pool
      const bombPool = getBombPool();
      if (bombPool) bombPool.release(parentBomb);
    } else {
      // Fruit sliced → score!
      const fruitType = hitObject.userData.fruitType;
      hitObject.userData.isSliced = true;
      hitObject.visible = false;
      const pos = hitObject.position.clone();
      spawnSliceEffect(pos, fruitType, sliceDir);
      playSound('slash', 0.8 + Math.min(velocity / 10, 0.4));
      playSound('splash');
      addScore(fruitType.score);
      
      const currentMultiplier = getMultiplier();
      if (currentMultiplier > 1) {
        spawnComboTextEffect(pos, `Combo x${currentMultiplier}!`);
      }

      // Release fruit from pool
      const fruitPool = getFruitPool();
      if (fruitPool) fruitPool.release(hitObject);
    }
  });

  // 8. Wire score callbacks to HUD
  onScoreChange((score) => updateHUDScore(score));
  onComboChange((combo, mult) => updateHUDCombo(combo, mult));
  onLivesChange((lives) => updateHUDLives(lives));
  onTimerChange((time) => updateHUDTimer(time));
  onGameOver((score, highScore, reason) => {
    pauseGameplay();
    gameStarted = false;
    setHUDVisible(false);
    
    // Update HTML menu instead of 3D menu
    const title = document.getElementById('menu-title');
    const subtitle = document.getElementById('menu-subtitle');
    const btn = document.getElementById('custom-start-btn');
    
    if (title) title.innerHTML = reason === 'bomb' ? '💣 BOOM!' : '⏱ TIME\'S UP!';
    if (subtitle) {
      const isNew = score >= highScore && score > 0;
      subtitle.innerHTML = `Score: ${score} <br/> <span style="color:${isNew ? '#ffd700' : '#8888bb'}">${isNew ? '🏆 NEW HIGH SCORE!' : 'Best: ' + highScore}</span>`;
    }
    if (btn) btn.innerHTML = 'PLAY AGAIN';
    
    // Auto-quit VR session
    const session = renderer.xr.getSession();
    if (session) {
      session.end();
    } else {
      const htmlMenu = document.getElementById('html-menu');
      if (htmlMenu) htmlMenu.classList.remove('hidden');
    }
  });

  // 9. Menu callbacks
  onStartGame(() => startGame());
  onRestartGame(() => startGame());

  // 10. Register main game update
  registerUpdate(gameUpdate);

  // 11. XR session events
  renderer.xr.addEventListener('sessionstart', () => {
    // Memulai game secara otomatis saat masuk VR (menggantikan menu 3D Start)
    setHUDVisible(true);
    startGame();
  });

  renderer.xr.addEventListener('sessionend', () => {
    // Jika game masih berjalan saat keluar (keluar manual), reset tampilan HTML ke semula
    if (gameStarted) {
      const title = document.getElementById('menu-title');
      const subtitle = document.getElementById('menu-subtitle');
      const btn = document.getElementById('custom-start-btn');
      if (title) title.innerHTML = '🍉 Fruit Slice VR';
      if (subtitle) subtitle.innerHTML = 'Slash fruits, dodge bombs!';
      if (btn) btn.innerHTML = 'START GAME';
    }

    pauseGameplay();
    gameStarted = false;
    stopMusic();
    
    // Tampilkan kembali tombol Start / layar HTML saat keluar dari VR
    const htmlMenu = document.getElementById('html-menu');
    if (htmlMenu) {
      htmlMenu.classList.remove('hidden');
    }
  });

  // 12. Load assets (GLTF models)
  await loadAllAssets();

  // 13. Hide loading screen and show HTML Start Menu
  const loadingOverlay = document.getElementById('loading-overlay');
  if (loadingOverlay) {
    loadingOverlay.classList.add('hidden');
    setTimeout(() => {
      loadingOverlay.remove();
      // Tampilkan menu HTML kita
      const htmlMenu = document.getElementById('html-menu');
      if (htmlMenu) htmlMenu.classList.remove('hidden');
    }, 600);
  }

  // 14. Custom Start Button logic
  const customStartBtn = document.getElementById('custom-start-btn');
  if (customStartBtn) {
    customStartBtn.addEventListener('click', () => {
      // Sembunyikan menu HTML
      document.getElementById('html-menu').classList.add('hidden');
      // Trigger WebXR Button yang asli secara otomatis
      const vrBtn = document.getElementById('VRButton');
      if (vrBtn) vrBtn.click();
    });
  }

  // 13. Start render loop
  startRenderLoop();
  console.log('[Main] 🍉 Fruit Slice VR is ready!');
}

function startGame() {
  resetScore();
  resetSpawner();
  resetSlicer();
  resetTrails();
  clearEffects();
  clearSliceableObjects();
  resetHUD();

  hideAllMenus();
  setHUDVisible(true);
  gameStarted = true;
  startGameplay();
  startMusic();
  console.log('[Main] Game started!');
}

function gameUpdate(dt, elapsed) {
  // Always update visuals
  updateTrails(dt);
  updateEffects(dt);
  updateHUDTick(dt);

  if (!gameStarted || isGameFinished()) return;

  // Core gameplay
  updateSlicer(dt);
  updateSpawner(dt);
  updateTimer(dt);
}

init().catch((err) => {
  console.error('[Main] Failed to initialize:', err);
  const overlay = document.getElementById('loading-overlay');
  if (overlay) {
    overlay.innerHTML = `
      <div class="loading-title">⚠️ Error</div>
      <div class="loading-subtitle" style="max-width:400px;text-align:center;">
        ${err.message}<br/><br/>
        WebXR requires HTTPS.
      </div>
    `;
  }
});
