import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import FpsCap from './FpsCap';
import { useIntroCover } from '../utils/introCover';

// Trial: the Balaji logo as a solid gold 3D emblem, revealed with a turn and a sweeping light,
// surrounded by floating gold dust. Remove the <GoldLogo3D /> line in LandingPage.jsx to take it out.

const clamp01 = v => Math.min(1, Math.max(0, v));
const ease = t => 1 - Math.pow(1 - t, 3);
const LOGO_W = 4.2, LOGO_H = 4.2 * 620 / 800;   // logo.svg is 800 x 620

// logo.svg drawn into a sharp canvas texture (SVG straight into WebGL can come out blurry)
function useLogoTexture(scale = 2) {
  const [tex, setTex] = useState(null);
  useEffect(() => {
    let alive = true;
    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      const W = 800 * scale, Hh = 620 * scale;   // phones: 1x (still sharp at phone size), desktop: 2x
      const c = document.createElement('canvas');
      c.width = W; c.height = Hh;
      c.getContext('2d').drawImage(img, 0, 0, W, Hh);
      const color = new THREE.CanvasTexture(c);
      color.colorSpace = THREE.SRGBColorSpace;
      color.anisotropy = 4;
      // white silhouette: three.js reads cut-out shape from the green channel, and the logo's
      // gold / black parts have little green, so a plain white mask is needed for the shape
      const shape = document.createElement('canvas'); shape.width = W; shape.height = Hh;
      const sg = shape.getContext('2d');
      sg.drawImage(c, 0, 0);
      sg.globalCompositeOperation = 'source-in';          // keep the logo's shape, paint it white
      sg.fillStyle = '#fff'; sg.fillRect(0, 0, W, Hh);
      const m = document.createElement('canvas'); m.width = W; m.height = Hh;
      const g = m.getContext('2d');
      g.fillStyle = '#000'; g.fillRect(0, 0, W, Hh);       // outside the logo = black = cut away
      g.drawImage(shape, 0, 0);
      const mask = new THREE.CanvasTexture(m);
      mask.anisotropy = 4;
      setTex({ color, mask });
    };
    img.src = '/logo.svg';
    return () => { alive = false; };
  }, []);
  return tex;
}

// soft round dot for the gold dust (instead of square points)
function useDotTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,236,170,1)'); grd.addColorStop(0.35, 'rgba(251,191,36,.8)'); grd.addColorStop(1, 'rgba(251,191,36,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);
}

