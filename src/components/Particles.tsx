import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { createParticles, draw, particleCount } from '../lib/particles';
import type { ParticleKind } from '../lib/particles';
import styles from './Particles.module.css';

/** Rain, snow or twinkling stars on a canvas. Under reduced motion it draws one still frame. */
export function Particles({ kind }: { kind: ParticleKind }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let particles = createParticles(0);
    let width = 0;
    let height = 0;
    let frame = 0;
    const paint = (ms: number) => {
      draw(ctx, kind, particles, ms / 1000, width, height);
    };
    const resize = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = createParticles(particleCount(kind, width, height));
      paint(1000);
    });
    resize.observe(canvas);
    if (!still) {
      const loop = (ms: number) => {
        paint(ms);
        frame = requestAnimationFrame(loop);
      };
      frame = requestAnimationFrame(loop);
    }
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [kind, still]);

  return <canvas ref={ref} className={styles.canvas} />;
}
