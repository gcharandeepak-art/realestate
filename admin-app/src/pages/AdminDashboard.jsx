import React, { useState, useEffect, useRef } from 'react';
import { Building2, ClipboardList, Bell, BellOff, BellRing, Radio, RefreshCw, CheckCircle, XCircle, Clock, Trash2, Phone, MessageCircle, X, AlertTriangle, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { BACKEND, subscribeRequests, setRequestStatus, deleteRequest } from '../utils/requestsStore';
import { unlockAudio, onAudioState, playSound, SOUNDS, DEFAULT_SOUND, showDesktopNotification, askNotificationPermission, notificationPermission } from '../utils/alert';
import { COMPANY_NAME, typeLabel, digits } from '../utils/company';
import ChangePasswordModal from '../components/ChangePasswordModal';
import ProfileMenu from '../components/ProfileMenu';
import PropertiesPanel, { statusOf } from '../components/PropertiesPanel';
import { subscribeListings, removeListing, setListingStatus } from '../utils/listingsStore';

const STATUS = {
  pending:  { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', text: 'Pending',  icon: <Clock size={13} /> },
  approved: { color: '#22c55e', bg: 'rgba(34,197,94,0.12)',  text: 'Approved', icon: <CheckCircle size={13} /> },
  rejected: { color: '#ef4444', bg: 'rgba(239,68,68,0.12)',  text: 'Rejected', icon: <XCircle size={13} /> },
};

const box = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 18 };

function errorText(err) {
  if (err.message === 'NOT_CONFIGURED') return 'Firebase is not set up yet.';
  if (err.message === 'RELAY_DOWN' || err.message === 'RELAY_ERROR') return 'Cannot reach the local request server. Keep this admin app running with "npm run dev", or add Firebase keys.';
  if (err.message === 'NO_RELAY_HERE') return 'This admin page is a deployed copy without Firebase, so it cannot receive requests. Open http://localhost:5174 on this computer (with "npm run dev" running), or add Firebase keys.';
  if (err.message === 'FIREBASE_TIMEOUT') return 'Could not reach Firebase. Check your internet and Firebase keys.';
  if (/permission/i.test(err.message || '')) return 'Firebase refused this (permission denied). Check your Firestore rules.';
  return 'Something went wrong. Please try again.';
}

export default function AdminDashboard({ onLogout }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [tab, setTab]           = useState('pending');
  const [type, setType]         = useState('all');
  const [search, setSearch]     = useState('');
  const [photo, setPhoto]       = useState(null);
  const [changePw, setChangePw] = useState(false);

  const [soundOn, setSoundOn]   = useState(() => localStorage.getItem('dl_admin_sound') !== 'off');
  const [notifPerm, setNotifPerm] = useState(notificationPermission());
  const [freshIds, setFreshIds]  = useState(() => new Set());
  const [soundName, setSoundName] = useState(() => { const s = localStorage.getItem('dl_admin_sound_name'); return SOUNDS[s] ? s : DEFAULT_SOUND; });
  const [audioOk, setAudioOk] = useState(false);   // false while the browser blocks sound
  useEffect(() => onAudioState(setAudioOk), []);
  const soundRef = useRef(soundOn);
  const soundNameRef = useRef(soundName);
  useEffect(() => { soundNameRef.current = soundName; localStorage.setItem('dl_admin_sound_name', soundName); }, [soundName]);
  const knownRef = useRef(null);       // ids already seen; null until the first load
  const subRef   = useRef(null);
  useEffect(() => { soundRef.current = soundOn; localStorage.setItem('dl_admin_sound', soundOn ? 'on' : 'off'); }, [soundOn]);

  // Live updates: a sound + notification every time a NEW request arrives
  useEffect(() => {
    knownRef.current = null;
    subRef.current = subscribeRequests(
      items => {
        setRequests(items);
        setLoading(false);
        setError('');
        if (knownRef.current === null) { knownRef.current = new Set(items.map(i => i.id)); return; } // first load: no alert
        const fresh = items.filter(i => !knownRef.current.has(i.id));
        if (!fresh.length) return;
        fresh.forEach(i => knownRef.current.add(i.id));
        announce(fresh);
      },
      err => { setError(errorText(err)); setLoading(false); },
    );
    return () => subRef.current?.stop();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- properties posted by sellers ----
  const [view, setView]             = useState('requests');   // 'requests' | 'properties'
  const [listings, setListings]     = useState([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [freshListingIds, setFreshListingIds] = useState(() => new Set());
  const knownListingsRef = useRef(null);
  const listingsSubRef   = useRef(null);

  useEffect(() => {
    knownListingsRef.current = null;
    listingsSubRef.current = subscribeListings(
      items => {
        setListings(items);
        setListingsLoading(false);
        if (knownListingsRef.current === null) { knownListingsRef.current = new Set(items.map(i => i.id)); return; } // first load: no alert
        const fresh = items.filter(i => !knownListingsRef.current.has(i.id));
        if (!fresh.length) return;
        fresh.forEach(i => knownListingsRef.current.add(i.id));
        announceListings(fresh);
      },
      () => setListingsLoading(false),
    );
    return () => listingsSubRef.current?.stop();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function announceListings(fresh) {
    const first = fresh[0];
    const title = fresh.length === 1 ? 'New property posted' : `${fresh.length} new properties posted`;
    const body = fresh.length === 1 ? `${first.title}${first.sellerName ? ' by ' + first.sellerName : ''}` : fresh.map(f => f.title).join(', ');
    toast(`🏠 ${title}: ${body}`, { duration: 8000 });
    showDesktopNotification(title, body);
    setFreshListingIds(prev => new Set([...prev, ...fresh.map(f => f.id)]));
    setTimeout(() => setFreshListingIds(prev => { const n = new Set(prev); fresh.forEach(f => n.delete(f.id)); return n; }), 15000);
  }

  async function handleListingStatus(l, status) {
    try {
      await setListingStatus(l.id, status);
      setListings(prev => prev.map(x => (x.id === l.id ? { ...x, status, updatedAt: new Date().toISOString() } : x)));
      toast.success(status === 'sold' ? `Marked as SOLD: ${l.title} 🎉`
        : status === 'approved' ? (statusOf(l) === 'sold' ? `Available again: ${l.title}` : `Published: ${l.title} ✅`)
        : status === 'rejected' ? `Rejected: ${l.title}` : `Unpublished: ${l.title}`);
    } catch (err) { toast.error(errorText(err)); }
  }

  async function handleRemoveListing(l) {
    try {
      await removeListing(l.id);
      setListings(prev => prev.filter(x => x.id !== l.id));
      toast.success('Property removed');
    } catch (err) { toast.error(errorText(err)); }
  }
  function announce(fresh) {
    const first = fresh[0];
    const what = first.type === 'sell' ? 'wants to SELL' : 'wants to BUY';
    const title = fresh.length === 1 ? `New ${first.type} request` : `${fresh.length} new requests`;
    const body = fresh.length === 1 ? `${first.name} ${what}. Phone: ${first.phone}` : fresh.map(f => f.name).join(', ');
    toast(`🔔 ${title}: ${body}`, { duration: 8000 });
    showDesktopNotification(title, body);
    setFreshIds(prev => new Set([...prev, ...fresh.map(f => f.id)]));
    setTimeout(() => setFreshIds(prev => { const n = new Set(prev); fresh.forEach(f => n.delete(f.id)); return n; }), 15000);
  }

  // Browser tab title shows how many requests are waiting
  const pendingCount = requests.filter(r => r.status === 'pending').length;
  useEffect(() => {
    document.title = pendingCount ? `(${pendingCount}) New requests - Balaji Properties & Lands Admin` : 'Balaji Properties & Lands - Admin';
    return () => { document.title = 'Balaji Properties & Lands - Admin'; };
  }, [pendingCount]);

  // Keep ringing until the admin has dealt with everything that is waiting (approved or rejected it).
  // Mute with the Sound button, or silence it for a few minutes with "Silence 5 min".
  const RING_EVERY_MS = 7000;
  const pendingListingCount = listings.filter(l => statusOf(l) === 'pending').length;
  const waiting = pendingCount + pendingListingCount;
  const ringing = waiting > 0;
  const snoozeUntil = useRef(0);
  const [snoozed, setSnoozed] = useState(false);

  useEffect(() => {
    if (!ringing || !soundOn) return undefined;
    const ring = () => { if (Date.now() >= snoozeUntil.current) playSound(soundNameRef.current); };
    ring();                                   // right away
    const timer = setInterval(ring, RING_EVERY_MS);
    return () => clearInterval(timer);
  }, [ringing, soundOn]); // eslint-disable-line react-hooks/exhaustive-deps

  function snooze(minutes = 5) {
    snoozeUntil.current = Date.now() + minutes * 60000;
    setSnoozed(true);
    setTimeout(() => setSnoozed(false), minutes * 60000);
    toast(`Silenced for ${minutes} minutes. It rings again after that if something is still waiting.`, { icon: '🔕' });
  }
  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    if (next) { unlockAudio(); playSound(soundName); }
  }
  function chooseSound(name) {
    setSoundName(name);
    unlockAudio();
    playSound(name); // preview
  }
  async function enableDesktopAlerts() {
    setNotifPerm(await askNotificationPermission());
  }
  function refreshNow() { setLoading(true); subRef.current?.refresh(); listingsSubRef.current?.refresh(); setTimeout(() => setLoading(false), 600); }
  async function changeStatus(r, status) {
    try {
      const updatedAt = await setRequestStatus(r.id, status);
      setRequests(prev => prev.map(x => (x.id === r.id ? { ...x, status, updatedAt } : x)));
      if (status === 'pending') toast.success('Moved back to pending');
      else {
        const link = notifyLink({ ...r, status });
        toast.success(t => (
          <span style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span>{status === 'approved' ? 'Approved' : 'Rejected'}: {r.name}</span>
            <button onClick={() => { window.open(link, '_blank', 'noopener'); toast.dismiss(t.id); }}
              style={{ background: '#25d366', color: 'white', border: 'none', borderRadius: 50, padding: '5px 12px', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
              Tell them on WhatsApp
            </button>
          </span>
        ), { duration: 9000 });
      }
    } catch (err) { toast.error(errorText(err)); }
  }

  async function remove(r) {
    if (!window.confirm(`Delete the request from ${r.name}? This cannot be undone.`)) return;
    try {
      await deleteRequest(r.id);
      setRequests(prev => prev.filter(x => x.id !== r.id));
      toast.success('Request deleted');
    } catch (err) { toast.error(errorText(err)); }
  }

  function notifyLink(r) {
    const msg = r.status === 'approved'
      ? `Hello ${r.name}, your ${r.type} request has been APPROVED by ${COMPANY_NAME}. ${r.type === 'sell' ? 'You can now add your property on our website.' : 'You can now see exact locations and directions on our website.'}`
      : `Hello ${r.name}, this is ${COMPANY_NAME} regarding your ${r.type} request. Please contact us.`;
    return `https://wa.me/91${digits(r.phone)}?text=${encodeURIComponent(msg)}`;
  }

  const count = s => requests.filter(r => r.status === s).length;
  const q = search.trim().toLowerCase();
  const shown = requests.filter(r =>
    (tab === 'all' || r.status === tab) &&
    (type === 'all' || r.type === type) &&
    (!q || [r.name, r.phone, r.place, r.userEmail, r.id].some(v => String(v || '').toLowerCase().includes(q)))
  );

  const tabBtn = (key, label, n) => (
    <button key={key} onClick={() => setTab(key)}
      style={{ padding: '9px 18px', borderRadius: 50, border: tab === key ? 'none' : '1px solid rgba(255,255,255,0.12)', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.85rem', background: tab === key ? 'linear-gradient(135deg,#f59e0b,#ef4444)' : 'rgba(255,255,255,0.05)', color: tab === key ? 'white' : '#9ca3af' }}>
      {label} ({n})
    </button>
  );

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', paddingBottom: 60 }}>
      {/* Top bar */}
      <div style={{ borderBottom: '1px solid rgba(245,158,11,0.18)', background: 'rgba(10,10,10,0.96)', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/logo.svg" alt="Balaji Properties &amp; Lands logo" style={{ height: 46, width: 'auto', display: 'block' }} />
            <span style={{ fontSize: '1.15rem', fontWeight: 700, color: 'white' }}>Balaji <span style={{ color: '#f59e0b' }}>Properties &amp; Lands</span> <span style={{ color: '#6b7280', fontWeight: 600, fontSize: '0.9rem' }}>· Admin</span></span>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={toggleSound} title={soundOn ? 'Notification sound is ON (click to mute)' : 'Notification sound is OFF (click to turn on)'} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 50, border: soundOn ? '1px solid rgba(34,197,94,0.5)' : '1px solid rgba(255,255,255,0.15)', background: soundOn ? 'rgba(34,197,94,0.1)' : 'rgba(255,255,255,0.05)', color: soundOn ? '#22c55e' : '#9ca3af', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 600, fontSize: '0.85rem' }}>{soundOn ? <Bell size={14} /> : <BellOff size={14} />} Sound {soundOn ? 'on' : 'off'}</button>
            <select value={soundName} onChange={e => chooseSound(e.target.value)} title="Choose the notification sound" style={{ padding: '8px 12px', borderRadius: 50, border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.05)', color: '#e5e7eb', fontFamily: 'Poppins', fontWeight: 600, fontSize: '0.82rem', outline: 'none', cursor: 'pointer' }}>{Object.entries(SOUNDS).map(([key, s]) => <option key={key} value={key} style={{ background: '#1a1a1a' }}>{s.label}</option>)}</select>
            <button onClick={refreshNow} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 50, border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.05)', color: '#e5e7eb', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 600, fontSize: '0.85rem' }}><RefreshCw size={14} /> Refresh</button>
            <ProfileMenu onChangePassword={() => setChangePw(true)} onLogout={onLogout} />
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '28px 24px 0' }}>
        <h1 style={{ color: 'white', fontWeight: 800, fontSize: '1.9rem', marginBottom: 4 }}>
          Welcome to <span style={{ background: 'linear-gradient(135deg,#f59e0b,#ef4444)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{COMPANY_NAME}</span> Admin
        </h1>
        <p style={{ color: '#9ca3af', marginBottom: 22 }}>People who want to sell or buy send a request (and a WhatsApp message to your number). Approve them here, then message them on WhatsApp. Only approved sellers can add properties.</p>

        {/* Live status */}
        <div style={{ ...box, padding: '12px 16px', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', borderColor: error ? 'rgba(239,68,68,0.45)' : 'rgba(34,197,94,0.35)', color: error ? '#fca5a5' : '#86efac', fontSize: '0.86rem', lineHeight: 1.6 }}>
          {error ? <AlertTriangle size={17} style={{ flexShrink: 0 }} /> : <Radio size={17} style={{ flexShrink: 0 }} />}
          <span style={{ flex: 1, minWidth: 220 }}>
            {error
              ? error
              : BACKEND === 'cloud'
                ? 'Live: connected to Firebase. New requests from any device ring here instantly.'
                : 'Live (local test mode): requests from the customer website on this computer arrive here every few seconds. For customers on other devices, add Firebase keys in src/firebase/config.js (same keys as the customer website).'}
          </span>
        </div>

        {soundOn && !audioOk && (
          <div style={{ ...box, padding: '12px 16px', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', borderColor: 'rgba(239,68,68,0.5)', background: 'rgba(239,68,68,0.08)', color: '#fca5a5', fontSize: '0.88rem' }}>
            <BellOff size={18} />
            <span style={{ flex: 1, minWidth: 200 }}>Your browser is blocking the notification sound (this happens after a page reload). Click the button to turn it on.</span>
            <button onClick={() => { unlockAudio(); playSound(soundName); }} style={{ padding: '8px 16px', borderRadius: 50, border: 'none', background: 'linear-gradient(135deg,#f59e0b,#ef4444)', color: 'white', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.82rem' }}>Turn on sound</button>
          </div>
        )}
        {waiting > 0 && (
          <div style={{ ...box, padding: '12px 16px', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', borderColor: 'rgba(245,158,11,0.5)', background: 'rgba(245,158,11,0.08)', color: '#fcd34d', fontSize: '0.9rem', fontWeight: 600 }}>
            <BellRing size={18} />
            <span style={{ flex: 1, minWidth: 220 }}>
              {[pendingCount > 0 && `${pendingCount} request${pendingCount > 1 ? 's' : ''}`, pendingListingCount > 0 && `${pendingListingCount} propert${pendingListingCount > 1 ? 'ies' : 'y'}`].filter(Boolean).join(' and ')} waiting for your approval.
              {soundOn ? (snoozed ? ' Sound is silenced for a while.' : ' The sound keeps ringing until you approve or reject them.') : ' Sound is off.'}
            </span>
            {soundOn && !snoozed && (
              <button onClick={() => snooze(5)} style={{ padding: '7px 14px', borderRadius: 50, border: '1px solid rgba(245,158,11,0.5)', background: 'transparent', color: '#fcd34d', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.8rem' }}>🔕 Silence 5 min</button>
            )}
          </div>
        )}

        {notifPerm === 'default' && (
          <div style={{ ...box, padding: '12px 16px', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', color: '#d1d5db', fontSize: '0.86rem' }}>
            <Bell size={17} color="#f59e0b" />
            <span style={{ flex: 1, minWidth: 200 }}>Get a pop-up on your screen when a new request comes, even if this tab is in the background.</span>
            <button onClick={enableDesktopAlerts} style={{ padding: '8px 16px', borderRadius: 50, border: 'none', background: 'linear-gradient(135deg,#f59e0b,#ef4444)', color: 'white', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.82rem' }}>Enable pop-up alerts</button>
          </div>
        )}
        {/* What the admin is looking at */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
          {[
            { key: 'requests',   label: 'Requests',   icon: <ClipboardList size={16} />, count: pendingCount, countLabel: 'pending' },
            { key: 'properties', label: 'Properties', icon: <Building2 size={16} />,     count: listings.filter(l => statusOf(l) === 'pending').length, countLabel: 'pending' },
          ].map(v => (
            <button key={v.key} onClick={() => setView(v.key)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 22px', borderRadius: 14, cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.95rem',
                border: view === v.key ? '1px solid #f59e0b' : '1px solid rgba(255,255,255,0.12)',
                background: view === v.key ? 'rgba(245,158,11,0.14)' : 'rgba(255,255,255,0.04)', color: view === v.key ? '#f59e0b' : '#9ca3af' }}>
              {v.icon} {v.label}
              <span style={{ background: view === v.key ? '#f59e0b' : 'rgba(255,255,255,0.12)', color: view === v.key ? '#000' : '#d1d5db', borderRadius: 50, padding: '1px 10px', fontSize: '0.76rem', fontWeight: 800 }}>{v.count} {v.countLabel}</span>
            </button>
          ))}
        </div>

        {view === 'properties' && (
          <>
            <h2 style={{ color: 'white', fontWeight: 800, fontSize: '1.4rem', marginBottom: 4 }}>Posted <span style={{ color: '#f59e0b' }}>Properties</span></h2>
            <p style={{ color: '#9ca3af', fontSize: '0.9rem', marginBottom: 18 }}>A property a seller posts is NOT public. It waits here until you approve it. Approve to put it on the website, or reject it. You can also unpublish or remove any property later.</p>
            <PropertiesPanel listings={listings} loading={listingsLoading} freshIds={freshListingIds} onRemove={handleRemoveListing} onStatus={handleListingStatus} />
          </>
        )}

        {view === 'requests' && (
          <>        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
          {tabBtn('pending', 'Pending', count('pending'))}
          {tabBtn('approved', 'Approved', count('approved'))}
          {tabBtn('rejected', 'Rejected', count('rejected'))}
          {tabBtn('all', 'All', requests.length)}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 22 }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, phone, place, email, ID..."
            style={{ flex: 1, minWidth: 220, padding: '11px 14px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12, color: 'white', fontFamily: 'Poppins', fontSize: '0.9rem', outline: 'none' }} />
          <select value={type} onChange={e => setType(e.target.value)} style={{ padding: '11px 14px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12, color: 'white', fontFamily: 'Poppins', fontSize: '0.9rem', outline: 'none' }}>
            <option value="all" style={{ background: '#1a1a1a' }}>Sell + Buy</option>
            <option value="sell" style={{ background: '#1a1a1a' }}>Sell only</option>
            <option value="buy" style={{ background: '#1a1a1a' }}>Buy only</option>
          </select>
        </div>

        {loading ? (
          <p style={{ color: '#9ca3af', textAlign: 'center', padding: '50px 0' }}>Loading requests...</p>
        ) : shown.length === 0 ? (
          <div style={{ ...box, textAlign: 'center', padding: '60px 20px', color: '#9ca3af' }}>No {tab === 'all' ? '' : tab} requests{q ? ' match your search' : ''}.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {shown.map(r => {
              const st = STATUS[r.status] || STATUS.pending;
              return (
                <div key={r.id} style={{ ...box, padding: 20, borderColor: `${st.color}44` }}>
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span style={{ color: 'white', fontWeight: 800, fontSize: '1.1rem' }}>{r.name}</span>
                      {freshIds.has(r.id) && <span style={{ background: '#f59e0b', color: '#000', borderRadius: 50, padding: '2px 10px', fontSize: '0.7rem', fontWeight: 800 }}>NEW</span>}
                      <span style={{ background: r.type === 'sell' ? 'rgba(245,158,11,0.15)' : 'rgba(59,130,246,0.15)', color: r.type === 'sell' ? '#f59e0b' : '#60a5fa', borderRadius: 50, padding: '3px 12px', fontSize: '0.74rem', fontWeight: 800 }}>{r.type === 'sell' ? '🏷️ SELL' : '🔍 BUY'}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: st.bg, color: st.color, borderRadius: 50, padding: '3px 12px', fontSize: '0.74rem', fontWeight: 800 }}>{st.icon} {st.text}</span>
                    </div>
                    <div style={{ color: '#6b7280', fontSize: '0.76rem', marginTop: 4 }}>
                      ID {r.id.slice(0, 8).toUpperCase()} · {new Date(r.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 10, marginBottom: 12 }}>
                    {[
                      ['📞 Phone', r.phone],
                      ['✉️ Account email', r.userEmail],
                      ['🏠 Property type', typeLabel(r.propertyType)],
                      ['📍 Place', r.place],
                      [r.type === 'sell' ? '💰 Expected price' : '💰 Budget', r.budget],
                    ].filter(([, v]) => v).map(([k, v]) => (
                      <div key={k} style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 10, padding: '9px 12px' }}>
                        <div style={{ color: '#6b7280', fontSize: '0.72rem' }}>{k}</div>
                        <div style={{ color: '#e5e7eb', fontSize: '0.9rem', wordBreak: 'break-word' }}>{v}</div>
                      </div>
                    ))}
                  </div>

                  {r.message && <p style={{ color: '#d1d5db', fontSize: '0.88rem', lineHeight: 1.6, background: 'rgba(255,255,255,0.03)', borderRadius: 10, padding: '10px 12px', margin: '0 0 12px' }}>“{r.message}”</p>}

                  {r.images?.length > 0 && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                      {r.images.map((src, i) => (
                        <img key={i} src={src} alt={`request photo ${i + 1}`} onClick={() => setPhoto(src)}
                          style={{ width: 88, height: 66, objectFit: 'cover', borderRadius: 8, cursor: 'zoom-in', border: '1px solid rgba(255,255,255,0.15)' }} />
                      ))}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {r.status !== 'approved' && (
                      <button onClick={() => changeStatus(r, 'approved')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 18px', borderRadius: 50, border: 'none', background: 'linear-gradient(135deg,#22c55e,#16a34a)', color: 'white', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.85rem' }}><CheckCircle size={15} /> Approve</button>
                    )}
                    {r.status !== 'rejected' && (
                      <button onClick={() => changeStatus(r, 'rejected')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 18px', borderRadius: 50, border: '1px solid rgba(239,68,68,0.5)', background: 'rgba(239,68,68,0.1)', color: '#ef4444', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.85rem' }}><XCircle size={15} /> {r.status === 'approved' ? 'Revoke' : 'Reject'}</button>
                    )}
                    {r.status !== 'pending' && (
                      <button onClick={() => changeStatus(r, 'pending')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 50, border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.05)', color: '#d1d5db', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 600, fontSize: '0.85rem' }}><RotateCcw size={14} /> Back to pending</button>
                    )}
                    <a href={`tel:+91${digits(r.phone)}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 50, border: '1px solid rgba(245,158,11,0.5)', color: '#f59e0b', textDecoration: 'none', fontWeight: 700, fontSize: '0.85rem' }}><Phone size={14} /> Call</a>
                    <a href={notifyLink(r)} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 50, border: '1px solid rgba(37,211,102,0.5)', color: '#25d366', textDecoration: 'none', fontWeight: 700, fontSize: '0.85rem' }}><MessageCircle size={14} /> Message on WhatsApp</a>
                    <button onClick={() => remove(r)} title="Delete request" style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 14px', borderRadius: 50, border: '1px solid rgba(255,255,255,0.12)', background: 'transparent', color: '#9ca3af', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 600, fontSize: '0.82rem' }}><Trash2 size={14} /> Delete</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

          </>
        )}

        <div style={{ marginTop: 28, color: '#6b7280', fontSize: '0.78rem', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>Approve = the person can add properties (sell) or see exact locations and directions (buy). Revoke any time.</span>
        </div>
      </div>

      {changePw && <ChangePasswordModal onClose={() => setChangePw(false)} />}

      {photo && (
        <div onClick={() => setPhoto(null)} style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(0,0,0,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, cursor: 'zoom-out' }}>
          <button onClick={() => setPhoto(null)} aria-label="Close" style={{ position: 'absolute', top: 18, right: 18, width: 42, height: 42, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.3)', background: 'rgba(0,0,0,0.6)', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={22} /></button>
          <img src={photo} alt="Request photo" style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 12 }} />
        </div>
      )}
    </div>
  );
}
