export type ParticleKind = 'rain' | 'snow' | 'stars';

export interface Particle {
  x: number;
  y: number;
  /** 0 far away to 1 right in front of the viewer. */
  depth: number;
  /** Random offset so neighbours don't move in step. */
  phase: number;
}

const WIND = 0.16;

/** How many to draw: enough to fill the view, capped so big screens stay smooth. */
export function particleCount(kind: ParticleKind, width: number, height: number): number {
  const perPixel = { rain: 1 / 1500, snow: 1 / 3000, stars: 1 / 16000 }[kind];
  return Math.round(
    Math.min(width * height * perPixel, { rain: 1200, snow: 600, stars: 90 }[kind]),
  );
}

export function createParticles(count: number, random: () => number = Math.random): Particle[] {
  return Array.from({ length: count }, () => ({
    x: random(),
    y: random(),
    // Squaring keeps most of them far off, which is what gives the fall its depth.
    depth: random() ** 2,
    phase: random() * Math.PI * 2,
  }));
}

/** Where a particle is after `t` seconds, in pixels, wrapped so it re-enters from the top. */
export function position(
  kind: ParticleKind,
  p: Particle,
  t: number,
  width: number,
  height: number,
): { x: number; y: number } {
  if (kind === 'stars') return { x: p.x * width, y: p.y * height };
  const margin = 60;
  const h = height + margin * 2;
  const speed = kind === 'rain' ? 900 + 900 * p.depth : 34 + 80 * p.depth;
  const fallen = p.y * h + speed * t;
  const y = (fallen % h) - margin;
  const sway = kind === 'snow' ? Math.sin(t * 0.7 + p.phase) * (10 + 22 * p.depth) : 0;
  const drift = kind === 'rain' ? -y * WIND : t * (6 + 12 * p.depth);
  const w = width + margin * 2;
  const x = p.x * w + drift + sway;
  return { x: (((x % w) + w) % w) - margin, y };
}

export function draw(
  ctx: CanvasRenderingContext2D,
  kind: ParticleKind,
  particles: readonly Particle[],
  t: number,
  width: number,
  height: number,
): void {
  ctx.clearRect(0, 0, width, height);
  if (kind === 'rain') {
    ctx.lineCap = 'round';
    // Three passes, far to near, so each needs only one stroke call.
    for (const [from, to, size, alpha] of [
      [0, 0.2, 0.7, 0.26],
      [0.2, 0.6, 1.1, 0.34],
      [0.6, 1.01, 1.7, 0.42],
    ] as const) {
      ctx.beginPath();
      for (const p of particles) {
        if (p.depth < from || p.depth >= to) continue;
        const { x, y } = position(kind, p, t, width, height);
        const len = 12 + 30 * p.depth;
        ctx.moveTo(x, y);
        ctx.lineTo(x + len * WIND, y - len);
      }
      ctx.lineWidth = size;
      ctx.strokeStyle = `rgb(226 236 246 / ${alpha})`;
      ctx.stroke();
    }
    return;
  }
  for (const p of particles) {
    const { x, y } = position(kind, p, t, width, height);
    const twinkle =
      kind === 'stars' ? Math.max(0, Math.sin(t * (0.6 + p.depth) + p.phase)) ** 3 : 1;
    const r = kind === 'stars' ? 0.6 + 0.8 * p.depth : 1 + 3 * p.depth;
    ctx.globalAlpha = kind === 'stars' ? twinkle * 0.9 : 0.9 - 0.35 * p.depth;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
