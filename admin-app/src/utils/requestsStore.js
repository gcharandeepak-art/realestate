import { db, isFirebaseConfigured } from '../firebase/config';
import { collection, doc, onSnapshot, updateDoc, deleteDoc } from 'firebase/firestore';

// Where the admin app gets requests from:
//  'cloud' : Firestore (real Firebase keys). Works with customers on any device, updates live.
//  'local' : this app's own dev server (/api/requests). For testing on one computer before Firebase
//            is set up. Checked every few seconds.
export const BACKEND = isFirebaseConfigured ? 'cloud' : 'local';

const API = '/api/requests';
const POLL_MS = 5000; // backup only; changes normally arrive instantly through the live stream

function withTimeout(promise, ms = 8000) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('FIREBASE_TIMEOUT')), ms)),
  ]);
}

const sortNewest = list => [...list].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

async function api(path = '', options = {}) {
  let res;
  try { res = await fetch(API + path, options); }
  catch { throw new Error('RELAY_DOWN'); }
  if (!res.ok) throw new Error('RELAY_ERROR');
  // a deployed site (Vercel/Netlify) answers /api/... with index.html: there is no local relay there
  if (!(res.headers.get('content-type') || '').includes('json')) throw new Error('NO_RELAY_HERE');
  return res.json();
}

// Calls onItems(list) now and again whenever requests change. Returns { stop, refresh }.
export function subscribeRequests(onItems, onError) {
  if (BACKEND === 'cloud') {
    const stop = onSnapshot(
      collection(db, 'requests'),
      snap => onItems(sortNewest(snap.docs.map(d => ({ id: d.id, ...d.data() })))),
      err => onError(err),
    );
    return { stop, refresh: () => {} }; // snapshots are already live
  }

  let alive = true;
  let timer;
  let live = null;
  const poll = async () => {
    try { const list = await api(); if (alive) onItems(sortNewest(list)); }
    catch (err) { if (alive) onError(err); }
    if (alive) timer = setTimeout(poll, POLL_MS);
  };
  poll();
  try {
    live = new EventSource(`${API}/stream`);
    live.onmessage = () => { clearTimeout(timer); poll(); }; // instant, even when this tab is in the background
  } catch { /* polling still works */ }
  return {
    stop: () => { alive = false; clearTimeout(timer); live?.close(); },
    refresh: () => { clearTimeout(timer); poll(); },
  };
}

export async function setRequestStatus(id, status) {
  if (BACKEND === 'cloud') {
    const updatedAt = new Date().toISOString();
    await withTimeout(updateDoc(doc(db, 'requests', id), { status, updatedAt }));
    return updatedAt;
  }
  const updated = await api(`/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
  return updated.updatedAt;
}

export async function deleteRequest(id) {
  if (BACKEND === 'cloud') { await withTimeout(deleteDoc(doc(db, 'requests', id))); return; }
  await api(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