function Emblem({ mouse, layers, cheapEdges = false, started = true }) {
  const tex = useLogoTexture(cheapEdges ? 1 : 2);
  const group = useRef(), sweep = useRef(), dust = useRef();
  const start = useRef(null);
  const dot = useDotTexture();

  const front = useMemo(() => tex && new THREE.MeshStandardMaterial({
    map: tex.color, alphaMap: tex.mask, alphaTest: 0.5, bumpMap: tex.color, bumpScale: 4,
    color: '#ffd27a', metalness: 1, roughness: 0.24, envMapIntensity: 2.6, side: THREE.FrontSide,
    // a soft inner glow from the logo's own colours, so the gold never looks dull bronze
    emissiveMap: tex.color, emissive: '#ffb347', emissiveIntensity: 0.32,
  }), [tex]);
  // the layers behind the face only show as a thin rim; on phones a flat colour is plenty there
  const edge = useMemo(() => tex && (cheapEdges
    ? new THREE.MeshBasicMaterial({ alphaMap: tex.mask, alphaTest: 0.5, color: '#9a5c18', side: THREE.DoubleSide })
    : new THREE.MeshStandardMaterial({ alphaMap: tex.mask, alphaTest: 0.5, color: '#a8651c', metalness: 1, roughness: 0.38, envMapIntensity: 1.8, side: THREE.DoubleSide })
  ), [tex, cheapEdges]);

  const dustGeo = useMemo(() => {
    const n = layers > 8 ? 650 : 320, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 12;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 7;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 6 - 0.5;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); return g;
  }, [layers]);

  useFrame(state => {
    const t = state.clock.elapsedTime;
    // fit the emblem to the section: at most 60% of its height and 90% of its width
    const cam = state.camera, aspect = state.size.width / state.size.height;
    const tan2 = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const zH = (LOGO_H * 0.92) / (0.6 * tan2);
    const zW = (LOGO_W * 0.92) / (0.9 * tan2 * aspect);
    cam.position.z = Math.max(zH, zW);
    const halfH = cam.position.z * tan2 / 2;      // half the visible height, used to keep the emblem above the name
    if (start.current === null && tex && started) start.current = t;   // reveal starts when it first comes on screen
    const rev = start.current === null ? 0 : ease(clamp01((t - start.current) / 2.4));

    if (group.current) {
      const m = mouse.current;
      const tx = m.active ? m.y * 0.25 : Math.sin(t * 0.5) * 0.06;
      const ty = m.active ? m.x * 0.4 : Math.sin(t * 0.35) * 0.22;
      group.current.rotation.x += (tx - group.current.rotation.x) * 0.06;
      group.current.rotation.y += ((1 - rev) * -1.5 + ty - group.current.rotation.y) * 0.08;
      group.current.scale.setScalar((0.72 + 0.28 * rev) * 0.92);
      // sits a little above centre so the name below never covers it
      group.current.position.y = halfH * 0.16 + (1 - rev) * -0.5 + Math.sin(t * 0.8) * 0.06;
    }
    // a bright light glides across the gold every few seconds, so the metal catches a shine
    if (sweep.current) {
      const s = ((t * 0.32) % 1.6) - 0.3;               // -0.3 .. 1.3, most of the time crossing the logo
      sweep.current.position.set(-4 + s * 8, 1.2, 2.2);
      sweep.current.intensity = 60 * rev;
    }
    if (dust.current) {
      dust.current.rotation.y = t * 0.03;
      dust.current.position.y = Math.sin(t * 0.25) * 0.15;
      dust.current.material.opacity = 0.85 * rev;
    }
  });

  return (
    <>
      {/* reflections for the gold: warm studio light panels, made locally (no download) */}
      <Environment resolution={cheapEdges ? 64 : 128}>
        <Lightformer form="rect" intensity={2.2} color="#ffe2a8" position={[0, 4, 3]} scale={[8, 2, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#ffd38a" position={[0, 0, 6]} scale={[10, 6, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#ff9e4a" position={[-5, 0, 2]} rotation={[0, Math.PI / 2, 0]} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={1.0} color="#ffffff" position={[5, 1, 1]} rotation={[0, -Math.PI / 2, 0]} scale={[6, 3, 1]} />
        <Lightformer form="ring" intensity={1.6} color="#fbbf24" position={[0, 0, -4]} scale={4} />
      </Environment>
      <ambientLight intensity={0.15} />
      <pointLight ref={sweep} color="#fff1cc" intensity={0} distance={10} decay={2} />

      {front && (
        <group ref={group}>
          {/* a stack of cut-outs behind the face gives the emblem real thickness when it turns */}
          {Array.from({ length: layers }, (_, i) => (
            <mesh key={i} position={[0, 0, -0.016 * (i + 1)]} material={edge}><planeGeometry args={[LOGO_W, LOGO_H]} /></mesh>
          ))}
          <mesh material={front}><planeGeometry args={[LOGO_W, LOGO_H]} /></mesh>
        </group>
      )}

      <points ref={dust} geometry={dustGeo}>
        <pointsMaterial map={dot} size={0.07} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
      </points>
    </>
  );
}

export default function GoldLogo3D() {
  const secRef = useRef(null);
  const mouse = useRef({ x: 0, y: 0, active: false });
  const [visible, setVisible] = useState(false);   // on screen right now: animate
  const [seen, setSeen]       = useState(false);   // has been on screen once: start the reveal
  const [mounted, setMounted] = useState(false);   // close to the screen: create the 3D early, so its setup
                                                   // (textures, shaders) is done before it scrolls into view
  const isMobile = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 768px), (pointer: coarse)').matches, []);
  const covered = useIntroCover();

  useEffect(() => {
    const el = secRef.current;
    if (!el) return;
    // never during the opening intro / fly-in: that time belongs to the transition
    if (covered) return;
    // Set the 3D up while the phone is idle right after the page opens (visitors look at the hero first),
    // instead of in the middle of a scroll where the setup would show up as a jerk.
    // If someone scrolls down very fast, the "near" observer starts it anyway.
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setMounted(true); near.disconnect(); } }, { rootMargin: '300px 0px' });
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(() => setMounted(true), { timeout: 2500 })
      : window.setTimeout(() => setMounted(true), 1200);
    const io = new IntersectionObserver(([e]) => { setVisible(e.isIntersecting); if (e.isIntersecting) setSeen(true); }, { threshold: 0 });
    near.observe(el);
    io.observe(el);
    // desktop: the emblem follows the mouse a little
    const onMove = e => {
      const r = el.getBoundingClientRect();
      mouse.current = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1, active: true };
    };
    const onLeave = () => { mouse.current.active = false; };
    if (!isMobile) { el.addEventListener('mousemove', onMove); el.addEventListener('mouseleave', onLeave); }
    return () => {
      if (window.cancelIdleCallback && window.requestIdleCallback) window.cancelIdleCallback(idle); else window.clearTimeout(idle);
      near.disconnect(); io.disconnect(); el.removeEventListener('mousemove', onMove); el.removeEventListener('mouseleave', onLeave); };
  }, [isMobile, covered]);

  return (
    <section ref={secRef} className={`gl-sec ${seen ? 'in' : ''}`}>
      <div className="gl-halo" />
      {mounted && (
        <Canvas
          camera={{ position: [0, 0, isMobile ? 7.4 : 6.2], fov: 40 }}
          dpr={isMobile ? 1 : [1, 1.6]}
          gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
          // 'demand' = draws only when asked: once while set up off-screen, then by FpsCap / every frame
          frameloop={visible && !isMobile ? 'always' : 'demand'}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {/* phones: 30 fps while on screen, nothing at all while off-screen */}
          <FpsCap fps={30} active={visible && isMobile} />
          <Emblem mouse={mouse} layers={isMobile ? 5 : 14} cheapEdges={isMobile} started={seen} />
        </Canvas>
      )}

      <div className="gl-text">
        <span className="gl-kicker">TRUSTED · VERIFIED · TRANSPARENT</span>
        <h2 className="gl-name">Balaji <span>Properties &amp; Lands</span></h2>
        <p className="gl-sub">Every plot checked. Every deal handled with care.</p>
      </div>

      <style>{`
        .gl-sec { position: relative; height: 100vh; min-height: 560px; overflow: hidden;
          background: radial-gradient(ellipse at 50% 42%, #1c1306 0%, #0d0a05 45%, #0a0a0a 100%); }
        .gl-halo { position: absolute; left: 50%; top: 40%; width: min(90vw, 760px); aspect-ratio: 1; transform: translate(-50%,-50%) scale(.6);
          border-radius: 50%; background: radial-gradient(circle, rgba(245,158,11,.28) 0%, rgba(245,158,11,.08) 40%, transparent 68%);
          opacity: 0; transition: opacity 2s ease .4s, transform 2.4s cubic-bezier(.2,.8,.2,1) .2s; pointer-events: none; }
        .gl-sec.in .gl-halo { opacity: 1; transform: translate(-50%,-50%) scale(1); }
        .gl-text { position: absolute; left: 0; right: 0; bottom: clamp(40px, 9vh, 90px); text-align: center; padding: 0 20px; pointer-events: none; }
        .gl-kicker, .gl-name, .gl-sub { opacity: 0; transform: translateY(16px); transition: opacity 1s ease, transform 1s cubic-bezier(.2,.8,.2,1); }
        .gl-sec.in .gl-kicker { opacity: 1; transform: none; transition-delay: 1.4s; }
        .gl-sec.in .gl-name   { opacity: 1; transform: none; transition-delay: 1.7s; }
        .gl-sec.in .gl-sub    { opacity: 1; transform: none; transition-delay: 2.0s; }
        .gl-kicker { display: inline-block; font: 700 .7rem 'Poppins',sans-serif; letter-spacing: .32em; color: #f5c46b; margin-bottom: 10px; }
        .gl-name { margin: 0; font-weight: 800; font-size: clamp(1.7rem, 6vw, 3rem); line-height: 1.15; color: #fff; }
        .gl-name span { background: linear-gradient(100deg, #b8741a 0%, #ffd889 30%, #fff4d6 45%, #f59e0b 60%, #b8741a 100%); background-size: 250% 100%;
          -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; animation: glShine 5s linear infinite; }
        .gl-sub { color: #9ca3af; font-size: clamp(.9rem, 2.6vw, 1.05rem); margin: 10px 0 0; }
        @keyframes glShine { from { background-position: 100% 0; } to { background-position: -150% 0; } }
        /* phones: a shorter section instead of a full screen */
        @media (max-width: 768px) {
          .gl-sec { height: clamp(400px, 64vh, 540px); min-height: 0; }
          .gl-text { bottom: 26px; }
          .gl-kicker { font-size: .62rem; letter-spacing: .24em; margin-bottom: 6px; }
          .gl-sub { margin-top: 6px; }
        }
        /* phones turned sideways (short screens) */
        @media (max-height: 520px) {
          .gl-sec { height: 100vh; min-height: 0; }
          .gl-text { bottom: 16px; }
          .gl-name { font-size: clamp(1.25rem, 3.6vw, 1.9rem); }
          .gl-kicker { margin-bottom: 4px; }
          .gl-sub { display: none; }
        }
        @media (prefers-reduced-motion: reduce) { .gl-name span { animation: none; } }
      `}</style>
    </section>
  );
}
