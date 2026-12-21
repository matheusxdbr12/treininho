'use client';

import type { HeartRateZone, ReadinessStatus, TafReadinessItem } from '@/domain/types';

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
    apto: { start: '#22c55e', end: '#16a34a', text: 'text-emerald-400' },
    evolucao: { start: '#f59e0b', end: '#d97706', text: 'text-amber-400' },
    critico: { start: '#ef4444', end: '#dc2626', text: 'text-rose-400' },
    saude: { start: '#ff5500', end: '#ff7a33', text: 'text-[#ff5500]' },
  } as const;

  const palette = colorMap[status];
  const gradId = `ring-grad-${status}-${size}`;

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ position: 'relative', width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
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
      <div
        className="absolute inset-0 flex flex-col items-center justify-center text-center"
        style={{ position: 'absolute', inset: 0 }}
      >
        <span className={`font-display text-3xl font-extrabold leading-none tracking-tight tabular-nums ${palette.text}`}>
          {label}
        </span>
        <span className="mt-1 max-w-[78%] text-[9px] font-semibold leading-tight uppercase tracking-wider text-slate-400">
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
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ position: 'relative', width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(148,163,184,0.12)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#ff5500"
          strokeWidth={stroke}
          strokeDasharray={`${Math.max(0, pLen - 2)} ${circ}`}
          strokeDashoffset={0}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#e4e4e7"
          strokeWidth={stroke}
          strokeDasharray={`${Math.max(0, cLen - 2)} ${circ}`}
          strokeDashoffset={-pLen}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#71717a"
          strokeWidth={stroke}
          strokeDasharray={`${Math.max(0, fLen - 2)} ${circ}`}
          strokeDashoffset={-(pLen + cLen)}
        />
      </svg>
      <div
        className="absolute inset-0 flex flex-col items-center justify-center text-center"
        style={{ position: 'absolute', inset: 0 }}
      >
        <span className="font-display text-2xl font-extrabold leading-none tabular-nums text-white">{kcal}</span>
        <span className="mt-0.5 font-mono text-[9px] uppercase tracking-wider text-zinc-400">kcal</span>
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
  );
}

/** Radar Poligonal SVG de Prontidão TAF (compara desempenho atual vs 100% da meta mínima) */
export function TafRadarChart({ items }: { items: TafReadinessItem[] }) {
  if (items.length < 3) return null;

  const size = 250;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 82;
  const n = items.length;

  const pointAt = (index: number, ratio: number) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / n;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const rings = [0.33, 0.66, 1.0];
  const dataPoints = items.map((it, i) => pointAt(i, Math.max(0.12, Math.min(1.0, it.readinessPct / 100))));
  const dataPolygon = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
        <defs>
          <radialGradient id="tafRadarFill" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(255,85,0,0.34)" />
            <stop offset="100%" stopColor="rgba(255,85,0,0.08)" />
          </radialGradient>
        </defs>

        {/* Anéis de referência (33%, 66%, 100% Meta) */}
        {rings.map((ratio, rIdx) => {
          const poly = items
            .map((_, i) => {
              const p = pointAt(i, ratio);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <polygon
              key={ratio}
              points={poly}
              fill="none"
              stroke={rIdx === 2 ? 'rgba(244,244,245,0.42)' : 'rgba(161,161,170,0.14)'}
              strokeWidth={rIdx === 2 ? 1.4 : 1}
              strokeDasharray={rIdx === 2 ? '4 3' : undefined}
            />
          );
        })}

        {/* Eixos radiais */}
        {items.map((_, i) => {
          const outer = pointAt(i, 1);
          return (
            <line
              key={i}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="rgba(161,161,170,0.14)"
              strokeWidth="1"
            />
          );
        })}

        {/* Área do Atleta */}
        <polygon
          points={dataPolygon}
          fill="url(#tafRadarFill)"
          stroke="#ff5500"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Pontos e rótulos */}
        {items.map((item, i) => {
          const p = dataPoints[i];
          const labelPt = pointAt(i, 1.24);
          const shortLabel = item.label.split('(')[0].trim().slice(0, 14);
          const dotColor =
            item.status === 'apto' ? '#22c55e' : item.status === 'evolucao' ? '#f59e0b' : '#ef4444';
          return (
            <g key={item.key}>
              <circle cx={p.x} cy={p.y} r="4.5" fill={dotColor} stroke="#09090b" strokeWidth="1.8" />
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-zinc-300 font-mono text-[9.5px] font-bold"
              >
                {shortLabel}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex items-center gap-4 font-mono text-[10px] text-zinc-400">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#ff5500]" /> Seu Nível Atual
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-3 border-t border-dashed border-zinc-400" /> 100% Índice Edital
        </span>
      </div>
    </div>
  );
}

/** Gráfico de Linha/Área SVG para Evolução de Peso e Simulados TAF */
export function TrendLineChart({
  points,
  targetValue,
  unit,
  color = '#ff5500',
}: {
  points: Array<{ label: string; value: number }>;
  targetValue?: number;
  unit: string;
  color?: string;
}) {
  if (points.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-950/50 text-xs text-slate-500">
        Registre seu primeiro simulado ou pesagem para visualizar o gráfico de evolução.
      </div>
    );
  }

  const width = 520;
  const height = 175;
  const padX = 36;
  const padY = 22;

  const allValues = [...points.map((p) => p.value), ...(targetValue !== undefined ? [targetValue] : [])];
  const minVal = Math.min(...allValues);
  const maxVal = Math.max(...allValues);
  const span = Math.max(1, maxVal - minVal);
  const yMin = minVal - span * 0.15;
  const yMax = maxVal + span * 0.15;

  const xOf = (idx: number) =>
    points.length === 1 ? width / 2 : padX + (idx / (points.length - 1)) * (width - padX * 2);
  const yOf = (val: number) => height - padY - ((val - yMin) / (yMax - yMin)) * (height - padY * 2);

  const coords = points.map((p, i) => ({ x: xOf(i), y: yOf(p.value), ...p }));
  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`
      : '';

  const targetY = targetValue !== undefined ? yOf(targetValue) : null;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-48 w-full overflow-visible">
      <defs>
        <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {/* Linha horizontal da meta */}
      {targetY !== null ? (
        <g>
          <line
            x1={padX}
            y1={targetY}
            x2={width - padX}
            y2={targetY}
            stroke="#fbbf24"
            strokeWidth="1.5"
            strokeDasharray="5 4"
          />
          <text x={width - padX} y={targetY - 5} textAnchor="end" className="fill-amber-300 font-mono text-[10px] font-bold">
            Meta: {targetValue} {unit}
          </text>
        </g>
      ) : null}

      {areaPath ? <path d={areaPath} fill="url(#trendGrad)" /> : null}
      {coords.length > 1 ? (
        <path d={linePath} fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      ) : null}

      {coords.map((c, idx) => (
        <g key={`${c.label}_${idx}`}>
          <circle cx={c.x} cy={c.y} r="5" fill={color} stroke="#060911" strokeWidth="2" />
          <text
            x={c.x}
            y={c.y - 10}
            textAnchor="middle"
            className="fill-white font-mono text-[10px] font-bold"
          >
            {c.value}
          </text>
          <text
            x={c.x}
            y={height - 4}
            textAnchor="middle"
            className="fill-slate-400 font-mono text-[9.5px]"
          >
            {c.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
