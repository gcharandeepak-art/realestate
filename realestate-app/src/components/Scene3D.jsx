import React, { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Stars, MeshDistortMaterial, Sphere } from '@react-three/drei';
import * as THREE from 'three';
import FpsCap from './FpsCap';
import { useIntroCover } from '../utils/introCover';

// Animated 3D House
function House3D({ position, scale = 1 }) {
  const groupRef = useRef();
  
  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.3;
    }
  });

  return (
    <Float speed={2} rotationIntensity={0.5} floatIntensity={1}>
      <group ref={groupRef} position={position} scale={scale}>
        {/* House Body */}
        <mesh position={[0, 0, 0]} castShadow>
          <boxGeometry args={[2, 1.5, 1.5]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.3} roughness={0.4} />
        </mesh>
        {/* Roof */}
        <mesh position={[0, 1.3, 0]} castShadow>
          <coneGeometry args={[1.6, 1.2, 4]} />
          <meshStandardMaterial color="#ef4444" metalness={0.2} roughness={0.5} />
        </mesh>
        {/* Door */}
        <mesh position={[0, -0.3, 0.76]}>
          <boxGeometry args={[0.4, 0.8, 0.05]} />
          <meshStandardMaterial color="#92400e" />
        </mesh>
        {/* Windows */}
        <mesh position={[-0.6, 0.2, 0.76]}>
          <boxGeometry args={[0.4, 0.4, 0.05]} />
          <meshStandardMaterial color="#bfdbfe" metalness={0.8} roughness={0.1} />
        </mesh>
        <mesh position={[0.6, 0.2, 0.76]}>
          <boxGeometry args={[0.4, 0.4, 0.05]} />
          <meshStandardMaterial color="#bfdbfe" metalness={0.8} roughness={0.1} />
        </mesh>
        {/* Ground */}
        <mesh position={[0, -0.9, 0]} receiveShadow>
          <cylinderGeometry args={[1.5, 1.5, 0.1, 32]} />
          <meshStandardMaterial color="#16a34a" metalness={0.1} roughness={0.8} />
        </mesh>
      </group>
    </Float>
  );
}

// Floating land plots
function LandPlot({ position }) {
  const meshRef = useRef();
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.005;
    }
  });

  return (
    <Float speed={1.5} floatIntensity={0.5}>
      <mesh ref={meshRef} position={position}>
        <boxGeometry args={[1.2, 0.1, 1.2]} />
        <meshStandardMaterial color="#22c55e" metalness={0.2} roughness={0.6} />
      </mesh>
    </Float>
  );
}

// Glowing orbs
function GlowOrb({ position, color }) {
  const meshRef = useRef();
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 2) * 0.1);
    }
  });

  return (
    <Sphere ref={meshRef} position={position} args={[0.3, 32, 32]}>
      <MeshDistortMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.5}
        distort={0.4}
        speed={3}
        transparent
        opacity={0.8}
      />
    </Sphere>
  );
}

// Rotating ring
function Ring({ position }) {
  const ringRef = useRef();
  
  useFrame((state) => {
    if (ringRef.current) {
      ringRef.current.rotation.x = state.clock.elapsedTime * 0.5;
      ringRef.current.rotation.z = state.clock.elapsedTime * 0.3;
    }
  });

  return (
    <mesh ref={ringRef} position={position}>
      <torusGeometry args={[2, 0.05, 16, 100]} />
      <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.5} />
    </mesh>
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
        camera={{ position: [0, 2, 8], fov: 60 }}
        dpr={isMobile ? 1 : [1, 1.5]}
        gl={{ antialias: !isMobile, powerPreference: 'high-performance' }}
        // behind the intro: 'demand' draws one frame (so shaders are ready), then waits
        frameloop={covered ? 'demand' : !visible ? 'never' : isMobile ? 'demand' : 'always'}
        style={{ background: 'transparent', pointerEvents: 'none', touchAction: 'pan-y' }}
      >
        {/* phones: draw at 30 fps so scrolling stays smooth */}
        {/* behind the intro / during the fly-in: just 2 frames a second, so a fresh picture is ready */}
        <FpsCap fps={covered ? 2 : 30} active={covered || (visible && isMobile)} />
        {/* Lighting */}
        <ambientLight intensity={0.4} />
        <pointLight position={[5, 5, 5]} intensity={1.5} color="#f59e0b" />
        <pointLight position={[-5, 3, -5]} intensity={1} color="#ef4444" />
        <pointLight position={[0, -3, 0]} intensity={0.5} color="#3b82f6" />
        
        {/* Stars background */}
        <Stars radius={100} depth={50} count={isMobile ? 800 : 3000} factor={4} saturation={0} fade speed={1} />
        
        {/* Main 3D House */}
        <House3D position={[0, 0, 0]} scale={1.2} />
        
        {/* Side houses */}
        <House3D position={[-5, -1, -3]} scale={0.6} />
        <House3D position={[5, -1, -3]} scale={0.6} />
        
        {/* Land plots */}
        <LandPlot position={[-3, -2, 2]} />
        <LandPlot position={[3, -2, 2]} />
        
        {/* Glowing orbs */}
        <GlowOrb position={[-4, 2, -1]} color="#f59e0b" />
        <GlowOrb position={[4, 2, -1]} color="#ef4444" />
        <GlowOrb position={[0, 3, -4]} color="#3b82f6" />
        
        {/* Decorative rings */}
        <Ring position={[0, 0, 0]} />
      </Canvas>
    </div>
  );
}
