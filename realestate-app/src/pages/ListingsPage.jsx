import React, { useState, useEffect } from 'react';
import { fetchListingsForBrowse, isSold } from '../utils/listingsStore';
import { useLang } from '../context/LangContext';
import PropertyCard from '../components/PropertyCard';
import PropertyModal from '../components/PropertyModal';
import { Search, Heart } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { PROPERTY_TYPES, typeLabel, areaInSqft } from '../utils/propertyTypes';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../utils/favorites';

const LAND_TYPES = ['All', ...PROPERTY_TYPES.map(t => t.value)];

export default function ListingsPage() {
  const { t } = useLang();
  const tl = t.listings;
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isSaved, toggle, savedIds } = useFavorites();

  const [properties, setProperties]           = useState([]);
  const [filtered, setFiltered]               = useState([]);
  const [loading, setLoading]                 = useState(true);
  const [search, setSearch]                   = useState('');
  const [landType, setLandType]               = useState('All');
  const [sortBy, setSortBy]                   = useState('newest');
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [minPrice, setMinPrice]               = useState('');
  const [maxPrice, setMaxPrice]               = useState('');
  const [minArea, setMinArea]                 = useState('');
  const [savedOnly, setSavedOnly]             = useState(false);
  const [hideSold, setHideSold]               = useState(false);

  useEffect(() => { fetchProperties(); }, []);

  // A shared link (/listings?property=<id>) opens that property's details directly
  useEffect(() => {
    const id = searchParams.get('property');
    if (!id || !properties.length) return;
    const p = properties.find(x => String(x.id) === id);
    if (p) setSelectedProperty(p);
  }, [properties]); // eslint-disable-line react-hooks/exhaustive-deps

  async function fetchProperties() {
    try {
      const data = await fetchListingsForBrowse();
      setProperties(data); setFiltered(data);
    } finally { setLoading(false); }
  }
  useEffect(() => {
    let r = [...properties];
    if (search) r = r.filter(p => p.title.toLowerCase().includes(search.toLowerCase()) || p.location.toLowerCase().includes(search.toLowerCase()));
    if (landType !== 'All') r = r.filter(p => p.landType === landType);
    if (minPrice !== '') r = r.filter(p => Number(p.price) >= Number(minPrice));
    if (maxPrice !== '') r = r.filter(p => Number(p.price) <= Number(maxPrice));
    if (minArea !== '')  r = r.filter(p => areaInSqft(p) >= Number(minArea));
    if (savedOnly)       r = r.filter(p => savedIds.includes(p.id));
    if (sortBy === 'price-low')  r.sort((a,b) => Number(a.price) - Number(b.price));
    if (sortBy === 'price-high') r.sort((a,b) => Number(b.price) - Number(a.price));
    if (sortBy === 'newest')     r.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (hideSold) r = r.filter(p => !isSold(p));
    // available properties first, sold ones after them (keeps the chosen order inside each group)
    r = [...r.filter(p => !isSold(p)), ...r.filter(isSold)];
    setFiltered(r);
  }, [search, landType, sortBy, properties, minPrice, maxPrice, minArea, savedOnly, savedIds, hideSold]);

  function handleToggleSave(id) {
    if (!currentUser) { toast.error('Please login to save properties'); navigate('/login'); return; }
    toggle(id);
  }

  const inp = { background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:12, color:'white', fontFamily:'Poppins', fontSize:'0.9rem', cursor:'pointer', outline:'none' };

  return (
    <div style={{ minHeight:'100vh', background:'#0a0a0a', paddingTop:90, paddingBottom:60 }}>

      {/* Header */}
      <div style={{ padding:'0 var(--pad-x)', marginBottom:40 }}>
        <h1 style={{ fontSize:'clamp(1.8rem,7vw,2.5rem)', fontWeight:800, color:'white', marginBottom:8 }}>
          {tl.heading}{' '}
          <span style={{ background:'linear-gradient(135deg,#f59e0b,#ef4444)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>{tl.headingHL}</span>
        </h1>
        <p style={{ color:'#9ca3af', fontSize:'1rem' }}>{filtered.length} {tl.found}</p>
      </div>

      {/* Filters */}
      <div style={{ padding:'20px var(--pad-x)', marginBottom:40, background:'rgba(255,255,255,0.03)', borderTop:'1px solid rgba(255,255,255,0.08)', borderBottom:'1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ maxWidth:1200, margin:'0 auto', display:'flex', gap:16, flexWrap:'wrap', alignItems:'center' }}>
          <div style={{ flex:1, minWidth:'min(250px,100%)', position:'relative' }}>
            <Search size={18} style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', color:'#9ca3af' }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder={tl.searchPH}
              style={{ ...inp, width:'100%', padding:'12px 12px 12px 44px', boxSizing:'border-box' }} />
          </div>
          <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
            {LAND_TYPES.map(type => (
              <button key={type} onClick={() => setLandType(type)}
                style={{ padding:'8px 18px', borderRadius:50, fontFamily:'Poppins', fontWeight:600, fontSize:'0.85rem', cursor:'pointer', transition:'all 0.2s', background: landType===type ? 'linear-gradient(135deg,#f59e0b,#ef4444)' : 'rgba(255,255,255,0.05)', color: landType===type ? 'white' : '#9ca3af', border: landType===type ? 'none' : '1px solid rgba(255,255,255,0.1)' }}>
                {type === 'All' ? 'All' : typeLabel(type)}
              </button>
            ))}
          </div>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ ...inp, padding:'11px 16px' }}>
            <option value="newest"     style={{ background:'#1a1a1a' }}>{tl.newest}</option>
            <option value="price-low"  style={{ background:'#1a1a1a' }}>{tl.priceLow}</option>
            <option value="price-high" style={{ background:'#1a1a1a' }}>{tl.priceHigh}</option>
          </select>
        </div>
        <div style={{ maxWidth:1200, margin:'16px auto 0', display:'flex', gap:12, flexWrap:'wrap', alignItems:'center' }}>
          <input type="number" min="0" value={minPrice} onChange={e => setMinPrice(e.target.value)} placeholder="Min price (₹)" style={{ ...inp, cursor:'text', padding:'10px 14px', width:150 }} />
          <input type="number" min="0" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} placeholder="Max price (₹)" style={{ ...inp, cursor:'text', padding:'10px 14px', width:150 }} />
          <input type="number" min="0" value={minArea}  onChange={e => setMinArea(e.target.value)}  placeholder="Min area (sq.ft)" style={{ ...inp, cursor:'text', padding:'10px 14px', width:160 }} />
          <button onClick={() => { if (!currentUser) { toast.error('Please login to see saved properties'); navigate('/login'); return; } setSavedOnly(v => !v); }}
            style={{ padding:'9px 18px', borderRadius:50, fontFamily:'Poppins', fontWeight:600, fontSize:'0.85rem', cursor:'pointer', display:'flex', alignItems:'center', gap:6, background: savedOnly ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.05)', color: savedOnly ? '#ef4444' : '#9ca3af', border: `1px solid ${savedOnly ? 'rgba(239,68,68,0.5)' : 'rgba(255,255,255,0.1)'}` }}>
            <Heart size={15} fill={savedOnly ? '#ef4444' : 'none'} /> Saved ({savedIds.length})
          </button>
          {properties.some(isSold) && (
            <button onClick={() => setHideSold(v => !v)}
              style={{ padding:'9px 18px', borderRadius:50, fontFamily:'Poppins', fontWeight:600, fontSize:'0.85rem', cursor:'pointer', background: hideSold ? 'rgba(167,139,250,0.2)' : 'rgba(255,255,255,0.05)', color: hideSold ? '#a78bfa' : '#9ca3af', border: `1px solid ${hideSold ? 'rgba(167,139,250,0.5)' : 'rgba(255,255,255,0.1)'}` }}>
              {hideSold ? 'Show sold' : 'Hide sold'}
            </button>
          )}
          {(minPrice || maxPrice || minArea || savedOnly || hideSold) && (
            <button onClick={() => { setMinPrice(''); setMaxPrice(''); setMinArea(''); setSavedOnly(false); setHideSold(false); }}
              style={{ background:'none', border:'none', color:'#f59e0b', cursor:'pointer', fontFamily:'Poppins', fontWeight:600, fontSize:'0.85rem' }}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Grid */}
      <div style={{ padding:'0 var(--pad-x)', maxWidth:1300, margin:'0 auto' }}>
        {loading ? (
          <div style={{ textAlign:'center', padding:'80px 0' }}>
            <div style={{ width:60, height:60, border:'4px solid rgba(245,158,11,0.3)', borderTopColor:'#f59e0b', borderRadius:'50%', margin:'0 auto 20px', animation:'spin 1s linear infinite' }} />
            <p style={{ color:'#9ca3af' }}>{tl.loading}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign:'center', padding:'80px 0' }}>
            <div style={{ fontSize:'4rem', marginBottom:16 }}>🔍</div>
            <h3 style={{ color:'white', marginBottom:8 }}>{tl.noResult}</h3>
            <p style={{ color:'#9ca3af' }}>{tl.noResultSub}</p>
          </div>
        ) : (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(min(340px,100%),1fr))', gap:28 }}>
            {filtered.map(p => <PropertyCard key={p.id} property={p} onViewDetails={setSelectedProperty} saved={isSaved(p.id)} onToggleSave={handleToggleSave} />)}
          </div>
        )}
      </div>

      {selectedProperty && <PropertyModal property={selectedProperty} onClose={() => { setSelectedProperty(null); if (searchParams.get('property')) setSearchParams({}, { replace: true }); }} saved={isSaved(selectedProperty.id)} onToggleSave={handleToggleSave} />}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
