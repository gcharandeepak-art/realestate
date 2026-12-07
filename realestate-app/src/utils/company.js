// Single place for the company's contact details, used across the whole app.
//
// The company phone / WhatsApp number is FIXED here. No page, form or setting in the app can
// change it: every button, link, footer line and WhatsApp message reads it from this frozen object.
// Only the owner can change it, by editing this file in the source code and rebuilding the site.
const COMPANY = Object.freeze({
  NAME: 'Balaji Properties & Lands',
  BUILDER: 'Reddy Groups',
  ORGANIZER: 'G. GAJENDHRA REDDY',
  PHONE: '9502762644',      // call number
  WHATSAPP: '9502762644',   // WhatsApp number
  // TODO: replace with the real support email (this is a placeholder on a reserved .example domain)
  EMAIL: 'support@balajiproperties.example',
});

export const COMPANY_NAME   = COMPANY.NAME;
export const BUILDER        = COMPANY.BUILDER;
export const ORGANIZER      = COMPANY.ORGANIZER;
export const CONTACT_PHONE  = COMPANY.PHONE;
export const WHATSAPP_PHONE = COMPANY.WHATSAPP;
export const CONTACT_EMAIL  = COMPANY.EMAIL;

// Always the company number. These helpers deliberately do not accept another number.
export const telLink = () => `tel:+91${COMPANY.PHONE}`;

export function whatsappChat(message = '') {
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/91${COMPANY.WHATSAPP}${text}`;
}
