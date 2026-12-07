import React, { useState } from 'react';
import { Share2, MessageCircle, Link2, Smartphone } from 'lucide-react';
import toast from 'react-hot-toast';
import { whatsappLink, facebookLink, copyShareText, canNativeShare, nativeShare, shareUrl } from '../utils/share';
// lucide-react no longer ships brand icons, so these two are inline SVGs.
const Facebook = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8.2h2.8l.5-3.3h-3.3V8.4c0-.9.4-1.7 1.8-1.7h1.6V3.9c-.3 0-1.3-.2-2.5-.2-2.6 0-4.3 1.6-4.3 4.4v2.4H7.3v3.3h2.8V22h3.4z" /></svg>
);
const Instagram = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>
);

const chip = (bg, color = 'white') => ({
  display: 'inline-flex', alignItems: 'center', gap: 7, padding: '9px 16px', borderRadius: 50,
  background: bg, color, border: 'none', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 600, fontSize: '0.84rem',
  textDecoration: 'none',
});

// "Share" button that expands into WhatsApp / Facebook / Instagram / copy-link options.
export default function ShareMenu({ property, compact = false }) {
  const [open, setOpen] = useState(false);

  async function copy(message) {
    const ok = await copyShareText(property);
    if (ok) toast.success(message || 'Link copied! 📋');
    else toast.error(`Could not copy. Link: ${shareUrl(property)}`);
    return ok;
  }

  async function shareInstagram() {
    // Instagram has no web share link, so on phones use the share sheet, otherwise copy and open Instagram.
    if (canNativeShare()) { try { await nativeShare(property); } catch { /* ignore */ } return; }
    await copy('Link copied! Paste it in your Instagram post, story or message 📸');
    window.open('https://www.instagram.com/', '_blank', 'noopener');
  }

  return (
    <div>
      <button type="button" onClick={() => setOpen(o => !o)}
        style={{ width: '100%', padding: compact ? '9px' : '13px', background: open ? 'rgba(245,158,11,0.18)' : 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.4)', color: '#f59e0b', borderRadius: compact ? 10 : 12, cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: compact ? '0.85rem' : '0.95rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <Share2 size={compact ? 14 : 17} /> Share this property
      </button>

      {open && (
        <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
          <a href={whatsappLink(property)} target="_blank" rel="noopener noreferrer" style={chip('#25d366')}><MessageCircle size={15} /> WhatsApp</a>
          <a href={facebookLink(property)} target="_blank" rel="noopener noreferrer" style={chip('#1877f2')}><Facebook size={15} /> Facebook</a>
          <button type="button" onClick={shareInstagram} style={chip('linear-gradient(135deg,#f58529,#dd2a7b,#8134af)')}><Instagram size={15} /> Instagram</button>
          <button type="button" onClick={() => copy()} style={chip('rgba(255,255,255,0.1)', '#e5e7eb')}><Link2 size={15} /> Copy link</button>
          {canNativeShare() && (
            <button type="button" onClick={() => nativeShare(property).catch(() => toast.error('Could not open share options'))} style={chip('rgba(255,255,255,0.1)', '#e5e7eb')}><Smartphone size={15} /> More</button>
          )}
        </div>
      )}
    </div>
  );
}
