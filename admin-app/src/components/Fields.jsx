import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const labelStyle = { display: 'block', color: '#d1d5db', marginBottom: 7, fontWeight: 600, fontSize: '0.88rem' };
const inputStyle = { width: '100%', background: 'rgba(255,255,255,0.05)', border: '1.5px solid rgba(255,255,255,0.12)', borderRadius: 12, color: 'white', fontFamily: 'Poppins', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' };
const focus = e => { e.target.style.borderColor = '#f59e0b'; };
const blur  = e => { e.target.style.borderColor = 'rgba(255,255,255,0.12)'; };

// Text input with a left icon. Pass type="password" to get a show/hide eye button.
export function Field({ icon, label, value, onChange, placeholder, type = 'text', autoComplete, autoFocus, hint }) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  return (
    <div style={{ textAlign: 'left', marginBottom: 18 }}>
      <label style={labelStyle}>{label} <span style={{ color: '#ef4444' }}>*</span></label>
      <div style={{ position: 'relative' }}>
        <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#6b7280', pointerEvents: 'none', display: 'flex' }}>{icon}</span>
        <input type={isPassword && show ? 'text' : type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
          required autoComplete={autoComplete} autoFocus={autoFocus} onFocus={focus} onBlur={blur}
          style={{ ...inputStyle, padding: isPassword ? '13px 46px 13px 44px' : '13px 14px 13px 44px' }} />
        {isPassword && (
          <button type="button" onClick={() => setShow(s => !s)} title={show ? 'Hide password' : 'Show password'} aria-label={show ? 'Hide password' : 'Show password'}
            style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: show ? '#f59e0b' : '#9ca3af', cursor: 'pointer', padding: 6, display: 'flex' }}>
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {hint && <p style={{ color: '#6b7280', fontSize: '0.76rem', marginTop: 6 }}>{hint}</p>}
    </div>
  );
}

export function errorMessage(err) {
  switch (err.message) {
    case 'INSECURE_CONTEXT': return 'Open this page on localhost or https.';
    case 'WRONG_CURRENT':    return 'Current password is wrong.';
    case 'WEAK_PASSWORD':    return 'New password needs at least 8 characters, with letters and numbers.';
    case 'BAD_ID':           return 'Enter a valid email or a 10-digit phone number.';
    case 'NO_NAME':          return 'Please enter your name.';
    case 'ID_EXISTS':        return 'This email / phone number is already registered. Please login.';
    case 'WRONG_ACCESS_CODE': return 'Wrong admin access code. Ask the owner for it.';
    default:                 return 'Something went wrong. Please try again.';
  }
}
