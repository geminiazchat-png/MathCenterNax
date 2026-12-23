import { CSSProperties, useEffect, useState } from 'react';

interface Particle {
  id: number;
  glyph: string;
  color: string;
  tx: string;
  ty: string;
  rot: string;
  dur: string;
  size: string;
}

const GLYPHS = ['π', '∑', '√', '★', '✓', 'Δ', '∞', '◆', '●', 'α'];
const COLORS = [
  '#0284c7',
  '#0ea5e9',
  '#38bdf8',
  '#0d9488',
  '#10b981',
  '#4f46e5',
  '#f59e0b',
  '#f43f5e',
];

function createParticles(): Particle[] {
  return Array.from({ length: 28 }, (_, i) => {
    const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.25;
    const distance = 120 + Math.random() * 240;
    const tx = Math.cos(angle) * distance;
    const ty = Math.sin(angle) * distance - 50;
    return {
      id: i,
      glyph: GLYPHS[i % GLYPHS.length],
      color: COLORS[i % COLORS.length],
      tx: `${tx.toFixed(0)}px`,
      ty: `${ty.toFixed(0)}px`,
      rot: `${(Math.random() * 540 - 270).toFixed(0)}deg`,
      dur: `${(1.1 + Math.random() * 0.65).toFixed(2)}s`,
      size: i % 3 === 0 ? 'text-2xl' : 'text-lg',
    };
  });
}

export function ConfettiBurst({ trigger }: { trigger: number }) {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    if (trigger === 0) return;
    setParticles(createParticles());
    const timer = window.setTimeout(() => setParticles([]), 1900);
    return () => window.clearTimeout(timer);
  }, [trigger]);

  if (particles.length === 0) return null;

  return (
    <div className="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center overflow-hidden" aria-hidden="true">
      {particles.map((p) => {
        const style = {
          color: p.color,
          '--tx': p.tx,
          '--ty': p.ty,
          '--rot': p.rot,
          '--dur': p.dur,
        } as CSSProperties;
        return (
          <span
            key={`${trigger}-${p.id}`}
            className={`absolute font-mono font-bold ${p.size} animate-confetti-fly drop-shadow-sm`}
            style={style}
          >
            {p.glyph}
          </span>
        );
      })}
    </div>
  );
}
