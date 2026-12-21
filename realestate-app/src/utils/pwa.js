// PWA install prompt helper.
// The browser fires 'beforeinstallprompt' once it decides the site can be installed.
// We capture it so we can show our own Install button at the right moment.

let deferredPrompt = null;
const listeners = new Set();

function emit() { listeners.forEach(fn => fn(!!deferredPrompt)); }

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();          // stop the automatic mini-bar
    deferredPrompt = e;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    emit();
  });
}

/** Returns true when the app can be installed (i.e. prompt is available). */
export const canInstall = () => !!deferredPrompt;

/** Calls cb(true/false) whenever the install-ability changes. Returns unsubscribe fn. */
export function onInstallable(cb) {
  listeners.add(cb);
  cb(!!deferredPrompt);          // immediate first call
  return () => listeners.delete(cb);
}

/** Show the browser install dialog. Returns 'accepted' | 'dismissed' | null. */
export async function promptInstall() {
  if (!deferredPrompt) return null;
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  deferredPrompt = null;
  emit();
  return outcome;
}

// ---- devices where the browser never offers its own install button ------------------------
const ua = () => (typeof navigator === 'undefined' ? '' : navigator.userAgent || '');

/** Already opened as the installed app (from the home screen icon)? */
export const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true);

/** iPhone / iPad. iPads on iPadOS 13+ say "Macintosh" but have a touch screen. */
export const isIOS = () =>
  /iphone|ipad|ipod/i.test(ua()) || (/macintosh/i.test(ua()) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1);

export const isAndroid = () => /android/i.test(ua());

/** Browser built into WhatsApp / Instagram / Facebook / etc. These cannot install apps. */
export const isInAppBrowser = () => /FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Line\/|Snapchat|Twitter|LinkedInApp|; wv\)/i.test(ua());

/** Safari on iPhone can "Add to Home Screen" (other iPhone browsers like Chrome also can on iOS 16.4+). */
export const canAddToHomeScreenIOS = () => isIOS() && !isInAppBrowser() && !isStandalone();

/** Android: link that opens this same page in Chrome (works from most in-app browsers). */
export function openInChromeUrl() {
  const { host, pathname, search, hash } = window.location;
  return `intent://${host}${pathname}${search}${hash}#Intent;scheme=https;package=com.android.chrome;end`;
}
