'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Droplets,
  Dumbbell,
  Eye,
  FileSpreadsheet,
  Flame,
  HeartPulse,
  Printer,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Utensils,
} from 'lucide-react';
import { RESTRICTION_LABELS } from '@/data/foods-taco';
import type { GeneratedPlan } from '@/domain/types';
import { buildTreininhoWorkbookBytes } from '@/export/xlsx-writer';
import { PrintableDossier } from './PrintableDossier';

interface PlanDashboardProps {
  plan: GeneratedPlan;
  onEditProfile: () => void;
  onSwapFood: (mealId: string, itemIndex: number, newFoodId: string) => void;
}

type DashboardTab = 'visao' | 'treino' | 'alimentacao' | 'compras';

const STATUS_BADGE = {
  apto: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  evolucao: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  critico: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
} as const;

const STATUS_BAR = {
  apto: 'bg-emerald-400',
  evolucao: 'bg-amber-400',
  critico: 'bg-rose-500',
} as const;

export function PlanDashboard({ plan, onEditProfile, onSwapFood }: PlanDashboardProps) {
  const [tab, setTab] = useState<DashboardTab>('visao');
  const [checkedShop, setCheckedShop] = useState<Record<string, boolean>>({});
  const [copiedShop, setCopiedShop] = useState(false);
  const [showDossierPreview, setShowDossierPreview] = useState(false);

  const { profile, physiology, tafAssessment, workout, nutrition } = plan;

  const handleDownloadXlsx = () => {
    const bytes = buildTreininhoWorkbookBytes(plan);
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'atleta';
    const modeSlug = profile.mode === 'taf' ? `taf-${profile.tafExam}` : profile.healthGoal;
    a.href = url;
    a.download = `treininho-${slug}-${modeSlug}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const handleCopyShopping = async () => {
    const lines = [
      `🛒 Lista de Compras Semanal — Treininho (${profile.name})`,
      ...nutrition.shoppingList.map((s) => `- ${s.name}: ${s.displayQty}`),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedShop(true);
      setTimeout(() => setCopiedShop(false), 2200);
    } catch {
      // Clipboard indisponível em contexto sem foco
    }
  };

  return (
    <>
      <div className="no-print space-y-6">
        {/* HERO / BARRA DE AÇÕES */}
        <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-6 shadow-xl">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase ${
                    profile.mode === 'taf'
                      ? 'border-amber-400/40 bg-amber-500/15 text-amber-300'
                      : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                  }`}
                >
                  {profile.mode === 'taf'
                    ? `CONCURSO TAF · ${tafAssessment?.exam.shortName}`
                    : `SAÚDE · ${profile.healthGoal.replace('_', ' ')}`}
                </span>
                <span className="text-xs text-slate-400">
                  {profile.heightCm} cm · {profile.weightKg} kg · IMC {physiology.bmi}
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl text-balance">
                Plano Tático de {profile.name}
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-400 text-pretty">{workout.weeklySummary}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadXlsx}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 active:scale-[0.98]"
              >
                <FileSpreadsheet className="h-4 w-4" /> Baixar Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/15 px-4 py-2.5 text-xs font-bold text-sky-200 transition hover:bg-sky-500/25 active:scale-[0.98]"
              >
                <Printer className="h-4 w-4" /> Salvar PDF / Imprimir A4
              </button>
              <button
                type="button"
                onClick={() => setShowDossierPreview((v) => !v)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 active:scale-[0.98]"
              >
                <Eye className="h-4 w-4" /> {showDossierPreview ? 'Ocultar Prévia A4' : 'Ver Informativo A4'}
              </button>
              <button
                type="button"
                onClick={onEditProfile}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-300 transition hover:border-slate-600 hover:text-white active:scale-[0.98]"
              >
                <SlidersHorizontal className="h-4 w-4" /> Ajustar Dados
              </button>
            </div>
          </div>

          {physiology.parqAlert ? (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-rose-500/50 bg-rose-500/10 p-3.5 text-xs text-rose-100">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <div>
                <strong>Alerta PAR-Q ativo:</strong> {physiology.parqReasons.join(' ')} Intensidade travada em nível
                moderado até avaliação médica.
              </div>
            </div>
          ) : null}
        </section>

        {/* PRÉ-VISUALIZAÇÃO DO INFORMATIVO VISUAL A4 NA TELA (OPCIONAL) */}
        {showDossierPreview ? (
          <section className="space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-100">
              <span>Prévia fiel do Informativo Visual A4 (clique em &ldquo;Salvar PDF / Imprimir A4&rdquo; para gerar o PDF).</span>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="rounded-lg bg-sky-400 px-3 py-1 font-bold text-slate-950 hover:bg-sky-300"
              >
                Imprimir / PDF agora
              </button>
            </div>
            <PrintableDossier plan={plan} previewMode />
          </section>
        ) : null}

        {/* BENTO GRID DE KPIs */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Meta Calórica &amp; Macros</span>
              <Flame className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-extrabold tabular-nums text-white">
              {physiology.targetKcal} <span className="text-sm font-normal text-slate-400">kcal/dia</span>
            </div>
            <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-slate-800">
              <div style={{ width: `${physiology.macros.proteinPct}%` }} className="bg-emerald-400" />
              <div style={{ width: `${physiology.macros.carbsPct}%` }} className="bg-sky-400" />
              <div style={{ width: `${physiology.macros.fatPct}%` }} className="bg-amber-400" />
            </div>
            <div className="mt-2 flex justify-between font-mono text-[11px] tabular-nums text-slate-300">
              <span className="text-emerald-300">P {physiology.macros.proteinG}g</span>
              <span className="text-sky-300">C {physiology.macros.carbsG}g</span>
              <span className="text-amber-300">G {physiology.macros.fatG}g</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>{tafAssessment ? `Prontidão TAF (${tafAssessment.exam.shortName})` : 'Zonas Cardíacas & VO2'}</span>
              {tafAssessment ? (
                <ShieldCheck className="h-4 w-4 text-amber-400" />
              ) : (
                <HeartPulse className="h-4 w-4 text-sky-400" />
              )}
            </div>
            {tafAssessment ? (
              <>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold tabular-nums text-white">
                    {tafAssessment.overallReadinessPct}%
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${STATUS_BADGE[tafAssessment.overallStatus]}`}
                  >
                    {tafAssessment.overallStatus}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  Prazo: <strong className="text-slate-200">{tafAssessment.weeksUntilExam} semanas</strong> até o edital.
                </p>
              </>
            ) : (
              <>
                <div className="mt-2 text-2xl font-extrabold tabular-nums text-white">
                  {physiology.hrZones[1].minBpm}–{physiology.hrZones[1].maxBpm}{' '}
                  <span className="text-sm font-normal text-slate-400">bpm (Z2)</span>
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  FCmáx estimada: <strong className="text-slate-200">{physiology.maxHrBpm} bpm</strong>
                </p>
              </>
            )}
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Hidratação &amp; Ritmo</span>
              <Droplets className="h-4 w-4 text-sky-400" />
            </div>
            <div className="mt-2 text-2xl font-extrabold tabular-nums text-white">
              {physiology.hydrationLiters.toFixed(1).replace('.', ',')}{' '}
              <span className="text-sm font-normal text-slate-400">L água/dia</span>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {profile.daysPerWeek} treinos/sem · {profile.sessionMinutes} min · {profile.location}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Restrições Blindadas</span>
              <Utensils className="h-4 w-4 text-rose-400" />
            </div>
            <div className="mt-2 text-2xl font-extrabold tabular-nums text-white">
              {nutrition.activeRestrictions.length}{' '}
              <span className="text-sm font-normal text-slate-400">filtro(s)</span>
            </div>
            <p className="mt-2 truncate text-xs text-slate-400">
              {nutrition.activeRestrictions.length > 0
                ? nutrition.activeRestrictions.map((r) => RESTRICTION_LABELS[r].label).join(', ')
                : 'Cardápio completo sem restrições'}
            </p>
          </div>
        </section>

        {/* NAVEGAÇÃO POR ABAS */}
        <div role="tablist" aria-label="Seções do plano" className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
          {(
            [
              ['visao', tafAssessment ? 'Semáforo TAF & Zonas' : 'Diagnóstico & Zonas', ShieldCheck],
              ['treino', `Treino Semanal (${workout.days.length}x)`, Dumbbell],
              ['alimentacao', `Sugestão Alimentar (${nutrition.meals.length})`, Utensils],
              ['compras', `Lista de Compras (${nutrition.shoppingList.length})`, ShoppingCart],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition active:scale-[0.98] ${
                tab === id
                  ? 'bg-emerald-500 text-slate-950'
                  : 'border border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>

        {/* ================= ABA 1: SEMÁFORO TAF & ZONAS FC ================= */}
        {tab === 'visao' ? (
          <div className="space-y-6">
            {tafAssessment ? (
              <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-white">Semáforo de Prontidão — {tafAssessment.exam.fullName}</h2>
                    <p className="text-xs text-slate-400">{tafAssessment.exam.referenceNote}</p>
                  </div>
                </div>
                {tafAssessment.timelineAlert ? (
                  <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-100">
                    {tafAssessment.timelineAlert}
                  </div>
                ) : null}

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {tafAssessment.items.map((item) => (
                    <div key={item.key} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-white">{item.label}</div>
                          <div className="mt-0.5 font-mono text-xs tabular-nums text-slate-400">
                            Atual: <strong className="text-white">{item.current ?? '—'}</strong> · Mín:{' '}
                            {item.minimumTarget} · Segura: {item.safeTarget} {item.unit}
                          </div>
                        </div>
                        <span
                          className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${STATUS_BADGE[item.status]}`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
                        <div
                          style={{ width: `${Math.max(6, item.readinessPct)}%` }}
                          className={`h-full rounded-full ${STATUS_BAR[item.status]}`}
                        />
                      </div>
                      <p className="mt-2.5 text-xs font-medium text-slate-200">{item.gapLabel}</p>
                      <p className="mt-1 text-[11px] text-slate-400">{item.weeklyProgressHint}</p>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {/* ZONAS CARDÍACAS & VO2 */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-white">Zonas de Frequência Cardíaca (VO2 &amp; Corrida)</h2>
                  <p className="text-xs text-slate-400">
                    FC Máxima estimada por Tanaka: <strong>{physiology.maxHrBpm} bpm</strong>
                    {physiology.estimatedVo2Max
                      ? ` · VO2 Máx estimado (Cooper): ${physiology.estimatedVo2Max} ml/kg/min (${physiology.vo2Classification})`
                      : ''}
                  </p>
                </div>
              </div>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-5">
                {physiology.hrZones.map((z) => (
                  <div key={z.zone} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                    <div className="font-mono text-xs font-bold text-sky-300">{z.name}</div>
                    <div className="mt-1.5 text-lg font-extrabold tabular-nums text-white">
                      {z.minBpm}–{z.maxBpm} <span className="text-[11px] font-normal text-slate-400">bpm</span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-snug text-slate-400">{z.purpose}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : null}

        {/* ================= ABA 2: TREINO SEMANAL ================= */}
        {tab === 'treino' ? (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-300">
              <strong className="text-emerald-300">{workout.splitName}:</strong> {workout.intensityGuardrail}
            </div>

            <div className="space-y-4">
              {workout.days.map((day) => (
                <article key={day.dayLabel} className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                    <div>
                      <span className="font-mono text-xs font-bold uppercase text-emerald-400">{day.dayLabel}</span>
                      <h3 className="text-base font-bold text-white">{day.title}</h3>
                    </div>
                    <span className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1 font-mono text-xs text-slate-300">
                      {day.focus} · ~{day.durationMin} min
                    </span>
                  </div>

                  <p className="mt-3 text-xs text-slate-400">
                    <strong className="text-slate-200">Aquecimento:</strong> {day.warmup.join(' • ')}
                  </p>

                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
                          <th className="py-2 pr-3">Exercício</th>
                          <th className="px-2 py-2">Séries</th>
                          <th className="px-2 py-2">Reps / Tempo</th>
                          <th className="px-2 py-2">Descanso</th>
                          <th className="px-2 py-2">Esforço</th>
                          <th className="py-2 pl-2">Execução</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {day.exercises.map((ex, idx) => (
                          <tr key={`${day.dayLabel}_${idx}`} className="align-top">
                            <td className="py-3 pr-3">
                              <div className="font-semibold text-white">{ex.name}</div>
                              <span className="mt-0.5 inline-block rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                                {ex.focusTag}
                              </span>
                            </td>
                            <td className="px-2 py-3 font-mono tabular-nums text-slate-200">{ex.sets}</td>
                            <td className="px-2 py-3 text-slate-200">{ex.reps}</td>
                            <td className="px-2 py-3 font-mono tabular-nums text-slate-300">{ex.rest}</td>
                            <td className="px-2 py-3 text-amber-300">{ex.rpe}</td>
                            <td className="py-3 pl-2 text-slate-400">{ex.cue}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <p className="mt-3 text-xs text-slate-400">
                    <strong className="text-slate-200">Volta à calma:</strong> {day.cooldown.join(' • ')}
                  </p>
                </article>
              ))}
            </div>

            {/* PERIODIZAÇÃO */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <h3 className="text-sm font-bold uppercase tracking-wide text-white">Roadmap de Periodização</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {workout.periodization.map((blk) => (
                  <div key={blk.weeks} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                    <div className="font-mono text-[11px] font-bold text-emerald-400">{blk.weeks}</div>
                    <div className="mt-1 text-xs font-bold text-white">{blk.phase}</div>
                    <p className="mt-1.5 text-[11px] text-slate-300">{blk.objective}</p>
                    <p className="mt-1.5 text-[11px] text-slate-500">{blk.loadRule}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : null}

        {/* ================= ABA 3: SUGESTÃO ALIMENTAR (TROCA 1-CLIQUE) ================= */}
        {tab === 'alimentacao' ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-100">
              <div>
                <strong>Cardápio montado:</strong> {nutrition.actualKcal} kcal (meta {nutrition.targetKcal} kcal) · P{' '}
                {nutrition.actualProteinG}g · C {nutrition.actualCarbsG}g · G {nutrition.actualFatG}g.{' '}
                <span className="text-emerald-200/80">Clique em qualquer opção de troca para substituir na hora!</span>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              {nutrition.meals.map((meal) => (
                <article key={meal.id} className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div>
                      <h3 className="text-base font-bold text-white">{meal.title}</h3>
                      <span className="font-mono text-xs text-slate-400">Horário sugerido: {meal.suggestedTime}</span>
                    </div>
                    <div className="text-right font-mono text-xs tabular-nums">
                      <div className="font-bold text-emerald-300">{meal.totalKcal} kcal</div>
                      <div className="text-[11px] text-slate-400">
                        P {meal.totalProteinG}g · C {meal.totalCarbsG}g · G {meal.totalFatG}g
                      </div>
                    </div>
                  </div>

                  <ul className="mt-3 space-y-3">
                    {meal.items.map((item, idx) => (
                      <li
                        key={`${meal.id}_${idx}`}
                        className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-white">
                              {item.name} — <span className="text-emerald-400 tabular-nums">{item.grams}g</span>
                            </div>
                            <div className="text-[11px] text-slate-400">{item.measureHint}</div>
                          </div>
                          <div className="text-right font-mono text-[11px] tabular-nums text-slate-300">
                            <div>{item.kcal} kcal</div>
                            <div className="text-slate-500">
                              P{item.proteinG} C{item.carbsG} G{item.fatG}
                            </div>
                          </div>
                        </div>

                        {item.alternatives.length > 0 ? (
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-800/70 pt-2">
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase text-slate-500">
                              <RefreshCw className="h-3 w-3" /> Trocar:
                            </span>
                            {item.alternatives.map((alt) => (
                              <button
                                key={alt.foodId}
                                type="button"
                                onClick={() => onSwapFood(meal.id, idx, alt.foodId)}
                                className="rounded-lg border border-slate-700/80 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 transition hover:border-emerald-500/60 hover:text-emerald-200 active:scale-[0.98]"
                              >
                                {alt.name} ({alt.grams}g)
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>

            <p className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5 text-xs text-slate-400">
              {nutrition.safetyDisclaimer}
            </p>
          </div>
        ) : null}

        {/* ================= ABA 4: LISTA DE COMPRAS SEMANAL ================= */}
        {tab === 'compras' ? (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">Lista de Compras Semanal (7 dias)</h2>
                <p className="text-xs text-slate-400">
                  Atualizada automaticamente conforme as porções e trocas do seu cardápio.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyShopping}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25"
              >
                {copiedShop ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiedShop ? 'Copiada!' : 'Copiar para WhatsApp'}
              </button>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {nutrition.shoppingList.map((item) => {
                const done = !!checkedShop[item.foodId];
                return (
                  <label
                    key={item.foodId}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 text-xs transition ${
                      done
                        ? 'border-emerald-500/30 bg-emerald-500/5 text-slate-500 line-through'
                        : 'border-slate-800 bg-slate-950/70 text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={(e) =>
                          setCheckedShop((prev) => ({ ...prev, [item.foodId]: e.target.checked }))
                        }
                        className="h-4 w-4 rounded"
                      />
                      <span className="font-medium">{item.name}</span>
                    </span>
                    <span className="font-mono font-bold tabular-nums text-emerald-300">{item.displayQty}</span>
                  </label>
                );
              })}
            </div>
          </section>
        ) : null}
      </div>

      {/* VERSÃO IMPRESSÃO NATIVA A4 (SEMPRE PRONTA PARA CTRL+P / SALVAR PDF) */}
      <PrintableDossier plan={plan} />
    </>
  );
}
