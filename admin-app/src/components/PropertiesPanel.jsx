import React, { useState } from 'react';
import { MapPin, Trash2, Phone, Mail, User, Navigation, Calendar, Home, CheckCircle, XCircle, Clock, RotateCcw, BadgeCheck } from 'lucide-react';
import { typeLabel, areaText, digits } from '../utils/company';

const box = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 18 };
const STATUS = {
  pending:  { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', text: 'Waiting for approval', icon: <Clock size={13} /> },
  approved: { color: '#22c55e', bg: 'rgba(34,197,94,0.12)',  text: 'Live on website',      icon: <CheckCircle size={13} /> },
  rejected: { color: '#ef4444', bg: 'rgba(239,68,68,0.12)',  text: 'Rejected',             icon: <XCircle size={13} /> },
  sold:     { color: '#a78bfa', bg: 'rgba(167,139,250,0.14)', text: 'Sold',                icon: <BadgeCheck size={13} /> },
};
// properties saved before approvals existed count as live
export const statusOf = l => l.status || 'approved';

const FALLBACK = 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=400&q=70';

// Every property that sellers have posted. The admin can look at them and remove any of them.
export default function PropertiesPanel({ listings, loading, freshIds, onRemove, onStatus }) {
  const [search, setSearch] = useState('');
  const [tab, setTab]       = useState('pending');
  const [busyId, setBusyId] = useState(null);
  const q = search.trim().toLowerCase();
  const count = s => listings.filter(l => statusOf(l) === s).length;
  const shown = listings.filter(l =>
    (tab === 'all' || statusOf(l) === tab) &&
    (!q || [l.title, l.location, l.sellerName, l.sellerEmail, l.sellerPhone, typeLabel(l.landType)].some(v => String(v || '').toLowerCase().includes(q))));

  async function remove(l) {
    if (!window.confirm(`Remove "${l.title}" posted by ${l.sellerName || 'the seller'}?\n\nIt disappears from the website for everyone. This cannot be undone.`)) return;
    setBusyId(l.id);
    try { await onRemove(l); } finally { setBusyId(null); }
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        {[['pending', 'Waiting for approval', count('pending')], ['approved', 'Live', count('approved')], ['sold', 'Sold', count('sold')], ['rejected', 'Rejected', count('rejected')], ['all', 'All', listings.length]].map(([key, label, n]) => (
          <button key={key} onClick={() => setTab(key)}
            style={{ padding: '9px 18px', borderRadius: 50, border: tab === key ? 'none' : '1px solid rgba(255,255,255,0.12)', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.85rem', background: tab === key ? 'linear-gradient(135deg,#f59e0b,#ef4444)' : 'rgba(255,255,255,0.05)', color: tab === key ? 'white' : '#9ca3af' }}>
            {label} ({n})
          </button>
        ))}
      </div>
      <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search title, place, seller name, phone, email..."
        style={{ width: '100%', boxSizing: 'border-box', padding: '11px 14px', marginBottom: 20, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12, color: 'white', fontFamily: 'Poppins', fontSize: '0.9rem', outline: 'none' }} />

      {loading ? (
        <p style={{ color: '#9ca3af', textAlign: 'center', padding: '50px 0' }}>Loading properties...</p>
      ) : shown.length === 0 ? (
        <div style={{ ...box, textAlign: 'center', padding: '60px 20px', color: '#9ca3af' }}>
          <Home size={34} style={{ marginBottom: 10, opacity: 0.6 }} /><br />
          {q ? 'No properties match your search.' : tab === 'pending' ? 'Nothing is waiting for approval.' : 'No properties here yet. They appear as soon as a seller posts one.'}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {shown.map(l => {
            const fresh = freshIds.has(l.id);
            const photos = l.images?.length ? l.images : [l.imageUrl].filter(Boolean);
            const gps = l.gps?.lat && l.gps?.lng ? `https://www.google.com/maps?q=${l.gps.lat},${l.gps.lng}` : null;
            return (
              <div key={l.id} style={{ ...box, padding: 18, display: 'flex', gap: 18, flexWrap: 'wrap', borderColor: fresh ? '#f59e0b' : 'rgba(255,255,255,0.1)', boxShadow: fresh ? '0 0 28px rgba(245,158,11,0.35)' : 'none', transition: 'box-shadow .4s, border-color .4s' }}>
                <div style={{ width: 200, flexShrink: 0 }}>
                  <img src={photos[0] || FALLBACK} alt={l.title} onError={e => { e.target.src = FALLBACK; }}
                    style={{ width: 200, height: 140, objectFit: 'cover', borderRadius: 12, display: 'block' }} />
                  {photos.length > 1 && (
                    <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                      {photos.slice(1, 4).map((src, i) => <img key={i} src={src} alt="" style={{ width: 60, height: 44, objectFit: 'cover', borderRadius: 6 }} />)}
                    </div>
                  )}
                </div>

                <div style={{ flex: 1, minWidth: 240 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
                    <span style={{ color: 'white', fontWeight: 800, fontSize: '1.1rem' }}>{l.title}</span>
                    {fresh && <span style={{ background: '#f59e0b', color: '#000', borderRadius: 50, padding: '2px 10px', fontSize: '0.7rem', fontWeight: 800 }}>NEW</span>}
                    <span style={{ background: 'rgba(245,158,11,0.15)', color: '#f59e0b', borderRadius: 50, padding: '3px 12px', fontSize: '0.72rem', fontWeight: 800 }}>{typeLabel(l.landType)}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: STATUS[statusOf(l)].bg, color: STATUS[statusOf(l)].color, borderRadius: 50, padding: '3px 12px', fontSize: '0.72rem', fontWeight: 800 }}>{STATUS[statusOf(l)].icon} {STATUS[statusOf(l)].text}</span>
                  </div>
                  <div style={{ color: '#9ca3af', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}><MapPin size={14} color="#f59e0b" /> {l.location}</div>
                  <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginBottom: 10 }}>
                    <span style={{ color: '#f59e0b', fontWeight: 800 }}>₹{Number(l.price).toLocaleString('en-IN')}</span>
                    <span style={{ color: '#22c55e', fontWeight: 600 }}>{areaText(l)}</span>
                  </div>
                  {l.description && <p style={{ color: '#d1d5db', fontSize: '0.84rem', lineHeight: 1.6, margin: '0 0 10px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{l.description}</p>}

                  <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 10, padding: '10px 12px', fontSize: '0.84rem', color: '#d1d5db', display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><User size={14} color="#f59e0b" /> {l.sellerName || 'Unknown seller'}</span>
                    {(l.sellerPhone || l.sellerEmail) && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                        {l.sellerPhone && <a href={`tel:+91${digits(l.sellerPhone)}`} style={{ color: '#f59e0b', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}><Phone size={14} /> {l.sellerPhone}</a>}
                        {l.sellerEmail && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, wordBreak: 'break-all' }}><Mail size={14} color="#f59e0b" /> {l.sellerEmail}</span>}
                      </span>
                    )}
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#6b7280', fontSize: '0.78rem' }}><Calendar size={13} /> Posted {new Date(l.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                    {(statusOf(l) === 'pending' || statusOf(l) === 'rejected') && (
                      <button onClick={() => onStatus(l, 'approved')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 50, border: 'none', background: 'linear-gradient(135deg,#22c55e,#16a34a)', color: 'white', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.84rem' }}><CheckCircle size={15} /> Approve & publish</button>
                    )}
                    {statusOf(l) === 'pending' && (
                      <button onClick={() => onStatus(l, 'rejected')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 50, border: '1px solid rgba(239,68,68,0.5)', background: 'rgba(239,68,68,0.1)', color: '#ef4444', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.84rem' }}><XCircle size={15} /> Reject</button>
                    )}
                    {statusOf(l) === 'approved' && (
                      <button onClick={() => onStatus(l, 'pending')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 50, border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.05)', color: '#d1d5db', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 600, fontSize: '0.82rem' }}><RotateCcw size={14} /> Unpublish</button>
                    )}
                    {statusOf(l) === 'approved' && (
                      <button onClick={() => { if (window.confirm(`Mark "${l.title}" as SOLD?\n\nIt stays on the website with a SOLD tag, and buyers cannot enquire about it.`)) onStatus(l, 'sold'); }}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 50, border: 'none', background: 'linear-gradient(135deg,#a78bfa,#7c3aed)', color: 'white', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.84rem' }}><BadgeCheck size={15} /> Mark as SOLD</button>
                    )}
                    {statusOf(l) === 'sold' && (
                      <button onClick={() => onStatus(l, 'approved')}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 50, border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.05)', color: '#d1d5db', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 600, fontSize: '0.82rem' }}><RotateCcw size={14} /> Mark available again</button>
                    )}                    {gps && <a href={gps} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 50, border: '1px solid rgba(96,165,250,0.5)', color: '#60a5fa', textDecoration: 'none', fontWeight: 700, fontSize: '0.82rem' }}><Navigation size={14} /> View on map</a>}
                    <button onClick={() => remove(l)} disabled={busyId === l.id}
                      style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 50, border: '1px solid rgba(239,68,68,0.5)', background: 'rgba(239,68,68,0.1)', color: '#ef4444', cursor: busyId === l.id ? 'wait' : 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.84rem', opacity: busyId === l.id ? 0.6 : 1 }}>
                      <Trash2 size={14} /> {busyId === l.id ? 'Removing...' : 'Remove property'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
