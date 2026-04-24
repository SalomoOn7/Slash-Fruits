/**
 * score-manager.js — Score, combo, lives, and timer tracking
 * Game rules: 2 lives, 60 second timer, bombs kill you
 */
import { SCORE_CONFIG } from '../utils/constants.js';
import { playSound, stopMusic } from '../audio/audio-manager.js';

let score = 0;
let combo = 0;
let comboMultiplier = 1;
let lastSliceTime = 0;
let lives = SCORE_CONFIG.initialLives;
let gameTime = SCORE_CONFIG.gameDuration;
let isGameOver = false;
let highScore = parseInt(localStorage.getItem('fruitSliceVR_highScore') || '0', 10);

let onScoreChangeCallback = null;
let onComboChangeCallback = null;
let onLivesChangeCallback = null;
let onGameOverCallback = null;
let onTimerChangeCallback = null;

export function onScoreChange(cb) { onScoreChangeCallback = cb; }
export function onComboChange(cb) { onComboChangeCallback = cb; }
export function onLivesChange(cb) { onLivesChangeCallback = cb; }
export function onGameOver(cb) { onGameOverCallback = cb; }
export function onTimerChange(cb) { onTimerChangeCallback = cb; }

export function addScore(basePoints) {
  if (isGameOver) return;
  const now = performance.now() / 1000;

  if (now - lastSliceTime < SCORE_CONFIG.comboWindow) {
    combo++;
    const oldMultiplier = comboMultiplier;
    comboMultiplier = Math.min(combo + 1, SCORE_CONFIG.maxComboMultiplier);
    if (comboMultiplier > oldMultiplier && comboMultiplier > 1) {
      playSound('combo');
    }
  } else {
    combo = 0;
    comboMultiplier = 1;
  }
  lastSliceTime = now;

  const points = basePoints * comboMultiplier;
  score += points;

  if (onScoreChangeCallback) onScoreChangeCallback(score, points);
  if (onComboChangeCallback) onComboChangeCallback(combo, comboMultiplier);
}

export function loseLife(reason) {
  if (isGameOver) return;
  lives--;
  if (onLivesChangeCallback) onLivesChangeCallback(lives, reason);
  if (lives <= 0) { endGame('bomb'); }
}

export function updateTimer(dt) {
  if (isGameOver) return;
  gameTime -= dt;
  if (gameTime <= 0) {
    gameTime = 0;
    endGame('time');
  }
  if (onTimerChangeCallback) onTimerChangeCallback(gameTime);
}

function endGame(reason) {
  isGameOver = true;
  stopMusic();
  if (reason === 'time') {
    playSound('miss');
  }
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('fruitSliceVR_highScore', String(highScore));
  }
  if (onGameOverCallback) onGameOverCallback(score, highScore, reason);
}

export function resetScore() {
  score = 0;
  combo = 0;
  comboMultiplier = 1;
  lastSliceTime = 0;
  lives = SCORE_CONFIG.initialLives;
  gameTime = SCORE_CONFIG.gameDuration;
  isGameOver = false;
  highScore = parseInt(localStorage.getItem('fruitSliceVR_highScore') || '0', 10);
}

export function getScore() { return score; }
export function getCombo() { return combo; }
export function getMultiplier() { return comboMultiplier; }
export function getLives() { return lives; }
export function getTimeLeft() { return gameTime; }
export function getHighScore() { return highScore; }
export function isGameFinished() { return isGameOver; }
