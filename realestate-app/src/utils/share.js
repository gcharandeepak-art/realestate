import { typeLabel, areaText } from './propertyTypes';
import { CONTACT_PHONE } from './company';

export const APP_NAME = 'Balaji Properties & Lands';

// Link that opens the Listings page with this property's details already open.
export function shareUrl(property) {
  return `${window.location.origin}/listings?property=${encodeURIComponent(property.id)}`;
}

export function shareMessage(property) {
  const price = Number(property.price).toLocaleString('en-IN');
  return [
    `🏡 ${property.title}`,
    `📍 ${property.location}`,
    `🏷️ ${typeLabel(property.landType)} · ${areaText(property)}`,
    `💰 ₹${price}`,
    '',
    `See photos & map, and call us on ${CONTACT_PHONE} - ${APP_NAME}:`,
  ].join('\n');
}

export function whatsappLink(property) {
  return `https://wa.me/?text=${encodeURIComponent(`${shareMessage(property)}\n${shareUrl(property)}`)}`;
}

export function facebookLink(property) {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl(property))}&quote=${encodeURIComponent(shareMessage(property))}`;
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
}

export function copyShareText(property) {
  return copyText(`${shareMessage(property)}\n${shareUrl(property)}`);
}

async function firstPhotoAsFile(property) {
  const src = property.images?.[0] || property.imageUrl;
  if (!src) return null;
  try {
    const blob = await (await fetch(src)).blob();
    return new File([blob], 'property.jpg', { type: blob.type || 'image/jpeg' });
  } catch { return null; }
}

export const canNativeShare = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function';

// Phone share sheet (WhatsApp, Instagram, Facebook, ...) with the property photo attached when supported.
export async function nativeShare(property) {
  const data = { title: `${property.title} | ${APP_NAME}`, text: shareMessage(property), url: shareUrl(property) };
  const file = await firstPhotoAsFile(property);
  if (file && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ ...data, files: [file] }); return; }
    catch (e) { if (e?.name === 'AbortError') return; }
  }
  try { await navigator.share(data); } catch (e) { if (e?.name !== 'AbortError') throw e; }
}
