import { db, isFirebaseConfigured } from '../firebase/config';
import { collection, doc, setDoc, getDocs, deleteDoc, query, orderBy } from 'firebase/firestore';

// Listings are saved in localStorage first (always works), then sent to the admin:
//  - with real Firebase keys: to Firestore
//  - while testing on this computer without Firebase: to the admin app's local relay
//    (http://<this host>:5174/api/listings, only exists while the admin app runs with `npm run dev`)
// A new (or edited) listing is NOT public. It waits for the admin: status 'pending' -> 'approved' / 'rejected'.
// Only approved listings are shown to buyers. Listings saved before this rule have no status and count as approved.
// The admin can remove a listing. Removed ids are kept in a "deleted" list, so a seller's own saved
// copy does not bring a removed listing back.
const LS_LISTINGS = 'dreamland_listings';

// ---- local test relay (development only) -------------------------------------------------
const useRelay = import.meta.env.DEV && !isFirebaseConfigured;
const RELAY = `http://${typeof window !== 'undefined' ? window.location.hostname : 'localhost'}:5174/api/listings`;

async function relayCall(path = '', options = {}, ms = 2500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(RELAY + path, { ...options, signal: ctrl.signal });
    if (!res.ok) throw new Error('RELAY_ERROR');
    return await res.json();
  } finally { clearTimeout(timer); }
}

const relaySend = listing =>
  relayCall('', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(listing) }, 20000).catch(() => {});
const relayRemove = id => relayCall(`/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});

// ---- helpers ----------------------------------------------------------------------------
function withTimeout(promise, ms = 2500) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('FIREBASE_TIMEOUT')), ms)),
  ]);
}

// Visible to buyers?
export const isLive = l => !l.status || l.status === 'approved';
// Marked as sold by the admin: still shown, but nobody can enquire about it.
export const isSold = l => l.status === 'sold';

// Two listings are duplicates when the same seller posted the same land details twice.
const norm = v => String(v ?? '').trim().toLowerCase();
function dupKey(l) {
  return [l.sellerUid || l.sellerEmail, l.title, l.location, l.price, l.area, l.landType].map(norm).join('|');
}
function removeDuplicates(list) {
  const seen = new Set();
  return list.filter(l => {
    const k = dupKey(l);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function getLocalListings() {
  try {
    const v = JSON.parse(localStorage.getItem(LS_LISTINGS) || '[]');
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}

function saveLocalListings(list) {
  try {
    localStorage.setItem(LS_LISTINGS, JSON.stringify(list));
  } catch {
    throw new Error('STORAGE_FULL');
  }
}

function pushToAdmin(listing) {
  if (useRelay) { relaySend(listing); return; }
  const { id, ...cloudData } = listing;
  setDoc(doc(db, 'listings', id), cloudData, { merge: true }).catch(() => {});
}

// Adds a listing. Resolves as soon as it is saved locally.
export function addListing(data) {
  const existing = getLocalListings().find(l => dupKey(l) === dupKey(data));
  if (existing) return existing; // same land already listed

  const id = doc(collection(db, 'listings')).id; // local id, no network needed
  const now = new Date().toISOString();
  const listing = { ...data, id, status: 'pending', updatedAt: now }; // waits for the admin's approval
  saveLocalListings([listing, ...getLocalListings()]);
  pushToAdmin(listing);
  return listing;
}

// Updates fields of an existing listing (local first, then the admin copy).
export function updateListing(id, updates) {
  const list = getLocalListings();
  const idx = list.findIndex(l => l.id === id);
  // any edit goes back to the admin for approval
  const merged = { ...(idx >= 0 ? list[idx] : {}), ...updates, id, status: 'pending', updatedAt: new Date().toISOString() };
  if (idx >= 0) list[idx] = merged; else list.unshift(merged);
  saveLocalListings(list);
  pushToAdmin(merged);
  return merged;
}

export function deleteListing(id) {
  saveLocalListings(getLocalListings().filter(l => l.id !== id));
  if (useRelay) relayRemove(id);
  else deleteDoc(doc(db, 'listings', id)).catch(() => {});
}

// Returns { items, cloudOk }. items = local + admin-side listings (newest first, de-duplicated),
// without anything the admin has removed.
export async function fetchAllListings() {
  const rawLocal = getLocalListings();
  let local = removeDuplicates(rawLocal);
  let remote = [];
  let deleted = new Set();
  let cloudOk = false;

  if (useRelay) {
    try {
      const data = await relayCall();
      remote = data.items || [];
      deleted = new Set(data.deleted || []);
      cloudOk = true;
      // send listings that were posted before the admin app was running
      const known = new Set(remote.map(l => l.id));
      local.filter(l => !known.has(l.id) && !deleted.has(l.id)).forEach(relaySend);
    } catch { /* admin app not running: this device's listings only */ }
  } else {
    try {
      const snap = await withTimeout(getDocs(query(collection(db, 'listings'), orderBy('createdAt', 'desc'))));
      remote = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      cloudOk = true;
      try {
        const gone = await withTimeout(getDocs(collection(db, 'deletedListings')));
        deleted = new Set(gone.docs.map(d => d.id));
      } catch { /* no removed list yet */ }
    } catch { /* Firebase unavailable: local listings only */ }
  }

  // forget anything the admin removed
  if (deleted.size) local = local.filter(l => !deleted.has(l.id));
  if (local.length !== rawLocal.length) saveLocalListings(local); // also cleans up duplicates

  // same listing on both sides: the most recently updated copy wins (so the admin's decision reaches the seller)
  const stamp = l => String(l.updatedAt || l.createdAt || '');
  const byId = new Map();
  for (const l of [...remote.filter(r => !deleted.has(r.id)), ...local]) {
    const prev = byId.get(l.id);
    if (!prev || stamp(l) >= stamp(prev)) byId.set(l.id, l);
  }
  // keep this device's saved copies up to date with the admin's decisions
  const refreshed = local.map(l => byId.get(l.id) || l);
  if (refreshed.some((l, i) => l !== local[i])) saveLocalListings(refreshed);

  const items = removeDuplicates([...byId.values()])
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return { items, cloudOk };
}

// Listings shown to buyers: approved ones, plus sold ones (shown with a SOLD tag, as proof of past deals).
export async function fetchListingsForBrowse() {
  const { items } = await fetchAllListings();
  return items.filter(l => isLive(l) || isSold(l));
}
