import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  opacity: number;
  opacityDelta: number;
  hue: number;
}

export default function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -9999, y: -9999 });
  const animFrameRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const PARTICLE_COUNT = 60;
    const REPEL_RADIUS = 140;
    const REPEL_STRENGTH = 0.7;
    const particles: Particle[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const colors = [
      { r: 6, g: 182, b: 212 },
      { r: 251, g: 146, b: 60 },
      { r: 251, g: 191, b: 36 },
      { r: 59, g: 130, b: 246 },
    ];

    const spawnParticle = (x?: number, y?: number): Particle => {
      const c = colors[Math.floor(Math.random() * colors.length)];
      return {
        x: x ?? Math.random() * window.innerWidth,
        y: y ?? Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.18,
        vy: -(Math.random() * 0.22 + 0.06),
        radius: Math.random() * 2.5 + 1,
        opacity: Math.random() * 0.3 + 0.08,
        opacityDelta: (Math.random() - 0.5) * 0.002,
        hue: c.r * 65536 + c.g * 256 + c.b,
      };
    };

    resize();
    for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(spawnParticle());

    const onMouseMove = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
    };

    const onMouseLeave = () => {
      mouseRef.current = { x: -9999, y: -9999 };
    };

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      particles.forEach((p, i) => {
        const dx = p.x - mx;
        const dy = p.y - my;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < REPEL_RADIUS && dist > 0) {
          const force = (REPEL_RADIUS - dist) / REPEL_RADIUS;
          p.vx += (dx / dist) * force * REPEL_STRENGTH * 0.04;
          p.vy += (dy / dist) * force * REPEL_STRENGTH * 0.04;
        }

        p.vx *= 0.985;
        p.vy = Math.min(p.vy * 0.985, -0.04);

        p.x += p.vx;
        p.y += p.vy;

        p.opacity += p.opacityDelta;
        if (p.opacity <= 0.05 || p.opacity >= 0.4) p.opacityDelta *= -1;

        if (p.y < -10 || p.x < -20 || p.x > canvas.width + 20) {
          particles[i] = spawnParticle(
            Math.random() * canvas.width,
            canvas.height + 10
          );
        }

        const r = (p.hue >> 16) & 0xFF;
        const g = (p.hue >> 8) & 0xFF;
        const b = p.hue & 0xFF;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r},${g},${b},${p.opacity})`;
        ctx.fill();
      });

      animFrameRef.current = requestAnimationFrame(tick);
    };

    tick();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseleave', onMouseLeave);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseleave', onMouseLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 1 }}
    />
  );
}
