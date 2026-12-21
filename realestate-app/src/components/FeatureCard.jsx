import React, { useEffect, useRef, useState } from 'react';

/* ───────────────────────── illustrations (all drawn in SVG) ───────────────────────── */

const SPARK = 'M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z';

// 1) Verified Listings: a land document being scanned, stamped with a check seal
function ArtVerified() {
  return (
    <svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="fvG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f59e0b" /><stop offset="1" stopColor="#ef4444" /></linearGradient>
        <linearGradient id="fvScan" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f59e0b" stopOpacity="0" /><stop offset=".5" stopColor="#f59e0b" stopOpacity=".6" /><stop offset="1" stopColor="#f59e0b" stopOpacity="0" />
        </linearGradient>
        <clipPath id="fvClip"><rect x="88" y="20" width="104" height="112" rx="10" /></clipPath>
      </defs>

      {/* document */}
      <rect x="88" y="20" width="104" height="112" rx="10" fill="#1b1409" stroke="rgba(245,158,11,.55)" />
      <rect x="100" y="34" width="52" height="7" rx="3" fill="#f59e0b" opacity=".85" />
      {[52, 64, 76, 88, 100].map((y, i) => (
        <rect key={y} x="100" y={y} width={[78, 66, 74, 52, 60][i]} height="5" rx="2.5" fill="rgba(255,255,255,.17)" />
      ))}
      {/* plot sketch */}
      <path d="M104 118 l14 -9 l18 5 l-6 11 z" fill="rgba(34,197,94,.25)" stroke="#22c55e" strokeWidth="1.2" />
      <g clipPath="url(#fvClip)"><rect className="fa-scan" x="88" y="14" width="104" height="30" fill="url(#fvScan)" /></g>

      {/* verified seal */}
      <g className="fa-seal">
        <circle className="fa-spin" cx="188" cy="106" r="30" fill="none" stroke="#f59e0b" strokeWidth="2" strokeDasharray="4 4" opacity=".8" />
        <circle cx="188" cy="106" r="24" fill="url(#fvG)" />
        <path className="fa-check" pathLength="1" d="M177 106 l8 8 l16 -18" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* sparkles */}
      {[[56, 40, 0], [244, 44, .8], [60, 112, 1.4], [252, 132, .4]].map(([x, y, d], i) => (
        <path key={i} className="fa-spark" d={SPARK} transform={`translate(${x} ${y})`} fill="#f59e0b" style={{ animationDelay: `${d}s` }} />
      ))}
    </svg>
  );
}

// 2) Location Insights: map, route and a dropped pin with nearby places
function ArtLocation() {
  return (
    <svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="flG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f59e0b" /><stop offset="1" stopColor="#ef4444" /></linearGradient>
      </defs>
      {/* city blocks */}
      {[[14, 14, 50, 30], [76, 10, 44, 38], [196, 12, 54, 30], [262, 20, 30, 40], [14, 104, 44, 34], [210, 108, 56, 30], [130, 118, 50, 24], [12, 58, 36, 30]].map(([x, y, w, h], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} rx="5" fill="#1a1308" stroke="rgba(245,158,11,.12)" />
      ))}
      {/* roads */}
      <path d="M-10 96 L120 82 L190 96 L310 60" fill="none" stroke="#2b1f0e" strokeWidth="12" strokeLinecap="round" />
      <path d="M72 -10 L84 70 L70 160" fill="none" stroke="#2b1f0e" strokeWidth="9" strokeLinecap="round" />
      <path d="M196 -10 L180 90 L206 160" fill="none" stroke="#2b1f0e" strokeWidth="9" strokeLinecap="round" />
      <path d="M-10 96 L120 82 L190 96 L310 60" fill="none" stroke="rgba(245,158,11,.25)" strokeWidth="1.4" strokeDasharray="5 6" />

      {/* route to the plot */}
      <path className="fa-route" d="M26 132 Q84 118 110 98 T164 64" fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" strokeDasharray="7 7" />

      {/* nearby places */}
      {[[76, 44, 0], [236, 96, .7], [112, 124, 1.3]].map(([x, y, d], i) => (
        <g key={i}>
          <circle className="fa-poi-ring" cx={x} cy={y} r="9" fill="none" stroke="#22c55e" strokeWidth="1.5" style={{ animationDelay: `${d}s`, transformOrigin: `${x}px ${y}px` }} />
          <circle cx={x} cy={y} r="4.5" fill="#22c55e" />
        </g>
      ))}

      {/* ripples + pin */}
      <ellipse className="fa-ripple" cx="164" cy="68" rx="12" ry="4.5" fill="none" stroke="#f59e0b" strokeWidth="2" />
      <ellipse className="fa-ripple" cx="164" cy="68" rx="12" ry="4.5" fill="none" stroke="#ef4444" strokeWidth="2" style={{ animationDelay: '1s' }} />
      <g className="fa-bob">
        <g transform="translate(164 68) scale(1.5) translate(-12 -32)">
          <path d="M12 0C5.4 0 0 5.2 0 11.6 0 20 12 32 12 32s12-12 12-20.4C24 5.2 18.6 0 12 0z" fill="url(#flG)" />
          <circle cx="12" cy="11.5" r="4.6" fill="#0a0a0a" />
        </g>
      </g>
    </svg>
  );
}

