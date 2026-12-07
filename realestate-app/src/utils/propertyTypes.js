// Property categories and area units shared by the listing form, filters and cards.
// `value` is what is stored on a listing (older land listings keep working),
// `label` is what users see.
export const PROPERTY_TYPES = [
  // land
  { value: 'Agricultural', label: 'Agricultural Land', unit: 'sq.yd' },
  { value: 'Residential',  label: 'Residential Plot',  unit: 'sq.yd' },
  { value: 'Commercial',   label: 'Commercial Land',   unit: 'sq.yd' },
  { value: 'Industrial',   label: 'Industrial Land',   unit: 'sq.yd' },
  { value: 'Plot',         label: 'Plot',              unit: 'sq.yd' },
  // buildings
  { value: 'House',        label: 'House / Villa',     unit: 'sq.ft' },
  { value: 'Apartment',    label: 'Apartment / Flat',  unit: 'sq.ft' },
  { value: 'Shop',         label: 'Shop / Showroom',   unit: 'sq.ft' },
  { value: 'Office',       label: 'Office Space',      unit: 'sq.ft' },
  { value: 'Warehouse',    label: 'Warehouse / Godown', unit: 'sq.ft' },
  { value: 'Building',     label: 'Commercial Building', unit: 'sq.ft' },
  { value: 'FarmHouse',    label: 'Farm House',        unit: 'acres' },
  { value: 'Other',        label: 'Other Property',    unit: 'sq.ft' },
];

export const AREA_UNITS = ['sq.yd', 'sq.ft', 'sq.m', 'acres'];

export function typeLabel(value) {
  return PROPERTY_TYPES.find(t => t.value === value)?.label || value || 'Property';
}

export function defaultUnitFor(value) {
  return PROPERTY_TYPES.find(t => t.value === value)?.unit || 'sq.yd';
}

// Older listings have no areaUnit; they were all entered in square yards.
export function unitOf(listing) {
  return listing?.areaUnit || 'sq.yd';
}

export function areaText(listing) {
  return `${Number(listing?.area).toLocaleString('en-IN')} ${unitOf(listing)}`;
}

const SQFT_PER = { 'sq.ft': 1, 'sq.yd': 9, 'sq.m': 10.7639, acres: 43560 };

// Area in square feet, so listings with different units can be compared.
export function areaInSqft(listing) {
  return Number(listing?.area) * (SQFT_PER[unitOf(listing)] || 1);
}
