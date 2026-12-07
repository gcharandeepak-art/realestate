import React, { useRef, useState } from 'react';
import { X, User, Mail, Phone, Camera, UserCog, Loader } from 'lucide-react';
import toast from 'react-hot-toast';
import { resizeImage } from '../utils/image';
import { saveProfile } from '../utils/profile';
import AdminAvatar from './AdminAvatar';

const inputStyle = { width: '100%', padding: '13px 14px 13px 44px', background: 'rgba(255,255,255,0.05)', border: '1.5px solid rgba(255,255,255,0.12)', borderRadius: 12, color: 'white', fontFamily: 'Poppins', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' };

function Row({ icon, label, children }) {
  return (
    <div style={{ marginBottom: 16, textAlign: 'left' }}>
      <label style={{ display: 'block', color: '#d1d5db', marginBottom: 7, fontWeight: 600, fontSize: '0.86rem' }}>{label}</label>
      <div style={{ position: 'relative' }}>
        <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#6b7280', pointerEvents: 'none', display: 'flex' }}>{icon}</span>
        {children}
      </div>
    </div>
  );
}

export default function EditProfileModal({ profile, onClose, onSaved }) {
  const [form, setForm]   = useState({ name: profile.name, email: profile.email, phone: profile.phone, photo: profile.photo });
  const [busy, setBusy]   = useState(false);
  const fileRef = useRef(null);
  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }));

  async function pickPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try { setForm(f => ({ ...f, photo: null })); const photo = await resizeImage(file); setForm(f => ({ ...f, photo })); }
    catch (err) {
      toast.error(err.message === 'NOT_IMAGE' ? 'Please choose an image file.' : err.message === 'TOO_LARGE' ? 'Image is too large (max 8 MB).' : 'Could not use that image.');
    }
  }

  function submit(e) {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Please enter your name'); return; }
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) { toast.error('Enter a valid email address'); return; }
    if (form.phone.trim() && form.phone.replace(/\D/g, '').length < 10) { toast.error('Enter a valid 10-digit phone number'); return; }
    setBusy(true);
    try {
      onSaved(saveProfile(form));
      toast.success('Profile updated ✅');
      onClose();
    } catch (err) {
      toast.error(err.message === 'STORAGE_FULL' ? 'Browser storage is full. Try a smaller photo.' : 'Could not save your profile.');
    } finally { setBusy(false); }
  }

  return (
    <div onClick={e => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, overflowY: 'auto' }}>
      <form onSubmit={submit} style={{ position: 'relative', width: '100%', maxWidth: 460, background: '#111', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 22, padding: '30px 30px 26px' }}>
        <button type="button" onClick={onClose} aria-label="Close" style={{ position: 'absolute', top: 14, right: 14, width: 34, height: 34, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.05)', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={18} /></button>
        <h3 style={{ color: 'white', fontWeight: 800, fontSize: '1.3rem', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}><UserCog size={20} color="#f59e0b" /> Edit profile</h3>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 22 }}>
          <input ref={fileRef} type="file" accept="image/*" onChange={pickPhoto} style={{ display: 'none' }} />
          <button type="button" onClick={() => fileRef.current?.click()} title="Change photo" style={{ position: 'relative', background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
            <AdminAvatar profile={form} size={72} border="2px solid #f59e0b" />
            <span style={{ position: 'absolute', right: -3, bottom: -3, width: 24, height: 24, borderRadius: '50%', background: '#f59e0b', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #111' }}><Camera size={12} /></span>
          </button>
          <div style={{ display: 'flex', gap: 14, fontSize: '0.82rem', fontWeight: 600 }}>
            <button type="button" onClick={() => fileRef.current?.click()} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: '#f59e0b', fontFamily: 'Poppins', fontSize: 'inherit', fontWeight: 'inherit' }}>Change photo</button>
            {form.photo && <button type="button" onClick={() => setForm(f => ({ ...f, photo: null }))} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: '#9ca3af', fontFamily: 'Poppins', fontSize: 'inherit', fontWeight: 'inherit' }}>Remove</button>}
          </div>
        </div>

        <Row icon={<User size={16} />} label="Name *"><input value={form.name} onChange={set('name')} placeholder="Your name" required style={inputStyle} /></Row>
        <Row icon={<Mail size={16} />} label="Email"><input type="email" value={form.email} onChange={set('email')} placeholder="you@gmail.com" style={inputStyle} /></Row>
        <Row icon={<Phone size={16} />} label="Phone"><input value={form.phone} onChange={set('phone')} placeholder="10-digit mobile" inputMode="tel" style={inputStyle} /></Row>

        <button type="submit" disabled={busy}
          style={{ width: '100%', padding: 14, border: 'none', borderRadius: 13, background: 'linear-gradient(135deg,#f59e0b,#ef4444)', color: 'white', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.98rem', cursor: busy ? 'wait' : 'pointer', opacity: busy ? 0.75 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          {busy ? <><Loader size={17} /> Saving...</> : 'Save profile'}
        </button>
        <p style={{ color: '#6b7280', fontSize: '0.76rem', textAlign: 'center', marginTop: 12 }}>Saved in this browser only.</p>
      </form>
    </div>
  );
}
