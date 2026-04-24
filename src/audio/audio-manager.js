/**
 * audio-manager.js — Handles sound effects and background music using Howler.js
 */
import { Howl, Howler } from 'howler';
import { AUDIO_CONFIG } from '../utils/constants.js';

const sounds = {};
let bgMusic = null;
let initialized = false;

export function initAudio() {
  if (initialized) return;

  Howler.volume(AUDIO_CONFIG.masterVolume);

  // Helper to safely load sounds. If files don't exist, Howler will just fail silently or we can catch it.
  const loadSound = (name, src, volume = AUDIO_CONFIG.sfxVolume, loop = false) => {
    return new Howl({
      src: [src],
      volume: volume,
      loop: loop,
      onloaderror: () => console.warn(`[Audio] Failed to load ${src}. Make sure the file exists in public/audio/`),
    });
  };

  sounds.slash = loadSound('slash', '/audio/slash.mp3');
  sounds.splash = loadSound('splash', '/audio/splash.mp3');
  sounds.bomb = loadSound('bomb', '/audio/bomb.mp3', 1.0);
  sounds.combo = loadSound('combo', '/audio/combo.mp3');
  sounds.miss = loadSound('miss', '/audio/miss.mp3', 0.5);
  
  bgMusic = loadSound('bg', '/audio/bg-music.mp3', AUDIO_CONFIG.musicVolume, true);

  initialized = true;
  console.log('[Audio] Audio Manager initialized');
}

export function playSound(name, rate = 1.0) {
  if (!initialized || !sounds[name]) return;
  
  const id = sounds[name].play();
  if (rate !== 1.0) {
    sounds[name].rate(rate, id);
  }
}

export function startMusic() {
  if (!initialized || !bgMusic) return;
  if (!bgMusic.playing()) {
    bgMusic.play();
  }
}

export function stopMusic() {
  if (!initialized || !bgMusic) return;
  bgMusic.stop();
}

export function setMasterVolume(vol) {
  Howler.volume(vol);
}