// 3) Best Price: swinging price tag, falling-price bars and coins
function ArtPrice() {
  return (
    <svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="fpG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f59e0b" /><stop offset="1" stopColor="#ef4444" /></linearGradient>
        <linearGradient id="fpCoin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fcd34d" /><stop offset="1" stopColor="#d97706" /></linearGradient>
      </defs>

      {/* falling-price bars */}
      {[[26, 62], [44, 50], [62, 38], [80, 26]].map(([x, h], i) => (
        <rect key={i} className="fa-bar" x={x} y={128 - h} width="11" height={h} rx="3" fill="rgba(34,197,94,.75)" style={{ animationDelay: `${i * 0.18}s` }} />
      ))}
      <path d="M24 70 L46 84 L64 92 L88 106" fill="none" stroke="#22c55e" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="3 5" />
      <path d="M82 99 L90 107 L79 109 Z" fill="#22c55e" />

      {/* hanging price tag */}
      <g className="fa-sway">
        <line x1="150" y1="0" x2="150" y2="32" stroke="rgba(255,255,255,.35)" strokeWidth="2" />
        <path d="M118 32 h64 a10 10 0 0 1 10 10 v70 a10 10 0 0 1 -10 10 h-64 a10 10 0 0 1 -10 -10 v-70 a10 10 0 0 1 10 -10z" fill="url(#fpG)" />
        <circle cx="150" cy="46" r="5" fill="#0a0a0a" />
        <text x="150" y="104" textAnchor="middle" fontSize="48" fontWeight="800" fill="#fff" fontFamily="Poppins, sans-serif">₹</text>
        <rect x="128" y="118" width="44" height="5" rx="2.5" fill="rgba(255,255,255,.55)" />
      </g>

      {/* coins */}
      {[0, 1, 2].map(i => (
        <g key={i}>
          <ellipse cx="244" cy={128 - i * 10} rx="26" ry="8" fill="#92400e" />
          <ellipse cx="244" cy={124 - i * 10} rx="26" ry="8" fill="url(#fpCoin)" stroke="#92400e" />
        </g>
      ))}
      <g className="fa-float">
        <circle cx="252" cy="54" r="13" fill="url(#fpCoin)" stroke="#92400e" strokeWidth="1.5" />
        <text x="252" y="60" textAnchor="middle" fontSize="16" fontWeight="800" fill="#7c2d12" fontFamily="Poppins, sans-serif">₹</text>
      </g>
      <g className="fa-float" style={{ animationDelay: '1.1s' }}>
        <circle cx="216" cy="34" r="8" fill="url(#fpCoin)" stroke="#92400e" strokeWidth="1.2" />
      </g>
    </svg>
  );
}

