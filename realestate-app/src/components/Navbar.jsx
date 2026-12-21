import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang, LANG_OPTIONS } from '../context/LangContext';
import Avatar from './Avatar';
import { resizeImage } from '../utils/image';
import { useMyRequests } from '../utils/useRequests';
import ApprovalAction from './ApprovalAction';
import InstallButton from './InstallButton';
import useIsMobile from '../utils/useIsMobile';
import toast from 'react-hot-toast';
import { LogOut, Plus, List, Globe, ChevronUp, ChevronDown, Mail, Phone, MapPin, Camera, Menu, X, LogIn } from 'lucide-react';

export default function Navbar() {
  const { currentUser, userRole, logout, updatePhoto } = useAuth();
  const { lang, setLang, t } = useLang();
  const navigate = useNavigate();
  const [scrolled, setScrolled]       = useState(false);
  const [langOpen, setLangOpen]       = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [menuOpen, setMenuOpen]       = useState(false);   // phone menu
  const isMobile = useIsMobile();
  const { pathname } = useLocation();
  const { canSell, canBuy, sellStatus, buyStatus, refresh: refreshRequests } = useMyRequests();
  const alreadyApproved = Boolean(currentUser) && (userRole === 'seller' ? canSell : canBuy);
  // re-check approval whenever the user moves to another page
  useEffect(() => { if (currentUser) refreshRequests(); setMenuOpen(false); }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  const fileRef = useRef(null);

  async function handlePhotoPick(e) {
    const file = e.target.files?.[0];
    e.target.value = '';            // allow picking the same file again
    if (!file) return;
    try {
      updatePhoto(await resizeImage(file));
      toast.success('Profile photo updated 📸');
    } catch (err) {
      toast.error(err.message === 'NOT_IMAGE' ? 'Please choose an image file.'
                : err.message === 'TOO_LARGE' ? 'Image is too large (max 8 MB).'
                : 'Could not use that image.');
    }
  }

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  function handleLogout() {
    setProfileOpen(false);
    logout();
    navigate('/');
  }

  const isSeller   = userRole === 'seller';
  // a seller account only sells, a buyer account only buys
  const contactLabel = !currentUser ? 'Sell / Buy with us' : isSeller ? 'Sell with us' : 'Buy with us';
  const roleColor  = isSeller ? '#f59e0b' : '#3b82f6';
  const roleGrad   = isSeller ? '#f59e0b,#ef4444' : '#3b82f6,#8b5cf6';
  const firstName  = currentUser?.name?.trim().split(' ')[0] || '';
  const initials   = currentUser?.name
    ? currentUser.name.trim().split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : '?';

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000,
      padding: isMobile ? '9px 12px' : '13px 36px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      background: scrolled ? 'rgba(10,10,10,0.96)' : 'transparent',
      borderBottom: scrolled ? '1px solid rgba(245,158,11,0.18)' : '1px solid transparent',
      transition: 'background-color 0.3s ease, border-color 0.3s ease',
    }}>

      {/* Logo */}
      <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: isMobile ? 7 : 10, minWidth: 0 }}>
        <img src="/logo.svg" alt="Balaji Properties &amp; Lands logo" style={{ height: isMobile ? 38 : 46, width: 'auto', display: 'block', flexShrink: 0 }} />
        {isMobile ? (
          <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1, minWidth: 0 }}>
            <span style={{ fontSize: '1.05rem', fontWeight: 800, color: 'white' }}>Balaji</span>
            <span style={{ fontSize: '0.56rem', fontWeight: 700, color: '#f59e0b', letterSpacing: '0.04em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Properties &amp; Lands</span>
          </span>
        ) : (
          <span style={{ fontSize: '1.3rem', fontWeight: 700, color: 'white' }}>
            Balaji <span style={{ color: '#f59e0b' }}>Properties &amp; Lands</span>
          </span>
        )}
      </Link>
      {/* Right side */}
      <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 16 }}>

        {/* Sell / buy approval + seller links (on phones these live in the menu) */}
        {!isMobile && currentUser && isSeller && (
          <>
            <ApprovalAction type="sell" status={sellStatus} addLabel={t.nav.addLand} />
            <Link to="/my-listings"
              style={{ color: '#ccc', textDecoration: 'none', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.88rem' }}
              onMouseEnter={e => e.currentTarget.style.color = '#f59e0b'}
              onMouseLeave={e => e.currentTarget.style.color = '#ccc'}>
              <List size={14} /> {t.nav.myListings}
            </Link>
          </>
        )}
        {!isMobile && currentUser && !isSeller && <ApprovalAction type="buy" status={buyStatus} />}
        {!isMobile && <InstallButton variant="navbar" />}

        {/* Contact us to sell / buy (hidden once the user is approved) */}
        {!isMobile && !alreadyApproved && (
        <Link to="/contact" style={{ color: '#ccc', textDecoration: 'none', fontWeight: 600, fontSize: '0.88rem', whiteSpace: 'nowrap' }}
          onMouseEnter={e => e.currentTarget.style.color = '#f59e0b'}
          onMouseLeave={e => e.currentTarget.style.color = '#ccc'}>
          {contactLabel}
        </Link>
        )}

        {/* ── Language switcher ── */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => { setLangOpen(o => !o); setProfileOpen(false); }}
            style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'rgba(255,255,255,0.08)', border: '1.5px solid rgba(255,255,255,0.22)', borderRadius: 50, padding: isMobile ? '7px 10px' : '7px 14px', color: 'white', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 700, fontSize: '0.82rem', letterSpacing: '0.03em', transition: 'all 0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.5)'; e.currentTarget.style.background = 'rgba(255,255,255,0.13)'; }}
            onMouseLeave={e => { if (!langOpen) { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.22)'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; } }}
          >
            <Globe size={14} style={{ opacity: 0.8 }} />
            <span style={{ textTransform: 'uppercase' }}>{lang}</span>
            {!isMobile && (langOpen ? <ChevronUp size={13} style={{ opacity: 0.7 }} /> : <ChevronDown size={13} style={{ opacity: 0.7 }} />)}
          </button>

          {langOpen && (
            <>
              <div style={{ position: 'fixed', inset: 0, zIndex: 998 }} onClick={() => setLangOpen(false)} />
              <div style={{ position: isMobile ? 'fixed' : 'absolute', top: isMobile ? 58 : 'calc(100% + 10px)', right: isMobile ? 12 : 0, background: '#161616', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 14, overflow: 'hidden', zIndex: 999, boxShadow: '0 20px 50px rgba(0,0,0,0.6)', minWidth: 170, padding: '6px 0' }}>
                {LANG_OPTIONS.map(opt => {
                  const active = opt.code === lang;
                  return (
                    <button key={opt.code}
                      onClick={() => { setLang(opt.code); setLangOpen(false); }}
                      style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '10px 18px', background: active ? 'rgba(245,158,11,0.12)' : 'transparent', border: 'none', borderLeft: `3px solid ${active ? '#f59e0b' : 'transparent'}`, cursor: 'pointer', fontFamily: 'Poppins', fontSize: '0.9rem', fontWeight: active ? 700 : 500, color: active ? '#f59e0b' : '#d1d5db', textAlign: 'left', transition: 'background 0.15s' }}
                      onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'rgba(255,255,255,0.07)'; }}
                      onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}>
                      <span style={{ fontSize: '0.7rem', fontWeight: 800, color: active ? '#f59e0b' : '#6b7280', minWidth: 22, letterSpacing: '0.04em' }}>{opt.code.toUpperCase()}</span>
                      <span>{opt.label}</span>
                      {active && <span style={{ marginLeft: 'auto', color: '#f59e0b' }}>✓</span>}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* ── Register/Login  →  Profile dropdown after login ── */}
        {currentUser ? (
          <div style={{ position: 'relative' }}>

            {/* Profile trigger: avatar + first name */}
            <button
              onClick={() => { setProfileOpen(o => !o); setLangOpen(false); }}
              style={{ display: 'flex', alignItems: 'center', gap: 9, background: 'rgba(255,255,255,0.08)', border: `1.5px solid ${profileOpen ? roleColor : 'rgba(255,255,255,0.22)'}`, borderRadius: 50, padding: isMobile ? 3 : '5px 14px 5px 5px', color: 'white', cursor: 'pointer', fontFamily: 'Poppins', transition: 'all 0.2s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = roleColor; }}
              onMouseLeave={e => { if (!profileOpen) e.currentTarget.style.borderColor = 'rgba(255,255,255,0.22)'; }}
            >
              <Avatar user={currentUser} size={isMobile ? 30 : 32} gradient={roleGrad} />
              {!isMobile && (
                <>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem', maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{firstName}</span>
                  {profileOpen ? <ChevronUp size={14} style={{ opacity: 0.7 }} /> : <ChevronDown size={14} style={{ opacity: 0.7 }} />}
                </>
              )}
            </button>

            {profileOpen && (
              <>
                <div style={{ position: 'fixed', inset: 0, zIndex: 998 }} onClick={() => setProfileOpen(false)} />
                <div style={{ position: isMobile ? 'fixed' : 'absolute', top: isMobile ? 58 : 'calc(100% + 10px)', right: isMobile ? 12 : 0, left: isMobile ? 12 : 'auto', width: isMobile ? 'auto' : 290, maxWidth: isMobile ? 360 : 'none', maxHeight: isMobile ? 'calc(100vh - 74px)' : 'none', overflowY: isMobile ? 'auto' : 'visible', marginLeft: isMobile ? 'auto' : 0, background: '#161616', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 18, overflow: 'hidden', zIndex: 999, boxShadow: '0 20px 50px rgba(0,0,0,0.6)' }}>

                  {/* Header */}
                  <div style={{ padding: '20px 20px 16px', display: 'flex', alignItems: 'center', gap: 14, borderBottom: '1px solid rgba(255,255,255,0.08)', background: `linear-gradient(135deg, ${roleColor}14, transparent)` }}>
                    <input ref={fileRef} type="file" accept="image/*" onChange={handlePhotoPick} style={{ display: 'none' }} />
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <button type="button" onClick={() => fileRef.current?.click()} title={t.nav.changePhoto}
                        style={{ position: 'relative', background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'block' }}>
                        <Avatar user={currentUser} size={56} gradient={roleGrad} border={`2px solid ${roleColor}`} />
                        <span style={{ position: 'absolute', right: -3, bottom: -3, width: 22, height: 22, borderRadius: '50%', background: roleColor, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #161616' }}>
                          <Camera size={11} />
                        </span>
                      </button>
                      <div style={{ display: 'flex', gap: 8, fontSize: '0.68rem', fontWeight: 600 }}>
                        <button type="button" onClick={() => fileRef.current?.click()}
                          style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: roleColor, fontFamily: 'Poppins', fontSize: 'inherit', fontWeight: 'inherit' }}>
                          {t.nav.changePhoto}
                        </button>
                        {currentUser.photo && (
                          <button type="button" onClick={() => { updatePhoto(null); toast.success('Profile photo removed'); }}
                            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: '#9ca3af', fontFamily: 'Poppins', fontSize: 'inherit', fontWeight: 'inherit' }}>
                            {t.nav.removePhoto}
                          </button>
                        )}
                      </div>
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ color: 'white', fontWeight: 700, fontSize: '1rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{currentUser.name}</div>
                      <span style={{ display: 'inline-block', marginTop: 4, background: `${roleColor}22`, color: roleColor, border: `1px solid ${roleColor}55`, borderRadius: 50, padding: '2px 10px', fontSize: '0.72rem', fontWeight: 700 }}>
                        {isSeller ? t.nav.sellerBadge : t.nav.buyerBadge}
                      </span>
                    </div>
                  </div>

                  {/* Details */}
                  <div style={{ padding: '14px 20px', display: 'flex', flexDirection: 'column', gap: 11 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, color: '#d1d5db', fontSize: '0.85rem' }}>
                      <Mail size={15} color={roleColor} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span style={{ wordBreak: 'break-all' }}>{currentUser.email}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, color: '#d1d5db', fontSize: '0.85rem' }}>
                      <Phone size={15} color={roleColor} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{currentUser.phone}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, color: '#d1d5db', fontSize: '0.85rem' }}>
                      <MapPin size={15} color={roleColor} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{currentUser.address}</span>
                    </div>
                  </div>

                  {/* Seller links */}
                  {isSeller && (
                    <div style={{ padding: '0 12px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <Link to="/my-listings" onClick={() => setProfileOpen(false)}
                        style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 10px', borderRadius: 10, color: '#d1d5db', textDecoration: 'none', fontSize: '0.88rem', fontWeight: 500 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <List size={16} color="#f59e0b" /> {t.nav.myListings}
                      </Link>
                      {canSell && (
                      <Link to="/add-listing" onClick={() => setProfileOpen(false)}
                        style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 10px', borderRadius: 10, color: '#d1d5db', textDecoration: 'none', fontSize: '0.88rem', fontWeight: 500 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <Plus size={16} color="#f59e0b" /> {t.nav.addLand}
                      </Link>
                      )}
                    </div>
                  )}

                  {/* Logout */}
                  <div style={{ padding: '8px 12px 12px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                    <button onClick={handleLogout}
                      style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '10px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.35)', borderRadius: 10, color: '#ef4444', cursor: 'pointer', fontFamily: 'Poppins', fontWeight: 600, fontSize: '0.88rem', transition: 'all 0.2s' }}
                      onMouseEnter={e => { e.currentTarget.style.background = '#ef4444'; e.currentTarget.style.color = 'white'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.1)'; e.currentTarget.style.color = '#ef4444'; }}>
                      <LogOut size={15} /> {t.nav.logout}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <Link to="/login" style={{ background: 'linear-gradient(135deg,#f59e0b,#ef4444)', color: 'white', textDecoration: 'none', padding: isMobile ? '8px 14px' : '9px 22px', borderRadius: 50, fontWeight: 600, fontSize: isMobile ? '0.82rem' : '0.9rem', whiteSpace: 'nowrap' }}>
            {isMobile ? 'Login' : t.nav.loginRegister}
          </Link>
        )}

        {/* Phone menu button */}
        {isMobile && (
          <button onClick={() => { setMenuOpen(o => !o); setLangOpen(false); setProfileOpen(false); }} aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            style={{ width: 38, height: 38, borderRadius: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.08)', border: '1.5px solid rgba(255,255,255,0.22)', color: 'white', cursor: 'pointer', flexShrink: 0 }}>
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        )}

      </div>
      {/* Phone menu: everything that does not fit in the top bar */}
      {isMobile && menuOpen && (
        <>
          <div style={{ position: 'fixed', inset: 0, top: 56, zIndex: 997, background: 'rgba(0,0,0,0.5)' }} onClick={() => setMenuOpen(false)} />
          <div style={{ position: 'fixed', top: 56, left: 0, right: 0, zIndex: 998, background: 'rgba(14,14,14,0.99)', borderBottom: '1px solid rgba(245,158,11,0.25)', padding: '14px 14px 18px', display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 'calc(100vh - 56px)', overflowY: 'auto', boxShadow: '0 20px 40px rgba(0,0,0,0.6)' }}>
            {currentUser && isSeller && <div><ApprovalAction type="sell" status={sellStatus} addLabel={t.nav.addLand} /></div>}
            {currentUser && !isSeller && <div><ApprovalAction type="buy" status={buyStatus} /></div>}
            {currentUser && isSeller && (
              <Link to="/my-listings" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.05)', color: '#e5e7eb', textDecoration: 'none', fontWeight: 600, fontSize: '0.92rem' }}>
                <List size={17} color="#f59e0b" /> {t.nav.myListings}
              </Link>
            )}
            <Link to="/listings" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.05)', color: '#e5e7eb', textDecoration: 'none', fontWeight: 600, fontSize: '0.92rem' }}>
              <MapPin size={17} color="#f59e0b" /> {t.nav.browseLand}
            </Link>
            {!alreadyApproved && (
              <Link to="/contact" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.05)', color: '#e5e7eb', textDecoration: 'none', fontWeight: 600, fontSize: '0.92rem' }}>
                <Phone size={17} color="#f59e0b" /> {contactLabel}
              </Link>
            )}
            {!currentUser && (
              <Link to="/login" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '13px 14px', borderRadius: 12, background: 'linear-gradient(135deg,#f59e0b,#ef4444)', color: 'white', textDecoration: 'none', fontWeight: 700, fontSize: '0.95rem' }}>
                <LogIn size={17} /> {t.nav.loginRegister}
              </Link>
            )}
            <div style={{ display: 'flex' }}><InstallButton variant="navbar" /></div>
          </div>
        </>
      )}
    </nav>
  );
}
