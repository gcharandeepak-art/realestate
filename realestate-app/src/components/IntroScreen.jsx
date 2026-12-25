import React, { useEffect, useMemo, useRef, useState } from 'react';
import InstallButton from './InstallButton';
import { Home, UserPlus, ArrowRight, Shield, MapPin, TrendingUp, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLang, LANG_OPTIONS } from '../context/LangContext';
import Avatar from './Avatar';

const CHIP_ICONS = [Shield, MapPin, TrendingUp, Users];
const LAND_COLORS = ['#f59e0b', '#f3841a', '#ee6a2b', '#ef4444'];

// skyline: [x, width, height] on a 1200 x 220 canvas
const BUILDINGS = [
  [30, 58, 95], [96, 48, 150], [152, 70, 115], [230, 46, 175], [284, 78, 128], [370, 54, 195],
  [432, 70, 105], [510, 60, 155], [578, 84, 118], [670, 50, 180], [728, 70, 135], [806, 60, 165],
  [874, 76, 108], [958, 50, 150], [1016, 70, 125], [1094, 60, 98],
];

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Timeline (ms from opening): logo 0.15-1s, "Balaji" ~1-1.6s, tagline ~1.7-2.6s, then the 3D fly-through.
const AUTO_LEAVE_MS = 3000;   // when the intro moves on by itself (change this number to make it shorter / longer)
const PREPARE_MS    = 1200;   // the home page is built behind the intro from here, so the transition stays smooth
const LEAVE_MS      = 1150;   // length of the fly-through

