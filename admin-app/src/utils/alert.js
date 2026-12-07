// Notification sounds + desktop notification for new requests.
// Sounds are made with the Web Audio API (no audio files needed).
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

// One note with a quick attack and a smooth fade. `partials` adds bell-like overtones.
function tone(freq, start, dur, { type = 'sine', vol = 0.3, partials = [] } = {}) {
  const t = ctx.currentTime + 0.02 + start;
  [[1, 1], ...partials].forEach(([mult, level]) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq * mult;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol * level, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  });
}

// Every sound the admin can pick from. Each one plays twice so it is not missed.
export const SOUNDS = {
  bell: {
    label: 'Bell',
    play: () => [0, 1.1].forEach(o => {
      tone(1318.5, o, 1.0, { vol: 0.28, partials: [[2.76, 0.35], [5.4, 0.15]] });
      tone(1760, o + 0.28, 1.0, { vol: 0.22, partials: [[2.76, 0.3], [5.4, 0.12]] });
    }),
  },
  dingdong: {
    label: 'Door bell (ding-dong)',
    play: () => [0, 1.3].forEach(o => {
      tone(659.25, o, 0.7, { type: 'triangle', vol: 0.4 });          // ding (E5)
      tone(523.25, o + 0.45, 0.9, { type: 'triangle', vol: 0.4 });   // dong (C5)
    }),
  },
  alert: {
    label: 'Urgent alert',
    play: () => [0, 0.9].forEach(o => [0, 0.17, 0.34].forEach(d => tone(1000, o + d, 0.12, { type: 'square', vol: 0.12 }))),
  },
  coin: {
    label: 'Cash register (ka-ching)',
    play: () => [0, 1.2].forEach(o => {
      tone(987.77, o, 0.12, { type: 'square', vol: 0.12 });
      tone(1318.5, o + 0.1, 0.9, { type: 'square', vol: 0.1, partials: [[2, 0.4]] });
    }),
  },
  chime: {
    label: 'Chime (3 notes)',
    play: () => [0, 0.9].forEach(o => [880, 1108.73, 1318.51].forEach((f, i) => tone(f, o + i * 0.2, 0.55, { vol: 0.33 }))),
  },
};

export const DEFAULT_SOUND = 'bell';

export function playSound(name = DEFAULT_SOUND) {
  whenReady(() => (SOUNDS[name] || SOUNDS[DEFAULT_SOUND]).play());
}

export const notificationsSupported = () => typeof Notification !== 'undefined';
export const notificationPermission = () => (notificationsSupported() ? Notification.permission : 'unsupported');

export async function askNotificationPermission() {
  if (!notificationsSupported()) return 'unsupported';
  try { return await Notification.requestPermission(); } catch { return Notification.permission; }
}

export function showDesktopNotification(title, body) {
  if (!notificationsSupported() || Notification.permission !== 'granted') return;
  try {
    const n = new Notification(title, { body, tag: 'dlp-new-request' });
    n.onclick = () => { window.focus(); n.close(); };
  } catch { /* ignore */ }
}
