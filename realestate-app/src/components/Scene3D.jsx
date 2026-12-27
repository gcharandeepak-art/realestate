import React, { useRef, useMemo, useState, useEffect, useLayoutEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import FpsCap from './FpsCap';
import { useIntroCover } from '../utils/introCover';

const BLUE = '#3b82f6';
const GOLD = '#f59e0b';
const GOLD_TOWER = '#fcd34d';

// Glowing "city of towers": a grid of towers that slowly rise and fall like a skyline equalizer.
// Mostly blue, a few gold ones. Drawn as one InstancedMesh, so it stays light on phones.
function TowerCity({ size, spacing }) {
  const meshRef = useRef();
  const count = size * size;
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // base height + animation phase for every tower (fixed values, so the skyline is the same each visit)
  const towers = useMemo(() => {
    const list = [];
    const half = (size - 1) / 2;
    for (let ix = 0; ix < size; ix++) {
      for (let iz = 0; iz < size; iz++) {
        const i = ix * size + iz;
        const r = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;       // pseudo-random 0..1
        const dist = Math.hypot(ix - half, iz - half) / half;             // taller toward the middle
        list.push({
          x: (ix - half) * spacing, z: (iz - half) * spacing,
          h: 0.35 + r * 1.6 + Math.max(0, 1 - dist) * 1.6,
          phase: r * 6.28,
          gold: r > 0.86,
        });
      }
    }
    return list;
  }, [size, spacing]);

  useLayoutEffect(() => {
    const m = meshRef.current;
    if (!m) return;
    const c = new THREE.Color();
    towers.forEach((t, i) => m.setColorAt(i, c.set(t.gold ? GOLD_TOWER : BLUE)));
    m.instanceColor.needsUpdate = true;
  }, [towers]);

  useFrame(state => {
    const m = meshRef.current;
    if (!m) return;
    const time = state.clock.elapsedTime;
    towers.forEach((t, i) => {
      const h = t.h * (1 + 0.22 * Math.sin(time * 1.1 + t.phase));
      dummy.position.set(t.x, h / 2, t.z);
      dummy.scale.set(0.62, h, 0.62);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#ffffff" metalness={0.55} roughness={0.28} emissive="#1e3a8a" emissiveIntensity={0.45} />
    </instancedMesh>
  );
}

// Gold dust drifting upward above the city
function GoldDust({ count }) {
  const ref = useRef();
  const positions = useMemo(() => {
    const a = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      a[i * 3]     = (Math.random() - 0.5) * 16;
      a[i * 3 + 1] = Math.random() * 7;
      a[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    return a;
  }, [count]);

  useFrame((_, dt) => {
    const p = ref.current?.geometry.attributes.position;
    if (!p) return;
    for (let i = 0; i < count; i++) {
      let y = p.array[i * 3 + 1] + dt * 0.25;
      if (y > 7) y = 0;
      p.array[i * 3 + 1] = y;
    }
    p.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={GOLD} size={0.06} sizeAttenuation transparent opacity={0.85} depthWrite={false} />
    </points>
  );
}

// Whole scene: the city turns slowly, with a floor grid and a thin gold ring around it
function CityScene({ isMobile }) {
  const groupRef = useRef();
  const ringRef = useRef();
  const camera = useThree(s => s.camera);

  useLayoutEffect(() => { camera.lookAt(0, 0.4, 0); }, [camera]);

  useFrame(state => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) groupRef.current.rotation.y = t * 0.12;
    if (ringRef.current) ringRef.current.rotation.z = t * 0.2;
  });

  return (
    <group position={[0, -2.4, -3]}>
      <group ref={groupRef}>
        <TowerCity size={isMobile ? 9 : 13} spacing={isMobile ? 1.05 : 0.95} />
        <gridHelper args={[16, 32, BLUE, '#1d4ed8']} position={[0, 0.01, 0]} />
      </group>
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <torusGeometry args={[7.2, 0.035, 12, 120]} />
        <meshBasicMaterial color={GOLD} transparent opacity={0.9} />
      </mesh>
      <GoldDust count={isMobile ? 120 : 300} />
    </group>
  );
}

export default function Scene3D() {
  const wrapRef = useRef();
  const [visible, setVisible] = useState(true);
  const covered = useIntroCover();
  const isMobile = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 768px), (pointer: coarse)').matches, []);

  // stop rendering frames when the hero is scrolled out of view (saves a lot of work while scrolling)
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrapRef} style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}>
      <Canvas
        camera={{ position: [0, 3.2, 9.5], fov: 55 }}
        dpr={isMobile ? 1 : [1, 1.5]}
        gl={{ antialias: !isMobile, powerPreference: 'high-performance' }}
        // behind the intro: 'demand' draws one frame (so shaders are ready), then waits
        frameloop={covered ? 'demand' : !visible ? 'never' : isMobile ? 'demand' : 'always'}
        style={{ background: 'transparent', pointerEvents: 'none', touchAction: 'pan-y' }}
      >
        {/* phones: draw at 30 fps so scrolling stays smooth */}
        {/* behind the intro / during the fly-in: just 2 frames a second, so a fresh picture is ready */}
        <FpsCap fps={covered ? 2 : 30} active={covered || (visible && isMobile)} />
        <ambientLight intensity={1.1} />
        <pointLight position={[0, 6, 4]} intensity={45} color="#ffffff" />
        <pointLight position={[-6, 3, -4]} intensity={40} color="#fde68a" />
        <pointLight position={[6, 2, 2]} intensity={12} color={BLUE} />
        <Stars radius={90} depth={40} count={isMobile ? 500 : 1800} factor={3.5} saturation={0} fade speed={0.6} />
        <CityScene isMobile={isMobile} />
      </Canvas>
    </div>
  );
}
