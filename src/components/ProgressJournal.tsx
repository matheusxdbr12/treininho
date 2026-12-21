'use client';

import { useState } from 'react';
import { ArrowUpRight, Plus, Trash2, TrendingUp } from 'lucide-react';
import type { GeneratedPlan, TafMetricKey } from '@/domain/types';
import type { ProgressLogEntry } from '@/lib/storage';
import { TrendLineChart } from './TelemetryCharts';

interface ProgressJournalProps {
  plan: GeneratedPlan;
  logs: ProgressLogEntry[];
  onAddLog: (entry: Omit<ProgressLogEntry, 'id'>) => void;
  onDeleteLog: (id: string) => void;
  onSyncLatestToProfile: (entry: ProgressLogEntry) => void;
}

export function ProgressJournal({
  plan,
  logs,
  onAddLog,
  onDeleteLog,
  onSyncLatestToProfile,
}: ProgressJournalProps) {
  const { profile, tafAssessment } = plan;
  const activeTests = tafAssessment?.items ?? [];

  const [weightKg, setWeightKg] = useState(String(profile.weightKg));
  const [note, setNote] = useState('');
  const [scoresDraft, setScoresDraft] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const t of activeTests) {
      if (t.current !== null) init[t.key] = String(t.current);
    }
    return init;
  });
  const [chartMetric, setChartMetric] = useState<'weightKg' | TafMetricKey>(
    activeTests[0]?.key ?? 'weightKg'
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedScores: Partial<Record<TafMetricKey, number>> = {};
    for (const t of activeTests) {
      const raw = scoresDraft[t.key];
      if (raw && raw.trim() !== '') {
        const val = Number(raw.replace(',', '.'));
        if (Number.isFinite(val) && val >= 0) parsedScores[t.key] = val;
      }
    }
    onAddLog({
      dateIso: new Date().toISOString(),
      weightKg: Number(weightKg.replace(',', '.')) || profile.weightKg,
      note: note.trim() || 'Simulado / Checkpoint quinzenal',
      scores: parsedScores,
    });
    setNote('');
  };

  // Monta pontos cronológicos (mais antigo → mais recente) para o gráfico SVG
  const chronological = [...logs].reverse();
  const selectedTest = activeTests.find((t) => t.key === chartMetric);
  const chartPoints = chronological
    .map((entry) => {
      const label = new Date(entry.dateIso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      const val = chartMetric === 'weightKg' ? entry.weightKg : entry.scores[chartMetric];
      return typeof val === 'number' && Number.isFinite(val) ? { label, value: val } : null;
    })
    .filter((p): p is { label: string; value: number } => p !== null);

  return (
    <div className="space-y-6">
      {/* GRÁFICO DE TENDÊNCIA */}
      <section className="surface-card rounded-3xl border border-slate-800/90 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-400">
              <TrendingUp className="h-3.5 w-3.5" /> Curva de Evolução Real
            </span>
            <h2 className="mt-1 text-lg font-extrabold text-white">Diário de Simulados &amp; Medidas</h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setChartMetric('weightKg')}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                chartMetric === 'weightKg'
                  ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                  : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
              }`}
            >
              Peso (kg)
            </button>
            {activeTests.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setChartMetric(t.key)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                  chartMetric === t.key
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                {t.label.split('(')[0].trim()}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <TrendLineChart
            points={chartPoints}
            targetValue={selectedTest?.minimumTarget}
            unit={selectedTest ? selectedTest.unit : 'kg'}
            color={chartMetric === 'weightKg' ? '#38bdf8' : '#10b981'}
          />
        </div>
      </section>

      {/* FORMULÁRIO DE NOVO CHECKPOINT */}
      <form onSubmit={handleSave} className="surface-card rounded-3xl border border-slate-800/90 p-6">
        <h3 className="text-sm font-extrabold uppercase tracking-wide text-white">
          Registrar Novo Simulado / Pesagem
        </h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-xs font-semibold text-slate-300">
            Peso atual (kg)
            <input
              type="number"
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm tabular-nums text-white focus:border-emerald-400 focus:outline-none"
            />
          </label>
          {activeTests.map((t) => (
            <label key={t.key} className="block text-xs font-semibold text-slate-300">
              {t.label} ({t.unit})
              <input
                type="number"
                step="0.1"
                placeholder={`Meta: ${t.minimumTarget}`}
                value={scoresDraft[t.key] ?? ''}
                onChange={(e) => setScoresDraft((prev) => ({ ...prev, [t.key]: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm tabular-nums text-white focus:border-emerald-400 focus:outline-none"
              />
            </label>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="min-w-[240px] flex-1 text-xs font-semibold text-slate-300">
            Observação da sessão / sensação
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex.: Simulado na pista de 400m com sol forte — barra limpa sem balanço"
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-600 focus:border-emerald-400 focus:outline-none"
            />
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-300 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" /> Salvar Checkpoint
          </button>
        </div>
      </form>

      {/* HISTÓRICO */}
      {logs.length > 0 ? (
        <section className="surface-card rounded-3xl border border-slate-800/90 p-6">
          <h3 className="text-sm font-extrabold uppercase tracking-wide text-white">
            Histórico Local ({logs.length} registro{logs.length > 1 ? 's' : ''})
          </h3>
          <div className="mt-3 space-y-2.5">
            {logs.map((entry, idx) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-950/75 p-4 text-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-emerald-300">
                      {new Date(entry.dateIso).toLocaleDateString('pt-BR')}
                    </span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-300">
                      {entry.weightKg} kg
                    </span>
                    {Object.entries(entry.scores).map(([k, v]) => {
                      const t = activeTests.find((it) => it.key === k);
                      return (
                        <span
                          key={k}
                          className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-200"
                        >
                          {t ? t.label.split('(')[0].trim() : k}: <strong>{v}</strong> {t?.unit}
                        </span>
                      );
                    })}
                  </div>
                  <p className="mt-1 text-slate-400">{entry.note}</p>
                </div>

                <div className="flex items-center gap-2">
                  {idx === 0 ? (
                    <button
                      type="button"
                      onClick={() => onSyncLatestToProfile(entry)}
                      className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" /> Aplicar no Semáforo
                    </button>
                  ) : null}
                  <button
                    type="button"
                    aria-label="Excluir registro"
                    onClick={() => onDeleteLog(entry.id)}
                    className="rounded-lg border border-slate-800 p-1.5 text-slate-500 hover:border-rose-500/40 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
