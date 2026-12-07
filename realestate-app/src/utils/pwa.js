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
