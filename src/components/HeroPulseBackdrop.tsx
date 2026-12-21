'use client';

/**
 * Cena Cinética de Fundo no Hero:
 * - Linha de pulso ECG contínua em SVG (GPU stroke-dashoffset)
 * - Orbes luminosos suaves adaptados ao modo TAF (âmbar/esmeralda) ou Saúde (esmeralda/ciano)
 */
export function HeroPulseBackdrop({ mode }: { mode: 'taf' | 'saude' }) {
  const strokeColor = mode === 'taf' ? '#fbbf24' : '#34d399';
  const auraPrimary = mode === 'taf' ? 'bg-amber-500/18' : 'bg-emerald-500/18';
  const auraSecondary = mode === 'taf' ? 'bg-emerald-500/12' : 'bg-sky-500/15';

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
      <div className={`animate-aura-float absolute -right-16 -top-20 h-72 w-72 rounded-full blur-3xl ${auraPrimary}`} />
      <div className={`animate-aura-float absolute -bottom-24 left-1/3 h-64 w-64 rounded-full blur-3xl ${auraSecondary}`} />

      {/* Traçado ECG sutil na base do Hero */}
      <svg
        viewBox="0 0 600 80"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-16 w-full opacity-30"
      >
        <defs>
          <linearGradient id="ecgFade" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0" />
            <stop offset="25%" stopColor={strokeColor} stopOpacity="0.9" />
            <stop offset="75%" stopColor="#38bdf8" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0 55 L110 55 L125 46 L136 62 L148 16 L160 68 L172 48 L186 55 L320 55 L335 47 L346 61 L358 18 L370 67 L382 49 L396 55 L600 55"
          fill="none"
          stroke="url(#ecgFade)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-ecg-trace"
        />
      </svg>
    </div>
  );
}
