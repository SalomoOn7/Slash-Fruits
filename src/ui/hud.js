/**
 * hud.js — 3D floating HUD for score, timer, lives, combo
 * Renders text onto CanvasTexture mapped to PlaneGeometry in world space.
 */
import * as THREE from 'three';
import { scene } from '../core/scene.js';
import { HUD_CONFIG, SCORE_CONFIG } from '../utils/constants.js';

const HUD_WIDTH = 512;
const HUD_HEIGHT = 256;

let hudMesh = null;
let canvas = null;
let ctx = null;
let texture = null;

let displayScore = 0;
let displayCombo = 0;
let displayMultiplier = 1;
let displayLives = SCORE_CONFIG.initialLives;
let displayTime = SCORE_CONFIG.gameDuration;
let comboFlashTimer = 0;

export function initHUD() {
  canvas = document.createElement('canvas');
  canvas.width = HUD_WIDTH;
  canvas.height = HUD_HEIGHT;
  ctx = canvas.getContext('2d');

  texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const geo = new THREE.PlaneGeometry(1.2, 0.6);
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  hudMesh = new THREE.Mesh(geo, mat);
  hudMesh.position.set(0, 2.4, -2.5);
  hudMesh.renderOrder = 100;
  scene.add(hudMesh);

  renderHUD();
  console.log('[HUD] Initialized');
}

export function updateHUDScore(score) {
  displayScore = score;
  renderHUD();
}

export function updateHUDCombo(combo, multiplier) {
  displayCombo = combo;
  displayMultiplier = multiplier;
  comboFlashTimer = 0.5;
  renderHUD();
}

export function updateHUDLives(lives) {
  displayLives = lives;
  renderHUD();
}

export function updateHUDTimer(time) {
  displayTime = time;
  renderHUD();
}

export function updateHUDTick(dt) {
  if (comboFlashTimer > 0) {
    comboFlashTimer -= dt;
    if (comboFlashTimer <= 0) renderHUD();
  }
}

function renderHUD() {
  if (!ctx) return;

  ctx.clearRect(0, 0, HUD_WIDTH, HUD_HEIGHT);

  // Background panel
  ctx.fillStyle = 'rgba(10, 10, 30, 0.75)';
  roundRect(ctx, 8, 8, HUD_WIDTH - 16, HUD_HEIGHT - 16, 16);
  ctx.fill();

  // Border glow
  ctx.strokeStyle = 'rgba(0, 210, 255, 0.4)';
  ctx.lineWidth = 2;
  roundRect(ctx, 8, 8, HUD_WIDTH - 16, HUD_HEIGHT - 16, 16);
  ctx.stroke();

  // Score
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${displayScore}`, HUD_WIDTH / 2, 70);

  // Score label
  ctx.fillStyle = '#8888bb';
  ctx.font = '16px Arial, sans-serif';
  ctx.fillText('SCORE', HUD_WIDTH / 2, 92);

  // Timer
  const timeLeft = Math.max(0, Math.ceil(displayTime));
  const timerColor = timeLeft <= 10 ? '#ff4444' : timeLeft <= 20 ? '#ffaa00' : '#00dd88';
  ctx.fillStyle = timerColor;
  ctx.font = 'bold 36px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`⏱ ${timeLeft}s`, 30, 155);

  // Lives
  ctx.textAlign = 'right';
  ctx.font = '32px Arial, sans-serif';
  let heartsStr = '';
  for (let i = 0; i < SCORE_CONFIG.initialLives; i++) {
    heartsStr += i < displayLives ? '❤️' : '🖤';
  }
  ctx.fillText(heartsStr, HUD_WIDTH - 30, 155);

  // Combo
  if (displayCombo > 0) {
    const flashAlpha = comboFlashTimer > 0 ? 1.0 : 0.7;
    ctx.fillStyle = `rgba(255, 215, 0, ${flashAlpha})`;
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`COMBO x${displayMultiplier}`, HUD_WIDTH / 2, 210);

    // Combo bar
    const barWidth = Math.min(displayCombo / 10, 1.0) * (HUD_WIDTH - 80);
    ctx.fillStyle = `rgba(255, 215, 0, 0.3)`;
    roundRect(ctx, 40, 220, HUD_WIDTH - 80, 10, 5);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 215, 0, ${flashAlpha})`;
    roundRect(ctx, 40, 220, barWidth, 10, 5);
    ctx.fill();
  }

  texture.needsUpdate = true;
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

export function resetHUD() {
  displayScore = 0;
  displayCombo = 0;
  displayMultiplier = 1;
  displayLives = SCORE_CONFIG.initialLives;
  displayTime = SCORE_CONFIG.gameDuration;
  comboFlashTimer = 0;
  renderHUD();
}

export function setHUDVisible(visible) {
  if (hudMesh) hudMesh.visible = visible;
}
