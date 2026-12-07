import React, { useState } from 'react';
import { ShieldCheck, Loader, LogIn, Lock, User, KeyRound, ArrowLeft, UserPlus, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminLogin, createAdminPassword, registerAdmin, hasCustomPassword, hasAnyAdmin, needsAccessCode } from '../utils/admin';
import { unlockAudio } from '../utils/alert';
import { Field, errorMessage } from '../components/Fields';

const primaryBtn = busy => ({
  width: '100%', padding: 15, border: 'none', borderRadius: 13, background: 'linear-gradient(135deg,#f59e0b,#ef4444)', color: 'white',
  fontFamily: 'Poppins', fontWeight: 700, fontSize: '1rem', cursor: busy ? 'wait' : 'pointer', opacity: busy ? 0.75 : 1,
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, boxShadow: '0 10px 28px rgba(245,158,11,0.27)',
});
const linkBtn = { background: 'none', border: 'none', color: '#f59e0b', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 600, fontSize: '0.86rem' };

export default function AdminLogin({ onDone }) {
  // the very first time (nobody registered yet) the register screen opens, not login
  const firstTime = !hasAnyAdmin();   // nobody registered in this browser yet
  const [mode, setMode]         = useState(() => (hasAnyAdmin() ? 'login' : 'register'));   // 'login' | 'create' | 'register'
  const [busy, setBusy]         = useState(false);
  const [adminId, setAdminId]   = useState('');
  const [password, setPassword] = useState('');
  const [current, setCurrent]   = useState('');
  const [newPw, setNewPw]       = useState('');
  const [confirm, setConfirm]   = useState('');
  const [regName, setRegName]   = useState('');
  const [accessCode, setAccessCode] = useState('');

  async function login(e) {
    e.preventDefault();
    unlockAudio(); // lets the notification sound play after login
    setBusy(true);
    try {
      if (await adminLogin(adminId, password)) { toast.success('Welcome, admin'); onDone(); }
      else toast.error('Wrong email / phone number or password');
    } catch (err) { toast.error(errorMessage(err)); }
    finally { setBusy(false); }
  }

  async function create(e) {
    e.preventDefault();
    if (newPw !== confirm) { toast.error('New password and confirm password do not match'); return; }
    setBusy(true);
    try {
      await createAdminPassword({ id: adminId, currentPassword: current, newPassword: newPw });
      toast.success('Password created. Please login with it.');
      setPassword(''); setCurrent(''); setNewPw(''); setConfirm('');
      setMode('login');
    } catch (err) { toast.error(errorMessage(err)); }
    finally { setBusy(false); }
  }

  async function register(e) {
    e.preventDefault();
    if (newPw !== confirm) { toast.error('Password and confirm password do not match'); return; }
    setBusy(true);
    try {
      await registerAdmin({ name: regName, id: adminId, password: newPw, accessCode });
      toast.success('Registered ✅ Please login with your new account.');
      setPassword(''); setNewPw(''); setConfirm(''); setAccessCode(''); setRegName('');
      setMode('login');
    } catch (err) { toast.error(errorMessage(err)); }
    finally { setBusy(false); }
  }

  const creating = mode === 'create';
  const registering = mode === 'register';

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', width: 600, height: 600, background: 'radial-gradient(circle,rgba(245,158,11,0.07) 0%,transparent 70%)', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', pointerEvents: 'none' }} />

      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 500 }}>
        <form onSubmit={registering ? register : creating ? create : login} style={{ background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 26, padding: '40px 40px 36px', textAlign: 'center' }}>

          <img src="/logo.svg" alt="Balaji Properties &amp; Lands logo" style={{ width: 150, height: 'auto', display: 'block', margin: '0 auto 16px' }} />

          <h1 style={{ fontSize: '1.9rem', fontWeight: 800, color: 'white', marginBottom: 6, lineHeight: 1.25 }}>
            Welcome to{' '}
            <span style={{ background: 'linear-gradient(135deg,#f59e0b,#ef4444)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Balaji Properties &amp; Lands</span>
          </h1>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.4)', borderRadius: 50, padding: '6px 18px', margin: '8px 0 26px' }}>
            <ShieldCheck size={16} color="#f59e0b" />
            <span style={{ color: '#f59e0b', fontWeight: 700, fontSize: '0.9rem' }}>{registering ? (firstTime ? 'Create your admin account' : 'Register new admin') : creating ? 'Create admin password' : 'Admin'}</span>
          </div>

          {mode === 'login' && (
            <>
              <Field icon={<User size={16} />} label="Email or phone number" value={adminId} onChange={setAdminId} placeholder="admin@gmail.com or 9502762644" autoComplete="username" autoFocus />
              <Field icon={<Lock size={16} />} label="Admin password" type="password" value={password} onChange={setPassword} placeholder="Enter admin password" autoComplete="current-password" />
              <button type="submit" disabled={busy} style={primaryBtn(busy)}>
                {busy ? <><Loader size={18} style={{ animation: 'adminSpin 1s linear infinite' }} /> Checking...</> : <><LogIn size={18} /> Login as Admin</>}
              </button>
              <div style={{ marginTop: 18 }}>
                <button type="button" onClick={() => setMode('create')} style={linkBtn}>
                  {hasCustomPassword() ? 'Change my password' : 'First time? Create my own password'}
                </button>
                <span style={{ color: '#4b5563', margin: '0 10px' }}>|</span>
                <button type="button" onClick={() => setMode('register')} style={linkBtn}>New admin? Register</button>
              </div>
            </>
          )}

          {registering && (
            <>
              <Field icon={<User size={16} />} label="Full name" value={regName} onChange={setRegName} placeholder="Your name" autoComplete="name" autoFocus />
              <Field icon={<Mail size={16} />} label="Email or phone number" value={adminId} onChange={setAdminId} placeholder="admin@gmail.com or 9876543210" autoComplete="username" hint="You will login with this." />
              <Field icon={<Lock size={16} />} label="Password" type="password" value={newPw} onChange={setNewPw} placeholder="At least 8 characters, letters and numbers" autoComplete="new-password" />
              <Field icon={<Lock size={16} />} label="Confirm password" type="password" value={confirm} onChange={setConfirm} placeholder="Type the password again" autoComplete="new-password" />
              {needsAccessCode() && (
                <Field icon={<KeyRound size={16} />} label="Admin access code" type="password" value={accessCode} onChange={setAccessCode} placeholder="Code given by the owner" autoComplete="off" hint="Only people who know this code can become admin." />
              )}
              <button type="submit" disabled={busy} style={primaryBtn(busy)}>
                {busy ? <><Loader size={18} style={{ animation: 'adminSpin 1s linear infinite' }} /> Registering...</> : <><UserPlus size={18} /> Register as Admin</>}
              </button>
              <div style={{ marginTop: 18 }}>
                <button type="button" onClick={() => setMode('login')} style={{ ...linkBtn, color: '#9ca3af', display: 'inline-flex', alignItems: 'center', gap: 6 }}><ArrowLeft size={14} /> {firstTime ? 'Already registered? Login' : 'Back to login'}</button>
              </div>
            </>
          )}

          {creating && (
            <>
              <Field icon={<User size={16} />} label="Your email or phone number" value={adminId} onChange={setAdminId} placeholder="admin@gmail.com or 9502762644" autoComplete="username" autoFocus
                hint="This becomes your admin login ID." />
              <Field icon={<KeyRound size={16} />} label={hasCustomPassword() ? 'Current password' : 'Starter password'} type="password" value={current} onChange={setCurrent} placeholder={hasCustomPassword() ? 'Your current password' : 'Password given to you at the start'} autoComplete="current-password" />
              <Field icon={<Lock size={16} />} label="New password" type="password" value={newPw} onChange={setNewPw} placeholder="At least 8 characters, letters and numbers" autoComplete="new-password" />
              <Field icon={<Lock size={16} />} label="Confirm new password" type="password" value={confirm} onChange={setConfirm} placeholder="Type the new password again" autoComplete="new-password" />
              <button type="submit" disabled={busy} style={primaryBtn(busy)}>
                {busy ? <><Loader size={18} style={{ animation: 'adminSpin 1s linear infinite' }} /> Saving...</> : <><KeyRound size={18} /> Save my password</>}
              </button>
              <div style={{ marginTop: 18 }}>
                <button type="button" onClick={() => setMode('login')} style={{ ...linkBtn, color: '#9ca3af', display: 'inline-flex', alignItems: 'center', gap: 6 }}><ArrowLeft size={14} /> Back to login</button>
              </div>
            </>
          )}

          <p style={{ color: '#6b7280', fontSize: '0.8rem', marginTop: 16 }}>Only the Balaji Properties &amp; Lands team can open this page.</p>
        </form>
      </div>
      <style>{`@keyframes adminSpin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
