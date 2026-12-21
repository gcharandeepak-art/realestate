// Smooth ("buttery") page scrolling with Lenis. Trial: delete this file and its import in main.jsx to remove it.
//  - mouse wheel / trackpad scroll glides smoothly on desktop
//  - phones keep their own native touch scrolling (already smooth, and cheaper)
//  - pop-ups and menus that scroll on their own (property details, mobile menu) still scroll normally
//  - people who turned on "reduce motion" in their system settings get normal scrolling
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

let lenis = null;

if (typeof window !== 'undefined') {
  lenis = new Lenis({
    autoRaf: true,
    lerp: 0.09,                 // lower = smoother / longer glide
    smoothWheel: true,
    syncTouch: false,           // native scrolling on touch screens
    allowNestedScroll: true,    // scrollable pop-ups keep their own native scroll
    stopInertiaOnNavigate: true,
    respectReducedMotion: true,
  });
}

export default lenis;
