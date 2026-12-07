import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Mail, Phone, User, ShieldCheck, UserCog, KeyRound, LogOut } from 'lucide-react';
import { getProfile } from '../utils/profile';
import { getAdminId } from '../utils/admin';
import AdminAvatar from './AdminAvatar';
import EditProfileModal from './EditProfileModal';

const menuBtn = { display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '10px 12px', borderRadius: 10, background: 'transparent', border: 'none', color: '#d1d5db', cursor: 'pointer', fontFamily: 'Poppins', fontSize: '0.88rem', fontWeight: 500, textAlign: 'left' };

// Account button in the top bar: shows who is logged in and opens the account menu.
export default function ProfileMenu({ onChangePassword, onLogout }) {
  const [open, setOpen]       = useState(false);
  const [editing, setEditing] = useState(false);
  const [profile, setProfile] = useState(getProfile);
  const loginId = getAdminId();
  const firstName = profile.name.trim().split(' ')[0];

  const hover = e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; };
  const leave = e => { e.currentTarget.style.background = 'transparent'; };
  const pick = fn => () => { setOpen(false); fn(); };

  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(o => !o)} title="My account"
        style={{ display: 'flex', alignItems: 'center', gap: 9, background: 'rgba(255,255,255,0.08)', border: `1.5px solid ${open ? '#f59e0b' : 'rgba(255,255,255,0.22)'}`, borderRadius: 50, padding: '5px 14px 5px 5px', color: 'white', cursor: 'pointer', fontFamily: 'Poppins' }}>
        <AdminAvatar profile={profile} size={32} />
        <span style={{ fontWeight: 600, fontSize: '0.9rem', maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{firstName}</span>
        {open ? <ChevronUp size={14} style={{ opacity: 0.7 }} /> : <ChevronDown size={14} style={{ opacity: 0.7 }} />}
      </button>

      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 998 }} onClick={() => setOpen(false)} />
          <div style={{ position: 'absolute', top: 'calc(100% + 10px)', right: 0, width: 300, background: '#161616', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 18, overflow: 'hidden', zIndex: 999, boxShadow: '0 20px 50px rgba(0,0,0,0.6)' }}>
            <div style={{ padding: '20px 20px 16px', display: 'flex', alignItems: 'center', gap: 14, borderBottom: '1px solid rgba(255,255,255,0.08)', background: 'linear-gradient(135deg, rgba(245,158,11,0.09), transparent)' }}>
              <AdminAvatar profile={profile} size={56} border="2px solid #f59e0b" />
              <div style={{ minWidth: 0 }}>
                <div style={{ color: 'white', fontWeight: 700, fontSize: '1rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profile.name}</div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 4, background: 'rgba(245,158,11,0.13)', color: '#f59e0b', border: '1px solid rgba(245,158,11,0.35)', borderRadius: 50, padding: '2px 10px', fontSize: '0.72rem', fontWeight: 700 }}>
                  <ShieldCheck size={12} /> Admin
                </span>
              </div>
            </div>

            <div style={{ padding: '14px 20px', display: 'flex', flexDirection: 'column', gap: 10, color: '#d1d5db', fontSize: '0.84rem' }}>
              {loginId && <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}><User size={15} color="#f59e0b" style={{ flexShrink: 0, marginTop: 2 }} /><span style={{ wordBreak: 'break-all' }}>Login ID: {loginId}</span></div>}
              {profile.email && <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}><Mail size={15} color="#f59e0b" style={{ flexShrink: 0, marginTop: 2 }} /><span style={{ wordBreak: 'break-all' }}>{profile.email}</span></div>}
              {profile.phone && <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}><Phone size={15} color="#f59e0b" style={{ flexShrink: 0, marginTop: 2 }} /><span>{profile.phone}</span></div>}
              {!profile.email && !profile.phone && <span style={{ color: '#6b7280', fontSize: '0.8rem' }}>Add your email and phone in Edit profile.</span>}
            </div>

            <div style={{ padding: '0 10px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
              <button style={menuBtn} onMouseEnter={hover} onMouseLeave={leave} onClick={pick(() => setEditing(true))}><UserCog size={16} color="#f59e0b" /> Edit profile</button>
              <button style={menuBtn} onMouseEnter={hover} onMouseLeave={leave} onClick={pick(onChangePassword)}><KeyRound size={16} color="#f59e0b" /> Change password</button>
            </div>

            <div style={{ padding: '8px 12px 12px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              <button onClick={pick(onLogout)}
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 10, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.35)', borderRadius: 10, color: '#ef4444', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 600, fontSize: '0.88rem' }}
                onMouseEnter={e => { e.currentTarget.style.background = '#ef4444'; e.currentTarget.style.color = 'white'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.1)'; e.currentTarget.style.color = '#ef4444'; }}>
                <LogOut size={15} /> Logout
              </button>
            </div>
          </div>
        </>
      )}

      {editing && <EditProfileModal profile={profile} onClose={() => setEditing(false)} onSaved={setProfile} />}
    </div>
  );
}
