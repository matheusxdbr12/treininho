'use client';

import { RESTRICTION_LABELS } from '@/data/foods-taco';
import type { GeneratedPlan } from '@/domain/types';

interface PrintableDossierProps {
  plan: GeneratedPlan;
  previewMode?: boolean;
  menuVariant?: 'A' | 'B';
  swappedExercises?: Record<string, boolean>;
  exerciseLoads?: Record<string, string>;
}

const STATUS_LABEL = {
  apto: { text: 'APTO', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  evolucao: { text: 'EM EVOLUÇÃO', cls: 'bg-amber-100 text-amber-800 border-amber-300' },
  critico: { text: 'CRÍTICO', cls: 'bg-rose-100 text-rose-800 border-rose-300' },
} as const;

/**
 * Informativo Visual Editorial A4 (PDF / Impressão Nativa).
 * Renderiza oculto na tela normal (print-only) ou visível no modo de pré-visualização.
 */
export function PrintableDossier({
  plan,
  previewMode = false,
  menuVariant = 'A',
  swappedExercises = {},
  exerciseLoads = {},
}: PrintableDossierProps) {
  const { profile, physiology, tafAssessment, workout, nutrition } = plan;
  const activeMeals = menuVariant === 'B' ? nutrition.alternateMeals : nutrition.meals;
  const activeKcal = activeMeals.reduce((s, m) => s + m.totalKcal, 0);
  const activeProt = Number(activeMeals.reduce((s, m) => s + m.totalProteinG, 0).toFixed(1));
  const activeCarb = Number(activeMeals.reduce((s, m) => s + m.totalCarbsG, 0).toFixed(1));
  const activeFat = Number(activeMeals.reduce((s, m) => s + m.totalFatG, 0).toFixed(1));

  return (
    <article
      className={
        previewMode
          ? 'mx-auto max-w-4xl rounded-2xl border border-slate-300 bg-white p-8 text-slate-900 shadow-xl'
          : 'print-only hidden bg-white text-slate-900'
      }
    >
      {/* CABEÇALHO EDITORIAL */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-slate-900 pb-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-emerald-700">
            TREININHO · INFORMATIVO VISUAL &amp; PLANO TÁTICO
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950">
            {profile.name} —{' '}
            {profile.mode === 'taf'
              ? `Preparação TAF (${tafAssessment?.exam.shortName})`
              : `Plano Saúde (${profile.healthGoal.replace('_', ' ').toUpperCase()})`}
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            {profile.heightCm} cm · {profile.weightKg} kg · {profile.age} anos · IMC {physiology.bmi} ({physiology.bmiCategory}) ·{' '}
            {profile.daysPerWeek}x/sem ({profile.sessionMinutes} min)
          </p>
        </div>
        <div className="text-right font-mono text-xs text-slate-600">
          <div>Gerado em: {new Date(plan.generatedAtIso).toLocaleDateString('pt-BR')}</div>
          <div className="font-semibold text-slate-900">{workout.splitName}</div>
        </div>
      </header>

      {/* AVISO PAR-Q SE ATIVO */}
      {physiology.parqAlert ? (
        <div className="mt-4 rounded-lg border-2 border-rose-500 bg-rose-50 p-3 text-xs text-rose-900">
          <strong>ATENÇÃO PAR-Q (TRIAGEM DE SEGURANÇA):</strong> {physiology.parqReasons.join(' ')}
        </div>
      ) : null}

      {/* RESUMO METABÓLICO E MACROS */}
      <section className="mt-5 grid grid-cols-4 gap-3 print-avoid-break">
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-[10px] font-bold uppercase text-slate-500">Meta Calórica</div>
          <div className="mt-1 text-xl font-extrabold tabular-nums text-slate-950">
            {physiology.targetKcal} kcal
          </div>
          <div className="text-[11px] text-slate-600">
            TMB {physiology.bmrKcal} · GET {physiology.tdeeKcal}
          </div>
        </div>
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-[10px] font-bold uppercase text-slate-500">Macros Diários</div>
          <div className="mt-1 text-sm font-bold tabular-nums text-slate-950">
            P {physiology.macros.proteinG}g · C {physiology.macros.carbsG}g · G {physiology.macros.fatG}g
          </div>
          <div className="text-[11px] text-slate-600">
            {physiology.macros.proteinPct}% / {physiology.macros.carbsPct}% / {physiology.macros.fatPct}%
          </div>
        </div>
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-[10px] font-bold uppercase text-slate-500">Zonas FC &amp; VO2</div>
          <div className="mt-1 text-sm font-bold tabular-nums text-slate-950">
            Z2: {physiology.hrZones[1].minBpm}–{physiology.hrZones[1].maxBpm} bpm
          </div>
          <div className="text-[11px] text-slate-600">
            FCmáx {physiology.maxHrBpm} bpm
            {physiology.estimatedVo2Max ? ` · VO2 ~${physiology.estimatedVo2Max}` : ''}
          </div>
        </div>
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-[10px] font-bold uppercase text-slate-500">Hidratação</div>
          <div className="mt-1 text-xl font-extrabold tabular-nums text-slate-950">
            {physiology.hydrationLiters.toFixed(1).replace('.', ',')} L/dia
          </div>
          <div className="text-[11px] text-slate-600">
            {nutrition.activeRestrictions.length} restrição(ões) ativa(s)
          </div>
        </div>
      </section>

      {/* SEMÁFORO TAF */}
      {tafAssessment ? (
        <section className="mt-5 print-avoid-break">
          <h2 className="border-b border-slate-300 pb-1 text-sm font-extrabold uppercase tracking-wide text-slate-900">
            1. Semáforo de Prontidão TAF — {tafAssessment.exam.fullName} ({tafAssessment.weeksUntilExam} semanas ·{' '}
            {tafAssessment.overallReadinessPct}%)
          </h2>
          <table className="mt-2 w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-left text-[11px] uppercase text-slate-700">
                <th className="border border-slate-300 px-2 py-1.5">Prova</th>
                <th className="border border-slate-300 px-2 py-1.5">Atual</th>
                <th className="border border-slate-300 px-2 py-1.5">Mínimo</th>
                <th className="border border-slate-300 px-2 py-1.5">Meta Segura</th>
                <th className="border border-slate-300 px-2 py-1.5">Status</th>
                <th className="border border-slate-300 px-2 py-1.5">Diagnóstico</th>
              </tr>
            </thead>
            <tbody>
              {tafAssessment.items.map((item) => (
                <tr key={item.key}>
                  <td className="border border-slate-300 px-2 py-1.5 font-semibold">{item.label}</td>
                  <td className="border border-slate-300 px-2 py-1.5 tabular-nums">
                    {item.current === null ? '—' : `${item.current} ${item.unit}`}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 tabular-nums">
                    {item.minimumTarget} {item.unit}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 tabular-nums">
                    {item.safeTarget} {item.unit}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5">
                    <span
                      className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-bold ${STATUS_LABEL[item.status].cls}`}
                    >
                      {STATUS_LABEL[item.status].text}
                    </span>
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 text-slate-700">{item.gapLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {/* PLANILHA DE TREINO */}
      <section className="mt-5">
        <h2 className="border-b border-slate-300 pb-1 text-sm font-extrabold uppercase tracking-wide text-slate-900">
          {tafAssessment ? '2.' : '1.'} Rotina Semanal de Treinos ({workout.splitName})
        </h2>
        <p className="mt-1 text-xs text-slate-600">{workout.intensityGuardrail}</p>

        <div className="mt-3 space-y-3">
          {workout.days.map((day) => (
            <div key={day.dayLabel} className="rounded-lg border border-slate-300 p-3 print-avoid-break">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                <h3 className="text-xs font-extrabold text-slate-950">
                  {day.dayLabel} ({day.weekday}): {day.title}
                </h3>
                <span className="font-mono text-[11px] text-slate-600">
                  {day.focus} · ~{day.durationMin} min
                </span>
              </div>
              <table className="mt-2 w-full border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-50 text-left text-[10px] uppercase text-slate-600">
                    <th className="border border-slate-200 px-2 py-1">Cód.</th>
                    <th className="border border-slate-200 px-2 py-1">Exercício</th>
                    <th className="border border-slate-200 px-2 py-1">Séries × Reps</th>
                    <th className="border border-slate-200 px-2 py-1">Desc. / Cadência</th>
                    <th className="border border-slate-200 px-2 py-1">Execução &amp; Substituto</th>
                  </tr>
                </thead>
                <tbody>
                  {day.exercises.map((ex, i) => {
                    const key = `${day.dayLabel}_${i}`;
                    const swapped = !!swappedExercises[key];
                    const load = exerciseLoads[key];
                    return (
                      <tr key={key}>
                        <td className="border border-slate-200 px-2 py-1 font-mono font-bold">{ex.code}</td>
                        <td className="border border-slate-200 px-2 py-1 font-semibold">
                          {swapped ? `${ex.substitute} (Subst.)` : ex.name}
                          {load ? <span className="ml-1.5 font-mono text-[10px] text-emerald-700">[{load}]</span> : null}
                        </td>
                        <td className="border border-slate-200 px-2 py-1 tabular-nums">
                          {ex.sets} × {ex.reps}
                        </td>
                        <td className="border border-slate-200 px-2 py-1 tabular-nums">
                          {ex.rest} · {ex.tempo}
                        </td>
                        <td className="border border-slate-200 px-2 py-1 text-slate-700">
                          {ex.cue}{' '}
                          <span className="text-slate-500">
                            ({swapped ? `Orig: ${ex.name}` : `Alt: ${ex.substitute}`})
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </section>

      {/* SUGESTÃO ALIMENTAR */}
      <section className="mt-6 print-page-break">
        <h2 className="border-b border-slate-300 pb-1 text-sm font-extrabold uppercase tracking-wide text-slate-900">
          {tafAssessment ? '3.' : '2.'} Sugestão Alimentar — Cardápio {menuVariant} ({activeKcal} kcal · P{' '}
          {activeProt}g · C {activeCarb}g · G {activeFat}g)
        </h2>
        <p className="mt-1 text-xs text-slate-700">
          <strong>Restrições filtradas (0% no cardápio):</strong>{' '}
          {nutrition.activeRestrictions.length > 0
            ? nutrition.activeRestrictions.map((r) => RESTRICTION_LABELS[r].label).join(' · ')
            : 'Nenhuma restrição declarada'}
        </p>

        <div className="mt-3 space-y-3">
          {activeMeals.map((meal) => (
            <div key={meal.id} className="rounded-lg border border-slate-300 p-3 print-avoid-break">
              <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                <h3 className="text-xs font-extrabold text-slate-950">
                  {meal.title} ({meal.suggestedTime})
                </h3>
                <span className="font-mono text-[11px] tabular-nums text-slate-700">
                  {meal.totalKcal} kcal · P {meal.totalProteinG}g · C {meal.totalCarbsG}g · G {meal.totalFatG}g
                </span>
              </div>
              <ul className="mt-2 space-y-1 text-[11px]">
                {meal.items.map((item, idx) => (
                  <li key={`${meal.id}_${idx}`} className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-1 last:border-0">
                    <div>
                      <strong>
                        {item.name} — {item.grams}g
                      </strong>{' '}
                      <span className="text-slate-500">({item.measureHint})</span>
                      {item.alternatives.length > 0 ? (
                        <div className="text-[10px] text-slate-600">
                          Trocas seguras: {item.alternatives.map((a) => `${a.name} (${a.grams}g)`).join(' • ')}
                        </div>
                      ) : null}
                    </div>
                    <span className="font-mono text-[10px] tabular-nums text-slate-700">
                      {item.kcal} kcal (P {item.proteinG}g / C {item.carbsG}g / G {item.fatG}g)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* LISTA DE COMPRAS */}
        <div className="mt-4 rounded-lg border border-slate-300 p-3 print-avoid-break">
          <h3 className="text-xs font-extrabold uppercase text-slate-900">
            Lista de Compras Semanal (7 dias)
          </h3>
          <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-[11px]">
            {nutrition.shoppingList.map((shop) => (
              <div key={shop.foodId} className="flex justify-between border-b border-slate-100 py-0.5">
                <span>☐ {shop.name}</span>
                <strong className="tabular-nums">{shop.displayQty}</strong>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RODAPÉ LEGAL OBRIGATÓRIO */}
      <footer className="mt-6 border-t border-slate-300 pt-3 text-[10px] leading-relaxed text-slate-600">
        <strong>Aviso Legal &amp; Conformidade (CREF / CRN / LGPD):</strong> Este documento gerado pelo{' '}
        <strong>Treininho</strong> tem caráter estritamente educacional e informativo. Não constitui prescrição médica,
        nutricional ou de treinamento físico individualizado (Leis nº 9.696/1998 e nº 8.234/1991). Consulte Médico,
        Profissional de Educação Física (CREF) e Nutricionista (CRN) antes de iniciar treinos intensos ou alterações
        alimentares. Dados processados 100% localmente no dispositivo do usuário.
      </footer>
    </article>
  );
}
