import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { fetchListingsForBrowse } from '../utils/listingsStore';
import { useFavorites } from '../utils/favorites';
import PropertyCard from './PropertyCard';
import PropertyModal from './PropertyModal';
import { ArrowRight } from 'lucide-react';

// "Properties for sale" section on the main page. Shows EVERY listed property, to every visitor.
export default function LandsForSale({ limit = Infinity }) {
  const { currentUser } = useAuth();
  const { isSaved, toggle } = useFavorites();
  const navigate = useNavigate();
  const [lands, setLands]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let alive = true;
    fetchListingsForBrowse()
      .then(items => { if (alive) setLands(items); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  function handleToggleSave(id) {
    if (!currentUser) { toast.error('Please login to save properties'); navigate('/login'); return; }
    toggle(id);
  }

  const shown = lands.slice(0, limit);

  return (
    <section id="lands-for-sale" style={{ padding: 'clamp(44px,8vw,80px) var(--pad-x) 40px', background: '#0a0a0a' }}>
      <div style={{ maxWidth: 1300, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 32 }}>
          <div>
            <h2 style={{ fontSize: '2.2rem', fontWeight: 800, color: 'white', marginBottom: 6 }}>
              Properties{' '}
              <span style={{ background: 'linear-gradient(135deg,#f59e0b,#ef4444)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>for sale</span>
            </h2>
            <p style={{ color: '#9ca3af' }}>
              {currentUser ? `Hi ${currentUser.name?.trim().split(' ')[0]}, ` : ''}{lands.length} {lands.length === 1 ? 'property is' : 'properties are'} available for sale. Open one to see photos, price and details.
            </p>
          </div>
          <Link to="/listings" style={{ color: '#f59e0b', textDecoration: 'none', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            View all <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <p style={{ color: '#9ca3af', textAlign: 'center', padding: '40px 0' }}>Loading properties...</p>
        ) : shown.length === 0 ? (
          <p style={{ color: '#9ca3af', textAlign: 'center', padding: '40px 0' }}>No properties listed yet.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(340px,100%),1fr))', gap: 28 }}>
            {shown.map(p => (
              <PropertyCard key={p.id} property={p} onViewDetails={setSelected} saved={isSaved(p.id)} onToggleSave={handleToggleSave} />
            ))}
          </div>
        )}
      </div>

      {selected && <PropertyModal property={selected} onClose={() => setSelected(null)} saved={isSaved(selected.id)} onToggleSave={handleToggleSave} />}
    </section>
  );
}
