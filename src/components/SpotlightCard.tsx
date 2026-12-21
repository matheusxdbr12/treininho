'use client';

interface SpotlightCardProps {
  children: React.ReactNode;
  backdrop?: React.ReactNode;
  className?: string;
  glowColor?: string;
  elevated?: boolean;
  hoverFloat?: boolean;
}

/**
 * Painel Tactix Matte:
 * - Superfície fosca de precisão (#111114 / #141418) com borda 1px limpa
 * - Zero halos neon borrados ou efeitos genéricos de vidro
 */
export function SpotlightCard({
  children,
  backdrop,
  className = '',
  elevated = false,
  hoverFloat = false,
}: SpotlightCardProps) {
  return (
    <div
      style={{ position: 'relative', overflow: 'hidden' }}
      className={`relative overflow-hidden rounded-xl ${
        elevated ? 'surface-elevated' : 'surface-card'
      } ${hoverFloat ? 'antigravity-hover' : ''} ${className}`}
    >
      {backdrop}
      <div style={{ position: 'relative', zIndex: 10 }} className="relative z-10">
        {children}
      </div>
    </div>
  );
}
