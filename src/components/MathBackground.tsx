import { CSSProperties, useEffect, useState } from 'react';

interface FloatingItem {
  symbol: string;
  left: string;
  top: string;
  size: string;
  color: string;
  opacity: number;
  duration: string;
  delay: string;
  parallax: number;
}

const FLOATING_SYMBOLS: FloatingItem[] = [
  { symbol: 'π', left: '4%', top: '12%', size: 'text-5xl', color: 'text-sky-400', opacity: 0.28, duration: '11s', delay: '0s', parallax: 18 },
  { symbol: '∑', left: '14%', top: '26%', size: 'text-4xl', color: 'text-indigo-400', opacity: 0.22, duration: '14s', delay: '-2s', parallax: 26 },
  { symbol: '∫', left: '8%', top: '62%', size: 'text-6xl', color: 'text-cyan-500', opacity: 0.2, duration: '15s', delay: '-4s', parallax: 16 },
  { symbol: '√x', left: '22%', top: '80%', size: 'text-3xl', color: 'text-teal-500', opacity: 0.24, duration: '12s', delay: '-1s', parallax: 22 },
  { symbol: '∞', left: '42%', top: '8%', size: 'text-5xl', color: 'text-sky-500', opacity: 0.22, duration: '13s', delay: '-3s', parallax: 14 },
  { symbol: 'Δ', left: '55%', top: '16%', size: 'text-3xl', color: 'text-violet-400', opacity: 0.24, duration: '10s', delay: '-5s', parallax: 28 },
  { symbol: 'α', left: '72%', top: '10%', size: 'text-4xl', color: 'text-sky-400', opacity: 0.26, duration: '12.5s', delay: '-2.5s', parallax: 20 },
  { symbol: 'β', left: '88%', top: '18%', size: 'text-4xl', color: 'text-teal-400', opacity: 0.24, duration: '14.5s', delay: '-1.5s', parallax: 24 },
  { symbol: 'f(x)', left: '91%', top: '42%', size: 'text-2xl', color: 'text-indigo-500', opacity: 0.22, duration: '16s', delay: '-6s', parallax: 18 },
  { symbol: 'x²', left: '82%', top: '70%', size: 'text-4xl', color: 'text-sky-500', opacity: 0.25, duration: '11.5s', delay: '-3.5s', parallax: 25 },
  { symbol: 'θ', left: '66%', top: '84%', size: 'text-5xl', color: 'text-cyan-500', opacity: 0.22, duration: '13.5s', delay: '-4.2s', parallax: 17 },
  { symbol: '±', left: '34%', top: '52%', size: 'text-4xl', color: 'text-sky-300', opacity: 0.3, duration: '10.5s', delay: '-2.8s', parallax: 20 },
  { symbol: '≠', left: '48%', top: '74%', size: 'text-3xl', color: 'text-amber-500', opacity: 0.2, duration: '13s', delay: '-5.5s', parallax: 15 },
  { symbol: 'sin θ', left: '26%', top: '15%', size: 'text-xl', color: 'text-cyan-600', opacity: 0.18, duration: '15.5s', delay: '-7s', parallax: 19 },
  { symbol: 'a²+b²=c²', left: '58%', top: '48%', size: 'text-lg', color: 'text-indigo-400', opacity: 0.16, duration: '18s', delay: '-4s', parallax: 12 },
  { symbol: 'log₂', left: '76%', top: '34%', size: 'text-2xl', color: 'text-teal-500', opacity: 0.2, duration: '14s', delay: '-2.2s', parallax: 21 },
  { symbol: '∠', left: '19%', top: '44%', size: 'text-4xl', color: 'text-sky-400', opacity: 0.22, duration: '12s', delay: '-6.5s', parallax: 24 },
  { symbol: '÷', left: '94%', top: '82%', size: 'text-5xl', color: 'text-indigo-300', opacity: 0.28, duration: '11s', delay: '-1.8s', parallax: 16 },
  { symbol: '×', left: '3%', top: '88%', size: 'text-4xl', color: 'text-rose-300', opacity: 0.26, duration: '13.5s', delay: '-3.1s', parallax: 22 },
  { symbol: '≤', left: '38%', top: '90%', size: 'text-3xl', color: 'text-sky-400', opacity: 0.24, duration: '12s', delay: '-4.8s', parallax: 18 },
  { symbol: 'λ', left: '62%', top: '28%', size: 'text-3xl', color: 'text-emerald-400', opacity: 0.22, duration: '15s', delay: '-0.8s', parallax: 26 },
  { symbol: 'lim', left: '46%', top: '36%', size: 'text-lg', color: 'text-sky-500', opacity: 0.16, duration: '17s', delay: '-5.2s', parallax: 14 },
  { symbol: 'y=kx+b', left: '6%', top: '38%', size: 'text-base', color: 'text-indigo-400', opacity: 0.18, duration: '19s', delay: '-3.6s', parallax: 12 },
  { symbol: '%', left: '84%', top: '56%', size: 'text-3xl', color: 'text-amber-400', opacity: 0.22, duration: '11.8s', delay: '-2.1s', parallax: 23 },
];

