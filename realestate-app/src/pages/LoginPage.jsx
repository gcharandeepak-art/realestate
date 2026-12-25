import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { Home, ArrowLeft, ArrowRight, User, Mail, Phone, MapPin, CheckCircle, Loader, Lock, LogIn, Camera, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { resizeImage } from '../utils/image';

// ── Reusable labelled input ───────────────────────────────────────────
function Field({ icon, label, name, value, onChange, placeholder, type = 'text', required }) {
  const [focused, setFocused] = useState(false);
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  return (
    <div style={{ marginBottom: 18 }}>
      <label style={{ display: 'block', color: '#d1d5db', marginBottom: 7, fontWeight: 600, fontSize: '0.88rem' }}>
        {label} {required && <span style={{ color: '#ef4444' }}>*</span>}
      </label>
      <div style={{ position: 'relative' }}>
        <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: focused ? '#f59e0b' : '#6b7280', pointerEvents: 'none' }}>
          {icon}
        </span>
        <input name={name} value={value} onChange={onChange} type={isPassword && show ? 'text' : type}
          placeholder={placeholder} required={required}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={{
            width: '100%', padding: isPassword ? '13px 46px 13px 44px' : '13px 14px 13px 44px',
            background: 'rgba(255,255,255,0.05)',
            border: `1.5px solid ${focused ? '#f59e0b' : 'rgba(255,255,255,0.12)'}`,
            borderRadius: 12, color: 'white', fontFamily: 'Poppins',
            fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box',
          }}
        />
        {isPassword && (
          <button type="button" onClick={() => setShow(s => !s)} title={show ? 'Hide password' : 'Show password'} aria-label={show ? 'Hide password' : 'Show password'}
            style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', padding: 6, cursor: 'pointer', color: show ? '#f59e0b' : '#9ca3af', display: 'flex' }}>
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
export default function LoginPage() {
  const { registerUser, loginUser } = useAuth();
  const { t } = useLang();
  const tl = t.login;
  const navigate = useNavigate();
  const location = useLocation();
  const backTo = location.state?.from || null;
  useEffect(() => { if (location.state?.message) toast(location.state.message, { icon: '🔒', id: 'login-needed' }); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // step: 'role' | 'seller-form' | 'buyer-form'
  // subStep (inside form): 'register' | 'login'
  const [step, setStep]       = useState('role');
  const [subStep, setSubStep] = useState('register');   // register = default (first tab)
  const [loading, setLoading] = useState(false);
  const [photo, setPhoto] = useState(null);           // optional profile photo (data URL)
  const photoRef = useRef(null);

  async function handlePhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try { setPhoto(await resizeImage(file)); }
    catch (err) {
      toast.error(err.message === 'NOT_IMAGE' ? 'Please choose an image file.'
                : err.message === 'TOO_LARGE' ? 'Image is too large (max 8 MB).'
                : 'Could not use that image.');
    }
  }

  const EMPTY_FORM = { name: '', email: '', phone: '', address: '', password: '', confirm: '' };
  const [form, setForm] = useState(EMPTY_FORM);
  const [loginEmail, setLoginEmail]       = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  function handleChange(e) { setForm(p => ({ ...p, [e.target.name]: e.target.value })); }

  function resetBack() {
    if (step !== 'role') { setStep('role'); setSubStep('register'); setForm(EMPTY_FORM); setLoginEmail(''); setLoginPassword(''); setPhoto(null); return; }
    navigate('/');
  }

  const isSeller  = step === 'seller-form';
  const accent    = isSeller ? '#f59e0b' : '#3b82f6';
  const accent2   = isSeller ? '#ef4444' : '#8b5cf6';
  const roleLabel = isSeller ? `${tl.sellerTitle} 🏠` : `${tl.buyerTitle} 🔍`;

  // ── REGISTER ──────────────────────────────────────────────────────
  async function handleRegister(role) {
    if (!form.name || !form.email || !form.phone || !form.address || !form.password) { toast.error('Please fill all fields'); return; }
    if (!/\S+@\S+\.\S+/.test(form.email)) { toast.error('Enter a valid email address'); return; }
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    if (form.password !== form.confirm) { toast.error('Passwords do not match'); return; }
    setLoading(true);
    try {
      const { confirm, ...data } = form; // eslint-disable-line no-unused-vars
      await registerUser(role, { ...data, photo });
      toast.success(`Welcome, ${form.name}! Account created 🎉`);
      navigate(backTo || (role === 'seller' ? '/my-listings' : '/'), { replace: !!backTo });
    } catch (err) {
      if (err.message === 'EMAIL_EXISTS') {
        toast.error('This email is already registered. Please login.');
        setLoginEmail(form.email);
        setSubStep('login');
      } else {
        toast.error('Registration failed. Please try again.');
        console.error('Register error:', err);
      }
    } finally { setLoading(false); }
  }

  // ── LOGIN ─────────────────────────────────────────────────────────
  async function handleLogin(e) {
    e.preventDefault();
    if (!loginEmail || !loginPassword) { toast.error('Enter your email and password'); return; }
    setLoading(true);
    try {
      const { user, passwordWasSet } = await loginUser(loginEmail, loginPassword);
      if (passwordWasSet) toast('This account had no password, so the one you entered is now saved as its password.', { icon: '🔑', duration: 6000 });
      toast.success(`Welcome back, ${user.name}! 👋`);
      navigate(backTo || (user.role === 'seller' ? '/my-listings' : '/'), { replace: !!backTo });
    } catch (err) {
      if (err.message === 'NOT_FOUND') toast.error('Email not registered. Please register first.');
      else if (err.message === 'WRONG_PASSWORD') toast.error('Incorrect password. Please try again.');
      else toast.error('Login failed. Try again.');
    } finally { setLoading(false); }
  }
  // ─────────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '76px 14px 24px', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', width: 600, height: 600, background: 'radial-gradient(circle,rgba(245,158,11,0.07) 0%,transparent 70%)', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', pointerEvents: 'none' }} />

      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 500 }}>
        <div style={{ background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 26, padding: 'clamp(22px,6vw,36px) clamp(16px,6vw,40px) 36px', textAlign: 'center' }}>

          {/* ── Back button ── */}
          <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 24 }}>
            <button onClick={resetBack}
              style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: '#9ca3af', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'Poppins', fontSize: '0.85rem', fontWeight: 500, padding: '7px 14px', borderRadius: 50, transition: 'all 0.2s' }}
              onMouseEnter={e => { e.currentTarget.style.color='#f59e0b'; e.currentTarget.style.borderColor='rgba(245,158,11,0.4)'; e.currentTarget.style.background='rgba(245,158,11,0.08)'; }}
              onMouseLeave={e => { e.currentTarget.style.color='#9ca3af'; e.currentTarget.style.borderColor='rgba(255,255,255,0.12)'; e.currentTarget.style.background='rgba(255,255,255,0.06)'; }}>
              <ArrowLeft size={15} />
              {step === 'role' ? tl.backHome : tl.backRole}
            </button>
          </div>

          {/* Logo */}
          <img src="/logo.svg" alt="Balaji Properties &amp; Lands logo" style={{ width: 150, height: 'auto', display: 'block', margin: '0 auto 16px' }} />

          {/* ══ STEP 1 : Role selection ══ */}
          {step === 'role' && (
            <>
              <h1 style={{ fontSize: '1.9rem', fontWeight: 800, color: 'white', marginBottom: 6 }}>
                {tl.welcomeTo}{' '}
                <span style={{ background: 'linear-gradient(135deg,#f59e0b,#ef4444)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Balaji Properties &amp; Lands</span>
              </h1>
              <p style={{ color: '#9ca3af', marginBottom: 36, fontSize: '0.95rem' }}>{tl.subtitle}</p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(140px,100%),1fr))', gap: 16, marginBottom: 10 }}>
                <div onClick={() => { setStep('seller-form'); setSubStep('register'); }}
                  style={{ background: 'rgba(245,158,11,0.07)', border: '2px solid rgba(245,158,11,0.3)', borderRadius: 20, padding: '28px 16px', cursor: 'pointer', transition: 'all 0.25s ease' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor='#f59e0b'; e.currentTarget.style.transform='translateY(-4px)'; e.currentTarget.style.boxShadow='0 12px 30px rgba(245,158,11,0.2)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor='rgba(245,158,11,0.3)'; e.currentTarget.style.transform='translateY(0)'; e.currentTarget.style.boxShadow='none'; }}>
                  <div style={{ fontSize: '2.4rem', marginBottom: 12 }}>🏠</div>
                  <h3 style={{ color: '#f59e0b', fontWeight: 800, fontSize: '1.1rem', marginBottom: 6 }}>{tl.sellerTitle}</h3>
                  <p style={{ color: '#9ca3af', fontSize: '0.8rem', lineHeight: 1.5 }}>{tl.sellerDesc}</p>
                  <div style={{ marginTop: 14, color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, fontWeight: 700, fontSize: '0.85rem' }}>
                    {tl.continueBtn} <ArrowRight size={15} />
                  </div>
                </div>

                <div onClick={() => { setStep('buyer-form'); setSubStep('register'); }}
                  style={{ background: 'rgba(59,130,246,0.07)', border: '2px solid rgba(59,130,246,0.3)', borderRadius: 20, padding: '28px 16px', cursor: 'pointer', transition: 'all 0.25s ease' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor='#3b82f6'; e.currentTarget.style.transform='translateY(-4px)'; e.currentTarget.style.boxShadow='0 12px 30px rgba(59,130,246,0.2)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor='rgba(59,130,246,0.3)'; e.currentTarget.style.transform='translateY(0)'; e.currentTarget.style.boxShadow='none'; }}>
                  <div style={{ fontSize: '2.4rem', marginBottom: 12 }}>🔍</div>
                  <h3 style={{ color: '#3b82f6', fontWeight: 800, fontSize: '1.1rem', marginBottom: 6 }}>{tl.buyerTitle}</h3>
                  <p style={{ color: '#9ca3af', fontSize: '0.8rem', lineHeight: 1.5 }}>{tl.buyerDesc}</p>
                  <div style={{ marginTop: 14, color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, fontWeight: 700, fontSize: '0.85rem' }}>
                    {tl.continueBtn} <ArrowRight size={15} />
                  </div>
                </div>
              </div>

              <p style={{ color: '#6b7280', fontSize: '0.85rem', marginTop: 20 }}>
                {tl.alreadyAcc}{' '}
                <button onClick={() => { setStep('seller-form'); setSubStep('login'); }}
                  style={{ background: 'none', border: 'none', color: '#f59e0b', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.85rem' }}>
                  {tl.loginLink}
                </button>
              </p>
            </>
          )}

          {/* ══ STEP 2 : Register / Login ══ */}
          {(step === 'seller-form' || step === 'buyer-form') && (
            <>
              {/* Role badge */}
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: `rgba(${isSeller ? '245,158,11' : '59,130,246'},0.12)`, border: `1px solid ${accent}40`, borderRadius: 50, padding: '6px 18px', marginBottom: 20 }}>
                <span style={{ fontSize: '1.1rem' }}>{isSeller ? '🏠' : '🔍'}</span>
                <span style={{ color: accent, fontWeight: 700, fontSize: '0.9rem' }}>{roleLabel}</span>
              </div>

              {/* Register | Login tabs */}
              {(
                <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', borderRadius: 12, padding: 4, marginBottom: 28, gap: 4 }}>
                  <button onClick={() => { setSubStep('register'); setForm(EMPTY_FORM); }}
                    style={{ flex: 1, padding: '10px', border: 'none', borderRadius: 9, cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.9rem', transition: 'all 0.2s', background: subStep === 'register' ? `linear-gradient(135deg,${accent},${accent2})` : 'transparent', color: subStep === 'register' ? 'white' : '#9ca3af' }}>
                    {tl.registerTab}
                  </button>
                  <button onClick={() => { setSubStep('login'); }}
                    style={{ flex: 1, padding: '10px', border: 'none', borderRadius: 9, cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.9rem', transition: 'all 0.2s', background: subStep === 'login' ? `linear-gradient(135deg,${accent},${accent2})` : 'transparent', color: subStep === 'login' ? 'white' : '#9ca3af' }}>
                    {tl.loginTab}
                  </button>
                </div>
              )}

              {/* ── REGISTER FORM ── */}
              {subStep === 'register' && (
                <form onSubmit={e => { e.preventDefault(); handleRegister(isSeller ? 'seller' : 'buyer'); }} style={{ textAlign: 'left' }}>
                  {/* Optional profile photo */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 22 }}>
                    <input ref={photoRef} type="file" accept="image/*" onChange={handlePhoto} style={{ display: 'none' }} />
                    <button type="button" onClick={() => photoRef.current?.click()}
                      style={{ position: 'relative', width: 76, height: 76, borderRadius: '50%', padding: 0, cursor: 'pointer', overflow: 'hidden', flexShrink: 0, background: 'rgba(255,255,255,0.05)', border: `2px ${photo ? 'solid' : 'dashed'} ${photo ? accent : 'rgba(255,255,255,0.3)'}`, color: '#9ca3af', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {photo
                        ? <img src={photo} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : <Camera size={26} />}
                    </button>
                    <div>
                      <div style={{ color: '#d1d5db', fontWeight: 600, fontSize: '0.88rem' }}>{t.nav.addPhoto}</div>
                      <div style={{ display: 'flex', gap: 12, marginTop: 4, fontSize: '0.78rem', fontWeight: 600 }}>
                        <button type="button" onClick={() => photoRef.current?.click()} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: accent, fontFamily: 'Poppins', fontSize: 'inherit', fontWeight: 'inherit' }}>
                          {photo ? t.nav.changePhoto : 'JPG / PNG'}
                        </button>
                        {photo && (
                          <button type="button" onClick={() => setPhoto(null)} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: '#9ca3af', fontFamily: 'Poppins', fontSize: 'inherit', fontWeight: 'inherit' }}>
                            {t.nav.removePhoto}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  <Field icon={<User size={16}/>}   label={tl.fullName} name="name"    value={form.name}    onChange={handleChange} placeholder={tl.fullNamePH} required />
                  <Field icon={<Mail size={16}/>}   label={tl.email}    name="email"   value={form.email}   onChange={handleChange} placeholder={tl.emailPH}    type="email" required />
                  <Field icon={<Phone size={16}/>}  label={tl.phone}    name="phone"   value={form.phone}   onChange={handleChange} placeholder={tl.phonePH}    required />
                  <Field icon={<MapPin size={16}/>} label={tl.address}  name="address" value={form.address} onChange={handleChange} placeholder={tl.addressPH}  required />
                  <Field icon={<Lock size={16}/>}   label="Password" name="password" value={form.password} onChange={handleChange} placeholder="At least 6 characters" type="password" required />
                  <Field icon={<Lock size={16}/>}   label="Confirm password" name="confirm" value={form.confirm} onChange={handleChange} placeholder="Re-enter password" type="password" required />
                  <button type="submit" disabled={loading}
                    style={{ width: '100%', padding: '15px', background: `linear-gradient(135deg,${accent},${accent2})`, border: 'none', borderRadius: 13, color: 'white', fontFamily: 'Poppins', fontWeight: 700, fontSize: '1rem', cursor: loading ? 'wait' : 'pointer', opacity: loading ? 0.75 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, boxShadow: `0 10px 28px ${accent}44`, marginTop: 6 }}>
                    {loading
                      ? <><Loader size={18} style={{ animation: 'spin 1s linear infinite' }}/> {tl.creating}</>
                      : <><CheckCircle size={18}/> {tl.regBtn} {roleLabel}</>}
                  </button>
                </form>
              )}

              {/* ── LOGIN: EMAIL + PASSWORD ── */}
              {subStep === 'login' && (
                <form onSubmit={handleLogin} style={{ textAlign: 'left' }}>
                  <div style={{ background: `rgba(${isSeller ? '245,158,11' : '59,130,246'},0.08)`, border: `1px solid ${accent}30`, borderRadius: 12, padding: '14px 16px', marginBottom: 20, color: '#9ca3af', fontSize: '0.86rem', lineHeight: 1.6 }}>
                    Login with your registered email and <strong style={{ color: accent }}>password</strong>.
                  </div>
                  <Field icon={<Mail size={16}/>} label={tl.regEmail} name="loginEmail"
                    value={loginEmail}
                    onChange={e => setLoginEmail(e.target.value)}
                    placeholder={tl.emailPH} type="email" required />
                  <Field icon={<Lock size={16}/>} label="Password" name="loginPassword" value={loginPassword} onChange={e => setLoginPassword(e.target.value)} placeholder="Your password" type="password" required />
                  <button type="submit" disabled={loading}
                    style={{ width: '100%', padding: '15px', background: `linear-gradient(135deg,${accent},${accent2})`, border: 'none', borderRadius: 13, color: 'white', fontFamily: 'Poppins', fontWeight: 700, fontSize: '1rem', cursor: loading ? 'wait' : 'pointer', opacity: loading ? 0.75 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, boxShadow: `0 10px 28px ${accent}44`, marginTop: 6 }}>
                    {loading
                      ? <><Loader size={18} style={{ animation: 'spin 1s linear infinite' }}/> Logging in...</>
                      : <><LogIn size={18}/> Login</>}
                  </button>
                </form>
              )}

              <p style={{ color: '#6b7280', fontSize: '0.8rem', marginTop: 18 }}>{tl.terms}</p>
            </>
          )}

        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