// 4) Direct Contact: buyer and seller chatting
function ArtContact() {
  return (
    <svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="fcA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f59e0b" /><stop offset="1" stopColor="#ef4444" /></linearGradient>
        <linearGradient id="fcB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3b82f6" /><stop offset="1" stopColor="#8b5cf6" /></linearGradient>
      </defs>

      {/* buyer */}
      <circle cx="44" cy="52" r="22" fill="url(#fcB)" />
      <circle cx="44" cy="46" r="8.5" fill="#fbbf9b" />
      <path d="M28 70 q16 -16 32 0 a22 22 0 0 1 -32 0z" fill="#fbbf9b" opacity="0" />
      <path d="M31 66 q13 -13 26 0" fill="#fff" opacity=".9" />

      {/* buyer bubble with typing dots */}
      <g className="fa-b1">
        <rect x="74" y="28" width="86" height="38" rx="14" fill="#1f1a10" stroke="rgba(245,158,11,.5)" />
        <path d="M80 56 l-10 10 l16 -4z" fill="#1f1a10" stroke="rgba(245,158,11,.5)" />
        {[0, 1, 2].map(i => (
          <circle key={i} className="fa-dot" cx={100 + i * 16} cy="47" r="4" fill="#f59e0b" style={{ animationDelay: `${i * 0.18}s` }} />
        ))}
      </g>

      {/* seller bubble */}
      <g className="fa-b2">
        <rect x="112" y="84" width="104" height="44" rx="14" fill="url(#fcA)" />
        <path d="M206 120 l14 12 l-22 -4z" fill="#ef4444" />
        <rect x="126" y="98" width="70" height="6" rx="3" fill="rgba(255,255,255,.85)" />
        <rect x="126" y="110" width="46" height="6" rx="3" fill="rgba(255,255,255,.6)" />
      </g>

      {/* seller */}
      <circle cx="248" cy="104" r="22" fill="url(#fcA)" />
      <circle cx="248" cy="98" r="8.5" fill="#fbbf9b" />
      <path d="M235 118 q13 -13 26 0" fill="#fff" opacity=".9" />

      {/* envelope */}
      <g className="fa-float" style={{ animationDelay: '.5s' }}>
        <rect x="236" y="22" width="30" height="21" rx="4" fill="none" stroke="#f59e0b" strokeWidth="2" />
        <path d="M237 24 l14 11 l14 -11" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinejoin="round" />
      </g>

      {/* whatsapp-style call badge */}
      <g>
        <circle className="fa-poi-ring" cx="40" cy="118" r="14" fill="none" stroke="#25d366" strokeWidth="2" style={{ transformOrigin: '40px 118px' }} />
        <circle cx="40" cy="118" r="11" fill="#25d366" />
        <path d="M35 113 q-1 6 6 11 q3 1 4 -2 l-3 -2 l-2 1 q-3 -2 -4 -5 l1 -2 l-2 -3z" fill="#fff" />
      </g>
    </svg>
  );
}

const ARTS = [ArtVerified, ArtLocation, ArtPrice, ArtContact];

/* ───────────────────────── card ───────────────────────── */

