export const COMPANY_NAME = 'Balaji Properties & Lands';

const TYPE_LABELS = {
  Agricultural: 'Agricultural Land', Residential: 'Residential Plot', Commercial: 'Commercial Land',
  Industrial: 'Industrial Land', Plot: 'Plot', House: 'House / Villa', Apartment: 'Apartment / Flat',
  Shop: 'Shop / Showroom', Office: 'Office Space', Warehouse: 'Warehouse / Godown',
  Building: 'Commercial Building', FarmHouse: 'Farm House', Other: 'Other Property',
};
export const typeLabel = v => TYPE_LABELS[v] || v || 'Property';

// last 10 digits of a phone number (drops +91 / spaces)
export const digits = v => String(v || '').replace(/\D/g, '').slice(-10);

// e.g. "1,200 sq.ft" (older listings have no unit and were entered in square yards)
export const areaText = l => `${Number(l?.area).toLocaleString('en-IN')} ${l?.areaUnit || 'sq.yd'}`;
