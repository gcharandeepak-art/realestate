import { db, isFirebaseConfigured } from '../firebase/config';
import { collection, doc, onSnapshot, deleteDoc, setDoc, updateDoc } from 'firebase/firestore';

// Properties posted by sellers, as seen by the admin.
//  'cloud': Firestore collection "listings" (live)
//  'local': this app's dev server (/api/listings), for testing on one computer
// When the admin removes a property, its id is also written to a "deleted" list so the seller's
// own browser stops showing it too (otherwise their saved copy would bring it back).
const BACKEND = isFirebaseConfigured ? 'cloud' : 'local';
const API = '/api/listings';
const POLL_MS = 5000;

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
  if (!(res.headers.get('content-type') || '').includes('json')) throw new Error('NO_RELAY_HERE');
  return res.json();
}

// Calls onItems(list) now and again whenever listings change. Returns { stop, refresh }.
export function subscribeListings(onItems, onError) {
  if (BACKEND === 'cloud') {
    const stop = onSnapshot(
      collection(db, 'listings'),
      snap => onItems(sortNewest(snap.docs.map(d => ({ id: d.id, ...d.data() })))),
      err => onError(err),
    );
    return { stop, refresh: () => {} };
  }

  let alive = true;
  let timer;
  let live = null;
  const poll = async () => {
    try { const data = await api(); if (alive) onItems(sortNewest(data.items || [])); }
    catch (err) { if (alive) onError(err); }
    if (alive) timer = setTimeout(poll, POLL_MS);
  };
  poll();
  try {
    live = new EventSource('/api/requests/stream');
    live.onmessage = () => { clearTimeout(timer); poll(); };
  } catch { /* polling still works */ }
  return {
    stop: () => { alive = false; clearTimeout(timer); live?.close(); },
    refresh: () => { clearTimeout(timer); poll(); },
  };
}

export async function removeListing(id) {
  if (BACKEND === 'cloud') {
    await withTimeout(setDoc(doc(db, 'deletedListings', id), { deletedAt: new Date().toISOString() }));
    await withTimeout(deleteDoc(doc(db, 'listings', id)));
    return;
  }
  await api(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// status: 'pending' | 'approved' | 'rejected' | 'sold'. Approved properties are shown to buyers;
// sold ones stay visible with a SOLD tag but cannot be enquired about.
export async function setListingStatus(id, status) {
  if (BACKEND === 'cloud') {
    await withTimeout(updateDoc(doc(db, 'listings', id), { status, updatedAt: new Date().toISOString() }));
    return;
  }
  await api(`/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
}
