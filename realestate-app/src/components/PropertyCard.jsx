import React, { useState } from 'react';
import { useLang } from '../context/LangContext';
import { MapPin, Maximize2, Eye, Heart, Trash2, Pencil, Home } from 'lucide-react';
import { COMPANY_NAME, CONTACT_PHONE } from '../utils/company';
import { typeLabel, areaText, unitOf } from '../utils/propertyTypes';

export default function PropertyCard({ property, onViewDetails, saved = false, onToggleSave, onDelete, onEdit }) {
  const { t } = useLang();
  const tp = t.prop;
  const [hovered, setHovered] = useState(false);
  const sold = property.status === 'sold';

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ background:'#151515', border:`1px solid ${hovered ? '#f59e0b' : 'rgba(255,255,255,0.1)'}`, borderRadius:20, overflow:'hidden', transition:'all 0.3s ease', transform: hovered ? 'translateY(-8px)' : 'translateY(0)', boxShadow: hovered ? '0 20px 50px rgba(245,158,11,0.3)' : '0 5px 20px rgba(0,0,0,0.3)', cursor:'pointer' }}
    >
      {/* Image */}
      <div style={{ position:'relative', height:220, overflow:'hidden' }}>
        <img
          src={property.imageUrl || 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=500&q=80'}
          alt={property.title}
          loading="lazy"
          decoding="async"
          style={{ width:'100%', height:'100%', objectFit:'cover', transition:'transform 0.4s ease', transform: hovered ? 'scale(1.08)' : 'scale(1)', filter: sold ? 'grayscale(0.85) brightness(0.7)' : 'none' }}
          onError={e => { e.target.src = 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=500&q=80'; }}
        />
        <div style={{ position:'absolute', top:15, left:15, background:'linear-gradient(135deg,#f59e0b,#ef4444)', color:'white', padding:'5px 14px', borderRadius:50, fontSize:'0.78rem', fontWeight:700, letterSpacing:1 }}>
          {typeLabel(property.landType).toUpperCase()}
        </div>
        {sold && (
          <div style={{ position:'absolute', top:'50%', left:'50%', transform:'translate(-50%,-50%) rotate(-12deg)', border:'3px solid #fff', color:'#fff', background:'rgba(124,58,237,0.85)', padding:'6px 26px', borderRadius:10, fontWeight:900, fontSize:'1.6rem', letterSpacing:4, pointerEvents:'none', zIndex:1, boxShadow:'0 8px 24px rgba(0,0,0,0.5)' }}>
            SOLD
          </div>
        )}
        <div style={{ position:'absolute', inset:0, background: hovered ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0)', transition:'all 0.3s ease', display:'flex', alignItems:'center', justifyContent:'center' }}>
          {hovered && (
            <button onClick={() => onViewDetails && onViewDetails(property)}
              style={{ background:'white', color:'#000', border:'none', padding:'10px 20px', borderRadius:50, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:6, fontFamily:'Poppins' }}>
              <Eye size={16} /> {tp.viewDetails}
            </button>
          )}
        </div>
        {onToggleSave && (
          <button onClick={e => { e.stopPropagation(); onToggleSave(property.id); }}
            title={saved ? 'Remove from saved' : 'Save this property'}
            style={{ position:'absolute', top:12, right:12, width:38, height:38, borderRadius:'50%', background:'rgba(0,0,0,0.6)', border:'1px solid rgba(255,255,255,0.25)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', zIndex:2 }}>
            <Heart size={18} color={saved ? '#ef4444' : 'white'} fill={saved ? '#ef4444' : 'none'} />
          </button>
        )}
        {onEdit && (
          <button onClick={e => { e.stopPropagation(); onEdit(property); }}
            title="Edit this property"
            style={{ position:'absolute', bottom:12, left:12, display:'flex', alignItems:'center', gap:6, padding:'7px 14px', borderRadius:50, background:'rgba(59,130,246,0.92)', border:'none', color:'white', cursor:'pointer', fontFamily:'Poppins', fontWeight:600, fontSize:'0.8rem', zIndex:2 }}>
            <Pencil size={14} /> Edit
          </button>
        )}
        {onDelete && (
          <button onClick={e => { e.stopPropagation(); onDelete(property); }}
            title="Delete this property"
            style={{ position:'absolute', bottom:12, right:12, display:'flex', alignItems:'center', gap:6, padding:'7px 14px', borderRadius:50, background:'rgba(239,68,68,0.92)', border:'none', color:'white', cursor:'pointer', fontFamily:'Poppins', fontWeight:600, fontSize:'0.8rem', zIndex:2 }}>
            <Trash2 size={14} /> Delete
          </button>
        )}
      </div>

      {/* Content */}      <div style={{ padding:'20px' }}>
        <h3 style={{ fontSize:'1.15rem', fontWeight:700, marginBottom:8, color:'white' }}>{property.title}</h3>
        <div style={{ display:'flex', alignItems:'center', gap:6, color:'#9ca3af', marginBottom:12, fontSize:'0.9rem' }}>
          <MapPin size={14} color="#f59e0b" /> {property.location}
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:16 }}>
          <div style={{ background:'rgba(245,158,11,0.1)', border:'1px solid rgba(245,158,11,0.3)', borderRadius:10, padding:'10px', textAlign:'center' }}>
            <div style={{ color:'#f59e0b', fontWeight:700, fontSize:'1.1rem' }}>₹{Number(property.price).toLocaleString('en-IN')}</div>
            <div style={{ color:'#9ca3af', fontSize:'0.75rem', marginTop:2 }}>{tp.totalPrice}</div>
          </div>
          <div style={{ background:'rgba(34,197,94,0.1)', border:'1px solid rgba(34,197,94,0.3)', borderRadius:10, padding:'10px', textAlign:'center' }}>
            <div style={{ color:'#22c55e', fontWeight:700, fontSize:'1.1rem', display:'flex', alignItems:'center', justifyContent:'center', gap:2 }}><Maximize2 size={14}/> {areaText(property)}</div>
            <div style={{ color:'#9ca3af', fontSize:'0.75rem', marginTop:2 }}>{tp.area}</div>
          </div>
        </div>
        {Number(property.area) > 0 && (
          <div style={{ color:'#9ca3af', fontSize:'0.8rem', marginBottom:14, textAlign:'center' }}>
            ≈ ₹{Math.round(Number(property.price) / Number(property.area)).toLocaleString('en-IN')} per {unitOf(property)}
          </div>
        )}
        <div style={{ borderTop:'1px solid rgba(255,255,255,0.1)', paddingTop:14, display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:36, height:36, borderRadius:'50%', background:'linear-gradient(135deg,#f59e0b,#ef4444)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
            <Home size={17} color="white" />
          </div>
          <div style={{ minWidth:0 }}>
            <div style={{ color:'white', fontWeight:600, fontSize:'0.9rem' }}>{COMPANY_NAME}</div>
            <div style={{ color: sold ? '#a78bfa' : '#9ca3af', fontSize:'0.78rem' }}>{sold ? 'Sold by us 🎉' : `Call ${CONTACT_PHONE} to buy`}</div>
          </div>
        </div>      </div>
    </div>
  );
}
