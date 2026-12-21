'use client';

import type { HeartRateZone, ReadinessStatus } from '@/domain/types';

interface ReadinessRingProps {
  pct: number;
  label: string;
  sublabel: string;
  status: ReadinessStatus | 'saude';
  size?: number;
}

export function ReadinessRing({ pct, label, sublabel, status, size = 128 }: ReadinessRingProps) {
  const clamped = Math.max(0, Math.min(100, pct));
  const stroke = 10;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - clamped / 100);

  const colorMap = {
    apto: { start: '#34d399', end: '#10b981', text: 'text-emerald-300' },
    evolucao: { start: '#fbbf24', end: '#f59e0b', text: 'text-amber-300' },
    critico: { start: '#fb7185', end: '#f43f5e', text: 'text-rose-300' },
    saude: { start: '#38bdf8', end: '#10b981', text: 'text-sky-300' },
  } as const;

  const palette = colorMap[status];
  const gradId = `ring-grad-${status}-${size}`;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.start} />
            <stop offset="100%" stopColor={palette.end} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(148,163,184,0.14)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`text-2xl font-extrabold tracking-tight tabular-nums ${palette.text}`}>{label}</span>
        <span className="mt-0.5 max-w-[80%] text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          {sublabel}
        </span>
      </div>
    </div>
  );
}

interface MacroDonutProps {
  kcal: number;
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
  size?: number;
}

export function MacroDonut({ kcal, proteinPct, carbsPct, fatPct, size = 112 }: MacroDonutProps) {
  const stroke = 11;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;

  const pLen = (proteinPct / 100) * circ;
  const cLen = (carbsPct / 100) * circ;
  const fLen = (fatPct / 100) * circ;

  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(148,163,184,0.12)"
          strokeWidth={stroke}
        />
        {/* Proteína — Esmeralda */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#10b981"
          strokeWidth={stroke}
          strokeDasharray={`${Math.max(0, pLen - 2)} ${circ}`}
          strokeDashoffset={0}
        />
        {/* Carboidrato — Ciano */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#38bdf8"
          strokeWidth={stroke}
          strokeDasharray={`${Math.max(0, cLen - 2)} ${circ}`}
          strokeDashoffset={-pLen}
        />
        {/* Gordura — Âmbar */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#f59e0b"
          strokeWidth={stroke}
          strokeDasharray={`${Math.max(0, fLen - 2)} ${circ}`}
          strokeDashoffset={-(pLen + cLen)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-lg font-extrabold leading-none tabular-nums text-white">{kcal}</span>
        <span className="mt-1 font-mono text-[9px] uppercase tracking-wider text-slate-400">kcal/dia</span>
      </div>
    </div>
  );
}

interface HeartZoneSpectrumProps {
  zones: HeartRateZone[];
}

export function HeartZoneSpectrum({ zones }: HeartZoneSpectrumProps) {
  const colors = [
    'from-slate-500 to-slate-400',
    'from-emerald-500 to-emerald-400',
    'from-sky-500 to-cyan-400',
    'from-amber-500 to-orange-400',
    'from-rose-500 to-pink-500',
  ];

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-5 gap-1">
        {zones.map((z, idx) => (
          <div key={z.zone} className="space-y-1">
            <div className={`h-2 rounded-full bg-gradient-to-r ${colors[idx]}`} />
            <div className="flex items-center justify-between font-mono text-[10px] tabular-nums">
              <span className="font-bold text-slate-300">Z{z.zone}</span>
              <span className="text-slate-500">{z.minBpm}–{z.maxBpm}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
