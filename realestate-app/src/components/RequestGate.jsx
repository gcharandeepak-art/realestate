import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, Clock, XCircle, Phone, MessageCircle } from 'lucide-react';
import { CONTACT_PHONE, telLink, whatsappChat, COMPANY_NAME } from '../utils/company';

const COPY = {
  none: {
    icon: <Lock size={46} color="#f59e0b" />,
    title: 'Send a sell request first',
    text: 'To add a property, you need our approval. Send us a sell request with your property details. Once our team approves it, you can add your property here.',
    cta: 'Send sell request',
  },
  pending: {
    icon: <Clock size={46} color="#f59e0b" />,
    title: 'Your request is pending',
    text: 'We received your sell request. As soon as our team approves it, you can add your property here. Call or WhatsApp us to speed it up.',
    cta: 'View my request',
  },
  rejected: {
    icon: <XCircle size={46} color="#ef4444" />,
    title: 'Your request was not approved',
    text: 'Please call us to know why, or send a new request with more details.',
    cta: 'Send a new request',
  },
};

// Shown instead of the Add Property form until the user's sell request is approved.
export default function RequestGate({ status = 'none', onRefresh }) {
  const c = COPY[status] || COPY.none;
  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 20px 40px' }}>
      <div style={{ maxWidth: 480, textAlign: 'center', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 24, padding: '36px 30px' }}>
        <div style={{ marginBottom: 14 }}>{c.icon}</div>
        <h2 style={{ color: 'white', fontWeight: 800, marginBottom: 10 }}>{c.title}</h2>
        <p style={{ color: '#9ca3af', lineHeight: 1.7, marginBottom: 22 }}>{c.text}</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/contact?type=sell" style={{ background: 'linear-gradient(135deg,#f59e0b,#ef4444)', color: 'white', textDecoration: 'none', padding: '12px 24px', borderRadius: 50, fontWeight: 700 }}>{c.cta}</Link>
          <a href={telLink()} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#f59e0b', border: '1px solid #f59e0b', textDecoration: 'none', padding: '11px 18px', borderRadius: 50, fontWeight: 700 }}><Phone size={15} /> {CONTACT_PHONE}</a>
          <a href={whatsappChat(`Hello ${COMPANY_NAME}! Please approve my sell request.`)} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#25d366', border: '1px solid #25d366', textDecoration: 'none', padding: '11px 18px', borderRadius: 50, fontWeight: 700 }}><MessageCircle size={15} /> WhatsApp</a>
        </div>
        {status === 'pending' && onRefresh && (
          <button onClick={onRefresh} style={{ marginTop: 16, background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontFamily: 'Poppins', fontSize: '0.85rem', textDecoration: 'underline' }}>Check if approved</button>
        )}
      </div>
    </div>
  );
}
