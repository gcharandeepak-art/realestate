import React, { useState } from 'react';
import { X, Lock, KeyRound, Loader } from 'lucide-react';
import toast from 'react-hot-toast';
import { changeAdminPassword } from '../utils/admin';
import { Field, errorMessage } from './Fields';

export default function ChangePasswordModal({ onClose }) {
  const [current, setCurrent] = useState('');
  const [newPw, setNewPw]     = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy]       = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (newPw !== confirm) { toast.error('New password and confirm password do not match'); return; }
    setBusy(true);
    try {
      await changeAdminPassword({ currentPassword: current, newPassword: newPw });
      toast.success('Password changed ✅');
      onClose();
    } catch (err) { toast.error(errorMessage(err)); }
    finally { setBusy(false); }
  }

  return (
    <div onClick={e => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, overflowY: 'auto' }}>
      <form onSubmit={submit} style={{ position: 'relative', width: '100%', maxWidth: 440, background: '#111', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 22, padding: '30px 30px 26px' }}>
        <button type="button" onClick={onClose} aria-label="Close" style={{ position: 'absolute', top: 14, right: 14, width: 34, height: 34, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.05)', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={18} /></button>
        <h3 style={{ color: 'white', fontWeight: 800, fontSize: '1.3rem', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}><KeyRound size={20} color="#f59e0b" /> Change password</h3>
        <Field icon={<Lock size={16} />} label="Current password" type="password" value={current} onChange={setCurrent} placeholder="Your current password" autoComplete="current-password" autoFocus />
        <Field icon={<Lock size={16} />} label="New password" type="password" value={newPw} onChange={setNewPw} placeholder="At least 8 characters, letters and numbers" autoComplete="new-password" />
        <Field icon={<Lock size={16} />} label="Confirm new password" type="password" value={confirm} onChange={setConfirm} placeholder="Type the new password again" autoComplete="new-password" />
        <button type="submit" disabled={busy}
          style={{ width: '100%', padding: 14, border: 'none', borderRadius: 13, background: 'linear-gradient(135deg,#f59e0b,#ef4444)', color: 'white', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.98rem', cursor: busy ? 'wait' : 'pointer', opacity: busy ? 0.75 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          {busy ? <><Loader size={17} style={{ animation: 'adminSpin 1s linear infinite' }} /> Saving...</> : 'Save new password'}
        </button>
        <style>{`@keyframes adminSpin{to{transform:rotate(360deg)}}`}</style>
      </form>
    </div>
  );
}
