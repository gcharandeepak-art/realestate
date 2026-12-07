import React, { createContext, useContext, useEffect, useState } from 'react';
import { db } from '../firebase/config';
import { doc, setDoc, collection, query, where, getDocs } from 'firebase/firestore';

// LocalStorage keys
const LS_USER    = 'dreamland_user';
const LS_USERS   = 'dreamland_all_users';   // local user db when Firebase not configured

function generateUID() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ── Password hashing ──────────────────────────────────────────────────
// Passwords are never stored in plain text. SHA-256 (salted with the email)
// is used when the browser allows it (https / localhost); otherwise a simple
// fallback hash is used so login still works on plain-http LAN addresses.
async function hashPassword(password, email) {
  const input = `dreamland:${email}:${password}`;
  if (globalThis.crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
    return 'sha256:' + Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 'fb:' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

// Firestore calls never resolve when the project isn't configured / offline.
// Race them against a timeout so the UI can't get stuck on a spinner.
function withTimeout(promise, ms = 2500) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('FIREBASE_TIMEOUT')), ms)),
  ]);
}

// ── Local user store (fallback when Firebase unavailable) ─────────────
function getLocalUsers() {
  try { return JSON.parse(localStorage.getItem(LS_USERS) || '[]'); } catch { return []; }
}
function saveLocalUsers(users) {
  localStorage.setItem(LS_USERS, JSON.stringify(users));
}

// Never keep the password hash in the logged-in session object
function publicUser(u) {
  const { passwordHash, ...rest } = u; // eslint-disable-line no-unused-vars
  return rest;
}

// ─────────────────────────────────────────────────────────────────────
const AuthContext = createContext();
export function useAuth() { return useContext(AuthContext); }

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole]       = useState(null);
  const [loading, setLoading]         = useState(true);

  function startSession(userData) {
    const user = publicUser(userData);
    localStorage.setItem(LS_USER, JSON.stringify(user));
    setCurrentUser(user);
    setUserRole(user.role);
    return user;
  }

  // ── REGISTER ──────────────────────────────────────────────────────
  async function registerUser(role, formData) {
    const email = formData.email.toLowerCase().trim();

    // 1. Check local store first (always works, no Firebase needed)
    const localUsers = getLocalUsers();
    if (localUsers.find(u => u.email === email)) {
      throw new Error('EMAIL_EXISTS');
    }

    // 2. Try Firebase check (optional — if it fails we still continue)
    try {
      const q = query(collection(db, 'users'), where('email', '==', email));
      const snap = await withTimeout(getDocs(q));
      if (!snap.empty) throw new Error('EMAIL_EXISTS');
    } catch (err) {
      if (err.message === 'EMAIL_EXISTS') throw err;
      // Firebase unavailable or timed out — ignore, we'll use localStorage
    }

    const uid = generateUID();
    const userData = {
      uid, role,
      name:    formData.name.trim(),
      email,
      phone:   formData.phone.trim(),
      address: formData.address.trim(),
      photo:   formData.photo || null,
      passwordHash: await hashPassword(formData.password, email),
      createdAt: new Date().toISOString(),
    };

    // 3. Save locally (guaranteed)
    saveLocalUsers([...localUsers, userData]);

    // 4. Sync to Firebase in the background. Do NOT await: setDoc never
    //    resolves while Firebase is unreachable, which froze the register button.
    setDoc(doc(db, 'users', uid), userData).catch(() => {
      // Firebase not configured — localStorage is the source of truth
    });

    // 5. Auto-login after register
    return startSession(userData);
  }

  // ── LOGIN (email + password) ──────────────────────────────────────
  async function loginUser(email, password) {
    const cleanEmail = email.toLowerCase().trim();

    // Find user in local store
    let userData = getLocalUsers().find(u => u.email === cleanEmail);

    // If not in local store, try Firebase
    if (!userData) {
      try {
        const q = query(collection(db, 'users'), where('email', '==', cleanEmail));
        const snap = await withTimeout(getDocs(q));
        if (!snap.empty) {
          userData = snap.docs[0].data();
          const local = getLocalUsers();
          if (!local.find(u => u.email === cleanEmail)) {
            saveLocalUsers([...local, userData]);
          }
        }
      } catch {
        // Firebase unavailable
      }
    }

    if (!userData) throw new Error('NOT_FOUND');

    const hash = await hashPassword(password, cleanEmail);

    // Account created before passwords existed: the first password entered becomes its password
    if (!userData.passwordHash) {
      userData = { ...userData, passwordHash: hash };
      saveLocalUsers(getLocalUsers().map(u => (u.uid === userData.uid ? userData : u)));
      setDoc(doc(db, 'users', userData.uid), { passwordHash: hash }, { merge: true }).catch(() => {});
      return { user: startSession(userData), passwordWasSet: true };
    }

    if (userData.passwordHash !== hash) throw new Error('WRONG_PASSWORD');
    return { user: startSession(userData), passwordWasSet: false };
  }

  // ── UPDATE PROFILE PHOTO (pass null to remove) ────────────────────
  function updatePhoto(photo) {
    if (!currentUser) return;
    const updated = { ...currentUser, photo: photo || null };
    localStorage.setItem(LS_USER, JSON.stringify(updated));
    // keep the local user "database" in sync so the photo survives logout/login
    saveLocalUsers(getLocalUsers().map(u => (u.uid === updated.uid ? { ...u, photo: updated.photo } : u)));
    setCurrentUser(updated);
    // best-effort cloud sync, never awaited (it hangs when Firebase isn't configured)
    setDoc(doc(db, 'users', updated.uid), { photo: updated.photo }, { merge: true }).catch(() => {});
  }

  // ── LOGOUT ───────────────────────────────────────────────────────
  function logout() {
    localStorage.removeItem(LS_USER);
    setCurrentUser(null);
    setUserRole(null);
  }

  // ── Restore session ───────────────────────────────────────────────
  useEffect(() => {
    try {
      const stored = localStorage.getItem(LS_USER);
      if (stored) {
        const user = publicUser(JSON.parse(stored));
        setCurrentUser(user);
        setUserRole(user.role);
      }
    } catch {
      localStorage.removeItem(LS_USER);
    }
    setLoading(false);
  }, []);

  const value = {
    currentUser, userRole,
    registerUser, loginUser,
    updatePhoto,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
