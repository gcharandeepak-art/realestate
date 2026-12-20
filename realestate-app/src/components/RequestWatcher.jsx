import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { fetchAllRequests, subscribeLive } from '../utils/requestsStore';
import { fetchAllListings } from '../utils/listingsStore';
import { isFirebaseConfigured } from '../firebase/config';
import { unlockAudio, onAudioState, playApproved, playRejected, playPing, desktopNotify } from '../utils/notify';
import { telLink } from '../utils/company';

// Watches the logged-in user's sell / buy requests AND the properties they posted.
// When the admin approves or rejects one, the user gets a sound, an on-screen message and
// (if allowed) a desktop notification. Each decision is announced only once, even after reloads.
// Changes arrive instantly through subscribeLive; the timer below is only a slower backup.
const POLL_MS = isFirebaseConfigured ? 30000 : 10000;

const pill = (bg) => ({ background: bg, color: 'white', border: 'none', borderRadius: 50, padding: '6px 14px', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', textDecoration: 'none', display: 'inline-block' });

export default function RequestWatcher() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const uid = currentUser?.uid;
  const [hasPending, setHasPending] = useState(false);
  const [audioOk, setAudioOk]       = useState(false);
  useEffect(() => onAudioState(setAudioOk), []);

  useEffect(() => {
    if (!uid) return undefined;
    const reqKey  = `dl_notified_${uid}`;
    const listKey = `dl_notified_listings_${uid}`;
    const read = key => { try { return JSON.parse(localStorage.getItem(key) || '{}'); } catch { return {}; } };
    let stopped = false;
    let busy = false;

    // One pop-up card: sound + on-screen card + desktop notification
    function showCard({ ok, title, text, actionLabel, onAction, callUs }) {
      if (ok) playApproved(); else playRejected();
      desktopNotify(title, text, onAction);
      toast.custom(t => (
        <div style={{ width: 'min(380px, calc(100vw - 32px))', background: '#1a1a1a', color: '#fff', border: `1px solid ${ok ? 'rgba(34,197,94,0.6)' : 'rgba(239,68,68,0.5)'}`, borderRadius: 14, padding: '14px 16px', fontFamily: 'Poppins', boxShadow: '0 12px 30px rgba(0,0,0,0.5)', opacity: t.visible ? 1 : 0, transition: 'opacity .3s' }}>
          <div style={{ fontWeight: 800, marginBottom: 4 }}>{title}</div>
          <div style={{ color: '#d1d5db', fontSize: '0.86rem', lineHeight: 1.55, marginBottom: 10 }}>{text}</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {callUs
              ? <a style={pill('linear-gradient(135deg,#f59e0b,#ef4444)')} href={telLink()}>Call us</a>
              : <button style={pill('linear-gradient(135deg,#22c55e,#16a34a)')} onClick={() => { onAction(); toast.dismiss(t.id); }}>{actionLabel}</button>}
            <button style={pill('rgba(255,255,255,0.12)')} onClick={() => toast.dismiss(t.id)}>Close</button>
          </div>
        </div>
      ), { duration: 15000 });
    }

    function announceRequest(r) {
      const approved = r.status === 'approved';
      const sell = r.type === 'sell';
      showCard({
        ok: approved,
        title: approved ? 'Request approved 🎉' : 'Request not approved',
        text: approved
          ? (sell ? 'Your sell request is approved! You can now add your property.' : 'Your buy request is approved! You can now see exact locations and directions.')
          : `Your ${r.type} request was not approved. Please call us for details.`,
        actionLabel: sell ? 'Add property now' : 'Browse properties',
        onAction: () => navigate(sell ? '/add-listing' : '/listings'),
        callUs: !approved,
      });
    }

    function announceListing(l) {
      const approved = l.status === 'approved';
      showCard({
        ok: approved,
        title: approved ? 'Your property is live 🎉' : 'Property not approved',
        text: approved
          ? `"${l.title}" is approved. Buyers can see it now.`
          : `"${l.title}" was not approved. Please call us for details, or edit it and send it again.`,
        actionLabel: 'See my properties',
        onAction: () => navigate('/my-listings'),
        callUs: !approved,
      });
    }

    // returns true when something new was announced / recorded
    function sync(items, key, onDecided, ignoreUnset = false) {
      const seen = read(key);
      let changed = false;
      for (const r of items) {
        if (ignoreUnset && !r.status) continue; // listings saved before approvals existed
        if (seen[r.id] === r.status) continue;
        seen[r.id] = r.status;
        changed = true;
        if (r.status === 'approved' || r.status === 'rejected') onDecided(r);
      }
      if (changed) localStorage.setItem(key, JSON.stringify(seen));
      return changed;
    }

    async function check() {
      if (busy || stopped) return;
      busy = true;
      try {
        const [{ items: reqs }, { items: lists }] = await Promise.all([fetchAllRequests(), fetchAllListings()]);
        if (stopped) return;
        const myReqs  = reqs.filter(x => x.userUid === uid);
        const myLists = lists.filter(x => x.sellerUid === uid);
        setHasPending(myReqs.some(x => x.status === 'pending') || myLists.some(x => x.status === 'pending'));

        const a = sync(myReqs, reqKey, announceRequest);
        const b = sync(myLists, listKey, announceListing, true);
        if (a || b) window.dispatchEvent(new Event('dl:requests')); // refresh buttons (Add Property, Buyer approved...)
      } catch { /* offline: try again next time */ }
      finally { busy = false; }
    }

    const onFocus = () => check();
    window.addEventListener('focus', onFocus);
    const stopLive = subscribeLive(check);
    check();
    const timer = setInterval(check, POLL_MS);

    return () => {
      stopped = true;
      clearInterval(timer);
      stopLive();
      window.removeEventListener('focus', onFocus);
    };
  }, [uid]); // eslint-disable-line react-hooks/exhaustive-deps

  // While something is waiting for the admin, remind the user to allow sound (browsers block it until a click)
  if (!uid || !hasPending || audioOk) return null;
  return (
    <button onClick={() => { unlockAudio(); playPing(); }}
      style={{ position: 'fixed', left: 18, bottom: 18, zIndex: 900, display: 'flex', alignItems: 'center', gap: 8, background: '#1a1a1a', color: '#fff', border: '1px solid rgba(245,158,11,0.6)', borderRadius: 50, padding: '10px 18px', fontFamily: 'Poppins', fontWeight: 600, fontSize: '0.84rem', cursor: 'pointer', boxShadow: '0 8px 24px rgba(0,0,0,0.5)' }}>
      🔔 Tap to turn on notification sound
    </button>
  );
}
