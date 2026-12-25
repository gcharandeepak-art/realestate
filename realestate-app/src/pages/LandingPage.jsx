import React, { useEffect, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import Safe3D from '../components/Safe3D';
// The 3D parts (three.js, ~1 MB) load separately, so the page itself opens fast on phones.
const Scene3D = lazy(() => import('../components/Scene3D'));
const GoldLogo3D = lazy(() => import('../components/GoldLogo3D'));
import SellBanner from '../components/SellBanner';
import FeatureCard from '../components/FeatureCard';
import LandsForSale from '../components/LandsForSale';
import WorkWithUs from '../components/WorkWithUs';
import { useMyRequests } from '../utils/useRequests';
import { ChevronDown, Shield, MapPin, TrendingUp, Users } from 'lucide-react';

const ICONS = [<Shield size={28}/>, <MapPin size={28}/>, <TrendingUp size={28}/>, <Users size={28}/>];

export default function LandingPage() {
  const { currentUser, userRole } = useAuth();
  const { canSell, canBuy } = useMyRequests();
  // Once the admin has approved this user (seller or buyer) the sell / contact prompts are not needed
  const approved = Boolean(currentUser) && (userRole === 'seller' ? canSell : canBuy);
  const { t } = useLang();
  const tl = t.landing;

  // Re-run entrance animation whenever language changes
  useEffect(() => {
    const els = document.querySelectorAll('.aol');
    els.forEach((el, i) => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(30px)';
      setTimeout(() => {
        el.style.transition = 'all 0.7s ease';
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
      }, i * 150);
    });
  }, [tl]);

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a' }}>

      {/* HERO */}
      <section style={{ position: 'relative', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <Safe3D><Suspense fallback={null}><Scene3D /></Suspense></Safe3D>
        <div style={{ position: 'absolute', inset: 0, zIndex: 1, background: 'radial-gradient(ellipse at center,rgba(10,10,10,0.3) 0%,rgba(10,10,10,0.7) 100%)' }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '30%', zIndex: 1, background: 'linear-gradient(to top,#0a0a0a,transparent)' }} />

        <div style={{ position: 'relative', zIndex: 2, textAlign: 'center', padding: '0 20px', maxWidth: 820 }}>
          <h1 className="aol" style={{ fontSize: 'clamp(2.4rem,7vw,4.8rem)', fontWeight: 800, lineHeight: 1.15, marginBottom: 20, color: 'white' }}>
            {tl.title1}<br />
            <span style={{ background: 'linear-gradient(135deg,#f59e0b,#ef4444)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              {tl.title2}
            </span>
          </h1>
          <p className="aol" style={{ fontSize: '1.15rem', color: '#9ca3af', marginBottom: 40, lineHeight: 1.75, whiteSpace: 'pre-line' }}>
            {tl.sub}
          </p>
          <div className="aol" style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/listings" style={{ background: 'linear-gradient(135deg,#f59e0b,#ef4444)', color: 'white', textDecoration: 'none', padding: '14px clamp(22px,6vw,36px)', borderRadius: 50, fontWeight: 700, fontSize: '1.05rem', boxShadow: '0 10px 30px rgba(245,158,11,0.4)', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {tl.browse}
            </Link>
            {userRole !== 'buyer' && (
            <Link to={canSell ? '/add-listing' : '/contact?type=sell'} style={{ background: 'transparent', color: 'white', textDecoration: 'none', padding: '14px clamp(22px,6vw,36px)', borderRadius: 50, fontWeight: 700, fontSize: '1.05rem', border: '2px solid rgba(255,255,255,0.3)', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {canSell ? '➕ Add Property' : tl.list}
            </Link>
            )}
          </div>
        </div>

        <div style={{ position: 'absolute', bottom: 30, left: '50%', transform: 'translateX(-50%)', zIndex: 2, animation: 'floatAnim 2s ease-in-out infinite', color: '#f59e0b' }}>
          <ChevronDown size={32} />
        </div>
      </section>

      {/* GOLD 3D LOGO (trial; remove this line to take it out) */}
      {/* placeholder keeps the same height while the 3D code downloads, so the page does not jump */}
      <Safe3D><Suspense fallback={<div style={{ height: window.innerWidth <= 768 ? 'clamp(400px, 64vh, 540px)' : '100vh', minHeight: window.innerWidth <= 768 ? 0 : 560, background: '#0a0a0a' }} />}><GoldLogo3D /></Suspense></Safe3D>

      {/* ALL PROPERTIES FOR SALE (visible to everyone) */}
      <LandsForSale />

      {/* SELL YOUR PROPERTY BANNER (replaces the old stats section) */}
      <WorkWithUs />

      {!approved && userRole !== 'buyer' && <SellBanner tl={tl} userRole={userRole} />}

      {/* FEATURES */}
      <section style={{ padding: 'clamp(56px,9vw,100px) var(--pad-x)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <h2 style={{ textAlign: 'center', fontSize: 'clamp(1.7rem,6.5vw,2.5rem)', fontWeight: 800, marginBottom: 16, color: 'white' }}>
            {tl.whyTitle}{' '}
            <span style={{ background: 'linear-gradient(135deg,#f59e0b,#ef4444)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Balaji Properties &amp; Lands?</span>
          </h2>
          <p style={{ textAlign: 'center', color: '#9ca3af', marginBottom: 60, fontSize: '1.1rem' }}>{tl.whySub}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 24 }}>
            {tl.features.map((f, i) => (
              <FeatureCard key={i} index={i} title={f.title} desc={f.desc} icon={ICONS[i]} />
            ))}
          </div>
        </div>
      </section>

      {!approved && (
      <>
      {/* CTA */}
      <section style={{ padding: 'clamp(48px,8vw,80px) var(--pad-x)', textAlign: 'center', background: 'linear-gradient(135deg,rgba(245,158,11,0.1),rgba(239,68,68,0.1))', borderTop: '1px solid rgba(245,158,11,0.2)' }}>
        <h2 style={{ fontSize: 'clamp(1.6rem,6vw,2.2rem)', fontWeight: 800, color: 'white', marginBottom: 16 }}>{tl.ctaTitle}</h2>
        <p style={{ color: '#9ca3af', marginBottom: 36, fontSize: '1.1rem' }}>{tl.ctaSub}</p>
        <Link to="/contact" style={{ background: 'linear-gradient(135deg,#f59e0b,#ef4444)', color: 'white', textDecoration: 'none', padding: '16px clamp(28px,8vw,48px)', borderRadius: 50, fontWeight: 700, fontSize: '1.1rem', boxShadow: '0 15px 40px rgba(245,158,11,0.4)', display: 'inline-block' }}>
          {tl.ctaBtn}
        </Link>
      </section>
      </>
      )}

      <style>{`@keyframes floatAnim{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(-10px)}}`}</style>
    </div>
  );
}
