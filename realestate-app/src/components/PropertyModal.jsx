import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useMyRequests } from '../utils/useRequests';
import { useLang } from '../context/LangContext';
import { X, MapPin, Phone, MessageCircle, Calendar, FileText, Navigation, ExternalLink, Loader, Heart, Calculator, ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { typeLabel, areaText } from '../utils/propertyTypes';
import ShareMenu from './ShareMenu';
import { shareUrl } from '../utils/share';
import { COMPANY_NAME, ORGANIZER, CONTACT_PHONE, telLink, whatsappChat } from '../utils/company';

export default function PropertyModal({ property, onClose, saved = false, onToggleSave }) {
  const { t } = useLang();
  const tp = t.prop;
  const [mapLoaded, setMapLoaded] = useState(false);
  const [showMap, setShowMap]     = useState(false);
  const { currentUser, userRole } = useAuth();
  const isSellerAccount = Boolean(currentUser) && userRole === 'seller';
  const { canBuy, buyStatus } = useMyRequests();
  const [imgIdx, setImgIdx]     = useState(0);
  const [downPct, setDownPct]     = useState(20);
  const [rate, setRate]           = useState(9);
  const [years, setYears]         = useState(10);

  if (!property) return null;

  const FALLBACK_IMG = 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=700&q=80';
  const gallery = property.images?.length ? property.images : [property.imageUrl || FALLBACK_IMG];
  const curIdx  = Math.min(imgIdx, gallery.length - 1);
  const prevImg = () => setImgIdx((curIdx - 1 + gallery.length) % gallery.length);
  const nextImg = () => setImgIdx((curIdx + 1) % gallery.length);

  const hasGps = property.gps?.lat && property.gps?.lng;
  // Exact location, map and directions are only for approved buyers (and the owner of the listing)
  const sold = property.status === 'sold';
  const isOwner = Boolean(currentUser) && property.sellerUid === currentUser.uid;
  // a sold property's exact location is no longer shared (only the owner still sees it)
  const canSeeLocation = isOwner || (canBuy && !sold);

  // EMI = P*r*(1+r)^n / ((1+r)^n - 1), r = monthly rate, n = months
  const price    = Number(property.price) || 0;
  const loan     = price * (1 - Number(downPct) / 100);
  const r        = Number(rate) / 12 / 100;
  const n        = Number(years) * 12;
  const emi      = n <= 0 ? 0 : r === 0 ? loan / n : (loan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const fmt      = v => '₹' + Math.round(v).toLocaleString('en-IN');

  // Enquiries go to the company, never to the individual seller.
  function enquiryMessage() {
    const gpsLine = hasGps ? `\nLocation: https://www.google.com/maps?q=${property.gps.lat},${property.gps.lng}` : '';
    return `Hello ${COMPANY_NAME}! I am interested in this property:\n${property.title}\n${property.location}\nPrice: \u20B9${Number(property.price).toLocaleString('en-IN')}${gpsLine}\nLink: ${shareUrl(property)}\n\nPlease contact me.`;
  }
  function handleWhatsApp() {
    window.open(whatsappChat(enquiryMessage()), '_blank', 'noopener');
  }
  // Opens Google Maps turn-by-turn directions from the buyer's current location to the property.
  function openDirections() {
    const dest = hasGps ? `${property.gps.lat},${property.gps.lng}` : property.location;
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=driving`, '_blank', 'noopener');
  }

  function openGoogleMaps() {
    if (hasGps) window.open(`https://www.google.com/maps?q=${property.gps.lat},${property.gps.lng}`, '_blank');
  }

  const mapSrc = hasGps
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${property.gps.lng-0.003},${property.gps.lat-0.003},${property.gps.lng+0.003},${property.gps.lat+0.003}&layer=mapnik&marker=${property.gps.lat},${property.gps.lng}`
    : null;

  return (
    <div style={{ position:'fixed', inset:0, zIndex:2000, background:'rgba(0,0,0,0.88)', backdropFilter:'blur(12px)', display:'flex', alignItems:'center', justifyContent:'center', padding:'clamp(8px,3vw,20px)', overflowY:'auto' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background:'#111', border:'1px solid rgba(245,158,11,0.3)', borderRadius:24, width:'100%', maxWidth:760, overflow:'hidden', maxHeight:'95vh', overflowY:'auto' }}>

        {/* Image */}
        <div style={{ position:'relative', height:'clamp(200px,52vw,280px)', flexShrink:0 }}>
          <img src={gallery[curIdx]} alt={`${property.title} ${curIdx + 1}`}
            style={{ width:'100%', height:'100%', objectFit:'cover' }}
            onError={e => { e.target.src = FALLBACK_IMG; }} />
          {gallery.length > 1 && (
            <>
              <button onClick={prevImg} aria-label="Previous photo" style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', width:38, height:38, borderRadius:'50%', background:'rgba(0,0,0,0.6)', border:'1px solid rgba(255,255,255,0.25)', color:'white', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', zIndex:2 }}><ChevronLeft size={20}/></button>
              <button onClick={nextImg} aria-label="Next photo" style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', width:38, height:38, borderRadius:'50%', background:'rgba(0,0,0,0.6)', border:'1px solid rgba(255,255,255,0.25)', color:'white', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', zIndex:2 }}><ChevronRight size={20}/></button>
              <div style={{ position:'absolute', top:14, left:14, background:'rgba(0,0,0,0.65)', color:'white', borderRadius:50, padding:'4px 12px', fontSize:'0.78rem', fontWeight:600, zIndex:2 }}>{curIdx + 1} / {gallery.length}</div>
            </>
          )}
          <div style={{ position:'absolute', inset:0, background:'linear-gradient(to top,rgba(0,0,0,0.85),transparent)' }} />
          <button onClick={onClose} style={{ position:'absolute', top:14, right:14, background:'rgba(0,0,0,0.65)', border:'1px solid rgba(255,255,255,0.2)', color:'white', width:40, height:40, borderRadius:'50%', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <X size={20} />
          </button>
          {onToggleSave && (
            <button onClick={() => onToggleSave(property.id)} title={saved ? 'Remove from saved' : 'Save this property'}
              style={{ position:'absolute', top:14, right:62, background:'rgba(0,0,0,0.65)', border:'1px solid rgba(255,255,255,0.2)', width:40, height:40, borderRadius:'50%', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Heart size={19} color={saved ? '#ef4444' : 'white'} fill={saved ? '#ef4444' : 'none'} />
            </button>
          )}
          {sold && (
            <div style={{ position:'absolute', top:'50%', left:'50%', transform:'translate(-50%,-50%) rotate(-10deg)', border:'3px solid #fff', color:'#fff', background:'rgba(124,58,237,0.88)', padding:'8px 34px', borderRadius:12, fontWeight:900, fontSize:'2rem', letterSpacing:5, pointerEvents:'none', zIndex:2 }}>SOLD</div>
          )}
          <div style={{ position:'absolute', bottom:18, left:22, background:'linear-gradient(135deg,#f59e0b,#ef4444)', color:'white', padding:'5px 16px', borderRadius:50, fontSize:'0.82rem', fontWeight:700 }}>{typeLabel(property.landType)}</div>
          {hasGps && <div style={{ position:'absolute', bottom:18, right:22, background:'rgba(34,197,94,0.9)', color:'white', padding:'5px 14px', borderRadius:50, fontSize:'0.8rem', fontWeight:700, display:'flex', alignItems:'center', gap:5 }}><Navigation size={12}/> {tp.gpsVerified}</div>}
        </div>

        {gallery.length > 1 && (
          <div style={{ display:'flex', gap:8, padding:'10px var(--modal-pad) 0', overflowX:'auto' }}>
            {gallery.map((src, i) => (
              <img key={i} src={src} alt={`thumb ${i + 1}`} onClick={() => setImgIdx(i)}
                style={{ width:72, height:54, objectFit:'cover', borderRadius:8, cursor:'pointer', flexShrink:0, border: i === curIdx ? '2px solid #f59e0b' : '2px solid transparent', opacity: i === curIdx ? 1 : 0.65 }} />
            ))}
          </div>
        )}
        {/* Body */}
        <div style={{ padding:'20px var(--modal-pad)', display:'flex', flexDirection:'column', gap:20 }}>
          <div>
            <h2 style={{ fontSize:'clamp(1.25rem,5vw,1.55rem)', fontWeight:800, color:'white', marginBottom:8 }}>{property.title}</h2>
            <div style={{ display:'flex', alignItems:'center', gap:6, color:'#9ca3af' }}><MapPin size={15} color="#f59e0b"/> {property.location}</div>
          </div>

          {/* Stats */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(min(96px,100%),1fr))', gap:12 }}>
            {[
              { label: tp.totalPrice, value: `₹${Number(property.price).toLocaleString('en-IN')}`, color:'#f59e0b' },
              { label: tp.area,       value: areaText(property),                              color:'#22c55e' },
              { label: 'Type',        value: typeLabel(property.landType),                                      color:'#3b82f6' },
            ].map(s => (
              <div key={s.label} style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:12, padding:'14px', textAlign:'center' }}>
                <div style={{ color:s.color, fontWeight:700, fontSize:'1rem' }}>{s.value}</div>
                <div style={{ color:'#9ca3af', fontSize:'0.78rem', marginTop:4 }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Sold: no enquiry, point to the other properties */}
          {sold && (
            <div style={{ background:'rgba(124,58,237,0.1)', border:'1px solid rgba(167,139,250,0.45)', borderRadius:16, padding:20, textAlign:'center' }}>
              <h4 style={{ color:'#a78bfa', fontWeight:800, margin:'0 0 8px', fontSize:'1.1rem' }}>🎉 This property is sold</h4>
              <p style={{ color:'#9ca3af', fontSize:'0.88rem', lineHeight:1.65, margin:'0 0 14px' }}>
                {COMPANY_NAME} has closed this deal. Looking for something similar? Check our other properties, or call us and we will find one for you.
              </p>
              <button onClick={onClose} style={{ background:'linear-gradient(135deg,#a78bfa,#7c3aed)', color:'white', border:'none', padding:'10px 24px', borderRadius:50, fontWeight:700, fontSize:'0.9rem', cursor:'pointer', fontFamily:'Poppins' }}>
                See other properties
              </button>
            </div>
          )}

          {/* Location locked until the buy request is approved */}
          {!canSeeLocation && !sold && (
            <div style={{ background:'rgba(59,130,246,0.08)', border:'1px solid rgba(59,130,246,0.35)', borderRadius:16, padding:20, textAlign:'center' }}>
              <Lock size={26} color="#60a5fa" style={{ marginBottom:8 }} />
              <h4 style={{ color:'#60a5fa', fontWeight:700, margin:'0 0 8px' }}>Exact location and directions are locked</h4>
              <p style={{ color:'#9ca3af', fontSize:'0.88rem', lineHeight:1.65, margin:'0 0 14px' }}>
                {isSellerAccount
                  ? 'This is a seller account, so it cannot send buy requests. To buy a property, use a buyer account.'
                  : buyStatus === 'pending'
                  ? 'Your buy request is pending. Once our team approves it, the map and directions unlock here.'
                  : 'Send us a buy request. Once our team approves it, you get the exact GPS location, map and Google Maps directions.'}
              </p>
              {!isSellerAccount && (
              <Link to="/contact?type=buy" style={{ display:'inline-block', background:'linear-gradient(135deg,#3b82f6,#8b5cf6)', color:'white', textDecoration:'none', padding:'10px 24px', borderRadius:50, fontWeight:700, fontSize:'0.9rem' }}>
                {buyStatus === 'pending' ? 'View my request' : 'Send buy request'}
              </Link>
              )}
            </div>
          )}
          {/* GPS */}
          {canSeeLocation && hasGps && (
            <div style={{ background:'rgba(34,197,94,0.07)', border:'1px solid rgba(34,197,94,0.3)', borderRadius:16, padding:20 }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14, flexWrap:'wrap', gap:10 }}>
                <h4 style={{ color:'#22c55e', fontWeight:700, display:'flex', alignItems:'center', gap:7, margin:0 }}><Navigation size={16}/> {tp.gpsLocation}</h4>
                <div style={{ display:'flex', gap:8 }}>
                  <button onClick={() => { setShowMap(v => !v); setMapLoaded(false); }}
                    style={{ background: showMap ? 'rgba(34,197,94,0.2)' : 'rgba(255,255,255,0.07)', border:`1px solid ${showMap ? 'rgba(34,197,94,0.5)' : 'rgba(255,255,255,0.15)'}`, color: showMap ? '#22c55e' : '#d1d5db', padding:'7px 16px', borderRadius:50, cursor:'pointer', fontFamily:'Poppins', fontWeight:600, fontSize:'0.82rem' }}>
                    {showMap ? tp.hideMap : tp.viewMap}
                  </button>
                  <button onClick={openGoogleMaps}
                    style={{ background:'linear-gradient(135deg,#1a73e8,#0f5fc8)', border:'none', color:'white', padding:'7px 16px', borderRadius:50, cursor:'pointer', fontFamily:'Poppins', fontWeight:600, fontSize:'0.82rem', display:'flex', alignItems:'center', gap:5 }}>
                    <ExternalLink size={13}/> {tp.googleMaps}
                  </button>
                </div>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(min(96px,100%),1fr))', gap:8, marginBottom:12 }}>
                {[{ label:tp.lat, v:property.gps.lat.toFixed(6) }, { label:tp.lng, v:property.gps.lng.toFixed(6) }, { label:tp.accuracy, v: property.gps.accuracy ? `±${property.gps.accuracy}m` : 'GPS' }].map(c => (
                  <div key={c.label} style={{ background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:8, padding:'8px 10px', textAlign:'center' }}>
                    <div style={{ color:'#22c55e', fontWeight:700, fontSize:'0.88rem' }}>{c.v}</div>
                    <div style={{ color:'#6b7280', fontSize:'0.72rem', marginTop:2 }}>{c.label}</div>
                  </div>
                ))}
              </div>
              {property.gps.fullAddress && (
                <div style={{ display:'flex', alignItems:'flex-start', gap:8, background:'rgba(255,255,255,0.03)', borderRadius:8, padding:'10px 12px' }}>
                  <MapPin size={14} color="#f59e0b" style={{ flexShrink:0, marginTop:2 }}/>
                  <span style={{ color:'#d1d5db', fontSize:'0.82rem', lineHeight:1.5 }}>{property.gps.fullAddress}</span>
                </div>
              )}
              {showMap && mapSrc && (
                <div style={{ marginTop:14, borderRadius:12, overflow:'hidden', border:'2px solid rgba(34,197,94,0.3)', position:'relative' }}>
                  {!mapLoaded && <div style={{ position:'absolute', inset:0, background:'rgba(10,10,10,0.8)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:2, flexDirection:'column', gap:8, minHeight:240 }}><Loader size={26} color="#22c55e" style={{ animation:'spin 1s linear infinite' }}/><span style={{ color:'#9ca3af', fontSize:'0.82rem' }}>Loading map...</span></div>}
                  <iframe title="Property Location Map" src={mapSrc} width="100%" height="260" style={{ border:'none', display:'block' }} onLoad={() => setMapLoaded(true)} />
                </div>
              )}
            </div>
          )}

          {/* EMI calculator */}
          {price > 0 && (
            <div style={{ background:'rgba(59,130,246,0.07)', border:'1px solid rgba(59,130,246,0.3)', borderRadius:16, padding:20 }}>
              <h4 style={{ color:'#60a5fa', fontWeight:700, display:'flex', alignItems:'center', gap:7, margin:'0 0 14px' }}><Calculator size={16}/> EMI Calculator</h4>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(min(96px,100%),1fr))', gap:10, marginBottom:14 }}>
                {[
                  { label:'Down payment (%)', value:downPct, set:setDownPct, min:0,  max:90 },
                  { label:'Interest (% / yr)', value:rate,    set:setRate,    min:0,  max:30 },
                  { label:'Tenure (years)',    value:years,   set:setYears,   min:1,  max:30 },
                ].map(f => (
                  <label key={f.label} style={{ color:'#9ca3af', fontSize:'0.75rem', display:'flex', flexDirection:'column', gap:5 }}>
                    {f.label}
                    <input type="number" min={f.min} max={f.max} value={f.value}
                      onChange={e => f.set(Math.min(f.max, Math.max(f.min, Number(e.target.value) || 0)))}
                      style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.12)', borderRadius:8, color:'white', padding:'8px 10px', fontFamily:'Poppins', outline:'none' }} />
                  </label>
                ))}
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(min(96px,100%),1fr))', gap:10 }}>
                {[
                  { label:'Monthly EMI', v:fmt(emi),            c:'#60a5fa' },
                  { label:'Loan amount', v:fmt(loan),           c:'#d1d5db' },
                  { label:'Total interest', v:fmt(Math.max(0, emi * n - loan)), c:'#f59e0b' },
                ].map(x => (
                  <div key={x.label} style={{ background:'rgba(255,255,255,0.04)', borderRadius:8, padding:'10px', textAlign:'center' }}>
                    <div style={{ color:x.c, fontWeight:700, fontSize:'0.95rem' }}>{x.v}</div>
                    <div style={{ color:'#6b7280', fontSize:'0.72rem', marginTop:2 }}>{x.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Description */}
          {property.description && (
            <div>
              <h4 style={{ color:'#f59e0b', marginBottom:10, display:'flex', alignItems:'center', gap:6, fontWeight:700 }}><FileText size={15}/> {tp.description}</h4>
              <p style={{ color:'#d1d5db', lineHeight:1.75, fontSize:'0.93rem' }}>{property.description}</p>
            </div>
          )}

          {/* Posted */}
          {property.createdAt && (
            <div style={{ color:'#6b7280', fontSize:'0.82rem', display:'flex', alignItems:'center', gap:6 }}>
              <Calendar size={13}/> {tp.posted}: {new Date(property.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'long', year:'numeric' })}
            </div>
          )}

          {!sold && (<>
          {/* Contact the company */}
          <div style={{ background:'rgba(245,158,11,0.07)', border:'1px solid rgba(245,158,11,0.25)', borderRadius:16, padding:18 }}>
            <h4 style={{ color:'#f59e0b', marginBottom:12, fontWeight:700 }}>Interested? Contact {COMPANY_NAME}</h4>
            <p style={{ color:'#d1d5db', fontSize:'0.88rem', lineHeight:1.65, margin:'0 0 14px' }}>
              We handle this deal from start to finish: site visit, price discussion, paperwork and registration. Call or message us and our team will assist you.
            </p>
            <div style={{ color:'#9ca3af', fontSize:'0.82rem' }}>Organized by <strong style={{ color:'white' }}>{ORGANIZER}</strong></div>
          </div>

          {/* Buttons */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(min(150px,100%),1fr))', gap:12 }}>
            <a href={telLink()} style={{ background:'linear-gradient(135deg,#f59e0b,#ef4444)', color:'white', textDecoration:'none', padding:'14px', borderRadius:12, fontFamily:'Poppins', fontWeight:700, fontSize:'0.95rem', display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
              <Phone size={17}/> Call {CONTACT_PHONE}
            </a>
            <button onClick={handleWhatsApp} style={{ background:'linear-gradient(135deg,#25d366,#128c7e)', color:'white', border:'none', padding:'14px', borderRadius:12, cursor:'pointer', fontFamily:'Poppins', fontWeight:700, fontSize:'0.95rem', display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
              <MessageCircle size={17}/> WhatsApp Us
            </button>
          </div>
          <ShareMenu property={property} />
          </>)}

          {canSeeLocation && (
          <button onClick={openDirections} style={{ width:'100%', padding:'14px', background:'linear-gradient(135deg,#1a73e8,#0f5fc8)', border:'none', color:'white', borderRadius:12, cursor:'pointer', fontFamily:'Poppins', fontWeight:700, fontSize:'0.95rem', display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
            <Navigation size={17}/> Get Directions (Google Maps)
          </button>
          )}

          {canSeeLocation && hasGps && (
            <button onClick={openGoogleMaps} style={{ width:'100%', padding:'13px', background:'rgba(26,115,232,0.15)', border:'1px solid rgba(26,115,232,0.4)', color:'#60a5fa', borderRadius:12, cursor:'pointer', fontFamily:'Poppins', fontWeight:700, fontSize:'0.95rem', display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
              <Navigation size={17}/> {tp.viewOnMap}
            </button>
          )}
        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
