'use client';

import { useMemo, useState } from 'react';
import { Award, RotateCcw, Target } from 'lucide-react';
import { computeTafCompositeScore } from '@/domain/taf-scoring';
import type { TafAssessment, TafMetricKey } from '@/domain/types';
import { SpotlightCard } from './SpotlightCard';

interface TafScoreSimulatorProps {
  taf: TafAssessment;
}

export function TafScoreSimulator({ taf }: TafScoreSimulatorProps) {
  const [overrides, setOverrides] = useState<Partial<Record<TafMetricKey, number>>>({});
  const result = useMemo(() => computeTafCompositeScore(taf, overrides), [taf, overrides]);
  const hasChanges = Object.keys(overrides).length > 0;

  const avgPct = Math.min(100, Math.round((result.compositeAverage / result.maxPossibleAverage) * 100));
  const cutPct = Math.min(100, Math.round((result.requiredAverage / result.maxPossibleAverage) * 100));

  return (
    <SpotlightCard
      elevated
      glowColor={result.approved ? 'rgba(16, 185, 129, 0.16)' : 'rgba(251, 191, 36, 0.16)'}
      className="p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#ff5500]">
            <Award className="h-3.5 w-3.5" /> Simulador de Nota Composta · Banca {result.examName}
          </span>
          <h2 className="font-display mt-1 text-2xl font-bold uppercase tracking-wide text-white">
            Simule sua Nota Final (0,0 a 5,0) &amp; Melhor ROI
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Arraste qualquer prova para testar cenários — mínimo por prova: <strong className="text-slate-200">2,0 pts</strong> ·
            corte da média composta: <strong className="text-amber-300">{result.requiredAverage.toFixed(1)} pts</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-xl border px-3 py-1.5 font-mono text-[11px] font-extrabold uppercase ${
              result.approved
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-400/50 bg-rose-500/15 text-rose-200'
            }`}
          >
            {result.verdictLabel}
          </span>
          {hasChanges ? (
            <button
              type="button"
              onClick={() => setOverrides({})}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Resetar
            </button>
          ) : null}
        </div>
      </div>

      {/* BARRA DE MÉDIA COMPOSTA + LINHA DE CORTE */}
      <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-xs font-bold text-slate-300">Média Composta Simulada</span>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-white">
            {result.compositeAverage.toFixed(2).replace('.', ',')}{' '}
            <span className="text-xs font-normal text-slate-400">/ 5,00 pts</span>
          </div>
        </div>

        <div className="relative mt-3 h-3 overflow-hidden rounded-full bg-slate-800">
          <div
            style={{ width: `${avgPct}%` }}
            className={`h-full rounded-full transition-all duration-300 ${
              result.approved
                ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                : 'bg-gradient-to-r from-rose-500 to-amber-400'
            }`}
          />
          <div
            title={`Linha de corte: ${result.requiredAverage.toFixed(1)} pts`}
            style={{ left: `${cutPct}%` }}
            className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_8px_#ffffff]"
          />
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-500">
          <span>0,0</span>
          <span className="text-amber-300">Corte {result.requiredAverage.toFixed(1)}</span>
          <span>5,0 (Gabarito)</span>
        </div>

        {/* ROI TÁTICO */}
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#ff5500]/35 bg-[#ff5500]/10 px-3 py-2 text-xs text-zinc-100">
          <Target className="mt-0.5 h-4 w-4 shrink-0 text-[#ff5500]" />
          <span>{result.bestRoiTip}</span>
        </div>
      </div>

      {/* SLIDERS POR PROVA */}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {result.items.map((item) => (
          <div
            key={item.key}
            className={`rounded-2xl border p-3.5 transition ${
              item.eliminated
                ? 'border-rose-500/40 bg-rose-500/5'
                : item.points >= 3.5
                  ? 'border-emerald-500/35 bg-slate-950/75'
                  : 'border-amber-500/35 bg-slate-950/75'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-white">{item.label}</div>
                <div className="mt-0.5 font-mono text-[10px] tabular-nums text-slate-400">
                  Mín: {item.minimumTarget} · Seg: {item.safeTarget} · Ref 5.0: {item.maxRefTarget} {item.unit}
                </div>
              </div>
              <span
                className={`rounded-lg border px-2 py-0.5 font-mono text-xs font-extrabold tabular-nums ${
                  item.eliminated
                    ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                    : item.points >= 3.5
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                      : 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                }`}
              >
                {item.points.toFixed(1).replace('.', ',')} pts
              </span>
            </div>

            <div className="mt-2.5 flex items-center gap-3">
              <input
                type="range"
                min={item.sliderMin}
                max={item.sliderMax}
                step={item.sliderStep}
                value={item.simulatedValue}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setOverrides((prev) => ({ ...prev, [item.key]: val }));
                }}
                aria-label={`Simular marca em ${item.label}`}
                className="flex-1"
              />
              <span className="min-w-[74px] text-right font-mono text-xs font-extrabold tabular-nums text-white">
                {item.simulatedValue} {item.unit}
              </span>
            </div>

            {item.eliminated ? (
              <div className="mt-1.5 inline-flex items-center gap-1 font-mono text-[10px] font-bold text-rose-300">
                <Target className="h-3 w-3" /> Abaixo do índice eliminatório (&lt; 2,0 pts)
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </SpotlightCard>
  );
}
