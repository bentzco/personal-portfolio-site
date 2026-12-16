import { describe, expect, it, vi } from 'vitest';
import { createParticles, draw, particleCount, position } from '../../../src/lib/particles';

describe('particles', () => {
  it('count grows with the view but is capped', () => {
    expect(particleCount('rain', 400, 800)).toBeLessThan(particleCount('rain', 1280, 800));
    expect(particleCount('rain', 8000, 8000)).toBe(1200);
  });
  it('rain and snow always stay within reach of the view, however long it runs', () => {
    for (const kind of ['rain', 'snow'] as const)
      for (const p of createParticles(50))
        for (const t of [0, 3.3, 5000]) {
          const { x, y } = position(kind, p, t, 800, 600);
          expect(x).toBeGreaterThanOrEqual(-60);
          expect(x).toBeLessThanOrEqual(860);
          expect(y).toBeGreaterThanOrEqual(-60);
          expect(y).toBeLessThanOrEqual(660);
        }
  });
  it('they fall; stars do not move', () => {
    const p = { x: 0.5, y: 0.2, depth: 0.5, phase: 0 };
    expect(position('snow', p, 1, 800, 600).y).toBeGreaterThan(position('snow', p, 0, 800, 600).y);
    expect(position('stars', p, 9, 800, 600)).toEqual({ x: 400, y: 120 });
  });

  const fakeContext = () => {
    const calls = {
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
    };
    const ctx = { ...calls, globalAlpha: 1 };
    return { calls, ctx: ctx as unknown as CanvasRenderingContext2D };
  };

  it('draws every raindrop once, as a streak, after clearing the last frame', () => {
    const { calls, ctx } = fakeContext();
    draw(ctx, 'rain', createParticles(40), 1, 800, 600);
    expect(calls.clearRect).toHaveBeenCalledWith(0, 0, 800, 600);
    expect(calls.lineTo).toHaveBeenCalledTimes(40);
    expect(calls.arc).not.toHaveBeenCalled();
  });
  it('draws snow and stars as dots and leaves the canvas opaque for the next frame', () => {
    for (const kind of ['snow', 'stars'] as const) {
      const { calls, ctx } = fakeContext();
      draw(ctx, kind, createParticles(25), 1, 800, 600);
      expect(calls.arc).toHaveBeenCalledTimes(25);
      expect(ctx.globalAlpha).toBe(1);
    }
  });
});