// onPrepare(): build the app behind the intro. onLeave(path): the fly-through starts (app animates in underneath).
// onFinish(): fly-through done, remove the intro.
export default function IntroScreen({ onPrepare, onLeave, onFinish }) {
  const { currentUser, userRole } = useAuth();
  const { lang, setLang, t } = useLang();
  const tl = t.landing;
  const reduce = useMemo(prefersReducedMotion, []);

  const [phase, setPhase] = useState(reduce ? 1 : 0); // 1 = buttons visible
  const [paused, setPaused] = useState(reduce);        // a tap stops the automatic move on
  const [leaving, setLeaving] = useState(false);
  const leavingRef = useRef(false);

  function go(path) {
    if (leavingRef.current) return;
    leavingRef.current = true;
    setLeaving(true);
    onLeave?.(path || '/');
    setTimeout(() => onFinish?.(), reduce ? 0 : LEAVE_MS);
  }

  useEffect(() => {
    if (reduce) return undefined;
    const prep = setTimeout(() => onPrepare?.(), PREPARE_MS);
    return () => clearTimeout(prep);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // move on by itself, unless the visitor tapped the screen (to pick a language, login, install...)
  useEffect(() => {
    if (paused) return undefined;
    const id = setTimeout(() => go('/'), AUTO_LEAVE_MS);
    return () => clearTimeout(id);
  }, [paused]); // eslint-disable-line react-hooks/exhaustive-deps

  const [armed, setArmed] = useState(reduce);   // buttons take taps only once they have appeared
  function stay() {
    if (leavingRef.current || paused) return;
    setPaused(true);
    setPhase(1);
    // the tap that revealed the buttons must not also press the button that appears under the finger
    setTimeout(() => setArmed(true), 550);
  }

  const stars = useMemo(() => Array.from({ length: 70 }, () => ({
    l: Math.random() * 100, t: Math.random() * 68,
    s: 1 + Math.random() * 2, d: Math.random() * 4,
  })), []);

  const city = useMemo(() => BUILDINGS.map(([x, w, h]) => {
    const top = 220 - h;
    const cols = Math.max(1, Math.floor((w - 12) / 14));
    const rows = Math.max(1, Math.floor((h - 18) / 22));
    const wins = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      wins.push({ x: x + 8 + c * 14, y: top + 12 + r * 22, lit: Math.random() > 0.45, d: Math.random() * 3 });
    }
    return { x, w, h, top, wins };
  }), []);

  const firstName = currentUser?.name?.trim().split(' ')[0];
  const isSeller = userRole === 'seller';

  return (
    <div className={`in-root ${leaving ? 'leaving' : ''}`} onPointerDown={stay}>
      {/* gold light burst in the middle of the fly-through */}
      <div className="in-flash" aria-hidden="true" />
      {/* thin gold line: time left before the intro moves on (gone once the visitor taps) */}
      {!paused && !leaving && <div className="in-timer" style={{ animationDuration: `${AUTO_LEAVE_MS}ms` }} aria-hidden="true" />}
      {/* ─── backdrop layers ─── */}
      <div className="in-stars">
        {stars.map((s, i) => (
          <span key={i} style={{ left: `${s.l}%`, top: `${s.t}%`, width: s.s, height: s.s, animationDelay: `${s.d}s` }} />
        ))}
      </div>
      <div className="in-sun" />

      <svg className="in-city" viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        {city.map((b, i) => (
          <g key={i} className="in-bld" style={{ animationDelay: `${0.5 + i * 0.08}s` }}>
            <rect x={b.x} y={b.top} width={b.w} height={b.h} fill={i % 2 ? '#1d150a' : '#271b0c'} stroke="rgba(245,158,11,0.22)" strokeWidth="1" />
            {b.wins.map((w, j) => (
              <rect key={j} x={w.x} y={w.y} width="7" height="10"
                className={w.lit ? 'in-win lit' : 'in-win'} style={{ animationDelay: `${w.d}s` }} />
            ))}
          </g>
        ))}
      </svg>

      <div className="in-floor" />

      {/* GPS pins dropping onto the land grid */}
      {[{ l: '16%', b: '9%', d: '2.0s' }, { l: '80%', b: '12%', d: '2.5s' }, { l: '34%', b: '4%', d: '3.0s' }].map((p, i) => (
        <div key={i} className="in-pin" style={{ left: p.l, bottom: p.b, '--d': p.d }}>
          <span className="in-ripple" />
          <svg width="30" height="40" viewBox="0 0 24 32" aria-hidden="true">
            <path d="M12 0C5.4 0 0 5.2 0 11.6 0 20 12 32 12 32s12-12 12-20.4C24 5.2 18.6 0 12 0z" fill="url(#pinG)" />
            <circle cx="12" cy="11.5" r="4.6" fill="#0a0a0a" />
            <defs>
              <linearGradient id="pinG" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#f59e0b" /><stop offset="1" stopColor="#ef4444" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      ))}

      <div className="in-vignette" />

      {/* ─── top bar ─── */}
      <div className="in-top">
        <div className="in-langs">
          {LANG_OPTIONS.map(o => (
            <button key={o.code} onClick={() => setLang(o.code)} title={o.label}
              className={o.code === lang ? 'active' : ''}>
              {o.code.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* ─── centre content ─── */}
      <div className="in-content">
        <img className="in-logo-art" src="/logo.svg" alt="Balaji Properties &amp; Lands logo" draggable="false" />

        <h1 className="in-title" aria-label="Balaji Properties & Lands">
          {[...'Balaji'].map((ch, i) => (
            <span key={i} className="in-letter" style={{ animationDelay: `${0.9 + i * 0.07}s`, color: 'white' }}>{ch}</span>
          ))}
        </h1>
        <div className="in-brandsub">PROPERTIES &amp; LANDS</div>

        <p className="in-tag">{tl.introTag}</p>

        <div className={`in-reveal ${phase === 1 ? 'show' : ''} ${armed ? 'armed' : ''}`}>
          {currentUser ? (
            <div className="in-welcome">
              <Avatar user={currentUser} size={44} gradient={isSeller ? '#f59e0b,#ef4444' : '#3b82f6,#8b5cf6'} border="2px solid rgba(255,255,255,0.35)" />
              <span>{tl.introWelcome}, <strong>{firstName}</strong>!</span>
            </div>
          ) : null}

          <div className="in-actions">
            <InstallButton variant="intro" />
            {currentUser ? (
              <button className="in-btn primary" onClick={() => go('/')}>
                {tl.introEnter} <ArrowRight size={18} />
              </button>
            ) : (
              <button className="in-btn primary" onClick={() => go('/login')}>
                <UserPlus size={18} /> {t.nav.loginRegister}
              </button>
            )}
          </div>

          {!currentUser && (
            <button className="in-link" onClick={() => go('/')}>{tl.introEnter} <ArrowRight size={14} /></button>
          )}

          <div className="in-chips">
            {tl.features.map((f, i) => {
              const Icon = CHIP_ICONS[i];
              return (
                <span key={i} className="in-chip" style={{ animationDelay: `${0.25 + i * 0.12}s` }}>
                  <Icon size={14} /> {f.title}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      <style>{`
        .in-root {
          position: fixed; inset: 0; z-index: 5000; overflow: hidden;
          background: radial-gradient(ellipse at 50% 100%, #1c1206 0%, #0a0a0a 60%);
          font-family: 'Poppins', sans-serif; color: white;
        }
        /* ── 3D fly-through when leaving ──
           the logo and name rush towards the viewer, stars streak outwards (warp), the city and floor
           drop away, a gold light bursts, and the intro dissolves into the home page behind it */
        .in-root.leaving { pointer-events: none; animation: inOut ${LEAVE_MS}ms ease forwards; }
        .in-root.leaving .in-content { animation: inDive ${LEAVE_MS}ms cubic-bezier(.55,0,.25,1) forwards; }
        .in-root.leaving .in-stars   { animation: inWarp ${LEAVE_MS}ms cubic-bezier(.5,0,.3,1) forwards; }
        .in-root.leaving .in-city    { animation: inCityAway ${LEAVE_MS}ms cubic-bezier(.5,0,.3,1) forwards; }
        .in-root.leaving .in-floor   { animation: inFloorAway ${LEAVE_MS}ms cubic-bezier(.5,0,.3,1) forwards; }
        .in-root.leaving .in-pin, .in-root.leaving .in-top { transition: opacity .3s ease; opacity: 0 !important; }
        .in-root.leaving .in-flash   { animation: inFlash ${LEAVE_MS}ms ease-out forwards; }
        .in-stars { position: absolute; inset: 0; transform-origin: 50% 40%; }
        .in-flash { position: absolute; z-index: 7; left: 50%; top: 40%; width: 160vmax; height: 160vmax; margin: -80vmax 0 0 -80vmax; border-radius: 50%;
          background: radial-gradient(circle, rgba(255,236,190,.95) 0%, rgba(245,158,11,.55) 18%, rgba(239,68,68,.15) 38%, transparent 60%);
          opacity: 0; transform: scale(.15); pointer-events: none; }
        .in-timer { position: absolute; z-index: 9; left: 0; bottom: 0; height: 3px; width: 100%; transform-origin: left;
          background: linear-gradient(90deg, #f59e0b, #ef4444); box-shadow: 0 0 12px rgba(245,158,11,.7);
          transform: scaleX(0); animation-name: inTimer; animation-timing-function: linear; animation-fill-mode: forwards; }

        @keyframes inOut       { 0%, 55% { opacity: 1; } 100% { opacity: 0; } }
        @keyframes inDive      { 0% { transform: perspective(900px) translateZ(0); opacity: 1; }
                                 70% { opacity: 1; }
                                 100% { transform: perspective(900px) translateZ(720px); opacity: 0; } }
        @keyframes inWarp      { 0% { transform: scale(1); opacity: 1; } 100% { transform: scale(3.2); opacity: 0; } }
        @keyframes inCityAway  { to { transform: perspective(700px) translateY(55%) rotateX(38deg); opacity: 0; } }
        @keyframes inFloorAway { to { transform: perspective(360px) rotateX(80deg) translateY(30%); opacity: 0; } }
        @keyframes inFlash     { 0% { opacity: 0; transform: scale(.15); } 45% { opacity: .9; transform: scale(.75); } 100% { opacity: 0; transform: scale(1.25); } }
        @keyframes inTimer     { to { transform: scaleX(1); } }

        /* stars */
        .in-stars span { position: absolute; border-radius: 50%; background: #fff; opacity: .2; animation: inTwinkle 3.4s ease-in-out infinite; }

        /* rising sun glow */
        .in-sun {
          position: absolute; left: 50%; bottom: 18%; width: min(78vw, 680px); aspect-ratio: 1; border-radius: 50%;
          background: radial-gradient(circle, rgba(245,158,11,.55) 0%, rgba(239,68,68,.28) 40%, transparent 68%);
          transform: translate(-50%, 78%); filter: blur(4px);
          animation: inSunrise 2.8s cubic-bezier(.2,.8,.2,1) .2s forwards, inBreathe 5s ease-in-out 3s infinite;
        }

        /* skyline that grows up */
        .in-city { position: absolute; left: 0; right: 0; bottom: 15%; width: 100%; height: min(36vh, 270px); }
        .in-bld { transform-box: fill-box; transform-origin: 50% 100%; transform: scaleY(0); animation: inRise .9s cubic-bezier(.2,.9,.25,1) forwards; }
        .in-win { fill: #3a2a12; }
        .in-win.lit { fill: #f59e0b; opacity: .35; animation: inWin 3s ease-in-out infinite; }

        /* moving 3D grid floor */
        .in-floor {
          position: absolute; left: -30%; right: -30%; bottom: 0; height: 62%;
          transform-origin: 50% 100%; transform: perspective(360px) rotateX(63deg);
          background-image:
            linear-gradient(rgba(245,158,11,.38) 1px, transparent 1px),
            linear-gradient(90deg, rgba(245,158,11,.38) 1px, transparent 1px);
          background-size: 64px 64px;
          -webkit-mask-image: linear-gradient(to top, #000 12%, transparent 92%);
                  mask-image: linear-gradient(to top, #000 12%, transparent 92%);
          animation: inGrid 2.2s linear infinite;
        }

        /* pins */
        .in-pin { position: absolute; z-index: 4; opacity: 0; animation: inDrop .9s cubic-bezier(.3,1.5,.5,1) var(--d) forwards; }
        .in-pin svg { display: block; filter: drop-shadow(0 6px 10px rgba(245,158,11,.5)); }
        .in-ripple {
          position: absolute; left: 50%; bottom: -4px; width: 14px; height: 14px; margin-left: -7px; border-radius: 50%;
          border: 2px solid #f59e0b; opacity: 0; transform: scale(.4);
          animation: inRipple 2.4s ease-out calc(var(--d) + .7s) infinite;
        }

        .in-vignette { position: absolute; inset: 0; z-index: 5; pointer-events: none;
          background: radial-gradient(ellipse at 50% 42%, rgba(10,10,10,.72) 0%, rgba(10,10,10,.35) 45%, transparent 75%); }

        /* top bar */
        .in-top { position: absolute; z-index: 8; top: 0; left: 0; right: 0; padding: 18px 26px; display: flex; justify-content: flex-end; align-items: center; gap: 12px; }
        .in-langs { display: flex; gap: 4px; padding: 4px; border-radius: 50px; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.16); backdrop-filter: blur(8px); }
        .in-langs button { border: none; background: transparent; color: #cbd5e1; font: 700 .74rem 'Poppins',sans-serif; letter-spacing: .04em; padding: 6px 11px; border-radius: 50px; cursor: pointer; transition: all .2s; }
        .in-langs button:hover { color: #fff; }
        .in-langs button.active { background: linear-gradient(135deg,#f59e0b,#ef4444); color: #fff; }
        .in-skip { display: inline-flex; align-items: center; gap: 6px; border: 1px solid rgba(255,255,255,.22); background: rgba(255,255,255,.06); color: #e5e7eb; font: 600 .82rem 'Poppins',sans-serif; padding: 8px 16px; border-radius: 50px; cursor: pointer; transition: all .2s; }
        .in-skip:hover { border-color: #f59e0b; color: #f59e0b; }

        /* content */
        .in-content { position: relative; z-index: 6; height: 100%; overflow-y: auto; display: flex; flex-direction: column; align-items: center; padding: 70px 20px 30px; }
        .in-content > :first-child { margin-top: auto; }
        .in-content > :last-child  { margin-bottom: auto; }

        .in-logo-art { display: block; width: min(420px, 72vw); height: auto; margin-bottom: 10px; transform: scale(0); animation: inPop .9s cubic-bezier(.3,1.5,.5,1) .15s forwards; filter: drop-shadow(0 0 28px rgba(245,158,11,.45)); user-select: none; }
        .in-logo { position: relative; width: 96px; height: 96px; display: flex; align-items: center; justify-content: center; margin-bottom: 14px; }
        .in-logo-box {
          width: 88px; height: 88px; border-radius: 24px; display: flex; align-items: center; justify-content: center;
          background: linear-gradient(135deg,#f59e0b,#ef4444); box-shadow: 0 0 40px rgba(245,158,11,.6);
          transform: scale(0) rotate(-120deg); animation: inPop .9s cubic-bezier(.3,1.5,.5,1) .15s forwards;
        }
        .in-ring { position: absolute; inset: 0; border-radius: 22px; border: 2px solid rgba(245,158,11,.7); opacity: 0; animation: inShock 2.4s ease-out .6s infinite; }

        .in-title { display: flex; font-size: clamp(3.4rem, 13vw, 7.8rem); font-weight: 800; line-height: 1; letter-spacing: -.02em; margin: 0; }
        .in-letter { display: inline-block; opacity: 0; transform: translateY(46px) scale(.6) rotateX(70deg); animation: inLetter .75s cubic-bezier(.2,1.2,.3,1) forwards; text-shadow: 0 8px 30px rgba(0,0,0,.5); }

        .in-brandsub { margin-top: 6px; font-weight: 800; letter-spacing: .38em; padding-left: .38em; text-align: center; font-size: clamp(.95rem, 3.4vw, 1.9rem); color: #f59e0b; opacity: 0; animation: inFade .9s ease 1.5s forwards; }
        .in-tag { margin: 16px 0 0; color: #cbd5e1; font-size: clamp(1rem, 2.6vw, 1.4rem); text-align: center; opacity: 0; animation: inFade .9s ease 1.7s forwards; }

        /* revealed block */
        .in-reveal { width: 100%; max-width: 640px; display: flex; flex-direction: column; align-items: center; margin-top: 24px; opacity: 0; transform: translateY(26px); pointer-events: none; transition: opacity .8s ease, transform .8s cubic-bezier(.2,.9,.25,1); }
        .in-reveal.show { opacity: 1; transform: none; }
        .in-reveal.show.armed { pointer-events: auto; }

        .in-welcome { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; font-size: 1.05rem; color: #e5e7eb; }
        .in-welcome strong { color: #f59e0b; }

        .in-actions { display: flex; gap: 14px; flex-wrap: wrap; justify-content: center; }
        .in-btn { position: relative; overflow: hidden; display: inline-flex; align-items: center; gap: 9px; padding: 15px 32px; border-radius: 50px; font: 700 1rem 'Poppins',sans-serif; cursor: pointer; transition: transform .2s, box-shadow .2s, background .2s, border-color .2s; }
        .in-btn:hover { transform: translateY(-3px) scale(1.03); }
        .in-btn.primary { border: none; color: #fff; background: linear-gradient(135deg,#f59e0b,#ef4444); box-shadow: 0 12px 34px rgba(245,158,11,.45); }
        .in-btn.primary::after { content: ''; position: absolute; top: 0; left: -80%; width: 50%; height: 100%; background: linear-gradient(100deg, transparent, rgba(255,255,255,.4), transparent); transform: skewX(-20deg); animation: inShine 3s ease-in-out 1s infinite; }

        .in-link { margin-top: 14px; background: none; border: none; color: #9ca3af; font: 600 .85rem 'Poppins',sans-serif; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: color .2s; }
        .in-link:hover { color: #f59e0b; }

        .in-chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 26px; }
        .in-chip { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; border-radius: 50px; font-size: .78rem; font-weight: 600; color: #e5e7eb; background: rgba(245,158,11,.1); border: 1px solid rgba(245,158,11,.3); opacity: 0; }
        .in-chip svg { color: #f59e0b; }
        .in-reveal.show .in-chip { animation: inChip .6s cubic-bezier(.2,1.2,.3,1) forwards; }

        @media (max-height: 600px) { .in-chips { display: none; } }
        @media (max-width: 520px)  { .in-btn { padding: 13px 24px; } .in-brandsub { letter-spacing: .2em; padding-left: .2em; } }

        @keyframes inTwinkle { 0%,100% { opacity: .12; } 50% { opacity: .9; } }
        @keyframes inSunrise { to { transform: translate(-50%, 8%); } }
        @keyframes inBreathe { 0%,100% { opacity: 1; } 50% { opacity: .72; } }
        @keyframes inRise    { to { transform: scaleY(1); } }
        @keyframes inWin     { 0%,100% { opacity: .25; } 50% { opacity: 1; } }
        @keyframes inGrid    { from { background-position: 0 0, 0 0; } to { background-position: 0 64px, 0 0; } }
        @keyframes inDrop    { 0% { opacity: 0; transform: translateY(-260px); } 55% { opacity: 1; } 100% { opacity: 1; transform: translateY(0); } }
        @keyframes inRipple  { 0% { opacity: .9; transform: scale(.4); } 100% { opacity: 0; transform: scale(5.5); } }
        @keyframes inPop     { to { transform: scale(1) rotate(0); } }
        @keyframes inShock   { 0% { opacity: .8; transform: scale(1); } 100% { opacity: 0; transform: scale(2.3); } }
        @keyframes inLetter  { to { opacity: 1; transform: none; } }
        @keyframes inFade    { to { opacity: 1; } }
        @keyframes inShine   { 0% { left: -80%; } 55%,100% { left: 140%; } }
        @keyframes inChip    { from { opacity: 0; transform: translateY(12px) scale(.9); } to { opacity: 1; transform: none; } }

        @media (prefers-reduced-motion: reduce) {
          .in-root *, .in-root { animation: none !important; transition: none !important; }
          .in-sun { transform: translate(-50%, 8%); }
          .in-bld { transform: none; }
          .in-logo-box, .in-logo-art, .in-letter, .in-brandsub, .in-tag, .in-pin, .in-chip { opacity: 1 !important; transform: none !important; }
          .in-reveal { opacity: 1; transform: none; pointer-events: auto; }
        }
      `}</style>
    </div>
  );
}
