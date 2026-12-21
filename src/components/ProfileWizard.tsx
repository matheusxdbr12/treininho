'use client';

import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Dumbbell,
  Flame,
  HeartPulse,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { RESTRICTION_LABELS } from '@/data/foods-taco';
import { getActiveTestsForProfile, TAF_EXAMS, TAF_TEST_CATALOG } from '@/domain/taf-catalog';
import type {
  CustomTafTarget,
  DailyActivity,
  DietaryRestriction,
  ExperienceLevel,
  HealthGoal,
  TafExamId,
  TafMetricKey,
  TrainingLocation,
  UserProfile,
} from '@/domain/types';

interface ProfileWizardProps {
  initialProfile: UserProfile;
  onComplete: (profile: UserProfile) => void;
  onCancel?: () => void;
}

const HEALTH_GOALS: Array<{ id: HealthGoal; title: string; desc: string }> = [
  { id: 'forca', title: 'Força Pura', desc: 'Cargas progressivas, compostos pesados (4–6 reps) e base sólida.' },
  { id: 'hipertrofia', title: 'Hipertrofia', desc: 'Ganho de massa muscular com volume equilibrado e superávit limpo.' },
  { id: 'emagrecimento', title: 'Perda de Peso', desc: 'Déficit sustentável preservando massa magra + cardio Z2.' },
  { id: 'vo2_max', title: 'Aumento de VO2 Máx', desc: 'Modelo polarizado 80/20 (Zona 2 + Protocolo 4×4) + força preventiva.' },
  { id: 'condicionamento', title: 'Condicionamento Geral', desc: 'Saúde metabólica, energia diária, mobilidade e resistência.' },
];

const ALL_RESTRICTIONS = Object.keys(RESTRICTION_LABELS) as DietaryRestriction[];
const ALLERGY_RESTRICTIONS = ALL_RESTRICTIONS.filter((r) => RESTRICTION_LABELS[r].kind === 'alergia');
const PREF_RESTRICTIONS = ALL_RESTRICTIONS.filter((r) => RESTRICTION_LABELS[r].kind === 'preferencia');

const CUSTOM_METRIC_KEYS: TafMetricKey[] = [
  'barra_dinamica',
  'barra_isometria_s',
  'flexao_braco',
  'abdominal_1min',
  'impulsao_cm',
  'corrida_12min_m',
  'corrida_50m_s',
  'natacao_50m_s',
  'shuttle_run_s',
];

