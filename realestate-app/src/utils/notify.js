// Sounds and pop-up notifications for customers (sellers and buyers).
// Sounds are made with the Web Audio API, so no audio files are needed.
//
// Browsers keep audio blocked until the user clicks / taps / presses a key on the page. That also
// happens again after every page reload. So: the sound is unlocked on the first interaction, and
// if a sound is requested while still blocked it is played the moment the browser allows it.

let ctx = null;
let queued = null;
const listeners = new Set();

const isRunning = () => Boolean(ctx) && ctx.state === 'running';
const emit = () => listeners.forEach(fn => fn(isRunning()));

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    ctx.addEventListener('statechange', () => {
      emit();
      if (ctx.state === 'running' && queued) { const fn = queued; queued = null; fn(); }
    });
  }
  return ctx;
}

export function unlockAudio() {
  try {
    const c = ensureContext();
    if (!c) return false;
    if (c.state !== 'running') c.resume().catch(() => {});
    return true;
  } catch { return false; }
}

export const isAudioRunning = isRunning;

// cb(true/false) whenever the browser allows / blocks sound. Returns an unsubscribe function.
export function onAudioState(cb) {
  listeners.add(cb);
  cb(isRunning());
  return () => listeners.delete(cb);
}

function whenReady(fn) {
  try {
    const c = ensureContext();
    if (!c) return;
    if (c.state === 'running') fn();
    else { queued = fn; c.resume().catch(() => {}); }
  } catch { /* ignore */ }
}

// Unlock on the first click / tap / key press, anywhere on the page
if (typeof window !== 'undefined') {
  const events = ['pointerdown', 'keydown', 'touchstart', 'click'];
  const unlock = () => {
    unlockAudio();
    if (isRunning()) events.forEach(e => window.removeEventListener(e, unlock, true));
  };
  events.forEach(e => window.addEventListener(e, unlock, true));
}

function note(freq, start, dur, { type = 'sine', vol = 0.3 } = {}) {
  const t = ctx.currentTime + 0.02 + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

// Happy rising "tada" for an approved request
export function playApproved() {
  whenReady(() => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(f, i * 0.13, 0.5));       // C5 E5 G5 C6
    note(1046.5, 0.55, 0.9, { vol: 0.25 });
    note(1318.5, 0.55, 0.9, { vol: 0.18 });
  });
}

// Soft, calm two-note drop for a rejected request
export function playRejected() {
  whenReady(() => {
    note(392, 0, 0.5, { type: 'triangle', vol: 0.28 });      // G4
    note(293.66, 0.28, 0.7, { type: 'triangle', vol: 0.28 }); // D4
  });
}

// Short "ping" used when the user turns the sound on
export function playPing() {
  whenReady(() => { note(988, 0, 0.35); note(1318.5, 0.12, 0.45); });
}

export const notificationsSupported = () => typeof Notification !== 'undefined';

export async function askNotifyPermission() {
  if (!notificationsSupported() || Notification.permission !== 'default') return;
  try { await Notification.requestPermission(); } catch { /* ignore */ }
}

export function desktopNotify(title, body, onClick) {
  if (!notificationsSupported() || Notification.permission !== 'granted') return;
  try {
    const n = new Notification(title, { body, tag: 'dlp-request-update' });
    n.onclick = () => { window.focus(); n.close(); if (onClick) onClick(); };
  } catch { /* ignore */ }
}
