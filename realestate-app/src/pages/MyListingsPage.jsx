import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import Avatar from '../components/Avatar';
import { fetchAllListings, deleteListing, isLive } from '../utils/listingsStore';
import { subscribeLive } from '../utils/requestsStore';
import { Plus, Trash2, MapPin, Eye, AlertCircle, Pencil } from 'lucide-react';
import toast from 'react-hot-toast';
import { typeLabel, areaText } from '../utils/propertyTypes';
import ShareMenu from '../components/ShareMenu';
import ApprovalAction from '../components/ApprovalAction';
import { useMyRequests } from '../utils/useRequests';

export default function MyListingsPage() {
  const { currentUser, userRole } = useAuth();
  const { canSell, sellStatus } = useMyRequests();
  const { t } = useLang();
  const tl = t.myListings;

  const [listings, setListings] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    if (!currentUser) return undefined;
    fetchMyListings();
    // show the admin's decision (approved / rejected) as soon as it happens, without reloading
    const reload = () => fetchMyListings();
    window.addEventListener('dl:requests', reload);
    const stopLive = subscribeLive(reload);
    return () => { window.removeEventListener('dl:requests', reload); stopLive(); };
  }, [currentUser]); // eslint-disable-line react-hooks/exhaustive-deps

  async function fetchMyListings() {
    try {
      const { items } = await fetchAllListings();
      setListings(items.filter(l => l.sellerUid === currentUser.uid));
    } catch { setListings([]); }
    finally { setLoading(false); }
  }

  async function handleDelete(id) {
    if (!window.confirm('Are you sure you want to delete this listing?')) return;
    try {
      deleteListing(id);
      setListings(prev => prev.filter(l => l.id !== id));
      toast.success('Listing deleted successfully');
    } catch { toast.error('Failed to delete listing'); }
  }

  if (userRole !== 'seller') {
    return (
      <div style={{ minHeight:'100vh', background:'#0a0a0a', display:'flex', alignItems:'center', justifyContent:'center', paddingTop:80 }}>
        <div style={{ textAlign:'center' }}>
          <div style={{ fontSize:'4rem', marginBottom:16 }}>🚫</div>
          <h2 style={{ color:'white', marginBottom:8 }}>{tl.onlySellers}</h2>
          <p style={{ color:'#9ca3af', marginBottom:20 }}>{tl.onlySellersSub}</p>
          <Link to="/listings" style={{ background:'linear-gradient(135deg,#f59e0b,#ef4444)', color:'white', textDecoration:'none', padding:'12px 28px', borderRadius:50, fontWeight:700 }}>{tl.browse}</Link>
        </div>
      </div>
    );
  }

  const initials = currentUser?.name?.trim().split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div style={{ minHeight:'100vh', background:'#0a0a0a', paddingTop:100, paddingBottom:60 }}>
      <div style={{ maxWidth:1100, margin:'0 auto', padding:'0 24px' }}>

        {/* Header */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:40, flexWrap:'wrap', gap:16 }}>
          <div>
            <h1 style={{ fontSize:'clamp(1.6rem,6vw,2.2rem)', fontWeight:800, color:'white', marginBottom:6 }}>
              {tl.heading}{' '}
              <span style={{ background:'linear-gradient(135deg,#f59e0b,#ef4444)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>{tl.headingHL}</span>
            </h1>
            <p style={{ color:'#9ca3af' }}>{tl.subtitle}</p>
          </div>
          <ApprovalAction type="sell" status={sellStatus} size="lg" addLabel={tl.addNew} />
        </div>

        {/* Profile card */}
        <div style={{ background:'rgba(245,158,11,0.08)', border:'1px solid rgba(245,158,11,0.2)', borderRadius:20, padding:24, marginBottom:40, display:'flex', alignItems:'center', gap:20 }}>
          <Avatar user={currentUser} size={64} border="3px solid #f59e0b" />
          <div>
            <h3 style={{ color:'white', fontWeight:700, fontSize:'1.2rem', marginBottom:4 }}>{currentUser?.name}</h3>
            <p style={{ color:'#9ca3af', fontSize:'0.9rem' }}>{currentUser?.email}</p>
            <p style={{ color:'#9ca3af', fontSize:'0.85rem' }}>📞 {currentUser?.phone}</p>
            <span style={{ background:'linear-gradient(135deg,#f59e0b,#ef4444)', color:'white', padding:'3px 12px', borderRadius:50, fontSize:'0.78rem', fontWeight:700, marginTop:6, display:'inline-block' }}>{tl.verified}</span>
          </div>
          <div style={{ marginLeft:'auto', textAlign:'right' }}>
            <div style={{ color:'#f59e0b', fontSize:'2rem', fontWeight:800 }}>{listings.filter(isLive).length}</div>
            <div style={{ color:'#9ca3af', fontSize:'0.9rem' }}>{tl.active}</div>
            {listings.some(l => l.status === 'pending') && <div style={{ color:'#fcd34d', fontSize:'0.8rem', marginTop:2 }}>{listings.filter(l => l.status === 'pending').length} waiting for approval</div>}
          </div>
        </div>

        {/* Properties the admin did not approve */}
        {listings.some(l => l.status === 'rejected') && (
          <div style={{ background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.45)', borderRadius:14, padding:'16px 20px', marginBottom:30, display:'flex', alignItems:'flex-start', gap:12 }}>
            <AlertCircle size={20} color="#ef4444" style={{ flexShrink:0, marginTop:2 }}/>
            <div>
              <p style={{ color:'#fca5a5', fontWeight:600, marginBottom:4 }}>
                {listings.filter(l => l.status === 'rejected').length} of your properties {listings.filter(l => l.status === 'rejected').length === 1 ? 'was' : 'were'} rejected by the admin
              </p>
              <p style={{ color:'#9ca3af', fontSize:'0.88rem', lineHeight:1.5 }}>
                Rejected properties are not shown to buyers. Call us to know the reason, or edit the property and it will be checked again.
              </p>
            </div>
          </div>
        )}
        {/* Approval notice: sellers need the admin's approval before they can add properties */}
        {!canSell && (
          <div style={{ background:'rgba(245,158,11,0.08)', border:'1px solid rgba(245,158,11,0.35)', borderRadius:14, padding:'16px 20px', marginBottom:30, display:'flex', alignItems:'flex-start', gap:12 }}>
            <AlertCircle size={20} color="#f59e0b" style={{ flexShrink:0, marginTop:2 }}/>
            <div>
              <p style={{ color:'#fcd34d', fontWeight:600, marginBottom:4 }}>
                {sellStatus === 'pending' ? 'Your sell request is waiting for admin approval' : sellStatus === 'rejected' ? 'Your last sell request was not approved' : 'Send a request to start selling'}
              </p>
              <p style={{ color:'#9ca3af', fontSize:'0.88rem', lineHeight:1.5 }}>
                {sellStatus === 'pending'
                  ? 'You can add properties as soon as our team approves it. Call or WhatsApp us to speed it up.'
                  : 'You can add properties only after our team approves your sell request. Use the button above to send it.'}
              </p>
            </div>
          </div>
        )}
        {/* Firebase notice */}
        <div style={{ background:'rgba(59,130,246,0.1)', border:'1px solid rgba(59,130,246,0.3)', borderRadius:14, padding:'16px 20px', marginBottom:30, display:'flex', alignItems:'flex-start', gap:12 }}>
          <AlertCircle size={20} color="#3b82f6" style={{ flexShrink:0, marginTop:2 }}/>
          <div>
            <p style={{ color:'#93c5fd', fontWeight:600, marginBottom:4 }}>{tl.fbNotice}</p>
            <p style={{ color:'#9ca3af', fontSize:'0.88rem', lineHeight:1.5 }}>{tl.fbDesc}</p>
          </div>
        </div>

        {/* Listings */}
        {loading ? (
          <div style={{ textAlign:'center', padding:'60px 0' }}>
            <div style={{ width:50, height:50, border:'4px solid rgba(245,158,11,0.3)', borderTopColor:'#f59e0b', borderRadius:'50%', margin:'0 auto 16px', animation:'spin 1s linear infinite' }}/>
            <p style={{ color:'#9ca3af' }}>{tl.loading}</p>
          </div>
        ) : listings.length === 0 ? (
          <div style={{ textAlign:'center', padding:'80px 20px', background:'rgba(255,255,255,0.02)', border:'2px dashed rgba(255,255,255,0.1)', borderRadius:24 }}>
            <div style={{ fontSize:'4rem', marginBottom:16 }}>🏡</div>
            <h3 style={{ color:'white', fontSize:'1.4rem', marginBottom:10 }}>{tl.none}</h3>
            <p style={{ color:'#9ca3af', marginBottom:28 }}>{tl.noneSub}</p>
            <ApprovalAction type="sell" status={sellStatus} size="lg" addLabel={tl.addFirst} />
          </div>
        ) : (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(min(320px,100%),1fr))', gap:24 }}>
            {listings.map(listing => (
              <div key={listing.id}
                style={{ background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:20, overflow:'hidden', transition:'all 0.3s ease' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor='rgba(245,158,11,0.4)'; e.currentTarget.style.transform='translateY(-4px)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor='rgba(255,255,255,0.1)'; e.currentTarget.style.transform='translateY(0)'; }}
              >
                <div style={{ position:'relative', height:180 }}>
                  <img src={listing.imageUrl || 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=500&q=80'} alt={listing.title}
                    style={{ width:'100%', height:'100%', objectFit:'cover' }}
                    onError={e => { e.target.src='https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=500&q=80'; }}/>
                  {(() => {
                    const st = listing.status === 'pending' ? { t: '⏳ Waiting for admin approval', c: '#f59e0b', bg: 'rgba(10,10,10,0.85)' }
                             : listing.status === 'rejected' ? { t: '✕ Not approved', c: '#ef4444', bg: 'rgba(10,10,10,0.85)' }
                             : listing.status === 'sold' ? { t: '🎉 Sold', c: '#a78bfa', bg: 'rgba(10,10,10,0.85)' }
                             : { t: '✓ Live', c: '#22c55e', bg: 'rgba(10,10,10,0.85)' };
                    return <div style={{ position:'absolute', top:12, left:12, background:st.bg, border:`1px solid ${st.c}`, color:st.c, padding:'4px 12px', borderRadius:50, fontSize:'0.76rem', fontWeight:700 }}>{st.t}</div>;
                  })()}                  <div style={{ position:'absolute', top:12, right:12, background:'linear-gradient(135deg,#f59e0b,#ef4444)', color:'white', padding:'4px 12px', borderRadius:50, fontSize:'0.78rem', fontWeight:700 }}>{typeLabel(listing.landType)}</div>
                </div>
                <div style={{ padding:'18px' }}>
                  <h3 style={{ color:'white', fontWeight:700, fontSize:'1rem', marginBottom:6 }}>{listing.title}</h3>
                  <p style={{ color:'#9ca3af', fontSize:'0.88rem', display:'flex', alignItems:'center', gap:5, marginBottom:12 }}><MapPin size={13} color="#f59e0b"/> {listing.location}</p>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
                    <span style={{ color:'#f59e0b', fontWeight:700 }}>₹{Number(listing.price).toLocaleString('en-IN')}</span>
                    <span style={{ color:'#9ca3af', fontSize:'0.85rem' }}>{areaText(listing)}</span>
                  </div>
                  <div style={{ display:'flex', gap:10 }}>
                    {isLive(listing) && (
                    <Link to="/listings" style={{ flex:1, padding:'9px', background:'rgba(245,158,11,0.1)', border:'1px solid rgba(245,158,11,0.3)', borderRadius:10, color:'#f59e0b', textDecoration:'none', textAlign:'center', fontSize:'0.85rem', fontWeight:600, display:'flex', alignItems:'center', justifyContent:'center', gap:5 }}>
                      <Eye size={14}/> {tl.view}
                    </Link>
                    )}
                    {listing.status !== 'sold' && (
                    <Link to={`/edit-listing/${listing.id}`} style={{ flex:1, padding:'9px', background:'rgba(59,130,246,0.1)', border:'1px solid rgba(59,130,246,0.35)', borderRadius:10, color:'#60a5fa', textDecoration:'none', fontSize:'0.85rem', fontWeight:600, display:'flex', alignItems:'center', justifyContent:'center', gap:5 }}>
                      <Pencil size={14}/> Edit
                    </Link>
                    )}
                    <button onClick={() => handleDelete(listing.id)}
                      style={{ flex:1, padding:'9px', background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.3)', borderRadius:10, color:'#ef4444', cursor:'pointer', fontFamily:'Poppins', fontSize:'0.85rem', fontWeight:600, display:'flex', alignItems:'center', justifyContent:'center', gap:5 }}>
                      <Trash2 size={14}/> {tl.delete}
                    </button>
                  </div>
                  {isLive(listing)
                    ? <div style={{ marginTop:10 }}><ShareMenu property={listing} compact /></div>
                    : listing.status === 'sold'
                    ? <p style={{ marginTop:10, fontSize:'0.8rem', lineHeight:1.5, color:'#c4b5fd' }}>This property is sold. It stays on the website with a SOLD tag.</p>
                    : <p style={{ marginTop:10, fontSize:'0.8rem', lineHeight:1.5, color: listing.status === 'rejected' ? '#fca5a5' : '#fcd34d' }}>{listing.status === 'rejected' ? 'The admin did not approve this property. Call us for details, or edit it and it will be checked again.' : 'Buyers cannot see this yet. It goes live as soon as the admin approves it.'}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
