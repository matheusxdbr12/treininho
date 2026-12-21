'use client';

import { useState } from 'react';
import { Calculator, Gauge } from 'lucide-react';
import { estimateVo2FromCooper } from '@/domain/physiology';
import type { GeneratedPlan } from '@/domain/types';

export function WhatIfSimulator({ plan }: { plan: GeneratedPlan }) {
  const { profile, physiology } = plan;
  const [kcalDelta, setKcalDelta] = useState(physiology.calorieDeltaKcal);
  const [cooperDist, setCooperDist] = useState(
    profile.tafCurrentScores?.corrida_12min_m || (profile.sex === 'masculino' ? 2300 : 1900)
  );

  // 7700 kcal ≈ 1 kg de tecido adiposo (estimativa educacional de tendência)
  const weeklyKgDelta = (kcalDelta * 7) / 7700;
  const weight4w = Number((profile.weightKg + weeklyKgDelta * 4).toFixed(1));
  const weight12w = Number((profile.weightKg + weeklyKgDelta * 12).toFixed(1));

  const vo2 = estimateVo2FromCooper(cooperDist, profile.sex);
  const minPerKm = 12 / (cooperDist / 1000);
  const pMin = Math.floor(minPerKm);
  const pSec = Math.round((minPerKm - pMin) * 60);
  const paceStr = pSec === 60 ? `${pMin + 1}:00 /km` : `${pMin}:${String(pSec).padStart(2, '0')} /km`;
  const lap400s = Math.round((720 / cooperDist) * 400);

  return (
    <section className="surface-card rounded-3xl border border-slate-800/90 p-6">
      <div className="flex items-center justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-sky-400">
            <Calculator className="h-3.5 w-3.5" /> Laboratório Interativo
          </span>
          <h2 className="mt-1 text-base font-extrabold text-white">Simulador &ldquo;E Se...&rdquo; (Projeção Corporal &amp; Cooper/VO2)</h2>
        </div>
        <Gauge className="h-4 w-4 text-sky-400" />
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {/* Simulador Calórico */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200">Ajuste Calórico Diário</span>
            <span className="font-mono font-extrabold tabular-nums text-emerald-300">
              {kcalDelta >= 0 ? `+${kcalDelta}` : kcalDelta} kcal ({physiology.tdeeKcal + kcalDelta} kcal/dia)
            </span>
          </div>
          <input
            type="range"
            min={-500}
            max={400}
            step={50}
            value={kcalDelta}
            onChange={(e) => setKcalDelta(Number(e.target.value))}
            className="mt-3 w-full"
          />
          <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono text-xs tabular-nums">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2">
              <div className="text-[10px] text-slate-500">Hoje</div>
              <div className="font-extrabold text-white">{profile.weightKg} kg</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2">
              <div className="text-[10px] text-slate-500">Em 4 sem</div>
              <div className="font-extrabold text-sky-300">{weight4w} kg</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2">
              <div className="text-[10px] text-slate-500">Em 12 sem</div>
              <div className="font-extrabold text-emerald-300">{weight12w} kg</div>
            </div>
          </div>
        </div>

        {/* Simulador Cooper -> VO2 & Pace */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200">Corrida 12 min (Cooper)</span>
            <span className="font-mono font-extrabold tabular-nums text-amber-300">{cooperDist} metros</span>
          </div>
          <input
            type="range"
            min={1400}
            max={3400}
            step={50}
            value={cooperDist}
            onChange={(e) => setCooperDist(Number(e.target.value))}
            className="mt-3 w-full"
          />
          <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono text-xs tabular-nums">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2">
              <div className="text-[10px] text-slate-500">Pace Alvo</div>
              <div className="font-extrabold text-white">{paceStr}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2">
              <div className="text-[10px] text-slate-500">Volta 400m</div>
              <div className="font-extrabold text-amber-300">{lap400s} s</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2">
              <div className="text-[10px] text-slate-500">VO2 Máx</div>
              <div className="font-extrabold text-emerald-300">{vo2.vo2Max}</div>
            </div>
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-400">{vo2.classification}</p>
        </div>
      </div>
    </section>
  );
}
