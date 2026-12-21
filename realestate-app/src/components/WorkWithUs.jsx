import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, MessageCircle, Tag, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMyRequests } from '../utils/useRequests';
import { CONTACT_PHONE, COMPANY_NAME, telLink, whatsappChat } from '../utils/company';

const CARDS = [
  {
    key: 'sell', icon: <Tag size={26} />, color: '#f59e0b', grad: 'linear-gradient(135deg,#f59e0b,#ef4444)',
    title: 'Want to SELL a property?',
    text: 'Land, house, apartment, shop, office or building. Contact us and we handle everything: site visit, best price, genuine buyers and paperwork.',
    cta: 'Sell with us', to: '/contact?type=sell',
    wa: `Hello ${COMPANY_NAME}! I want to SELL a property. Please contact me.`,
  },
  {
    key: 'buy', icon: <Search size={26} />, color: '#3b82f6', grad: 'linear-gradient(135deg,#3b82f6,#8b5cf6)',
    title: 'Want to BUY a property?',
    text: 'Tell us your budget and location. We show you verified properties, arrange site visits and close the deal for you safely.',
    cta: 'Buy with us', to: '/contact?type=buy',
    wa: `Hello ${COMPANY_NAME}! I want to BUY a property. Please contact me.`,
  },
];

// Two big cards telling visitors to contact the company to sell or buy.
export default function WorkWithUs() {
  const { currentUser, userRole } = useAuth();
  const { sellStatus, buyStatus } = useMyRequests();

  // Once the admin has approved this user (as seller or as buyer) this section is not needed any more
  if (currentUser && (userRole === 'seller' ? sellStatus : buyStatus) === 'approved') return null;
  // a seller account only sees the SELL card, a buyer account only the BUY card
  const only = currentUser ? (userRole === 'seller' ? 'sell' : userRole === 'buyer' ? 'buy' : null) : null;
  const cards = only ? CARDS.filter(c => c.key === only) : CARDS;
  return (
    <section style={{ padding: 'clamp(40px,8vw,70px) var(--pad-x) 20px', background: '#0a0a0a' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <h2 style={{ textAlign: 'center', fontSize: 'clamp(1.6rem,6vw,2.2rem)', fontWeight: 800, color: 'white', marginBottom: 10 }}>
          We sell. We buy.{' '}
          <span style={{ background: 'linear-gradient(135deg,#f59e0b,#ef4444)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>You just contact us.</span>
        </h2>
        <p style={{ textAlign: 'center', color: '#9ca3af', marginBottom: 40, fontSize: '1.02rem' }}>
          No need to search for buyers or sellers yourself. {COMPANY_NAME} takes care of the full deal.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(300px,100%),1fr))', gap: 24 }}>
          {cards.map(c => (
            <div key={c.key} style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${c.color}55`, borderRadius: 22, padding: 28 }}>
              <div style={{ width: 54, height: 54, borderRadius: 16, background: c.grad, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>{c.icon}</div>
              <h3 style={{ color: 'white', fontWeight: 800, fontSize: '1.3rem', marginBottom: 10 }}>{c.title}</h3>
              <p style={{ color: '#9ca3af', lineHeight: 1.7, fontSize: '0.95rem', marginBottom: 22 }}>{c.text}</p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Link to={c.to} style={{ background: c.grad, color: 'white', textDecoration: 'none', padding: '11px 22px', borderRadius: 50, fontWeight: 700, fontSize: '0.9rem' }}>{c.cta}</Link>
                <a href={telLink()} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: c.color, border: `1px solid ${c.color}`, textDecoration: 'none', padding: '10px 18px', borderRadius: 50, fontWeight: 700, fontSize: '0.88rem' }}>
                  <Phone size={15} /> {CONTACT_PHONE}
                </a>
                <a href={whatsappChat(c.wa)} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#25d366', border: '1px solid #25d366', textDecoration: 'none', padding: '10px 18px', borderRadius: 50, fontWeight: 700, fontSize: '0.88rem' }}>
                  <MessageCircle size={15} /> WhatsApp
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
