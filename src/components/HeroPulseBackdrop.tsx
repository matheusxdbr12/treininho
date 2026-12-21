'use client';

/**
 * Cena Cinética de Fundo no Hero:
 * - Linha de pulso ECG sutil na base do card (posicionamento absoluto blindado)
 * - Orbes luminosos suaves adaptados ao modo TAF (âmbar/esmeralda) ou Saúde (esmeralda/ciano)
 */
export function HeroPulseBackdrop({ mode }: { mode: 'taf' | 'saude' }) {
  const strokeColor = mode === 'taf' ? '#fbbf24' : '#34d399';
  const auraPrimary = mode === 'taf' ? 'rgba(245, 158, 11, 0.16)' : 'rgba(16, 185, 129, 0.16)';
  const auraSecondary = mode === 'taf' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(56, 189, 248, 0.14)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}
    >
      <div
        className="animate-aura-float rounded-full blur-3xl"
        style={{
          position: 'absolute',
          right: -64,
          top: -80,
          width: 260,
          height: 260,
          background: auraPrimary,
        }}
      />
      <div
        className="animate-aura-float rounded-full blur-3xl"
        style={{
          position: 'absolute',
          bottom: -90,
          left: '32%',
          width: 240,
          height: 240,
          background: auraSecondary,
        }}
      />

      {/* Traçado ECG discreto ancorado na base do Hero */}
      <svg
        viewBox="0 0 600 80"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          width: '100%',
          height: 54,
          opacity: 0.24,
        }}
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
