import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';

// Draws a 3D scene at most `fps` times per second (use with <Canvas frameloop="demand">).
// On phones 30 fps looks the same for slow, floating animations but halves the work,
// which leaves the phone free to keep page scrolling smooth.
export default function FpsCap({ fps = 30, active = true }) {
  const invalidate = useThree(s => s.invalidate);
  useEffect(() => {
    if (!active) return undefined;
    const gap = 1000 / fps;
    let raf = 0, last = 0;
    const loop = now => {
      raf = requestAnimationFrame(loop);
      if (now - last >= gap - 2) { last = now; invalidate(); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [fps, active, invalidate]);
  return null;
}
