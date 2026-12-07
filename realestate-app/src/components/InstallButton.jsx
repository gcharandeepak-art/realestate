import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { onInstallable, promptInstall } from '../utils/pwa';

// A small "Install" button that appears in the top-right corner (next to the language switcher)
// once the browser decides the site is installable. After install it disappears.
//
// On the IntroScreen we render the same button in the action area so users see it right away.
export default function InstallButton({ variant = 'navbar' }) {   // 'navbar' | 'intro' | 'banner'
  const [installable, setInstallable] = useState(false);
  const [dismissed, setDismissed]     = useState(() => sessionStorage.getItem('pwa_banner_dismissed') === '1');

  useEffect(() => onInstallable(setInstallable), []);

  if (!installable) return null;
  if (dismissed && variant === 'banner') return null;

  async function install() {
    const outcome = await promptInstall();
    if (outcome === 'accepted') toast.success('App installed 🎉 Open it from your home screen.');
    else if (outcome === 'dismissed') toast('You can always install later.', { icon: '📌' });
  }

  if (variant === 'banner') {
    return (
      <div style={{ position: 'fixed', bottom: 80, left: 16, right: 16, zIndex: 800, background: '#1a1a1a', border: '1px solid rgba(245,158,11,0.5)', borderRadius: 16, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 12px 32px rgba(0,0,0,0.6)', fontFamily: 'Poppins' }}>
        <img src="/logo.svg" alt="logo" style={{ width: 40, height: 40, flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: 'white', fontWeight: 700, fontSize: '0.92rem' }}>Install Balaji Properties & Lands</div>
          <div style={{ color: '#9ca3af', fontSize: '0.78rem' }}>Add to your home screen for quick access</div>
        </div>
        <button onClick={install} style={{ background: 'linear-gradient(135deg,#f59e0b,#ef4444)', border: 'none', color: 'white', borderRadius: 50, padding: '8px 16px', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', flexShrink: 0, whiteSpace: 'nowrap' }}>Install</button>
        <button onClick={() => { setDismissed(true); sessionStorage.setItem('pwa_banner_dismissed','1'); }} title="Dismiss" style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', padding: 4, display: 'flex', flexShrink: 0 }}><X size={18} /></button>
      </div>
    );
  }

  if (variant === 'intro') {
    return (
      <button onClick={install}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 26px', borderRadius: 50, fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.95rem', background: 'rgba(245,158,11,0.15)', border: '1.5px solid rgba(245,158,11,0.6)', color: '#f59e0b', cursor: 'pointer' }}>
        <Download size={18} /> Install App
      </button>
    );
  }

  // navbar (default): compact button
  return (
    <button onClick={install} title="Install Balaji Properties & Lands as an app"
      style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 50, fontFamily: 'Poppins', fontWeight: 600, fontSize: '0.84rem', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.5)', color: '#f59e0b', cursor: 'pointer', whiteSpace: 'nowrap' }}>
      <Download size={14} /> Install
    </button>
  );
}
