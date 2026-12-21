import { mountMatch } from './match.mjs';
import { createGameSound } from './sound.mjs';
import { submitResult } from './submit.mjs';

const STORE_KEY = 'mania-match-v1';
const soundToggle = document.getElementById('sound-toggle');
const matchHost = document.getElementById('match');
const profile = readProfile();
const audio = createGameSound(window.AudioContext || window.webkitAudioContext);
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
audio.setEnabled(profile.sound);
audio.setReducedMotion(motion.matches);
motion.addEventListener?.('change', event => audio.setReducedMotion(event.matches));

function createPlayer() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = bytes[6] & 15 | 64;
  bytes[8] = bytes[8] & 63 | 128;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

function readProfile() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(STORE_KEY));
  } catch {
    // The game also runs where storage is unavailable.
  }
  return {
    player: typeof saved?.player === 'string' ? saved.player : createPlayer(),
    mode: saved?.mode,
    levels: saved?.levels && typeof saved.levels === 'object' ? saved.levels : {},
    best: saved?.best && typeof saved.best === 'object' ? saved.best : {},
    music: saved?.music !== false,
    sound: typeof saved?.sound === 'boolean' ? saved.sound : true,
  };
}

function saveProfile() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(profile));
  } catch {
    // A blocked or full store should not interrupt a round.
  }
}

function icon(name, className = '') {
  return `<svg class="${className}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

function updateSound() {
  soundToggle.innerHTML = icon(profile.sound ? 'volume' : 'mute');
  soundToggle.setAttribute('aria-pressed', String(profile.sound));
  soundToggle.title = profile.sound ? 'Sound on' : 'Sound off';
}

function unlockSound(event) {
  if (!document.hidden && event.isTrusted && (event.type !== 'pointerdown' || event.pointerType === 'mouse')) audio.unlock();
}

soundToggle.addEventListener('click', event => {
  profile.sound = !profile.sound;
  saveProfile();
  updateSound();
  audio.setEnabled(profile.sound);
  if (profile.sound) {
    unlockSound(event);
    audio.play('select');
  }
});
matchHost.addEventListener('pointerdown', unlockSound, { capture: true, passive: true });
matchHost.addEventListener('pointerup', unlockSound, { capture: true, passive: true });
matchHost.addEventListener('keydown', unlockSound, { capture: true });
matchHost.addEventListener('click', unlockSound, { capture: true });
window.addEventListener('arcade-sound', event => audio.play(event.detail));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) audio.sleep();
});
saveProfile();
updateSound();
mountMatch(matchHost, win => submitResult({ player: profile.player, ...win }));

const music = matchHost.querySelector('[data-music]');
function mix() {
  music.setAttribute('aria-checked', String(profile.music));
  music.textContent = profile.music ? 'On' : 'Off';
  audio.setMusic(profile.music && matchHost.dataset.finished === 'false' &&
    !document.hidden && !document.querySelector('dialog[open]'));
}
music.onclick = () => {
  profile.music = !profile.music;
  saveProfile();
  mix();
};
const mixing = new MutationObserver(mix);
mixing.observe(matchHost, {attributeFilter:['data-finished']});
for (const dialog of document.querySelectorAll('dialog')) mixing.observe(dialog, {attributeFilter:['open']});
document.addEventListener('visibilitychange', mix);
mix();

// The short intro never spends a second of the round, even after a reload.
const splash = document.getElementById('splash');
const stage = document.querySelector('.stage');
stage.inert = true;
function openGame() {
  if (!splash.isConnected) return;
  splash.remove();
  document.body.classList.remove('opening');
  stage.inert = false;
  window.dispatchEvent(new Event('bolly-ready'));
}
splash.onclick = openGame;
splash.onkeydown = event => { if (event.key === 'Escape') openGame(); };
setTimeout(openGame, motion.matches ? 650 : 1950);
