/**
 * menu.js — Start and Game Over menu panels (3D world-space)
 * Interactive via controller raycasting (select button).
 */
import * as THREE from 'three';
import { scene, renderer } from '../core/scene.js';

const MENU_WIDTH = 512;
const MENU_HEIGHT = 400;

let startMenuMesh = null;
let gameOverMesh = null;
let startCanvas = null;
let gameOverCanvas = null;
let startTexture = null;
let gameOverTexture = null;

let onStartGameCallback = null;
let onRestartGameCallback = null;

// Raycaster for menu interaction
const raycaster = new THREE.Raycaster();
const tempMatrix = new THREE.Matrix4();

export function initMenus() {
  // ─── Start Menu ─────────────────────────────────────
  startCanvas = document.createElement('canvas');
  startCanvas.width = MENU_WIDTH;
  startCanvas.height = MENU_HEIGHT;
  startTexture = new THREE.CanvasTexture(startCanvas);

  const startGeo = new THREE.PlaneGeometry(1.5, 1.2);
  const startMat = new THREE.MeshBasicMaterial({
    map: startTexture,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  startMenuMesh = new THREE.Mesh(startGeo, startMat);
  startMenuMesh.position.set(0, 1.6, -2.0);
  startMenuMesh.renderOrder = 200;
  startMenuMesh.userData.isMenu = true;
  startMenuMesh.userData.menuType = 'start';
  scene.add(startMenuMesh);

  renderStartMenu();

  // ─── Game Over Menu ─────────────────────────────────
  gameOverCanvas = document.createElement('canvas');
  gameOverCanvas.width = MENU_WIDTH;
  gameOverCanvas.height = MENU_HEIGHT;
  gameOverTexture = new THREE.CanvasTexture(gameOverCanvas);

  const goGeo = new THREE.PlaneGeometry(1.5, 1.2);
  const goMat = new THREE.MeshBasicMaterial({
    map: gameOverTexture,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  gameOverMesh = new THREE.Mesh(goGeo, goMat);
  gameOverMesh.position.set(0, 1.6, -2.0);
  gameOverMesh.renderOrder = 200;
  gameOverMesh.visible = false;
  gameOverMesh.userData.isMenu = true;
  gameOverMesh.userData.menuType = 'gameover';
  scene.add(gameOverMesh);
}

function renderStartMenu() {
  const ctx = startCanvas.getContext('2d');
  ctx.clearRect(0, 0, MENU_WIDTH, MENU_HEIGHT);

  // Background
  const grad = ctx.createLinearGradient(0, 0, 0, MENU_HEIGHT);
  grad.addColorStop(0, 'rgba(20, 10, 40, 0.9)');
  grad.addColorStop(1, 'rgba(10, 5, 30, 0.95)');
  ctx.fillStyle = grad;
  roundRect(ctx, 0, 0, MENU_WIDTH, MENU_HEIGHT, 20);
  ctx.fill();

  // Border
  ctx.strokeStyle = 'rgba(0, 210, 255, 0.5)';
  ctx.lineWidth = 3;
  roundRect(ctx, 2, 2, MENU_WIDTH - 4, MENU_HEIGHT - 4, 18);
  ctx.stroke();

  // Title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🍉 FRUIT SLICE', MENU_WIDTH / 2, 70);

  // Subtitle
  ctx.fillStyle = '#aaaadd';
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText('Slash fruits, dodge bombs!', MENU_WIDTH / 2, 105);

  // Rules
  ctx.fillStyle = '#8888bb';
  ctx.font = '16px Arial, sans-serif';
  ctx.fillText('❤️ 2 Lives  |  ⏱ 60 Seconds  |  💣 Avoid Bombs', MENU_WIDTH / 2, 150);

  // Start button
  ctx.fillStyle = '#00cc66';
  roundRect(ctx, MENU_WIDTH / 2 - 120, 200, 240, 60, 12);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillText('▶  START GAME', MENU_WIDTH / 2, 240);

  // Instructions
  ctx.fillStyle = '#666699';
  ctx.font = '14px Arial, sans-serif';
  ctx.fillText('Aim and pull trigger to start', MENU_WIDTH / 2, 310);
  ctx.fillText('Swipe controllers to slash!', MENU_WIDTH / 2, 335);

  startTexture.needsUpdate = true;
}

export function showGameOver(score, highScore, reason) {
  const ctx = gameOverCanvas.getContext('2d');
  ctx.clearRect(0, 0, MENU_WIDTH, MENU_HEIGHT);

  // Background
  const grad = ctx.createLinearGradient(0, 0, 0, MENU_HEIGHT);
  grad.addColorStop(0, 'rgba(40, 10, 10, 0.9)');
  grad.addColorStop(1, 'rgba(20, 5, 10, 0.95)');
  ctx.fillStyle = grad;
  roundRect(ctx, 0, 0, MENU_WIDTH, MENU_HEIGHT, 20);
  ctx.fill();

  // Border
  ctx.strokeStyle = 'rgba(255, 68, 68, 0.5)';
  ctx.lineWidth = 3;
  roundRect(ctx, 2, 2, MENU_WIDTH - 4, MENU_HEIGHT - 4, 18);
  ctx.stroke();

  // Title
  ctx.fillStyle = '#ff4444';
  ctx.font = 'bold 38px Arial, sans-serif';
  ctx.textAlign = 'center';
  const title = reason === 'bomb' ? '💣 BOOM!' : '⏱ TIME\'S UP!';
  ctx.fillText(title, MENU_WIDTH / 2, 60);

  // Score
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px Arial, sans-serif';
  ctx.fillText(`${score}`, MENU_WIDTH / 2, 130);

  ctx.fillStyle = '#aaaaaa';
  ctx.font = '18px Arial, sans-serif';
  ctx.fillText('FINAL SCORE', MENU_WIDTH / 2, 155);

  // High score
  const isNew = score >= highScore && score > 0;
  ctx.fillStyle = isNew ? '#ffd700' : '#888888';
  ctx.font = isNew ? 'bold 20px Arial, sans-serif' : '18px Arial, sans-serif';
  ctx.fillText(
    isNew ? `🏆 NEW HIGH SCORE!` : `Best: ${highScore}`,
    MENU_WIDTH / 2, 190
  );

  // Restart button
  ctx.fillStyle = '#0088ff';
  roundRect(ctx, MENU_WIDTH / 2 - 120, 230, 240, 60, 12);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillText('🔄  PLAY AGAIN', MENU_WIDTH / 2, 270);

  ctx.fillStyle = '#666699';
  ctx.font = '14px Arial, sans-serif';
  ctx.fillText('Press trigger to restart', MENU_WIDTH / 2, 340);

  gameOverTexture.needsUpdate = true;

  gameOverMesh.visible = true;
  startMenuMesh.visible = false;
}

export function onStartGame(cb) { onStartGameCallback = cb; }
export function onRestartGame(cb) { onRestartGameCallback = cb; }

/**
 * Handle controller select events for menu interaction.
 */
export function handleMenuSelect(controllerIndex) {
  const controller = renderer.xr.getController(controllerIndex);
  if (!controller) return;

  tempMatrix.identity().extractRotation(controller.matrixWorld);
  raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
  raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);

  // Check start menu
  if (startMenuMesh.visible) {
    const hits = raycaster.intersectObject(startMenuMesh);
    if (hits.length > 0 && onStartGameCallback) {
      startMenuMesh.visible = false;
      onStartGameCallback();
      return;
    }
  }

  // Check game over menu
  if (gameOverMesh.visible) {
    const hits = raycaster.intersectObject(gameOverMesh);
    if (hits.length > 0 && onRestartGameCallback) {
      gameOverMesh.visible = false;
      onRestartGameCallback();
      return;
    }
  }
}

export function showStartMenu() {
  startMenuMesh.visible = true;
  gameOverMesh.visible = false;
}

export function hideAllMenus() {
  startMenuMesh.visible = false;
  gameOverMesh.visible = false;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
