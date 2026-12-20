import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { addListing, updateListing, fetchAllListings } from '../utils/listingsStore';
import { compressImage } from '../utils/image';
import { Upload, MapPin, CheckCircle, Navigation, Loader, AlertCircle, RefreshCw, X, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useMyRequests } from '../utils/useRequests';
import RequestGate from '../components/RequestGate';
import { PROPERTY_TYPES, AREA_UNITS, defaultUnitFor } from '../utils/propertyTypes';

export default function AddListingPage() {
  const { currentUser, userRole } = useAuth();
  const { t } = useLang();
  const tl = t.add;
  const navigate = useNavigate();
  const { canSell, sellStatus, loading: reqLoading, refresh: refreshReq } = useMyRequests();

  const [loading, setLoading]         = useState(false);
  const MAX_IMAGES = 4;
  const { id: editId } = useParams();           // set on /edit-listing/:id
  const isEdit = Boolean(editId);
  const [initLoading, setInitLoading] = useState(isEdit);
  const [images, setImages]       = useState([]);   // data URLs, first one is the cover photo
  const [gpsLoading, setGpsLoading]   = useState(false);
  const [gpsData, setGpsData]         = useState(null);
  const [gpsError, setGpsError]       = useState('');
  const [mapLoaded, setMapLoaded]     = useState(false);
  const [form, setForm] = useState({ title:'', location:'', price:'', area:'', areaUnit:'sq.yd', landType:'Agricultural', description:'' });

  function handleChange(e) {
    const { name, value } = e.target;
    // picking a property type also suggests a sensible area unit (sq.ft for buildings, sq.yd for plots)
    if (name === 'landType') setForm({ ...form, landType: value, areaUnit: defaultUnitFor(value) });
    else setForm({ ...form, [name]: value });
  }

  async function handleImageChange(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    const room = MAX_IMAGES - images.length;
    if (room <= 0) { toast.error(`You can add up to ${MAX_IMAGES} photos.`); return; }
    if (files.length > room) toast(`Only ${room} more photo${room > 1 ? 's' : ''} can be added (max ${MAX_IMAGES}).`, { icon: 'ℹ️' });
    const added = [];
    for (const f of files.slice(0, room)) {
      try { added.push(await compressImage(f)); }
      catch { toast.error(`"${f.name}" could not be used as a photo.`); }
    }
    if (added.length) setImages(prev => [...prev, ...added].slice(0, MAX_IMAGES));
  }

  function removeImage(i) { setImages(prev => prev.filter((_, idx) => idx !== i)); }

  // Edit mode: load the listing (only the owner may edit it)
  useEffect(() => {
    if (!isEdit || !currentUser) return;
    let alive = true;
    fetchAllListings().then(({ items }) => {
      if (!alive) return;
      const l = items.find(x => x.id === editId);
      if (!l || l.sellerUid !== currentUser.uid) {
        toast.error('Listing not found, or it is not yours.');
        navigate('/my-listings', { replace: true });
        return;
      }
      setForm({ title: l.title || '', location: l.location || '', price: l.price || '', area: l.area || '', areaUnit: l.areaUnit || 'sq.yd', landType: l.landType || 'Agricultural', description: l.description || '' });
      setImages(l.images?.length ? l.images : (l.imageUrl ? [l.imageUrl] : []));
      if (l.gps) setGpsData({ lat: l.gps.lat, lng: l.gps.lng, accuracy: l.gps.accuracy, address: l.gps.fullAddress || `${l.gps.lat}, ${l.gps.lng}` });
      setInitLoading(false);
    });
    return () => { alive = false; };
  }, [editId, currentUser]); // eslint-disable-line react-hooks/exhaustive-deps
  async function handleGetGPS() {
    if (!navigator.geolocation) { setGpsError('GPS not supported in this browser.'); return; }
    setGpsLoading(true); setGpsError(''); setGpsData(null); setMapLoaded(false);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng, accuracy } = pos.coords;
        let address = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=en`, { headers: { 'User-Agent': 'DreamLandApp/1.0' } });
          const data = await res.json();
          if (data?.display_name) {
            address = data.display_name;
            const p = data.address;
            const short = [p.village||p.town||p.city||p.suburb, p.county||p.state_district, p.state].filter(Boolean).join(', ');
            if (short) setForm(prev => ({ ...prev, location: short }));
          }
        } catch {}
        setGpsData({ lat, lng, accuracy: Math.round(accuracy), address });
        setGpsLoading(false);
        toast.success('📍 GPS location captured!');
      },
      (err) => {
        setGpsLoading(false);
        const msgs = { 1:'Location permission denied. Please allow location access.', 2:'Location unavailable. Try again outdoors.', 3:'Location request timed out. Try again.' };
        setGpsError(msgs[err.code] || 'GPS error. Try again.');
        toast.error('GPS failed. Please try again.');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title || !form.location || !form.price || !form.area) { toast.error('Please fill all required fields'); return; }
    if (!gpsData) { toast.error('📍 Please capture GPS location first!'); return; }
    setLoading(true);
    try {
      const DEFAULT_IMG = 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=500&q=80';
      const photos = images.length ? images : [DEFAULT_IMG];
      const common = {
        ...form,
        imageUrl: photos[0],   // cover photo (used on cards)
        images: photos,        // all photos (used in the gallery)
        gps: { lat: gpsData.lat, lng: gpsData.lng, accuracy: gpsData.accuracy, fullAddress: gpsData.address },
      };

      if (isEdit) {
        updateListing(editId, common);
        toast.success('Changes sent to the admin for approval ✅');
      } else {
        addListing({
          ...common,
          sellerUid: currentUser.uid, sellerName: currentUser.name, sellerEmail: currentUser.email,
          sellerPhone: currentUser.phone, sellerAddress: currentUser.address,
          createdAt: new Date().toISOString(),
        });
        toast.success('Property sent to the admin. It goes live once approved ✅');
      }
      navigate('/my-listings');
    } catch (error) {
      console.error(error);
      toast.error(error.message === 'STORAGE_FULL'
        ? 'Browser storage is full. Delete some old listings or use a smaller photo.'
        : 'Failed to save listing. Please try again.');
    } finally { setLoading(false); }
  }

  if (isEdit && initLoading && userRole === 'seller') {
    return <div style={{ minHeight:'100vh', background:'#0a0a0a', display:'flex', alignItems:'center', justifyContent:'center', color:'#9ca3af' }}>Loading listing...</div>;
  }

  if (userRole !== 'seller') {
    return (
      <div style={{ minHeight:'100vh', background:'#0a0a0a', display:'flex', alignItems:'center', justifyContent:'center', paddingTop:80 }}>
        <div style={{ textAlign:'center' }}>
          <div style={{ fontSize:'4rem', marginBottom:16 }}>🚫</div>
          <h2 style={{ color:'white', marginBottom:8 }}>{tl.onlySellers}</h2>
          <p style={{ color:'#9ca3af' }}>{tl.onlySellersSub}</p>
        </div>
      </div>
    );
  }

  if (userRole === 'seller' && reqLoading) {
    return <div style={{ minHeight:'100vh', background:'#0a0a0a', display:'flex', alignItems:'center', justifyContent:'center', color:'#9ca3af' }}>Checking your approval...</div>;
  }

  if (userRole === 'seller' && !canSell) {
    return <RequestGate status={sellStatus} onRefresh={refreshReq} />;
  }

  const inp = { width:'100%', padding:'14px 16px', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:12, color:'white', fontFamily:'Poppins', fontSize:'0.95rem', outline:'none', boxSizing:'border-box' };
  const lbl = { display:'block', color:'#d1d5db', marginBottom:8, fontWeight:600, fontSize:'0.9rem' };
  const mapSrc = gpsData ? `https://www.openstreetmap.org/export/embed.html?bbox=${gpsData.lng-0.003},${gpsData.lat-0.003},${gpsData.lng+0.003},${gpsData.lat+0.003}&layer=mapnik&marker=${gpsData.lat},${gpsData.lng}` : null;

  return (
    <div style={{ minHeight:'100vh', background:'#0a0a0a', paddingTop:100, paddingBottom:60 }}>
      <div style={{ maxWidth:750, margin:'0 auto', padding:'0 24px' }}>
        <div style={{ marginBottom:36 }}>
          <h1 style={{ fontSize:'clamp(1.6rem,6vw,2.2rem)', fontWeight:800, color:'white', marginBottom:8 }}>
            {isEdit ? 'Edit your' : tl.heading}{' '}
            <span style={{ background:'linear-gradient(135deg,#f59e0b,#ef4444)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>{isEdit ? 'property' : tl.headingHL}</span>
          </h1>
          <p style={{ color:'#9ca3af' }}>{tl.subtitle}</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:24, padding:'clamp(16px,5vw,36px)', display:'flex', flexDirection:'column', gap:24 }}>

            {/* GPS */}
            <div style={{ background: gpsData ? 'rgba(34,197,94,0.07)' : 'rgba(245,158,11,0.07)', border:`2px solid ${gpsData ? 'rgba(34,197,94,0.4)' : 'rgba(245,158,11,0.3)'}`, borderRadius:18, padding:24 }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16, flexWrap:'wrap', gap:10 }}>
                <div>
                  <h3 style={{ color:'white', fontWeight:700, fontSize:'1.05rem', marginBottom:4, display:'flex', alignItems:'center', gap:8 }}>
                    <Navigation size={18} color="#f59e0b"/> {tl.gpsTitle} {gpsData ? tl.gpsCaptured : tl.gpsReq}
                  </h3>
                  <p style={{ color:'#9ca3af', fontSize:'0.85rem' }}>{tl.gpsInstr}</p>
                </div>
                <button type="button" onClick={handleGetGPS} disabled={gpsLoading}
                  style={{ background: gpsData ? 'rgba(34,197,94,0.15)' : 'linear-gradient(135deg,#f59e0b,#ef4444)', border: gpsData ? '1px solid rgba(34,197,94,0.5)' : 'none', color: gpsData ? '#22c55e' : 'white', padding:'12px 22px', borderRadius:50, cursor: gpsLoading ? 'wait' : 'pointer', fontFamily:'Poppins', fontWeight:700, fontSize:'0.95rem', display:'flex', alignItems:'center', gap:8, opacity: gpsLoading ? 0.7 : 1, flexShrink:0 }}>
                  {gpsLoading ? <><Loader size={16} style={{ animation:'spin 1s linear infinite' }}/> {tl.gpsFetching}</> : gpsData ? <><RefreshCw size={16}/> {tl.gpsRecapture}</> : <><Navigation size={16}/> {tl.gpsCapture}</>}
                </button>
              </div>
              {gpsError && <div style={{ background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.3)', borderRadius:10, padding:'12px 16px', display:'flex', alignItems:'center', gap:10, marginBottom:14 }}><AlertCircle size={16} color="#ef4444"/><span style={{ color:'#fca5a5', fontSize:'0.88rem' }}>{gpsError}</span></div>}
              {gpsData && (
                <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(min(100px,100%),1fr))', gap:10 }}>
                    {[{ label:'📍 Latitude', v:gpsData.lat.toFixed(6) }, { label:'📍 Longitude', v:gpsData.lng.toFixed(6) }, { label:'🎯 Accuracy', v:`±${gpsData.accuracy}m` }].map(item => (
                      <div key={item.label} style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:10, padding:'10px 12px', textAlign:'center' }}>
                        <div style={{ color:'#22c55e', fontWeight:700, fontSize:'0.95rem' }}>{item.v}</div>
                        <div style={{ color:'#9ca3af', fontSize:'0.75rem', marginTop:3 }}>{item.label}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:10, padding:'12px 14px', display:'flex', alignItems:'flex-start', gap:10 }}>
                    <MapPin size={15} color="#f59e0b" style={{ flexShrink:0, marginTop:2 }}/>
                    <span style={{ color:'#d1d5db', fontSize:'0.85rem', lineHeight:1.5 }}>{gpsData.address}</span>
                  </div>
                  <div style={{ borderRadius:14, overflow:'hidden', border:'2px solid rgba(34,197,94,0.3)', position:'relative' }}>
                    {!mapLoaded && <div style={{ position:'absolute', inset:0, background:'rgba(10,10,10,0.8)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:2, flexDirection:'column', gap:10 }}><Loader size={28} color="#f59e0b" style={{ animation:'spin 1s linear infinite' }}/><span style={{ color:'#9ca3af', fontSize:'0.85rem' }}>Loading map...</span></div>}
                    <iframe title="GPS Map Preview" src={mapSrc} width="100%" height="260" style={{ border:'none', display:'block' }} onLoad={() => setMapLoaded(true)} />
                  </div>
                  <a href={`https://www.google.com/maps?q=${gpsData.lat},${gpsData.lng}`} target="_blank" rel="noopener noreferrer" style={{ display:'inline-flex', alignItems:'center', gap:7, color:'#3b82f6', fontSize:'0.88rem', fontWeight:600, textDecoration:'none' }}>
                    <MapPin size={14}/> {tl.gpsViewMap}
                  </a>
                </div>
              )}
              {!gpsData && !gpsLoading && <div style={{ display:'flex', alignItems:'center', gap:10, color:'#9ca3af', fontSize:'0.85rem', marginTop:4 }}><AlertCircle size={15} color="#f59e0b"/>{tl.gpsWarn}</div>}
            </div>

            {/* Photos (up to 4) */}
            <div>
              <label style={lbl}>{tl.photoLabel} <span style={{ color:'#6b7280', fontWeight:400, fontSize:'0.8rem' }}>({images.length}/{MAX_IMAGES}, first photo is the cover)</span></label>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(min(130px,100%),1fr))', gap:12 }}>
                {images.map((src, i) => (
                  <div key={i} style={{ position:'relative', height:100, borderRadius:12, overflow:'hidden', border: i === 0 ? '2px solid #f59e0b' : '1px solid rgba(255,255,255,0.15)' }}>
                    <img src={src} alt={`property ${i + 1}`} style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                    {i === 0 && <span style={{ position:'absolute', left:6, bottom:6, background:'#f59e0b', color:'#000', borderRadius:50, padding:'1px 8px', fontSize:'0.68rem', fontWeight:700 }}>Cover</span>}
                    <button type="button" onClick={() => removeImage(i)} title="Remove photo"
                      style={{ position:'absolute', top:5, right:5, width:24, height:24, borderRadius:'50%', background:'rgba(0,0,0,0.75)', border:'1px solid rgba(255,255,255,0.3)', color:'white', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', padding:0 }}>
                      <X size={14} />
                    </button>
                  </div>
                ))}
                {images.length < MAX_IMAGES && (
                  <div onClick={() => document.getElementById('imgInput').click()}
                    style={{ height:100, border:'2px dashed rgba(255,255,255,0.25)', borderRadius:12, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:4, cursor:'pointer', background:'rgba(255,255,255,0.02)', color:'#9ca3af' }}>
                    {images.length === 0 ? <Upload size={26} /> : <Plus size={26} />}
                    <span style={{ fontSize:'0.78rem' }}>{images.length === 0 ? tl.photoPH : 'Add photo'}</span>
                  </div>
                )}
              </div>
              <p style={{ color:'#6b7280', fontSize:'0.8rem', marginTop:8 }}>{tl.photoSub} You can select several photos at once.</p>
              <input id="imgInput" type="file" accept="image/*" multiple onChange={handleImageChange} style={{ display:'none' }}/>
            </div>
            {/* Title */}
            <div><label style={lbl}>{tl.titleLabel}</label><input name="title" value={form.title} onChange={handleChange} placeholder={tl.titlePH} style={inp} required onFocus={e => e.target.style.borderColor='#f59e0b'} onBlur={e => e.target.style.borderColor='rgba(255,255,255,0.1)'}/></div>

            {/* Location */}
            <div>
              <label style={lbl}>{tl.location} {gpsData && <span style={{ color:'#22c55e', fontSize:'0.78rem', marginLeft:8 }}>{tl.gpsAutoFill}</span>}</label>
              <input name="location" value={form.location} onChange={handleChange} placeholder={tl.gpsPH} style={{ ...inp, borderColor: gpsData ? 'rgba(34,197,94,0.5)' : 'rgba(255,255,255,0.1)' }} required onFocus={e => e.target.style.borderColor='#f59e0b'} onBlur={e => e.target.style.borderColor=gpsData?'rgba(34,197,94,0.5)':'rgba(255,255,255,0.1)'}/>
            </div>

            {/* Price + Area */}
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(min(180px,100%),1fr))', gap:16 }}>
              <div><label style={lbl}>{tl.price}</label><input name="price" value={form.price} onChange={handleChange} type="number" placeholder={tl.pricePH} style={inp} required onFocus={e => e.target.style.borderColor='#f59e0b'} onBlur={e => e.target.style.borderColor='rgba(255,255,255,0.1)' }/></div>
              <div><label style={lbl}>{tl.area}</label><div style={{ display:'flex', gap:8 }}><input name="area" value={form.area} onChange={handleChange} type="number" min="0" placeholder={tl.areaPH} style={{ ...inp, flex:1, minWidth:0 }} required onFocus={e => e.target.style.borderColor='#f59e0b'} onBlur={e => e.target.style.borderColor='rgba(255,255,255,0.1)'}/><select name="areaUnit" value={form.areaUnit} onChange={handleChange} style={{ ...inp, width:92, padding:'14px 8px' }}>{AREA_UNITS.map(u => <option key={u} value={u} style={{ background:'#1a1a1a' }}>{u}</option>)}</select></div></div>
            </div>

            {/* Property type */}
            <div><label style={lbl}>{tl.landType}</label>
              <select name="landType" value={form.landType} onChange={handleChange} style={inp}>
                <optgroup label="Land" style={{ background:'#1a1a1a' }}>
                  {PROPERTY_TYPES.slice(0, 5).map(t => <option key={t.value} value={t.value} style={{ background:'#1a1a1a' }}>{t.label}</option>)}
                </optgroup>
                <optgroup label="Buildings & others" style={{ background:'#1a1a1a' }}>
                  {PROPERTY_TYPES.slice(5).map(t => <option key={t.value} value={t.value} style={{ background:'#1a1a1a' }}>{t.label}</option>)}
                </optgroup>
              </select>
            </div>

            {/* Description */}
            <div><label style={lbl}>{tl.descLabel}</label><textarea name="description" value={form.description} onChange={handleChange} placeholder={tl.descPH} rows={4} style={{ ...inp, resize:'vertical', lineHeight:1.6 }} onFocus={e => e.target.style.borderColor='#f59e0b'} onBlur={e => e.target.style.borderColor='rgba(255,255,255,0.1)'}/></div>

            {/* Submit */}
            <button type="submit" disabled={loading || !gpsData}
              style={{ width:'100%', padding:'17px', background:(!gpsData||loading)?'rgba(255,255,255,0.08)':'linear-gradient(135deg,#f59e0b,#ef4444)', border:'none', borderRadius:14, color:!gpsData?'#6b7280':'white', fontFamily:'Poppins', fontWeight:700, fontSize:'1.05rem', cursor:(!gpsData||loading)?'not-allowed':'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:10, boxShadow:(!gpsData||loading)?'none':'0 10px 30px rgba(245,158,11,0.3)', transition:'all 0.3s ease' }}>
              {loading ? <><Loader size={20} style={{ animation:'spin 1s linear infinite' }}/> {tl.uploading}</> : !gpsData ? tl.captureFirst : <><CheckCircle size={20}/> {isEdit ? 'Save changes' : tl.publish}</>}
            </button>
          </div>
        </form>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
