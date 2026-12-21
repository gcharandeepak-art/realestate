import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Heart, MapPin, Phone, MessageCircle, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';

import { BUILDER, ORGANIZER, CONTACT_PHONE, WHATSAPP_PHONE, CONTACT_EMAIL } from '../utils/company';

export default function Footer() {
  const { userRole } = useAuth();
  const { t } = useLang();
  const tl = t.landing;


  const links = [
    { to: '/listings', label: tl.footFind },
    userRole !== 'buyer'  && { to: '/contact?type=sell', label: 'Sell your property with us' },
    userRole !== 'seller' && { to: '/contact?type=buy',  label: 'Buy a property with us' },
    { to: '/contact',           label: 'Contact us' },
    userRole === 'seller'
      ? { to: '/my-listings', label: t.nav.myListings }
      : !userRole && { to: '/login', label: t.nav.loginRegister },
  ].filter(Boolean);

  return (
    <footer className="dl-footer">
      <div className="dl-foot-inner">
        <div className="dl-foot-grid">
          {/* Brand + description */}
          <div>
            <div className="dl-foot-brand">Balaji <span>Properties &amp; Lands</span></div>
            <p className="dl-foot-desc">{tl.footDesc}</p>
          </div>

          {/* Platform */}
          <div>
            <h4 className="dl-foot-h">{tl.footPlatform}</h4>
            <ul className="dl-foot-list">
              {links.map(l => (
                <li key={l.to + l.label}><Link to={l.to} className="dl-foot-link">{l.label}</Link></li>
              ))}
            </ul>
          </div>

          {/* Reach us */}
          <div>
            <h4 className="dl-foot-h">{tl.footReach}</h4>
            <div className="dl-foot-contact">
              <div className="dl-foot-org"><User size={15} /> <span>Organized by <strong>{ORGANIZER}</strong></span></div>
              <a href={`tel:+91${CONTACT_PHONE}`} className="dl-foot-link"><Phone size={15} /> Contact: {CONTACT_PHONE}</a>
              <a href={`https://wa.me/91${WHATSAPP_PHONE}`} target="_blank" rel="noopener noreferrer" className="dl-foot-link"><MessageCircle size={15} /> WhatsApp: {WHATSAPP_PHONE}</a>
              <a href={`mailto:${CONTACT_EMAIL}`} className="dl-foot-link dl-foot-mail">
                <Mail size={15} /> {CONTACT_EMAIL}
              </a>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="dl-foot-bottom">
          <span>© {new Date().getFullYear()} Balaji Properties &amp; Lands · {tl.footVersion}</span>
          <span className="dl-foot-built">
            {tl.footBuilt} <strong>{BUILDER}</strong>
            <span className="dl-foot-made">
              Made with <Heart size={12} fill="#ef4444" color="#ef4444" /> in <MapPin size={12} color="#f59e0b" /> India
            </span>
          </span>
        </div>
      </div>

      <style>{`
        .dl-footer {
          background: linear-gradient(180deg, rgba(245,158,11,0.03), rgba(239,68,68,0.04));
          border-top: 1px solid rgba(245,158,11,0.22);
          font-family: 'Poppins', sans-serif;
        }
        .dl-foot-inner { max-width: 1100px; margin: 0 auto; padding: 44px 40px 22px; }
        .dl-foot-grid { display: grid; grid-template-columns: minmax(240px, 1.4fr) 1fr 1fr; gap: 48px; }

        .dl-foot-brand { font-size: 1.6rem; font-weight: 800; color: #fff; letter-spacing: -0.01em; margin-bottom: 12px; }
        .dl-foot-brand span { background: linear-gradient(135deg,#f59e0b,#ef4444); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; }
        .dl-foot-desc { color: #9ca3af; font-size: .86rem; line-height: 1.75; max-width: 340px; margin: 0; }

        .dl-foot-h { margin: 6px 0 16px; font-size: .72rem; font-weight: 700; letter-spacing: .1em; color: #6b7280; }
        .dl-foot-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
        .dl-foot-link { color: #cbd5e1; font-size: .88rem; text-decoration: none; display: inline-flex; align-items: center; gap: 8px; transition: color .2s, transform .2s; }
        .dl-foot-link:hover { color: #f59e0b; transform: translateX(3px); }
        .dl-foot-mail svg, .dl-foot-contact svg { color: #f59e0b; flex-shrink: 0; }
        .dl-foot-contact { display: flex; flex-direction: column; gap: 12px; }
        .dl-foot-org { display: flex; align-items: center; gap: 8px; color: #cbd5e1; font-size: .88rem; }
        .dl-foot-org strong { color: #fff; font-weight: 700; }

        .dl-foot-bottom {
          display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;
          margin-top: 36px; padding-top: 18px; border-top: 1px solid rgba(255,255,255,0.08);
          color: #6b7280; font-size: .78rem;
        }
        .dl-foot-built { color: #9ca3af; display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
        .dl-foot-made { display: inline-flex; align-items: center; gap: 5px; color: #6b7280; font-size: .76rem; padding-left: 14px; border-left: 1px solid rgba(255,255,255,0.12); }
        .dl-foot-built strong {
          font-weight: 800;
          background: linear-gradient(90deg,#f59e0b,#ef4444,#f59e0b); background-size: 200% 100%;
          -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;
          animation: dlShimmer 4s linear infinite;
        }
        @keyframes dlShimmer { to { background-position: 200% 0; } }

        @media (max-width: 760px) {
          .dl-foot-inner { padding: 36px 22px 20px; }
          .dl-foot-grid { grid-template-columns: 1fr; gap: 30px; }
        }
        @media (prefers-reduced-motion: reduce) { .dl-foot-built strong { animation: none; } }
      `}</style>
    </footer>
  );
}
