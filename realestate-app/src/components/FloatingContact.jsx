import React from 'react';
import { Phone, MessageCircle } from 'lucide-react';
import { COMPANY_NAME, CONTACT_PHONE, telLink, whatsappChat } from '../utils/company';

// Always-visible Call / WhatsApp buttons in the bottom-right corner of every page.
export default function FloatingContact() {
  const base = { width: 'clamp(44px,12vw,54px)', height: 'clamp(44px,12vw,54px)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', boxShadow: '0 8px 24px rgba(0,0,0,0.45)', textDecoration: 'none', transition: 'transform .2s' };
  const grow = e => { e.currentTarget.style.transform = 'scale(1.1)'; };
  const shrink = e => { e.currentTarget.style.transform = 'scale(1)'; };
  return (
    <div style={{ position: 'fixed', right: 14, bottom: 14, zIndex: 900, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <a href={telLink()} title={`Call ${CONTACT_PHONE}`} aria-label={`Call ${CONTACT_PHONE}`}
        onMouseEnter={grow} onMouseLeave={shrink}
        style={{ ...base, background: 'linear-gradient(135deg,#f59e0b,#ef4444)' }}>
        <Phone size={24} />
      </a>
      <a href={whatsappChat(`Hello ${COMPANY_NAME}! I want to enquire about a property.`)} target="_blank" rel="noopener noreferrer"
        title="Chat on WhatsApp" aria-label="Chat on WhatsApp"
        onMouseEnter={grow} onMouseLeave={shrink}
        style={{ ...base, background: 'linear-gradient(135deg,#25d366,#128c7e)' }}>
        <MessageCircle size={26} />
      </a>
    </div>
  );
}
