import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Phone, MessageCircle, Send, User, MapPin, Home, IndianRupee, CheckCircle, Handshake, Upload, X, Clock, XCircle, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import { PROPERTY_TYPES, typeLabel } from '../utils/propertyTypes';
import { compressImage } from '../utils/image';
import { createRequest } from '../utils/requestsStore';
import { askNotifyPermission, unlockAudio } from '../utils/notify';
import { useMyRequests } from '../utils/useRequests';
import { COMPANY_NAME, CONTACT_PHONE, WHATSAPP_PHONE, ORGANIZER, telLink, whatsappChat } from '../utils/company';

const MAX_IMAGES = 4;

const INTENTS = {
  sell: { label: 'I want to SELL',  emoji: '🏷️', color: '#f59e0b', budgetLabel: 'Expected price (₹)', placeLabel: 'Where is your property?' },
  buy:  { label: 'I want to BUY',   emoji: '🔍', color: '#3b82f6', budgetLabel: 'Your budget (₹)',    placeLabel: 'Preferred area / city' },
};

const STEPS = {
  sell: ['Send your request with property details and photos', 'Our team reviews it and approves your request', 'Once approved you can add your property, and we find the buyer and complete the deal'],
  buy:  ['Send your request with what you are looking for', 'Our team reviews it and approves your request', 'Once approved you see exact locations and directions, and we close the deal for you'],
};

