'use client';

import { useMemo, useState } from 'react';
import { Check, ChefHat, Clock, Copy, Snowflake, Utensils, Wallet } from 'lucide-react';
import { buildWeeklyMealPrepGuide, formatMealPrepForClipboard } from '@/domain/meal-prep';
import type { NutritionPlan } from '@/domain/types';
import { SpotlightCard } from './SpotlightCard';

interface MealPrepStudioProps {
  nutrition: NutritionPlan;
  userName: string;
  variant: 'A' | 'B';
}

export function MealPrepStudio({ nutrition, userName, variant }: MealPrepStudioProps) {
  const guide = useMemo(() => buildWeeklyMealPrepGuide(nutrition, variant), [nutrition, variant]);
  const [doneStations, setDoneStations] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatMealPrepForClipboard(guide, userName));
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard indisponível
    }
  };

  return (
    <SpotlightCard glowColor="rgba(251, 191, 36, 0.14)" className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-amber-400">
            <ChefHat className="h-3.5 w-3.5" /> Prep de Domingo (Batch Cooking) · Cardápio {guide.variant}
          </span>
          <h2 className="mt-1 text-lg font-extrabold text-white">
            Roteiro de Marmitas da Semana &amp; Orçamento Estimado
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Organize toda a alimentação em um único bloco de ~{guide.totalPrepMinutes} min e elimine a fricção durante a semana.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-amber-300"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Roteiro Copiado!' : 'Copiar Roteiro p/ WhatsApp'}
        </button>
      </div>

      {/* RESUMO TEMPO, MARMITAS E ORÇAMENTO */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-3.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500">
            <span>Tempo de Prep</span>
            <Clock className="h-3.5 w-3.5 text-sky-400" />
          </div>
          <div className="mt-1 font-mono text-xl font-extrabold tabular-nums text-white">
            ~{guide.totalPrepMinutes} min
          </div>
          <div className="text-[10px] text-slate-500">1 sessão aos domingos</div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-3.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500">
            <span>Marmitas Base</span>
            <Utensils className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="mt-1 font-mono text-xl font-extrabold tabular-nums text-emerald-300">
            {guide.totalMarmitasPerWeek} potes
          </div>
          <div className="text-[10px] text-slate-500">Almoço + Jantar (7 dias)</div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-3.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500">
            <span>Custo Semanal*</span>
            <Wallet className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <div className="mt-1 font-mono text-xl font-extrabold tabular-nums text-amber-300">
            R$ {guide.estimatedWeeklyBrl}
          </div>
          <div className="text-[10px] text-slate-500">
            ~R$ {guide.estimatedDailyBrl.toFixed(2).replace('.', ',')}/dia
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-3.5">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500">
            <span>Projeção Mensal*</span>
            <Wallet className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="mt-1 font-mono text-xl font-extrabold tabular-nums text-white">
            R$ {guide.estimatedMonthlyBrl}
          </div>
          <div className="text-[10px] text-slate-500">*Estimativa média nacional</div>
        </div>
      </div>

      {/* ESTAÇÕES DE PREPARO */}
      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        {guide.stations.map((station) => {
          const isDone = !!doneStations[station.id];
          return (
            <div
              key={station.id}
              className={`rounded-2xl border p-4 transition ${
                isDone
                  ? 'border-emerald-500/40 bg-emerald-500/5 opacity-80'
                  : 'border-slate-800/90 bg-slate-950/75'
              }`}
            >
              <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 pb-3">
                <div>
                  <h3 className="text-sm font-extrabold text-white">{station.title}</h3>
                  <p className="text-[11px] text-slate-400">{station.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDoneStations((prev) => ({ ...prev, [station.id]: !prev[station.id] }))}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[10px] font-bold transition ${
                    isDone
                      ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-emerald-400'
                  }`}
                >
                  <Check className="h-3 w-3" /> {isDone ? 'Pronto' : `~${station.estimatedMinutes}m`}
                </button>
              </div>

              <ul className="mt-3 space-y-2.5 text-xs">
                {station.items.map((item) => (
                  <li key={item.foodId} className="rounded-xl border border-slate-800/70 bg-slate-900/60 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-white">{item.name}</strong>
                      <span className="font-mono text-[11px] font-extrabold tabular-nums text-emerald-300">
                        {item.weeklyDisplay}{' '}
                        <span className="font-normal text-slate-400">
                          ({item.portionsPerWeek}× {item.avgPortionG}g)
                        </span>
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{item.prepAction}</p>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {/* CONSERVAÇÃO & SEGURANÇA */}
      <div className="mt-4 rounded-2xl border border-sky-500/25 bg-sky-500/5 p-4 text-xs">
        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">
          <Snowflake className="h-3.5 w-3.5" /> Conservação &amp; Rotação Segura
        </div>
        <ul className="mt-2 space-y-1 text-[11px] text-slate-300">
          {guide.storageTips.map((tip, i) => (
            <li key={i}>• {tip}</li>
          ))}
        </ul>
      </div>
    </SpotlightCard>
  );
}
