import React, { useEffect, useState } from 'react';
import { Download, X, Share, PlusSquare, MoreHorizontal, Copy, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { onInstallable, promptInstall, isStandalone, isIOS, isAndroid, isInAppBrowser, canAddToHomeScreenIOS, openInChromeUrl } from '../utils/pwa';

// "Install app" button, shown in three places: navbar (desktop + mobile menu), intro screen, bottom banner.
// What it does depends on the phone:
//  - Android Chrome / Samsung / desktop Chrome / Edge: the browser's own install dialog
//  - iPhone / iPad: Apple has no install dialog, so we show the "Share -> Add to Home Screen" steps
//  - inside WhatsApp / Instagram / Facebook: those browsers cannot install, so we help open the page
//    in Chrome / Safari first
// Hidden when the app is already installed and opened from the home screen.

function useInstallMode() {
  const [installable, setInstallable] = useState(false);
  useEffect(() => onInstallable(setInstallable), []);
  if (isStandalone()) return null;
  if (installable) return 'prompt';
  if (isInAppBrowser()) return 'inapp';
  if (canAddToHomeScreenIOS()) return 'ios';
  return null;
}

async function copyLink() {
  const url = window.location.href;
  try { await navigator.clipboard.writeText(url); toast.success('Link copied 📋'); }
  catch { window.prompt('Copy this link:', url); }
}

function Step({ n, children }) {
  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 14 }}>
      <span style={{ width: 26, height: 26, borderRadius: '50%', background: 'linear-gradient(135deg,#f59e0b,#ef4444)', color: '#fff', fontWeight: 800, fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{n}</span>
      <div style={{ color: '#e5e7eb', fontSize: '0.92rem', lineHeight: 1.55, paddingTop: 2 }}>{children}</div>
    </div>
  );
}
const chip = { display: 'inline-flex', alignItems: 'center', gap: 4, background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.18)', borderRadius: 8, padding: '1px 8px', margin: '0 2px', fontWeight: 700, color: '#fff', verticalAlign: 'middle' };

// Step-by-step help for iPhones and for in-app browsers
function InstallGuide({ mode, onClose }) {
  const android = isAndroid();
  return (
    <div onClick={e => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: 12, fontFamily: 'Poppins' }}>
      <div style={{ width: '100%', maxWidth: 420, background: '#141414', border: '1px solid rgba(245,158,11,0.4)', borderRadius: 22, padding: '22px 20px 18px', boxShadow: '0 -10px 40px rgba(0,0,0,0.6)', animation: 'igUp .35s cubic-bezier(.2,.8,.2,1)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
          <img src="/icons/icon-192x192.png" alt="" style={{ width: 46, height: 46, borderRadius: 12 }} />
          <div style={{ flex: 1 }}>
            <div style={{ color: '#fff', fontWeight: 800, fontSize: '1rem' }}>Install Balaji Properties &amp; Lands</div>
            <div style={{ color: '#9ca3af', fontSize: '0.8rem' }}>Free · No Play Store / App Store needed</div>
          </div>
          <button onClick={onClose} aria-label="Close" style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', padding: 4, display: 'flex' }}><X size={20} /></button>
        </div>

        {mode === 'ios' && (
          <>
            <Step n={1}>Tap the <span style={chip}><Share size={14} /> Share</span> button in the browser bar (bottom of the screen in Safari).</Step>
            <Step n={2}>Scroll down and tap <span style={chip}><PlusSquare size={14} /> Add to Home Screen</span></Step>
            <Step n={3}>Tap <strong style={{ color: '#f59e0b' }}>Add</strong>. The Balaji app icon appears on your home screen.</Step>
          </>
        )}

        {mode === 'inapp' && (
          <>
            <p style={{ color: '#d1d5db', fontSize: '0.88rem', lineHeight: 1.6, margin: '0 0 16px' }}>
              This page is open inside another app (WhatsApp, Instagram, Facebook...). Apps can only be installed from {android ? 'Chrome' : 'Safari'}.
            </p>
            {android ? (
              <>
                <a href={openInChromeUrl()} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'linear-gradient(135deg,#f59e0b,#ef4444)', color: '#fff', textDecoration: 'none', padding: '12px', borderRadius: 12, fontWeight: 700, marginBottom: 12 }}>
                  <ExternalLink size={18} /> Open in Chrome
                </a>
                <Step n={1}>Or tap <span style={chip}><MoreHorizontal size={14} /></span> (top right) and choose <strong style={{ color: '#fff' }}>Open in Chrome / Open in browser</strong>.</Step>
                <Step n={2}>In Chrome, tap <strong style={{ color: '#f59e0b' }}>Install</strong> at the bottom of the page.</Step>
              </>
            ) : (
              <>
                <Step n={1}>Tap <span style={chip}><MoreHorizontal size={14} /></span> or <span style={chip}><ExternalLink size={14} /></span> and choose <strong style={{ color: '#fff' }}>Open in Safari</strong>.</Step>
                <Step n={2}>In Safari, tap <span style={chip}><Share size={14} /> Share</span> then <span style={chip}><PlusSquare size={14} /> Add to Home Screen</span></Step>
              </>
            )}
            <button onClick={copyLink} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', color: '#e5e7eb', padding: '11px', borderRadius: 12, fontFamily: 'Poppins', fontWeight: 600, cursor: 'pointer' }}>
              <Copy size={16} /> Copy link (paste it in {android ? 'Chrome' : 'Safari'})
            </button>
          </>
        )}

        <button onClick={onClose} style={{ width: '100%', marginTop: 10, background: 'none', border: 'none', color: '#6b7280', fontFamily: 'Poppins', fontSize: '0.85rem', cursor: 'pointer', padding: 6 }}>Maybe later</button>
      </div>
      <style>{`@keyframes igUp { from { transform: translateY(40px); opacity: 0; } to { transform: none; opacity: 1; } }`}</style>
    </div>
  );
}

