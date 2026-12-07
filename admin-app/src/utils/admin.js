// Admin sign-in.
// NOTE: everything here runs in the browser, so it only keeps casual visitors out. For real
// security use Firebase Authentication plus Firestore security rules.
//
// Who can log in
//  1. Admins who REGISTERED on the first screen (shown when nobody is registered yet) or via
//     "New admin? Register". Accounts are saved in THIS browser. On the owner's computer
//     (localhost) no code is needed; on a real website address the admin access code below is
//     required, so strangers cannot make themselves admin.
//  2. The starter admin (phone number + starter password below) until they create their own
//     password with "Change my password".
//
// To change the starter password or the access code: put the SHA-256 hex of  "dlp-admin:<text>"  below.
//   node -e "console.log(require('crypto').createHash('sha256').update('dlp-admin:YOUR_TEXT').digest('hex'))"
const STARTER_HASH = 'ae6f8e71e5efa79f1247028645987b17107b3897f6ff09fa809e3ad74ad56d13';
const STARTER_IDS  = ['9502762644'];
const ACCESS_CODE_HASH = 'ae6f8e71e5efa79f1247028645987b17107b3897f6ff09fa809e3ad74ad56d13';

const SESSION_KEY  = 'dl_admin';
const ID_KEY       = 'dl_admin_id';
const CONFIG_KEY   = 'dl_admin_cfg';        // starter admin who made their own password
const ACCOUNTS_KEY = 'dl_admin_accounts';   // admins who registered
export const MIN_PASSWORD_LENGTH = 8;

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function ensureSecureContext() {
  if (!globalThis.crypto?.subtle) throw new Error('INSECURE_CONTEXT'); // needs https or localhost
}

const hashLegacy  = pw => sha256Hex(`dlp-admin:${pw}`);               // starter admin / access code
const hashAccount = (id, pw) => sha256Hex(`dlp-admin-account:${id}:${pw}`);

// Email -> lower case. Phone -> last 10 digits.
export function normalizeId(id) {
  const v = String(id || '').trim().toLowerCase();
  return v.includes('@') ? v : v.replace(/\D/g, '').slice(-10);
}

export function isValidId(id) {
  const v = normalizeId(id);
  return /^\S+@\S+\.\S+$/.test(v) || /^\d{10}$/.test(v);
}

function readJson(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v ?? fallback; } catch { return fallback; }
}

const readAccounts  = () => { const a = readJson(ACCOUNTS_KEY, []); return Array.isArray(a) ? a : []; };
const writeAccounts = list => localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
const findAccount   = id => readAccounts().find(a => a.id === normalizeId(id));

function readConfig() {
  const c = readJson(CONFIG_KEY, null);
  return c && c.hash && Array.isArray(c.ids) ? c : null;
}
const legacyHash = () => readConfig()?.hash || STARTER_HASH;
const legacyIds  = () => readConfig()?.ids  || STARTER_IDS;

export const hasCustomPassword = () => Boolean(readConfig());

export function isAdminLoggedIn() {
  return sessionStorage.getItem(SESSION_KEY) === '1';
}

// The phone number / email the admin logged in with
export const getAdminId = () => sessionStorage.getItem(ID_KEY) || '';

// The name the admin gave when registering (empty for the starter admin)
export const getAdminName = (id = getAdminId()) => findAccount(id)?.name || '';

export async function adminLogin(id, password) {
  ensureSecureContext();
  const nid = normalizeId(id);
  let ok = false;

  const account = findAccount(nid);
  if (account) ok = (await hashAccount(nid, password)) === account.hash;
  else ok = legacyIds().includes(nid) && (await hashLegacy(password)) === legacyHash();

  if (ok) { sessionStorage.setItem(SESSION_KEY, '1'); sessionStorage.setItem(ID_KEY, nid); }
  return ok;
}

function checkNewPassword(newPassword) {
  if (String(newPassword).length < MIN_PASSWORD_LENGTH) throw new Error('WEAK_PASSWORD');
  if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) throw new Error('WEAK_PASSWORD');
}

// The access code is asked only when this page is NOT opened on the owner's own computer
// (localhost). That way, once the admin app is put on the internet, strangers cannot register.
export function needsAccessCode() {
  if (typeof window === 'undefined') return false;
  return !['localhost', '127.0.0.1', '[::1]', '::1'].includes(window.location.hostname);
}

// Has anybody registered (or set their own password) in this browser yet?
export const hasAnyAdmin = () => readAccounts().length > 0 || hasCustomPassword();

// Register a new admin.
export async function registerAdmin({ name, id, password, accessCode }) {
  ensureSecureContext();
  if (!String(name || '').trim()) throw new Error('NO_NAME');
  if (!isValidId(id)) throw new Error('BAD_ID');
  checkNewPassword(password);
  if (needsAccessCode() && (await hashLegacy(accessCode || '')) !== ACCESS_CODE_HASH) throw new Error('WRONG_ACCESS_CODE');

  const nid = normalizeId(id);
  if (findAccount(nid)) throw new Error('ID_EXISTS');

  writeAccounts([...readAccounts(), { id: nid, name: String(name).trim(), hash: await hashAccount(nid, password) }]);
}

// Create (or replace) the STARTER admin's own password. Needs the current password.
// `id` becomes an allowed login ID (phone number or email) as well.
export async function createAdminPassword({ id, currentPassword, newPassword }) {
  ensureSecureContext();
  if (!isValidId(id)) throw new Error('BAD_ID');
  checkNewPassword(newPassword);
  if ((await hashLegacy(currentPassword)) !== legacyHash()) throw new Error('WRONG_CURRENT');
  const ids = Array.from(new Set([...legacyIds(), normalizeId(id)]));
  localStorage.setItem(CONFIG_KEY, JSON.stringify({ hash: await hashLegacy(newPassword), ids }));
}

// Same, for an admin who is already logged in (the login ID stays as it is).
export async function changeAdminPassword({ currentPassword, newPassword }) {
  ensureSecureContext();
  checkNewPassword(newPassword);

  const nid = getAdminId();
  const account = findAccount(nid);
  if (account) {
    if ((await hashAccount(nid, currentPassword)) !== account.hash) throw new Error('WRONG_CURRENT');
    const hash = await hashAccount(nid, newPassword);
    writeAccounts(readAccounts().map(a => (a.id === nid ? { ...a, hash } : a)));
    return;
  }

  if ((await hashLegacy(currentPassword)) !== legacyHash()) throw new Error('WRONG_CURRENT');
  localStorage.setItem(CONFIG_KEY, JSON.stringify({ hash: await hashLegacy(newPassword), ids: legacyIds() }));
}

export function adminLogout() {
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(ID_KEY);
}