export function MathBackground() {
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setPointer({ x: nx, y: ny });
    };
    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, []);

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none bg-animated-sky"
      aria-hidden="true"
    >
      {/* Coordinate grid layer */}
      <div className="absolute inset-0 math-grid-pattern opacity-80" />

      {/* Traveling light sweeps along grid axes */}
      <div className="absolute top-[24%] left-0 h-[1.5px] w-48 bg-gradient-to-r from-transparent via-sky-400/70 to-transparent animate-sweep-x" />
      <div
        className="absolute top-[68%] left-0 h-[1.5px] w-64 bg-gradient-to-r from-transparent via-indigo-400/55 to-transparent animate-sweep-x"
        style={{ animationDelay: '-4.5s' }}
      />
      <div className="absolute left-[22%] top-0 w-[1.5px] h-48 bg-gradient-to-b from-transparent via-cyan-400/60 to-transparent animate-sweep-y" />
      <div
        className="absolute left-[78%] top-0 w-[1.5px] h-56 bg-gradient-to-b from-transparent via-teal-400/50 to-transparent animate-sweep-y"
        style={{ animationDelay: '-5.5s' }}
      />

      {/* Luminous multi-color orbs blending light blue, white, cyan, indigo, teal & subtle amber */}
      <div className="absolute -top-32 -left-24 h-[460px] w-[460px] rounded-full bg-sky-300/35 blur-3xl animate-orb-a" />
      <div className="absolute top-[18%] -right-28 h-[520px] w-[520px] rounded-full bg-cyan-200/40 blur-3xl animate-orb-b" />
      <div className="absolute -bottom-36 left-[18%] h-[440px] w-[440px] rounded-full bg-indigo-200/30 blur-3xl animate-orb-c" />
      <div className="absolute bottom-[12%] right-[14%] h-[360px] w-[360px] rounded-full bg-teal-200/30 blur-3xl animate-orb-a" style={{ animationDelay: '-7s' }} />
      <div className="absolute top-[48%] left-[44%] h-[280px] w-[280px] rounded-full bg-amber-100/40 blur-3xl animate-orb-b" style={{ animationDelay: '-3s' }} />

      {/* Rotating geometric SVG wireframes */}
      <svg
        className="absolute -top-16 right-[16%] w-72 h-72 text-sky-300/40 animate-spin-slow"
        viewBox="0 0 200 200"
        fill="none"
      >
        <circle cx="100" cy="100" r="88" stroke="currentColor" strokeWidth="1.2" strokeDasharray="6 8" />
        <polygon points="100,18 171,142 29,142" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="100" cy="100" r="46" stroke="currentColor" strokeWidth="1" />
      </svg>

      <svg
        className="absolute bottom-10 -left-16 w-80 h-80 text-indigo-300/35 animate-spin-reverse-slow"
        viewBox="0 0 200 200"
        fill="none"
      >
        <polygon points="100,16 174,58 174,142 100,184 26,142 26,58" stroke="currentColor" strokeWidth="1.2" />
        <polygon points="100,42 150,71 150,129 100,158 50,129 50,71" stroke="currentColor" strokeWidth="1" strokeDasharray="4 6" />
        <line x1="100" y1="16" x2="100" y2="184" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 5" />
      </svg>

      <svg
        className="absolute top-[42%] right-[3%] w-48 h-48 text-teal-300/40 animate-spin-slow"
        style={{ animationDuration: '34s' }}
        viewBox="0 0 160 160"
        fill="none"
      >
        <rect x="28" y="28" width="104" height="104" stroke="currentColor" strokeWidth="1.2" transform="rotate(15 80 80)" />
        <rect x="42" y="42" width="76" height="76" stroke="currentColor" strokeWidth="1" strokeDasharray="5 5" transform="rotate(45 80 80)" />
      </svg>

      {/* Bottom animated sine curve */}
      <svg
        className="absolute bottom-0 left-0 w-full h-36 text-sky-400/25"
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M0 90 C 180 20, 360 150, 540 85 C 720 20, 900 150, 1080 80 C 1260 15, 1380 120, 1440 90"
          stroke="currentColor"
          strokeWidth="2.5"
          className="animate-wave-dash"
        />
        <path
          d="M0 118 C 220 50, 420 155, 640 95 C 860 35, 1100 150, 1440 88"
          stroke="#6366f1"
          strokeOpacity="0.2"
          strokeWidth="2"
          className="animate-wave-dash"
          style={{ animationDuration: '12s', animationDirection: 'reverse' }}
        />
      </svg>

      {/* Floating mathematical symbols with mouse parallax */}
      {FLOATING_SYMBOLS.map((item, idx) => {
        const wrapperStyle: CSSProperties = {
          left: item.left,
          top: item.top,
          transform: `translate3d(${(pointer.x * item.parallax).toFixed(1)}px, ${(pointer.y * item.parallax).toFixed(1)}px, 0)`,
          transition: 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)',
        };
        const symbolStyle = {
          '--sym-opacity': item.opacity,
          '--drift-duration': item.duration,
          '--drift-delay': item.delay,
        } as CSSProperties;

        return (
          <div key={`${item.symbol}-${idx}`} className="absolute will-change-transform" style={wrapperStyle}>
            <span
              className={`inline-block font-mono font-semibold ${item.size} ${item.color} animate-math-drift`}
              style={symbolStyle}
            >
              {item.symbol}
            </span>
          </div>
        );
      })}
    </div>
  );
}