export function ProfileWizard({ initialProfile, onComplete, onCancel }: ProfileWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [draft, setDraft] = useState<UserProfile>(() => ({
    ...initialProfile,
    tafCustomTargets:
      initialProfile.tafCustomTargets ??
      CUSTOM_METRIC_KEYS.map((key) => ({
        key,
        enabled: ['barra_dinamica', 'abdominal_1min', 'impulsao_cm', 'corrida_12min_m'].includes(key),
        target:
          initialProfile.sex === 'masculino'
            ? TAF_TEST_CATALOG[key].targetMale
            : TAF_TEST_CATALOG[key].targetFemale,
      })),
  }));

  const activeTafTests = getActiveTestsForProfile(draft);
  const parqCount = Object.values(draft.parq).filter(Boolean).length;

  const toggleRestriction = (key: DietaryRestriction) => {
    setDraft((prev) => {
      const exists = prev.restrictions.includes(key);
      return {
        ...prev,
        restrictions: exists
          ? prev.restrictions.filter((r) => r !== key)
          : [...prev.restrictions, key],
      };
    });
  };

  const updateScore = (key: TafMetricKey, raw: string) => {
    setDraft((prev) => {
      const nextScores = { ...prev.tafCurrentScores };
      if (raw.trim() === '') {
        delete nextScores[key];
      } else {
        const parsed = Number(raw.replace(',', '.'));
        if (Number.isFinite(parsed) && parsed >= 0) {
          nextScores[key] = parsed;
        }
      }
      return { ...prev, tafCurrentScores: nextScores };
    });
  };

  const updateCustomTarget = (key: TafMetricKey, patch: Partial<CustomTafTarget>) => {
    setDraft((prev) => ({
      ...prev,
      tafCustomTargets: (prev.tafCustomTargets ?? []).map((item) =>
        item.key === key ? { ...item, ...patch } : item
      ),
    }));
  };

  const stepsMeta = [
    { num: 1 as const, label: 'Perfil & PAR-Q', icon: HeartPulse },
    { num: 2 as const, label: 'Missão (TAF / Saúde)', icon: ShieldCheck },
    { num: 3 as const, label: 'Rotina & Local', icon: Dumbbell },
    { num: 4 as const, label: 'Alimentação & Restrições', icon: Utensils },
  ];

  return (
    <section className="mx-auto max-w-4xl">
      {/* BARRA DE PROGRESSO DO WIZARD */}
      <nav aria-label="Etapas de configuração" className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stepsMeta.map((s) => {
          const Icon = s.icon;
          const active = step === s.num;
          const done = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-left text-xs font-semibold transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                active
                  ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-100'
                  : done
                    ? 'border-slate-700 bg-slate-900/90 text-slate-200 hover:border-slate-600'
                    : 'border-slate-800/80 bg-slate-900/40 text-slate-400 hover:border-slate-700'
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold ${
                  active
                    ? 'bg-emerald-500 text-slate-950'
                    : done
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-slate-800 text-slate-400'
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
              </span>
              <span className="truncate">{s.label}</span>
            </button>
          );
        })}
      </nav>

      {/* CARD PRINCIPAL DA ETAPA */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl backdrop-blur-sm sm:p-8">
        {/* ================= ETAPA 1: PERFIL & PAR-Q ================= */}
        {step === 1 ? (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white">1. Dados Corporais &amp; Triagem de Segurança</h2>
              <p className="mt-1 text-sm text-slate-400">
                Tudo é calculado e salvo <strong>apenas no seu aparelho</strong> (LGPD Local-First).
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block text-xs font-medium text-slate-300">
                Seu nome ou apelido
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="Ex.: Matheus"
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </label>

              <label className="block text-xs font-medium text-slate-300">
                Sexo biológico (ref. editais TAF &amp; TMB)
                <select
                  value={draft.sex}
                  onChange={(e) => setDraft({ ...draft, sex: e.target.value as 'masculino' | 'feminino' })}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="masculino">Masculino</option>
                  <option value="feminino">Feminino</option>
                </select>
              </label>

              <label className="block text-xs font-medium text-slate-300">
                Idade (anos)
                <input
                  type="number"
                  min={14}
                  max={85}
                  value={draft.age}
                  onChange={(e) => setDraft({ ...draft, age: Number(e.target.value) || 25 })}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm tabular-nums text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </label>

              <label className="block text-xs font-medium text-slate-300">
                Altura (cm)
                <input
                  type="number"
                  min={120}
                  max={230}
                  value={draft.heightCm}
                  onChange={(e) => setDraft({ ...draft, heightCm: Number(e.target.value) || 175 })}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm tabular-nums text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </label>

              <label className="block text-xs font-medium text-slate-300">
                Peso atual (kg)
                <input
                  type="number"
                  min={35}
                  max={220}
                  step="0.5"
                  value={draft.weightKg}
                  onChange={(e) => setDraft({ ...draft, weightKg: Number(e.target.value) || 75 })}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm tabular-nums text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </label>

              <label className="block text-xs font-medium text-slate-300">
                FC de repouso (opcional · bpm)
                <input
                  type="number"
                  min={38}
                  max={120}
                  value={draft.restingHr ?? ''}
                  placeholder="Ex.: 64"
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      restingHr: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm tabular-nums text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </label>
            </div>

            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p id="daily-activity-label" className="text-xs font-medium text-slate-300">
                  Atividade diária fora do treino (trabalho/estudo)
                </p>
                <span className="font-mono text-[11px] text-emerald-300">
                  Selecionado:{' '}
                  <strong>
                    {draft.dailyActivity === 'sedentario'
                      ? 'Sentado / Escritório'
                      : draft.dailyActivity === 'leve'
                        ? 'Leve (caminha pouco)'
                        : draft.dailyActivity === 'moderado'
                          ? 'Moderada (em pé)'
                          : 'Trabalho braçal'}
                  </strong>
                </span>
              </div>
              <div
                role="radiogroup"
                aria-labelledby="daily-activity-label"
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
              >
                {(
                  [
                    ['sedentario', 'Sentado / Escritório', 'Home office, PC ou estudo (~1,2×)'],
                    ['leve', 'Leve (caminha pouco)', 'Deslocamentos curtos no dia (~1,3×)'],
                    ['moderado', 'Moderada (em pé)', 'Atendimento, rondas ou loja (~1,5×)'],
                    ['intenso', 'Trabalho braçal', 'Esforço físico constante (~1,6×)'],
                  ] as Array<[DailyActivity, string, string]>
                ).map(([id, label, hint]) => {
                  const selected = draft.dailyActivity === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setDraft((prev) => ({ ...prev, dailyActivity: id }))}
                      className={`flex cursor-pointer flex-col justify-between rounded-xl border p-3 text-left transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                        selected
                          ? 'border-emerald-400 bg-emerald-500/20 text-white ring-2 ring-emerald-400/50 shadow-md shadow-emerald-500/15'
                          : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600 hover:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">{label}</span>
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            selected
                              ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                              : 'border-slate-600 bg-slate-900'
                          }`}
                        >
                          {selected ? <Check className="h-3 w-3 stroke-[3]" /> : null}
                        </span>
                      </div>
                      <span className={`mt-1 text-[11px] ${selected ? 'text-emerald-100/90' : 'text-slate-500'}`}>
                        {hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* TRIAGEM PAR-Q SIMPLIFICADA */}
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-300">
                <ShieldAlert className="h-4 w-4" />
                Triagem Rápida de Prontidão (PAR-Q) — Marque apenas se SIM
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {(
                  [
                    ['chestPainOrHeartCondition', 'Dor no peito em esforço ou problema cardíaco'],
                    ['dizzinessOrFainting', 'Tontura, falta de equilíbrio ou desmaio ao treinar'],
                    ['boneOrJointProblem', 'Lesão óssea/articular que piora com exercício'],
                    ['medicalRestriction', 'Recomendação médica restringindo esforço físico'],
                  ] as const
                ).map(([field, label]) => (
                  <label
                    key={field}
                    className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-800/80 bg-slate-950/60 p-2.5 text-xs text-slate-200 hover:border-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={draft.parq[field]}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          parq: { ...draft.parq, [field]: e.target.checked },
                        })
                      }
                      className="mt-0.5 h-4 w-4 shrink-0 rounded"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              {parqCount > 0 ? (
                <p className="mt-3 flex items-center gap-2 text-xs text-amber-200">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                  Modo cautela ativado automaticamente: picos máximos serão bloqueados até liberação médica presencial.
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* ================= ETAPA 2: MISSÃO (TAF OU SAÚDE) ================= */}
        {step === 2 ? (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white">2. Qual é a sua Missão Principal?</h2>
              <p className="mt-1 text-sm text-slate-400">
                Escolha preparação focada em edital de <strong>Concurso Policial (TAF)</strong> ou objetivo de{' '}
                <strong>Saúde &amp; Performance</strong>.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setDraft({ ...draft, mode: 'taf' })}
                className={`rounded-2xl border p-5 text-left transition active:scale-[0.99] ${
                  draft.mode === 'taf'
                    ? 'border-amber-400/80 bg-amber-500/10 ring-1 ring-amber-400/40'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-amber-500/20 px-2.5 py-1 font-mono text-xs font-bold text-amber-300">
                    MODO CONCURSO · TAF
                  </span>
                  <ShieldCheck className="h-5 w-5 text-amber-400" />
                </div>
                <div className="mt-3 text-base font-bold text-white">Preparação TAF (PF, PRF, PM, PC)</div>
                <p className="mt-1 text-xs text-slate-400">
                  Semáforo de prontidão por prova, barra fixa/isometria, Cooper 12 min, impulsão, natação e contagem
                  regressiva até a banca.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setDraft({ ...draft, mode: 'saude' })}
                className={`rounded-2xl border p-5 text-left transition active:scale-[0.99] ${
                  draft.mode === 'saude'
                    ? 'border-emerald-400/80 bg-emerald-500/10 ring-1 ring-emerald-400/40'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 font-mono text-xs font-bold text-emerald-300">
                    MODO SAÚDE &amp; PERFORMANCE
                  </span>
                  <Flame className="h-5 w-5 text-emerald-400" />
                </div>
                <div className="mt-3 text-base font-bold text-white">Força, Emagrecimento ou VO2 Máx</div>
                <p className="mt-1 text-xs text-slate-400">
                  Treinos estruturados para seu nível e equipamento + zonas cardíacas + plano alimentar calibrado.
                </p>
              </button>
            </div>

            {draft.mode === 'taf' ? (
              <div className="space-y-5 rounded-xl border border-slate-800 bg-slate-950/60 p-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-300">
                    Selecione o Edital de Referência
                  </label>
                  <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {(['pf', 'prf', 'pm', 'pc', 'custom'] as TafExamId[]).map((examId) => (
                      <button
                        key={examId}
                        type="button"
                        onClick={() => setDraft({ ...draft, tafExam: examId })}
                        className={`rounded-xl border px-3 py-2.5 text-center text-xs font-bold transition ${
                          draft.tafExam === examId
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {TAF_EXAMS[examId].shortName}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-slate-400">{TAF_EXAMS[draft.tafExam].referenceNote}</p>
                </div>

                <label className="block text-xs font-medium text-slate-300">
                  Quantas semanas faltam até o TAF? <strong className="text-amber-300">{draft.tafWeeksUntilExam} semanas</strong>
                  <input
                    type="range"
                    min={4}
                    max={40}
                    value={draft.tafWeeksUntilExam}
                    onChange={(e) => setDraft({ ...draft, tafWeeksUntilExam: Number(e.target.value) })}
                    className="mt-2 w-full"
                  />
                </label>

                {draft.tafExam === 'custom' ? (
                  <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                    <p className="text-xs font-bold text-amber-300">Ative as provas e metas do seu edital:</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {(draft.tafCustomTargets ?? []).map((ct) => {
                        const spec = TAF_TEST_CATALOG[ct.key];
                        return (
                          <div
                            key={ct.key}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs"
                          >
                            <label className="flex cursor-pointer items-center gap-2 text-slate-200">
                              <input
                                type="checkbox"
                                checked={ct.enabled}
                                onChange={(e) => updateCustomTarget(ct.key, { enabled: e.target.checked })}
                              />
                              <span>{spec.label}</span>
                            </label>
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                step="0.1"
                                disabled={!ct.enabled}
                                value={ct.target}
                                onChange={(e) =>
                                  updateCustomTarget(ct.key, { target: Number(e.target.value) || ct.target })
                                }
                                className="w-20 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-right tabular-nums text-white disabled:opacity-40"
                              />
                              <span className="text-[11px] text-slate-400">{spec.unit}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-300">
                    Seu desempenho atual (opcional — ativa o Semáforo TAF!)
                  </p>
                  <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                    {activeTafTests.map((spec) => {
                      const target = draft.sex === 'masculino' ? spec.targetMale : spec.targetFemale;
                      return (
                        <label
                          key={spec.key}
                          className="block rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs text-slate-300"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-white">{spec.label}</span>
                            <span className="font-mono text-[11px] text-amber-300">
                              Meta: {spec.higherIsBetter ? '≥' : '≤'} {target} {spec.unit}
                            </span>
                          </div>
                          <input
                            type="number"
                            step="0.1"
                            min={0}
                            placeholder={`Sua marca atual em ${spec.unit}`}
                            value={draft.tafCurrentScores[spec.key] ?? ''}
                            onChange={(e) => updateScore(spec.key, e.target.value)}
                            className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm tabular-nums text-white focus:border-amber-400 focus:outline-none"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {HEALTH_GOALS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, healthGoal: g.id })}
                    className={`rounded-xl border p-4 text-left transition ${
                      draft.healthGoal === g.id
                        ? 'border-emerald-500 bg-emerald-500/15 text-white'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">{g.title}</span>
                      <Activity className="h-4 w-4 text-emerald-400" />
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{g.desc}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {/* ================= ETAPA 3: ROTINA & LOCAL ================= */}
        {step === 3 ? (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white">3. Disponibilidade, Local &amp; Nível</h2>
              <p className="mt-1 text-sm text-slate-400">
                O motor adapta os exercícios e a divisão semanal à sua rotina real.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs font-medium text-slate-300">
                Dias de treino por semana:{' '}
                <strong className="text-base tabular-nums text-emerald-400">{draft.daysPerWeek}x</strong>
                <input
                  type="range"
                  min={2}
                  max={6}
                  value={draft.daysPerWeek}
                  onChange={(e) => setDraft({ ...draft, daysPerWeek: Number(e.target.value) })}
                  className="mt-3 w-full"
                />
                <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                  <span>2x/sem</span>
                  <span>4x/sem</span>
                  <span>6x/sem</span>
                </div>
              </label>

              <label className="block rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs font-medium text-slate-300">
                Tempo médio por sessão:{' '}
                <strong className="text-base tabular-nums text-emerald-400">{draft.sessionMinutes} min</strong>
                <input
                  type="range"
                  min={30}
                  max={105}
                  step={15}
                  value={draft.sessionMinutes}
                  onChange={(e) => setDraft({ ...draft, sessionMinutes: Number(e.target.value) })}
                  className="mt-3 w-full"
                />
                <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                  <span>30 min</span>
                  <span>60 min</span>
                  <span>105 min</span>
                </div>
              </label>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-slate-300">Onde você vai treinar?</p>
              <div className="grid gap-3 sm:grid-cols-3">
                {(
                  [
                    ['academia', 'Academia Completa', 'Máquinas, barras, halteres e esteira'],
                    ['parque', 'Parque / Calistenia', 'Barra fixa, paralelas e corrida de rua'],
                    ['casa', 'Em Casa', 'Peso corporal, elástico/halteres ou mochila'],
                  ] as Array<[TrainingLocation, string, string]>
                ).map(([id, title, desc]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDraft({ ...draft, location: id })}
                    className={`rounded-xl border p-4 text-left transition ${
                      draft.location === id
                        ? 'border-emerald-500 bg-emerald-500/15 text-white'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-sm font-bold">{title}</div>
                    <p className="mt-1 text-xs text-slate-400">{desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-slate-300">Seu nível atual de condicionamento</p>
              <div className="grid gap-3 sm:grid-cols-3">
                {(
                  [
                    ['iniciante', 'Iniciante (< 6 meses)'],
                    ['intermediario', 'Intermediário (treina regularmente)'],
                    ['avancado', 'Avançado (> 2 anos consistente)'],
                  ] as Array<[ExperienceLevel, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDraft({ ...draft, experienceLevel: id })}
                    className={`rounded-xl border px-4 py-3 text-xs font-semibold transition ${
                      draft.experienceLevel === id
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-100'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* ================= ETAPA 4: ALIMENTAÇÃO & RESTRIÇÕES ================= */}
        {step === 4 ? (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white">4. Sugestão Alimentar &amp; Restrições</h2>
              <p className="mt-1 text-sm text-slate-400">
                Filtro determinístico <strong>zero-alérgeno</strong>: qualquer item marcado abaixo é removido das
                refeições, das trocas e da lista de compras.
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-slate-300">Quantas refeições por dia cabem na sua rotina?</p>
              <div className="grid grid-cols-3 gap-2.5">
                {[3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setDraft({ ...draft, mealsPerDay: n })}
                    className={`rounded-xl border py-3 text-sm font-bold transition ${
                      draft.mealsPerDay === n
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-100'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {n} refeições / dia
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-rose-300">
                Alergias &amp; Intolerâncias (Bloqueio Rígido)
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {ALLERGY_RESTRICTIONS.map((key) => {
                  const active = draft.restrictions.includes(key);
                  const meta = RESTRICTION_LABELS[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleRestriction(key)}
                      aria-pressed={active}
                      className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition ${
                        active
                          ? 'border-rose-500/80 bg-rose-500/15 text-rose-100'
                          : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold">{meta.label}</div>
                        <div className="mt-0.5 text-[11px] text-slate-400">{meta.description}</div>
                      </div>
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          active ? 'border-rose-400 bg-rose-500 text-slate-950' : 'border-slate-700'
                        }`}
                      >
                        {active ? <Check className="h-3.5 w-3.5" /> : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-sky-300">
                Preferências &amp; Aversões Alimentares
              </p>
              <div className="flex flex-wrap gap-2">
                {PREF_RESTRICTIONS.map((key) => {
                  const active = draft.restrictions.includes(key);
                  const meta = RESTRICTION_LABELS[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleRestriction(key)}
                      aria-pressed={active}
                      className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                        active
                          ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                          : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        {/* NAVEGAÇÃO DO WIZARD */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-5">
          <div className="flex items-center gap-2">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((step - 1) as 1 | 2 | 3 | 4)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 active:scale-[0.98]"
              >
                <ArrowLeft className="h-4 w-4" /> Voltar
              </button>
            ) : onCancel ? (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                Cancelar
              </button>
            ) : null}
          </div>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((step + 1) as 1 | 2 | 3 | 4)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 active:scale-[0.98]"
            >
              Continuar <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onComplete(draft)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 active:scale-[0.98]"
            >
              <Sparkles className="h-4 w-4" /> Gerar Meu Plano Completo
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