export default function InstallButton({ variant = 'navbar' }) {   // 'navbar' | 'intro' | 'banner'
  const mode = useInstallMode();
  const [guide, setGuide]         = useState(false);
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem('pwa_banner_dismissed') === '1');

  if (!mode) return null;
  if (dismissed && variant === 'banner') return null;

  async function install() {
    if (mode !== 'prompt') { setGuide(true); return; }
    const outcome = await promptInstall();
    if (outcome === 'accepted') toast.success('App installed 🎉 Open it from your home screen.');
    else if (outcome === 'dismissed') toast('You can always install later.', { icon: '📌' });
  }
  const guideModal = guide && <InstallGuide mode={mode} onClose={() => setGuide(false)} />;

  if (variant === 'banner') {
    const sub = mode === 'inapp' ? 'Open in your browser to install the app' : isIOS() ? 'Add it to your home screen in 3 taps' : 'Add to your home screen for quick access';
    return (
      <>
        <div style={{ position: 'fixed', bottom: 80, left: 16, right: 16, zIndex: 800, background: '#1a1a1a', border: '1px solid rgba(245,158,11,0.5)', borderRadius: 16, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 12px 32px rgba(0,0,0,0.6)', fontFamily: 'Poppins' }}>
          <img src="/logo.svg" alt="logo" style={{ width: 40, height: 40, flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: 'white', fontWeight: 700, fontSize: '0.92rem' }}>Install Balaji Properties & Lands</div>
            <div style={{ color: '#9ca3af', fontSize: '0.78rem' }}>{sub}</div>
          </div>
          <button onClick={install} style={{ background: 'linear-gradient(135deg,#f59e0b,#ef4444)', border: 'none', color: 'white', borderRadius: 50, padding: '8px 16px', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', flexShrink: 0, whiteSpace: 'nowrap' }}>{mode === 'inapp' ? 'How?' : 'Install'}</button>
          <button onClick={() => { setDismissed(true); sessionStorage.setItem('pwa_banner_dismissed','1'); }} title="Dismiss" style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', padding: 4, display: 'flex', flexShrink: 0 }}><X size={18} /></button>
        </div>
        {guideModal}
      </>
    );
  }

  if (variant === 'intro') {
    return (
      <>
        <button onClick={install}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 26px', borderRadius: 50, fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.95rem', background: 'rgba(245,158,11,0.15)', border: '1.5px solid rgba(245,158,11,0.6)', color: '#f59e0b', cursor: 'pointer' }}>
          <Download size={18} /> Install App
        </button>
        {guideModal}
      </>
    );
  }

  // navbar (default): compact button
  return (
    <>
      <button onClick={install} title="Install Balaji Properties & Lands as an app"
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 50, fontFamily: 'Poppins', fontWeight: 600, fontSize: '0.84rem', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.5)', color: '#f59e0b', cursor: 'pointer', whiteSpace: 'nowrap' }}>
        <Download size={14} /> Install
      </button>
      {guideModal}
    </>
  );
}
