// The admin's profile (name, email, phone, photo), saved in this browser, one per admin.
import { getAdminId, getAdminName } from './admin';

const keyFor = () => `dl_admin_profile_${getAdminId() || 'default'}`;

export function getProfile() {
  const fallbackName = getAdminName() || 'Admin';
  try {
    const p = JSON.parse(localStorage.getItem(keyFor()) || '{}');
    return { name: p.name || fallbackName, email: p.email || '', phone: p.phone || '', photo: p.photo || null };
  } catch { return { name: fallbackName, email: '', phone: '', photo: null }; }
}

export function saveProfile(profile) {
  const clean = {
    name: String(profile.name || '').trim() || 'Admin',
    email: String(profile.email || '').trim(),
    phone: String(profile.phone || '').trim(),
    photo: profile.photo || null,
  };
  try { localStorage.setItem(keyFor(), JSON.stringify(clean)); }
  catch { throw new Error('STORAGE_FULL'); }
  return clean;
}

export const initialsOf = name =>
  String(name || 'A').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase() || 'A';