export default function FeatureCard({ index, title, desc, icon }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setShown(true); return; }
    // keep watching: reveal once, and pause the looping illustration while it is off-screen
    const io = new IntersectionObserver(([e]) => {
      setOnScreen(e.isIntersecting);
      if (e.isIntersecting && e.intersectionRatio >= 0.2) setShown(true);
    }, { threshold: [0, 0.2] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const Art = ARTS[index % ARTS.length];

  return (
    <div ref={ref} className={`feat-card ${shown ? 'in' : ''} ${onScreen ? '' : 'off'}`} style={{ '--d': `${index * 0.12}s` }}>
      <div className="feat-art"><Art /></div>
      <div className="feat-body">
        <div className="feat-icon">{icon}</div>
        <h3>{title}</h3>
        <p>{desc}</p>
      </div>

      <style>{`
        .feat-card {
          position: relative; overflow: hidden; border-radius: 20px;
          background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08);
          transition: transform .3s ease, border-color .3s ease, box-shadow .3s ease;
        }
        .feat-card:not(.in) { opacity: 0; }
        .feat-card.in { animation: featIn .75s cubic-bezier(.2,.8,.2,1) var(--d) backwards; }
        .feat-card:hover { transform: translateY(-6px); border-color: rgba(245,158,11,.45); box-shadow: 0 22px 44px rgba(245,158,11,.16); }

        .feat-art {
          height: 160px; position: relative; overflow: hidden;
          background:
            radial-gradient(ellipse at 50% 120%, rgba(245,158,11,.28), transparent 65%),
            linear-gradient(180deg, #14100a, #0e0b07);
          border-bottom: 1px solid rgba(245,158,11,.16);
        }
        .feat-art svg { width: 100%; height: 100%; display: block; transition: transform .5s ease; }
        .feat-card:hover .feat-art svg { transform: scale(1.06); }

        .feat-body { padding: 0 24px 26px; }
        .feat-icon {
          width: 50px; height: 50px; border-radius: 15px; margin-top: -26px; position: relative;
          display: flex; align-items: center; justify-content: center; color: #fff;
          background: linear-gradient(135deg,#f59e0b,#ef4444); border: 3px solid #111;
          box-shadow: 0 8px 20px rgba(245,158,11,.35);
        }
        .feat-icon svg { width: 22px; height: 22px; }
        .feat-body h3 { color: #fff; font-weight: 700; font-size: 1.1rem; margin: 16px 0 8px; }
        .feat-body p  { color: #9ca3af; line-height: 1.65; font-size: .92rem; margin: 0; }

        /* illustration motion */
        .fa-scan   { animation: faScan 3.2s ease-in-out infinite; }
        .fa-seal   { transform-origin: 188px 106px; animation: faPulse 3.2s ease-in-out infinite; }
        .fa-spin   { transform-origin: 188px 106px; animation: faSpin 14s linear infinite; }
        .fa-check  { stroke-dasharray: 1; animation: faDraw 3.2s ease-in-out infinite; }
        .fa-spark  { animation: faTwinkle 2.6s ease-in-out infinite; }

        .fa-route  { animation: faDash 1.2s linear infinite; }
        .fa-ripple { transform-origin: 164px 68px; animation: faRipple 2.4s ease-out infinite; }
        .fa-poi-ring { animation: faRing 2.4s ease-out infinite; }
        .fa-bob    { animation: faBob 2.2s ease-in-out infinite; }

        .fa-sway   { transform-origin: 150px 0; animation: faSway 3.6s ease-in-out infinite; }
        .fa-bar    { transform-box: fill-box; transform-origin: 50% 100%; animation: faGrow 3.6s ease-in-out infinite; }
        .fa-float  { animation: faFloat 3s ease-in-out infinite; }

        .fa-b1  { transform-box: fill-box; transform-origin: 0 100%; animation: faBubble 5.6s ease-in-out infinite; }
        .fa-b2  { transform-box: fill-box; transform-origin: 100% 100%; animation: faBubble 5.6s ease-in-out 1.4s infinite; }
        .fa-dot { animation: faDot 1s ease-in-out infinite; }

        @keyframes featIn   { from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: none; } }
        @keyframes faScan   { 0% { transform: translateY(0); opacity: 0; } 15% { opacity: 1; } 85% { opacity: 1; } 100% { transform: translateY(104px); opacity: 0; } }
        @keyframes faPulse  { 0%,100% { transform: scale(1); } 50% { transform: scale(1.08); } }
        @keyframes faSpin   { to { transform: rotate(360deg); } }
        @keyframes faDraw   { 0%,10% { stroke-dashoffset: 1; } 40%,88% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: 1; } }
        @keyframes faTwinkle{ 0%,100% { opacity: .15; transform: scale(.6); } 50% { opacity: 1; } }
        @keyframes faDash   { to { stroke-dashoffset: -14; } }
        @keyframes faRipple { 0% { opacity: .9; transform: scale(.3); } 100% { opacity: 0; transform: scale(3.2); } }
        @keyframes faRing   { 0% { opacity: .9; transform: scale(.6); } 100% { opacity: 0; transform: scale(2); } }
        @keyframes faBob    { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        @keyframes faSway   { 0%,100% { transform: rotate(-7deg); } 50% { transform: rotate(7deg); } }
        @keyframes faGrow   { 0%,100% { transform: scaleY(.55); } 50% { transform: scaleY(1); } }
        @keyframes faFloat  { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
        @keyframes faBubble { 0% { opacity: 0; transform: scale(.5); } 10%,82% { opacity: 1; transform: scale(1); } 94%,100% { opacity: 0; transform: scale(.8); } }
        @keyframes faDot    { 0%,100% { transform: translateY(0); opacity: .5; } 50% { transform: translateY(-4px); opacity: 1; } }

        .feat-card.off .feat-art * { animation-play-state: paused !important; }

        @media (prefers-reduced-motion: reduce) {
          .feat-card, .feat-card * { animation: none !important; transition: none !important; }
          .feat-card:not(.in) { opacity: 1; }
          .fa-check { stroke-dashoffset: 0; } .fa-b1, .fa-b2 { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
