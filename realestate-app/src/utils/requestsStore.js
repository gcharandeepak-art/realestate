import { db, isFirebaseConfigured } from '../firebase/config';
import { collection, doc, setDoc, getDocs, onSnapshot } from 'firebase/firestore';

// Sell / Buy requests. A request is saved in localStorage first, then sent to the admin:
//  - with real Firebase keys: to Firestore (works on every device, from anywhere)
//  - while testing on this computer without Firebase: to the admin app's local relay
//    (http://<this host>:5174/api, only exists while the admin app runs with `npm run dev`)
// status: 'pending' | 'approved' | 'rejected'
const LS_REQUESTS = 'dreamland_requests';

// ---- local test relay (development only) -------------------------------------------------
const useRelay = import.meta.env.DEV && !isFirebaseConfigured;
const RELAY = `http://${typeof window !== 'undefined' ? window.location.hostname : 'localhost'}:5174/api/requests`;

async function relayFetch(options, ms = 2500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(RELAY, { ...options, signal: ctrl.signal });
    if (!res.ok) throw new Error('RELAY_ERROR');
    return await res.json();
  } finally { clearTimeout(timer); }
}

// Requests with photos can be several hundred KB, which takes a while on phone Wi-Fi, so allow 20s.
// Small bodies use keepalive so the send survives the tab being backgrounded (e.g. WhatsApp opening).
const relaySend = req => {
  const body = JSON.stringify(req);
  return relayFetch({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 60000 }, 20000)
    .catch(() => {});
};

// ---- helpers ----------------------------------------------------------------------------
function withTimeout(promise, ms = 2500) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('FIREBASE_TIMEOUT')), ms)),
  ]);
}

export function getLocalRequests() {
  try {
    const v = JSON.parse(localStorage.getItem(LS_REQUESTS) || '[]');
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}

function saveLocalRequests(list) {
  try { localStorage.setItem(LS_REQUESTS, JSON.stringify(list)); }
  catch { throw new Error('STORAGE_FULL'); }
}

function cloudWrite(id, data) {
  setDoc(doc(db, 'requests', id), data, { merge: true }).catch(() => {});
}

export function createRequest(data) {
  const id = doc(collection(db, 'requests')).id; // local id, no network needed
  const now = new Date().toISOString();
  const req = { ...data, id, status: 'pending', createdAt: now, updatedAt: now };
  saveLocalRequests([req, ...getLocalRequests()]);

  if (useRelay) relaySend(req);
  else { const { id: _id, ...cloudData } = req; cloudWrite(id, cloudData); } // eslint-disable-line no-unused-vars
  return req;
}

// Returns { items, cloudOk }. For the same request the most recently updated copy wins.
export async function fetchAllRequests() {
  const local = getLocalRequests();
  let remote = [];
  let cloudOk = false;

  if (useRelay) {
    try {
      remote = await relayFetch({ method: 'GET' });
      cloudOk = true;
      // send requests made before the admin app was running
      const known = new Set(remote.map(r => r.id));
      local.filter(r => !known.has(r.id)).forEach(relaySend);
    } catch { /* admin app not running: this device's requests only */ }
  } else {
    try {
      const snap = await withTimeout(getDocs(collection(db, 'requests')));
      remote = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      cloudOk = true;
    } catch { /* Firebase unavailable: this device's requests only */ }
  }

  const byId = new Map();
  for (const r of [...local, ...remote]) {
    const prev = byId.get(r.id);
    if (!prev || String(r.updatedAt || '') > String(prev.updatedAt || '')) byId.set(r.id, r);
  }
  const items = [...byId.values()].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return { items, cloudOk };
}

// Calls onChange() the moment the admin changes anything, so decisions reach the user instantly
// (even when the tab is in the background). Returns a function that stops listening.
export function subscribeLive(onChange) {
  if (useRelay) {
    let es = null;
    try { es = new EventSource(`${RELAY}/stream`); es.onmessage = () => onChange(); } catch { /* polling still works */ }
    return () => es && es.close();
  }
  if (!isFirebaseConfigured) return () => {};
  try {
    const stops = ['requests', 'listings'].map(name => onSnapshot(collection(db, name), () => onChange(), () => {}));
    return () => stops.forEach(stop => stop());
  } catch { return () => {}; }
}
