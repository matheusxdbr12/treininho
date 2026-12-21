'use client';

/**
 * Fundo geométrico sutil Tactix Matte:
 * - Apenas uma linha de graduação técnica discreta (estilo régua de instrumento Garmin/Braun)
 * - Zero orbes neon borrados, zero ECG genérico
 */
export function HeroPulseBackdrop({ mode }: { mode: 'taf' | 'saude' }) {
  const accent = mode === 'taf' ? '#FF5500' : '#FF5500';
  return (
    <div
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}
    >
      {/* Filete de assinatura Laranja Cronômetro no topo esquerdo */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 3,
          backgroundColor: accent,
        }}
      />
      {/* Escala milimetrada sutil no rodapé do painel */}
      <svg
        viewBox="0 0 600 18"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          width: '100%',
          height: 14,
          opacity: 0.22,
        }}
      >
        {Array.from({ length: 61 }).map((_, i) => {
          const x = i * 10;
          const major = i % 5 === 0;
          return (
            <line
              key={i}
              x1={x}
              y1={major ? 4 : 10}
              x2={x}
              y2={18}
              stroke={major ? accent : '#52525b'}
              strokeWidth={major ? 1.2 : 0.8}
            />
          );
        })}
      </svg>
    </div>
  );
}
