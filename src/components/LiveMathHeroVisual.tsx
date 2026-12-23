import { useEffect, useState } from 'react';

/**
 * Pure animated inline SVG mathematical visualization (no images):
 * shows a live moving unit circle vector synchronized with a sine wave.
 */
export function LiveMathHeroVisual() {
  const [angle, setAngle] = useState(0.65);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      setAngle((prev) => (prev + dt * 0.9) % (Math.PI * 2));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const cx = 78;
  const cy = 78;
  const r = 52;
  const px = cx + r * Math.cos(angle);
  const py = cy - r * Math.sin(angle);

  // Build sine wave path starting right of the unit circle
  const waveStartX = 162;
  const waveWidth = 220;
  const points: string[] = [];
  for (let i = 0; i <= 55; i++) {
    const t = i / 55;
    const x = waveStartX + t * waveWidth;
    const y = cy - Math.sin(angle - t * Math.PI * 2.2) * r;
    points.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  const wavePath = points.join(' ');

  const cosVal = Math.cos(angle).toFixed(2);
  const sinVal = Math.sin(angle).toFixed(2);
  const deg = Math.round((angle * 180) / Math.PI);

  return (
    <div className="relative rounded-2xl bg-white/75 backdrop-blur-md border border-sky-200/80 p-4 sm:p-5 shadow-[0_14px_40px_-20px_rgba(2,132,199,0.28)] overflow-hidden">
      <div className="flex items-center justify-between gap-4 mb-2 text-xs font-mono text-slate-600 tabular-nums">
        <span className="font-semibold text-sky-700">y = sin(θ)</span>
        <div className="flex items-center gap-3">
          <span>θ = {deg}°</span>
          <span aria-hidden="true">·</span>
          <span className="text-indigo-600">cos {cosVal}</span>
          <span aria-hidden="true">·</span>
          <span className="text-teal-600">sin {sinVal}</span>
        </div>
      </div>

      <svg
        viewBox="0 0 400 156"
        className="w-full h-36 sm:h-40 overflow-visible"
        role="img"
        aria-label="Canlı triqonometrik çevrə və sinus dalğası animasiyası"
      >
        <defs>
          <linearGradient id="sineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0ea5e9" />
            <stop offset="50%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#14b8a6" />
          </linearGradient>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Subtle axes */}
        <line x1="14" y1={cy} x2="390" y2={cy} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />
        <line x1={cx} y1="12" x2={cx} y2="144" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />
        <line x1={waveStartX} y1="16" x2={waveStartX} y2="140" stroke="#bae6fd" strokeWidth="1.2" />

        {/* Unit circle */}
        <circle cx={cx} cy={cy} r={r} fill="rgba(224,242,254,0.38)" stroke="#0284c7" strokeWidth="1.8" />
        {/* Angle arc sector */}
        <circle cx={cx} cy={cy} r={r + 8} fill="none" stroke="#818cf8" strokeWidth="0.9" strokeDasharray="4 6" className="animate-spin-slow" style={{ transformOrigin: `${cx}px ${cy}px` }} />

        {/* Projection triangle */}
        <line x1={cx} y1={cy} x2={px} y2={cy} stroke="#6366f1" strokeWidth="2.4" />
        <line x1={px} y1={cy} x2={px} y2={py} stroke="#0d9488" strokeWidth="2.4" />
        <line x1={cx} y1={cy} x2={px} y2={py} stroke="#0284c7" strokeWidth="2.2" />

        {/* Horizontal projection guide to sine wave */}
        <line x1={px} y1={py} x2={waveStartX} y2={py} stroke="#0d9488" strokeWidth="1.2" strokeDasharray="4 4" strokeOpacity="0.85" />

        {/* Sine wave */}
        <path
          d={`${wavePath} L${waveStartX + waveWidth},${cy} L${waveStartX},${cy} Z`}
          fill="url(#areaGrad)"
        />
        <path
          d={wavePath}
          fill="none"
          stroke="url(#sineGrad)"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Active moving points */}
        <circle cx={px} cy={py} r="8" fill="#0ea5e9" fillOpacity="0.22" />
        <circle cx={px} cy={py} r="4.5" fill="#0284c7" stroke="#ffffff" strokeWidth="1.8" />
        <circle cx={waveStartX} cy={py} r="7.5" fill="#14b8a6" fillOpacity="0.24" />
        <circle cx={waveStartX} cy={py} r="4.5" fill="#0d9488" stroke="#ffffff" strokeWidth="1.8" />
        <circle cx={cx} cy={cy} r="2.8" fill="#0f172a" />

        {/* Small clean math labels */}
        <text x="20" y="22" className="fill-slate-400 font-mono text-[10px]">r = 1</text>
        <text x={waveStartX + 8} y="22" className="fill-sky-600 font-mono text-[10px]">sin dalğası</text>
      </svg>
    </div>
  );
}