const STATUS_STYLE = {
  pending:  { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', text: 'Pending approval', icon: <Clock size={14} /> },
  approved: { color: '#22c55e', bg: 'rgba(34,197,94,0.12)',  text: 'Approved',         icon: <CheckCircle size={14} /> },
  rejected: { color: '#ef4444', bg: 'rgba(239,68,68,0.12)',  text: 'Rejected',         icon: <XCircle size={14} /> },
};

const inp = { width: '100%', padding: '13px 14px', background: 'rgba(255,255,255,0.05)', border: '1.5px solid rgba(255,255,255,0.12)', borderRadius: 12, color: 'white', fontFamily: 'Poppins', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' };
const lbl = { display: 'flex', alignItems: 'center', gap: 6, color: '#d1d5db', marginBottom: 7, fontWeight: 600, fontSize: '0.86rem' };

export default function ContactPage() {
  const { currentUser, userRole } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // A seller account can only send sell requests and a buyer account only buy requests.
  // Visitors who are not logged in can still pick either.
  const lockedIntent = currentUser ? (userRole === 'seller' ? 'sell' : userRole === 'buyer' ? 'buy' : null) : null;
  const initial = lockedIntent || (params.get('type') === 'buy' ? 'buy' : 'sell');
  const { mine, refresh, sellStatus, buyStatus } = useMyRequests();

  const [intent, setIntent] = useState(initial);
  const [sent, setSent]     = useState(null);   // the request that was just created
  const [images, setImages] = useState([]);     // data URLs (sell requests only)
  const [form, setForm]     = useState({ name: '', phone: '', propertyType: 'Residential', place: '', budget: '', message: '' });

  useEffect(() => { setIntent(initial); }, [initial]);
  useEffect(() => {
    if (currentUser) setForm(f => ({ ...f, name: f.name || currentUser.name || '', phone: f.phone || currentUser.phone || '' }));
  }, [currentUser]);

  const cfg = INTENTS[intent];
  const status = intent === 'sell' ? sellStatus : buyStatus;
  const approved = status === 'approved';   // already approved: no need to send another request
  const Wrapper = approved ? 'div' : 'form';
  const set = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  async function addImages(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    const room = MAX_IMAGES - images.length;
    if (!files.length) return;
    if (room <= 0) { toast.error(`You can add up to ${MAX_IMAGES} photos.`); return; }
    if (files.length > room) toast(`Only ${room} more photo${room > 1 ? 's' : ''} can be added (max ${MAX_IMAGES}).`, { icon: 'ℹ️' });
    const added = [];
    for (const f of files.slice(0, room)) {
      try { added.push(await compressImage(f, 800, 0.7)); }
      catch { toast.error(`"${f.name}" could not be used as a photo.`); }
    }
    if (added.length) setImages(prev => [...prev, ...added].slice(0, MAX_IMAGES));
  }

  function submit(e) {
    e.preventDefault();
    if (!currentUser) { toast.error('Please login or register first, so we can approve your request.'); navigate('/login'); return; }
    if (!form.name.trim() || !form.phone.trim()) { toast.error('Please enter your name and phone number'); return; }
    if (form.phone.replace(/\D/g, '').length < 10) { toast.error('Enter a valid 10-digit phone number'); return; }
    if (lockedIntent && intent !== lockedIntent) { toast.error(`Your account is a ${userRole} account, so you can only send ${lockedIntent} requests.`); return; }
    if (status === 'pending')  { toast.error(`You already have a pending ${intent} request. Please wait for our approval.`); return; }
    if (status === 'approved') { toast.success(`Your ${intent} request is already approved ✅`); return; }

    let req;
    try {
      req = createRequest({
        type: intent,
        userUid: currentUser.uid, userEmail: currentUser.email,
        name: form.name.trim(), phone: form.phone.trim(),
        propertyType: form.propertyType, place: form.place.trim(), budget: form.budget.trim(), message: form.message.trim(),
        images: intent === 'sell' ? images : [],
      });
    } catch (err) {
      toast.error(err.message === 'STORAGE_FULL' ? 'Browser storage is full. Try fewer or smaller photos.' : 'Could not save your request. Please try again.');
      return;
    }

    const lines = [
      `Hello ${COMPANY_NAME}! ${cfg.emoji}`,
      `${cfg.label} a property. (Request ID: ${req.id.slice(0, 8).toUpperCase()})`,
      '',
      `Name: ${req.name}`,
      `Phone: ${req.phone}`,
      `Property type: ${typeLabel(req.propertyType)}`,
    ];
    if (req.place)   lines.push(`${cfg.placeLabel} ${req.place}`);
    if (req.budget)  lines.push(`${cfg.budgetLabel} ${req.budget}`);
    if (req.message) lines.push(`Message: ${req.message}`);
    if (req.images.length) lines.push(`Photos: ${req.images.length} uploaded in the app (see the admin page)`);
    lines.push('', 'Please approve my request and contact me.');

    setSent(req);
    setImages([]);
    refresh();
    unlockAudio();
    window.open(whatsappChat(lines.join('\n')), '_blank', 'noopener');
    askNotifyPermission(); // so the user gets a pop-up when the admin approves
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', paddingTop: 100, paddingBottom: 70 }}>
      <div style={{ maxWidth: 1050, margin: '0 auto', padding: '0 24px' }}>

        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <h1 style={{ fontSize: 'clamp(1.9rem,5vw,2.8rem)', fontWeight: 800, color: 'white', marginBottom: 10 }}>
            Sell or Buy with{' '}
            <span style={{ background: 'linear-gradient(135deg,#f59e0b,#ef4444)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{COMPANY_NAME}</span>
          </h1>
          <p style={{ color: '#9ca3af', fontSize: '1.02rem', maxWidth: 660, margin: '0 auto', lineHeight: 1.7 }}>
            Send us a request. Once our team approves it, you can add your property to sell, or get exact locations and directions to buy. We handle the deal from start to finish.
          </p>
        </div>

        {/* Direct contact */}
        <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 40 }}>
          <a href={telLink()} style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '13px 22px', borderRadius: 50, textDecoration: 'none', color: 'white', fontWeight: 700, background: 'linear-gradient(135deg,#f59e0b,#ef4444)', boxShadow: '0 10px 28px rgba(245,158,11,0.35)' }}>
            <Phone size={18} /> Call {CONTACT_PHONE}
          </a>
          <a href={whatsappChat(`Hello ${COMPANY_NAME}! I want to enquire about a property.`)} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '13px 22px', borderRadius: 50, textDecoration: 'none', color: 'white', fontWeight: 700, background: 'linear-gradient(135deg,#25d366,#128c7e)', boxShadow: '0 10px 28px rgba(37,211,102,0.3)' }}>
            <MessageCircle size={18} /> WhatsApp {WHATSAPP_PHONE}
          </a>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(320px,100%),1fr))', gap: 28, alignItems: 'start' }}>

          {/* Request form */}
          <Wrapper onSubmit={approved ? undefined : submit} style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${cfg.color}55`, borderRadius: 22, padding: 'clamp(16px,5vw,28px)' }}>
            <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', borderRadius: 12, padding: 4, gap: 4, marginBottom: 20 }}>
              {Object.entries(INTENTS).filter(([key]) => !lockedIntent || key === lockedIntent).map(([key, v]) => (
                <button type="button" key={key} onClick={() => { setIntent(key); setSent(null); }}
                  style={{ flex: 1, padding: '11px 8px', border: 'none', borderRadius: 9, cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.9rem', background: intent === key ? `linear-gradient(135deg,${v.color},${key === 'sell' ? '#ef4444' : '#8b5cf6'})` : 'transparent', color: intent === key ? 'white' : '#9ca3af' }}>
                  {v.emoji} {v.label}
                </button>
              ))}
            </div>

            {!currentUser && (
              <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.35)', borderRadius: 12, padding: '12px 14px', marginBottom: 18, color: '#fcd34d', fontSize: '0.86rem', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <Lock size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>Please <Link to="/login" style={{ color: '#f59e0b', fontWeight: 700 }}>login or register</Link> first, so we can approve your request on your account.</span>
              </div>
            )}

            {approved && (
              <div style={{ textAlign: 'center', padding: '26px 10px 8px' }}>
                <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(34,197,94,0.15)', border: '2px solid rgba(34,197,94,0.6)', color: '#22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}><CheckCircle size={34} /></div>
                <h3 style={{ color: 'white', fontWeight: 800, fontSize: '1.3rem', marginBottom: 8 }}>Your {intent} request is approved</h3>
                <p style={{ color: '#9ca3af', lineHeight: 1.7, fontSize: '0.92rem', marginBottom: 22 }}>
                  {intent === 'sell' ? 'You are all set. There is no need to send another request. You can add your properties now.' : 'You are all set. There is no need to send another request. You can now see exact locations and directions on every property.'}
                </p>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                  {intent === 'sell'
                    ? <><Link to="/add-listing" style={{ background: 'linear-gradient(135deg,#f59e0b,#ef4444)', color: 'white', textDecoration: 'none', padding: '12px 26px', borderRadius: 50, fontWeight: 700 }}>Add your property</Link>
                        <Link to="/my-listings" style={{ color: '#f59e0b', border: '1px solid #f59e0b', textDecoration: 'none', padding: '11px 22px', borderRadius: 50, fontWeight: 700 }}>My listings</Link></>
                    : <Link to="/listings" style={{ background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', color: 'white', textDecoration: 'none', padding: '12px 26px', borderRadius: 50, fontWeight: 700 }}>Browse properties</Link>}
                </div>
              </div>
            )}

            {!approved && status !== 'none' && (
              <div style={{ background: STATUS_STYLE[status].bg, border: `1px solid ${STATUS_STYLE[status].color}66`, borderRadius: 12, padding: '12px 14px', marginBottom: 18, color: STATUS_STYLE[status].color, fontSize: '0.88rem', display: 'flex', gap: 8, alignItems: 'center' }}>
                {STATUS_STYLE[status].icon}
                <span>Your {intent} request: <strong>{STATUS_STYLE[status].text}</strong>.
                  {status === 'approved' && (intent === 'sell' ? <> You can now <Link to="/add-listing" style={{ color: 'inherit', fontWeight: 700 }}>add your property</Link>.</> : ' You can now see exact locations and directions.')}
                  {status === 'pending' && ' We will review it shortly.'}
                  {status === 'rejected' && ' Please call us to know more.'}
                </span>
              </div>
            )}

            {!approved && (
            <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(170px,100%),1fr))', gap: 14, marginBottom: 14 }}>
              <div><label style={lbl}><User size={14} /> Your name *</label><input name="name" value={form.name} onChange={set} placeholder="Full name" style={inp} required /></div>
              <div><label style={lbl}><Phone size={14} /> Phone *</label><input name="phone" value={form.phone} onChange={set} placeholder="10-digit mobile" inputMode="tel" style={inp} required /></div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={lbl}><Home size={14} /> Property type</label>
              <select name="propertyType" value={form.propertyType} onChange={set} style={inp}>
                {PROPERTY_TYPES.map(t => <option key={t.value} value={t.value} style={{ background: '#1a1a1a' }}>{t.label}</option>)}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(170px,100%),1fr))', gap: 14, marginBottom: 14 }}>
              <div><label style={lbl}><MapPin size={14} /> {cfg.placeLabel}</label><input name="place" value={form.place} onChange={set} placeholder="Area, city" style={inp} /></div>
              <div><label style={lbl}><IndianRupee size={14} /> {cfg.budgetLabel}</label><input name="budget" value={form.budget} onChange={set} placeholder="e.g. 25 lakhs" style={inp} /></div>
            </div>

            {intent === 'sell' && (
              <div style={{ marginBottom: 14 }}>
                <label style={lbl}><Upload size={14} /> Property photos <span style={{ color: '#6b7280', fontWeight: 400, fontSize: '0.78rem' }}>({images.length}/{MAX_IMAGES})</span></label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(110px,100%),1fr))', gap: 10 }}>
                  {images.map((src, i) => (
                    <div key={i} style={{ position: 'relative', height: 84, borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.18)' }}>
                      <img src={src} alt={`property ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button type="button" onClick={() => setImages(p => p.filter((_, k) => k !== i))} title="Remove photo"
                        style={{ position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: '50%', background: 'rgba(0,0,0,0.75)', border: '1px solid rgba(255,255,255,0.3)', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                  {images.length < MAX_IMAGES && (
                    <label style={{ height: 84, border: '2px dashed rgba(255,255,255,0.25)', borderRadius: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, cursor: 'pointer', color: '#9ca3af', fontSize: '0.76rem' }}>
                      <Upload size={20} /> Add photo
                      <input type="file" accept="image/*" multiple onChange={addImages} style={{ display: 'none' }} />
                    </label>
                  )}
                </div>
                <p style={{ color: '#6b7280', fontSize: '0.76rem', marginTop: 6 }}>Up to {MAX_IMAGES} photos. Our team sees them on the admin page.</p>
              </div>
            )}

            <div style={{ marginBottom: 20 }}>
              <label style={lbl}>Anything else?</label>
              <textarea name="message" value={form.message} onChange={set} rows={3} placeholder="Size, facing, loan needed, urgency..." style={{ ...inp, resize: 'vertical', lineHeight: 1.6 }} />
            </div>

            <button type="submit" style={{ width: '100%', padding: '15px', border: 'none', borderRadius: 13, cursor: 'pointer', color: 'white', fontFamily: 'Poppins', fontWeight: 700, fontSize: '1rem', background: 'linear-gradient(135deg,#25d366,#128c7e)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9 }}>
              <Send size={18} /> Send {intent} request
            </button>
            <p style={{ color: '#6b7280', fontSize: '0.78rem', textAlign: 'center', marginTop: 10 }}>
              Your request is saved and WhatsApp opens with the details. Press send there so our team gets it quickly.
            </p>

            {sent && (
              <div style={{ marginTop: 14, background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.35)', borderRadius: 12, padding: '12px 14px', color: '#86efac', fontSize: '0.86rem', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <CheckCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>Request <strong>{sent.id.slice(0, 8).toUpperCase()}</strong> sent and is now <strong>pending approval</strong>. Press <strong>Send</strong> in WhatsApp. Prefer a call? Dial <a href={telLink()} style={{ color: '#86efac' }}>{CONTACT_PHONE}</a>.</span>
              </div>
            )}
            </>
            )}
          </Wrapper>

          {/* Right column */}
          <div>
            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 22, padding: 'clamp(16px,5vw,28px)', marginBottom: 20 }}>
              <h3 style={{ color: cfg.color, fontWeight: 800, fontSize: '1.15rem', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Handshake size={20} /> {intent === 'sell' ? 'How we sell your property' : 'How we help you buy'}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {STEPS[intent].map((s, i) => (
                  <div key={s} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: `${cfg.color}22`, border: `1px solid ${cfg.color}`, color: cfg.color, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{i + 1}</div>
                    <div style={{ color: '#d1d5db', lineHeight: 1.6, paddingTop: 4 }}>{s}</div>
                  </div>
                ))}
              </div>
            </div>

            {mine.length > 0 && (
              <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 22, padding: 24, marginBottom: 20 }}>
                <h3 style={{ color: 'white', fontWeight: 800, fontSize: '1.05rem', marginBottom: 14 }}>My requests</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {mine.map(r => {
                    const st = STATUS_STYLE[r.status] || STATUS_STYLE.pending;
                    return (
                      <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, background: 'rgba(255,255,255,0.04)', borderRadius: 12, padding: '10px 14px' }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ color: 'white', fontWeight: 600, fontSize: '0.9rem' }}>{r.type === 'sell' ? '🏷️ Sell' : '🔍 Buy'} · {typeLabel(r.propertyType)}</div>
                          <div style={{ color: '#6b7280', fontSize: '0.75rem' }}>{new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} · ID {r.id.slice(0, 8).toUpperCase()}</div>
                        </div>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: st.color, background: st.bg, borderRadius: 50, padding: '4px 12px', fontSize: '0.76rem', fontWeight: 700, flexShrink: 0 }}>{st.icon} {st.text}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div style={{ background: 'rgba(245,158,11,0.07)', border: '1px solid rgba(245,158,11,0.25)', borderRadius: 22, padding: 24 }}>
              <div style={{ color: '#9ca3af', fontSize: '0.8rem', marginBottom: 4 }}>Organized by</div>
              <div style={{ color: 'white', fontWeight: 800, fontSize: '1.15rem', marginBottom: 12 }}>{ORGANIZER}</div>
              <div style={{ color: '#d1d5db', fontSize: '0.92rem', lineHeight: 1.9 }}>
                📞 Contact: <a href={telLink()} style={{ color: '#f59e0b', textDecoration: 'none', fontWeight: 600 }}>{CONTACT_PHONE}</a><br />
                💬 WhatsApp: <a href={whatsappChat()} target="_blank" rel="noopener noreferrer" style={{ color: '#25d366', textDecoration: 'none', fontWeight: 600 }}>{WHATSAPP_PHONE}</a>
              </div>
              <Link to="/listings" style={{ display: 'inline-block', marginTop: 16, color: '#f59e0b', textDecoration: 'none', fontWeight: 700, fontSize: '0.9rem' }}>Browse available properties →</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
