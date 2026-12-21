'use client';

import { useRef } from 'react';

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
  elevated?: boolean;
  hoverFloat?: boolean;
}

/**
 * Spatial UI Card (antigravity-design-expert):
 * - Halo radial acompanha o ponteiro via CSS vars (--mx, --my) sem re-renderizar o React
 * - Óptica de vidro especular (.surface-card / .surface-elevated)
 */
export function SpotlightCard({
  children,
  className = '',
  glowColor = 'rgba(16, 185, 129, 0.14)',
  elevated = false,
  hoverFloat = false,
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={ref}
      onPointerMove={handlePointerMove}
      className={`group relative overflow-hidden rounded-3xl ${
        elevated ? 'surface-elevated' : 'surface-card'
      } ${hoverFloat ? 'antigravity-hover' : ''} ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px rounded-3xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(360px circle at var(--mx, 50%) var(--my, 50%), ${glowColor}, transparent 65%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
