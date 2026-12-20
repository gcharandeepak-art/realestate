import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

// "Have a property to sell?" banner, themed to the app (dark + amber/red) and animated.
export default function SellBanner({ tl, userRole }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  // Play the entrance animation when the banner scrolls into view
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setShown(true); return; }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setShown(true); io.disconnect(); }
    }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section style={{ padding: 'clamp(40px,8vw,70px) var(--pad-x)', borderTop: '1px solid rgba(245,158,11,0.1)' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <h2 className={`sb-title ${shown ? 'in' : ''}`} style={{ fontSize: '1.8rem', fontWeight: 700, color: 'white', marginBottom: 22 }}>
          {tl.sellTitle}
        </h2>

        <div ref={ref} className={`sell-banner ${shown ? 'in' : ''}`}>
          {/* drifting background glow dots */}
          <span className="sb-dot" style={{ left: '22%', top: '18%', animationDelay: '0s' }} />
          <span className="sb-dot" style={{ left: '48%', top: '70%', animationDelay: '1.2s', width: 8, height: 8 }} />
          <span className="sb-dot" style={{ left: '74%', top: '24%', animationDelay: '2.1s' }} />

          {/* Left illustration: row of homes + swinging key */}
          <div className="sell-art sb-left">
            <svg viewBox="0 0 320 190" width="100%" height="190" preserveAspectRatio="xMinYMax meet" aria-hidden="true">
              {/* small home */}
              <polygon points="14,104 66,62 118,104" fill="#b91c1c" />
              <rect x="26" y="104" width="80" height="86" fill="#4a3416" />
              <rect x="56" y="140" width="22" height="50" rx="2" fill="#2b1d0c" />
              <rect className="sb-win" x="34" y="116" width="16" height="16" fill="#f59e0b" style={{ animationDelay: '0s' }} />
              <rect className="sb-win" x="82" y="116" width="16" height="16" fill="#f59e0b" style={{ animationDelay: '0.5s' }} />
              {/* big home */}
              <rect x="212" y="36" width="14" height="30" fill="#3b2a12" />
              <polygon points="126,86 196,28 266,86" fill="#ef4444" opacity="0.9" />
              <rect x="138" y="86" width="116" height="104" fill="#3b2a12" />
              <rect x="184" y="140" width="24" height="50" rx="2" fill="#2b1d0c" />
              <rect className="sb-win" x="150" y="100" width="22" height="20" fill="#f59e0b" style={{ animationDelay: '0.3s' }} />
              <rect className="sb-win" x="220" y="100" width="22" height="20" fill="#f59e0b" style={{ animationDelay: '0.8s' }} />
              <rect className="sb-win" x="150" y="140" width="22" height="20" fill="#f59e0b" style={{ animationDelay: '1.1s' }} />
              <rect className="sb-win" x="220" y="140" width="22" height="20" fill="#f59e0b" style={{ animationDelay: '1.5s' }} />
              {/* cottage (clipped by the edge) */}
              <polygon points="262,130 296,100 330,130" fill="#b91c1c" />
              <rect x="270" y="130" width="50" height="60" fill="#4a3416" />
              <rect className="sb-win" x="282" y="142" width="14" height="14" fill="#f59e0b" style={{ animationDelay: '0.9s' }} />
              {/* swinging key */}
              <g className="sb-key">
                <circle cx="124" cy="22" r="8" fill="none" stroke="#f59e0b" strokeWidth="3" />
                <rect x="120" y="30" width="8" height="40" rx="3" fill="#f59e0b" />
                <rect x="128" y="54" width="12" height="6" rx="2" fill="#f59e0b" />
                <rect x="128" y="43" width="9" height="6" rx="2" fill="#f59e0b" />
              </g>
            </svg>
          </div>
          {/* Center text + button */}
          <div className="sb-center">
            <p style={{ color: '#d1d5db', fontSize: '1.05rem', marginBottom: 18, fontWeight: 500 }}>{tl.sellSub}</p>
            <Link to="/contact?type=sell" className="sb-btn">
              {tl.sellBtn}
            </Link>
          </div>

          {/* Right illustration: home with FOR SALE board + trees */}
          <div className="sell-art sb-right">
            <svg viewBox="0 0 320 190" width="100%" height="190" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
              <path d="M0 190 L0 150 Q90 120 180 148 Q250 168 320 130 L320 190 Z" fill="#2b1d0c" />
              {/* home */}
              <polygon points="150,98 218,44 286,98" fill="#b91c1c" />
              <rect x="162" y="98" width="112" height="92" fill="#4a3416" />
              <rect x="208" y="138" width="24" height="52" rx="2" fill="#2b1d0c" />
              <rect className="sb-win" x="172" y="110" width="22" height="20" fill="#f59e0b" style={{ animationDelay: '0.2s' }} />
              <rect className="sb-win" x="244" y="110" width="22" height="20" fill="#f59e0b" style={{ animationDelay: '0.9s' }} />
              {/* FOR SALE board */}
              <g className="sb-p2">
                <rect x="62" y="104" width="6" height="74" fill="#6b4a1e" />
                <rect x="22" y="84" width="86" height="34" rx="5" fill="#f59e0b" />
                <text x="65" y="106" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize="14" fill="#1c1208">FOR SALE</text>
              </g>
              {/* trees */}
              <g className="sb-p1">
                <rect x="132" y="130" width="6" height="40" fill="#5b3b14" />
                <circle cx="135" cy="120" r="19" fill="#3f5a1f" />
              </g>
              <g className="sb-p1" style={{ animationDelay: '1s' }}>
                <rect x="300" y="128" width="6" height="40" fill="#5b3b14" />
                <circle cx="303" cy="118" r="17" fill="#3f5a1f" />
              </g>
            </svg>
          </div>        </div>
      </div>

      <style>{`
        .sb-title { opacity: 0; transform: translateY(16px); transition: opacity .6s ease, transform .6s ease; }
        .sb-title.in { opacity: 1; transform: none; }

        .sell-banner {
          position: relative; overflow: hidden; border-radius: 20px; min-height: 190px;
          background: linear-gradient(90deg, rgba(245,158,11,0.14) 0%, rgba(255,255,255,0.03) 50%, rgba(239,68,68,0.14) 100%);
          border: 1px solid rgba(245,158,11,0.35);
          display: grid; grid-template-columns: 1fr auto 1fr; align-items: center;
          opacity: 0; transform: translateY(26px) scale(0.98);
          transition: opacity .7s ease, transform .7s cubic-bezier(.2,.8,.2,1);
        }
        .sell-banner.in { opacity: 1; transform: none; animation: sbGlow 3.4s ease-in-out 0.8s infinite; }

        .sell-art { align-self: stretch; display: flex; align-items: flex-end; }
        .sb-right { justify-content: flex-end; }
        .sb-left  { opacity: 0; transform: translateX(-50px); transition: opacity .8s ease .15s, transform .8s cubic-bezier(.2,.8,.2,1) .15s; }
        .sb-right { opacity: 0; transform: translateX(50px);  transition: opacity .8s ease .25s, transform .8s cubic-bezier(.2,.8,.2,1) .25s; }
        .sell-banner.in .sb-left, .sell-banner.in .sb-right { opacity: 1; transform: none; }

        .sb-center { text-align: center; padding: 28px 24px; opacity: 0; transform: translateY(14px); transition: opacity .7s ease .35s, transform .7s ease .35s; }
        .sell-banner.in .sb-center { opacity: 1; transform: none; }

        /* shimmering button */
        .sb-btn {
          position: relative; overflow: hidden; display: inline-block;
          padding: 12px 48px; border-radius: 50px; font-weight: 700; font-size: .95rem; text-decoration: none;
          color: #f59e0b; border: 1.5px solid #f59e0b; background: transparent;
          transition: all .25s ease;
        }
        .sb-btn::after {
          content: ''; position: absolute; top: 0; left: -80%; width: 50%; height: 100%;
          background: linear-gradient(100deg, transparent, rgba(255,255,255,0.35), transparent);
          transform: skewX(-20deg); animation: sbShine 3.2s ease-in-out 1.2s infinite;
        }
        .sb-btn:hover {
          background: linear-gradient(135deg,#f59e0b,#ef4444); border-color: transparent; color: #fff;
          box-shadow: 0 10px 30px rgba(245,158,11,0.45); transform: translateY(-2px) scale(1.03);
        }

        /* illustration motion */
        .sb-key { transform-origin: 124px 14px; animation: sbSwing 3s ease-in-out infinite; }
        .sb-win { animation: sbTwinkle 2.8s ease-in-out infinite; opacity: .35; }
        .sb-p1  { animation: sbBob 3s ease-in-out infinite; }
        .sb-p2  { animation: sbBob 3s ease-in-out .7s infinite; }

        .sb-dot {
          position: absolute; width: 6px; height: 6px; border-radius: 50%;
          background: #f59e0b; opacity: .5; pointer-events: none;
          animation: sbFloat 5s ease-in-out infinite;
        }

        @keyframes sbSwing   { 0%,100% { transform: rotate(-7deg); } 50% { transform: rotate(7deg); } }
        @keyframes sbTwinkle { 0%,100% { opacity: .3; } 50% { opacity: 1; } }
        @keyframes sbBob     { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
        @keyframes sbDrift   { 0%,100% { transform: translateX(0); } 50% { transform: translateX(9px); } }
        @keyframes sbFloat   { 0%,100% { transform: translateY(0); opacity: .25; } 50% { transform: translateY(-14px); opacity: .7; } }
        @keyframes sbShine   { 0% { left: -80%; } 55%,100% { left: 140%; } }
        @keyframes sbGlow    { 0%,100% { box-shadow: 0 0 0 rgba(245,158,11,0); border-color: rgba(245,158,11,0.35); }
                               50%     { box-shadow: 0 0 34px rgba(245,158,11,0.22); border-color: rgba(245,158,11,0.65); } }

        @media (max-width: 760px) {
          .sell-banner { grid-template-columns: 1fr; }
          .sell-art { display: none; }
        }
        @media (prefers-reduced-motion: reduce) {
          .sell-banner, .sell-banner *, .sb-title { animation: none !important; transition: none !important; }
          .sell-banner, .sb-title, .sb-left, .sb-right, .sb-center { opacity: 1 !important; transform: none !important; }
        }
      `}</style>
    </section>
  );
}
