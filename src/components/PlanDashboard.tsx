'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Droplets,
  Dumbbell,
  Eye,
  FileSpreadsheet,
  Flame,
  Gauge,
  HeartPulse,
  LayoutDashboard,
  Maximize2,
  Play,
  Plus,
  Printer,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Timer,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import { RESTRICTION_LABELS } from '@/data/foods-taco';
import type { FoodCategory, GeneratedPlan, ShoppingItem, WorkoutDay, WorkoutExercise } from '@/domain/types';
import { buildTreininhoWorkbookBytes } from '@/export/xlsx-writer';
import type { LocalChecklistsState, ProgressLogEntry, WorkoutSessionRecord } from '@/lib/storage';
import { ConsistencyHeatmap } from './ConsistencyHeatmap';
import { LiveWorkoutModal } from './LiveWorkoutModal';
import { MealPrepStudio } from './MealPrepStudio';
import { NativeDialog } from './NativeDialog';
import { NutritionStudio } from './NutritionStudio';
import { PrintableDossier } from './PrintableDossier';
import { ProgressJournal } from './ProgressJournal';
import { SpotlightCard } from './SpotlightCard';
import { TacticalTimer } from './TacticalTimer';
import { TafScoreSimulator } from './TafScoreSimulator';
import {
  EXERCISE_GUIDES,
  ExerciseModelSvg,
  inferExerciseAnimation,
  type ExerciseAnimKind,
} from './ExerciseModelSvg';
import { HeroPulseBackdrop } from './HeroPulseBackdrop';
import { HeartZoneSpectrum, MacroDonut, ReadinessRing, TafRadarChart } from './TelemetryCharts';
import { WhatIfSimulator } from './WhatIfSimulator';

interface PlanDashboardProps {
  plan: GeneratedPlan;
  checklists: LocalChecklistsState;
  logs: ProgressLogEntry[];
  sessions: WorkoutSessionRecord[];
  onUpdateChecklists: (updater: (prev: LocalChecklistsState) => LocalChecklistsState) => void;
  onAddLog: (entry: Omit<ProgressLogEntry, 'id'>) => void;
  onDeleteLog: (id: string) => void;
  onLogWorkoutSession: (day: WorkoutDay) => void;
  onDeleteWorkoutSession: (id: string) => void;
  onSyncLogToProfile: (entry: ProgressLogEntry) => void;
  onEditProfile: () => void;
  onSwapFood: (mealId: string, itemIndex: number, newFoodId: string) => void;
  onUpdateFoodGrams: (mealId: string, itemIndex: number, grams: number) => void;
  onAddFood: (mealId: string, foodId: string) => void;
  onRemoveFood: (mealId: string, itemIndex: number) => void;
  onRebalanceMenu: (variant: 'A' | 'B') => void;
  onResetMenu: () => void;
  onBlockFood: (foodId: string) => void;
  onUnblockFood: (foodId: string) => void;
}

type DashboardTab = 'visao' | 'treino' | 'alimentacao' | 'timer' | 'evolucao' | 'compras';

const STATUS_BADGE = {
  apto: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
  evolucao: 'border-amber-400/40 bg-amber-500/15 text-amber-300',
  critico: 'border-rose-400/40 bg-rose-500/15 text-rose-300',
} as const;

const STATUS_BAR = {
  apto: 'from-emerald-500 to-teal-400',
  evolucao: 'from-amber-500 to-yellow-400',
  critico: 'from-rose-600 to-pink-500',
} as const;

const BLOCK_STYLE: Record<WorkoutExercise['block'], { label: string; badge: string }> = {
  principal: { label: 'Principal', badge: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300' },
  acessorio: { label: 'Acessório & Prevenção', badge: 'border-sky-500/40 bg-sky-500/15 text-sky-300' },
  condicionamento: { label: 'Condicionamento', badge: 'border-amber-500/40 bg-amber-500/15 text-amber-300' },
};

const CATEGORY_AISLE: Record<FoodCategory, string> = {
  proteina: 'Açougue, Ovos & Proteínas',
  laticinio_alt: 'Laticínios / Zero Lactose',
  carboidrato: 'Grãos, Raízes & Pães',
  fruta: 'Hortifruti — Frutas',
  vegetal: 'Hortifruti — Folhas & Legumes',
  gordura: 'Azeites, Sementes & Gorduras Boas',
};

const VOLUME_BAR_COLOR = {
  emerald: 'from-emerald-500 to-teal-400',
  amber: 'from-amber-500 to-orange-400',
  sky: 'from-sky-500 to-cyan-400',
  rose: 'from-rose-500 to-pink-400',
  violet: 'from-violet-500 to-indigo-400',
} as const;

function parseRestSeconds(restText: string): number {
  const minMatch = restText.match(/(\d+)\s*min/i);
  if (minMatch) return Number(minMatch[1]) * 60;
  const secMatch = restText.match(/(\d+)\s*s/i);
  if (secMatch) return Number(secMatch[1]);
  return 90;
}

function groupShoppingByAisle(items: ShoppingItem[]): Array<[string, ShoppingItem[]]> {
  if (typeof Object.groupBy === 'function') {
    const grouped = Object.groupBy(items, (it) => CATEGORY_AISLE[it.category]);
    return Object.entries(grouped).filter((pair): pair is [string, ShoppingItem[]] => Array.isArray(pair[1]));
  }
  const map = new Map<string, ShoppingItem[]>();
  for (const it of items) {
    const k = CATEGORY_AISLE[it.category];
    const arr = map.get(k) ?? [];
    arr.push(it);
    map.set(k, arr);
  }
  return Array.from(map.entries());
}

export function PlanDashboard({
  plan,
  checklists,
  logs,
  sessions,
  onUpdateChecklists,
  onAddLog,
  onDeleteLog,
  onLogWorkoutSession,
  onDeleteWorkoutSession,
  onSyncLogToProfile,
  onEditProfile,
  onSwapFood,
  onUpdateFoodGrams,
  onAddFood,
  onRemoveFood,
  onRebalanceMenu,
  onResetMenu,
  onBlockFood,
  onUnblockFood,
}: PlanDashboardProps) {
  const [tab, setTab] = useState<DashboardTab>('visao');
  const [selectedWorkoutIdx, setSelectedWorkoutIdx] = useState<number | 'all'>('all');
  const [copiedShop, setCopiedShop] = useState(false);
  const [showDossierPreview, setShowDossierPreview] = useState(false);
  const [activeMenuVariant, setActiveMenuVariant] = useState<'A' | 'B'>('A');
  const [liveDay, setLiveDay] = useState<WorkoutDay | null>(null);
  const [quickRest, setQuickRest] = useState<{ seconds: number; exerciseName: string; triggerId: number } | null>(
    null
  );
  const [activeExerciseGuide, setActiveExerciseGuide] = useState<{
    exercise: WorkoutExercise;
    kind: ExerciseAnimKind;
  } | null>(null);

  const { profile, physiology, tafAssessment, workout, nutrition } = plan;
  const profileSyncKey = `${profile.name}_${profile.mode}_${profile.tafExam}_${profile.healthGoal}_${profile.weightKg}_${profile.heightCm}_${profile.sex}`;

  const visibleDays =
    selectedWorkoutIdx === 'all' ? workout.days : [workout.days[selectedWorkoutIdx]].filter(Boolean);

  const totalExercisesCount = workout.days.reduce((s, d) => s + d.exercises.length, 0);
  const doneExercisesCount = workout.days.reduce(
    (s, d) => s + d.exercises.filter((_, i) => checklists.exercises[`${d.dayLabel}_${i}`]).length,
    0
  );
  const weekProgressPct = Math.round((doneExercisesCount / Math.max(1, totalExercisesCount)) * 100);

  const waterTargetMl = Math.round(physiology.hydrationLiters * 1000);
  const waterPct = Math.min(100, Math.round((checklists.waterMl / Math.max(1, waterTargetMl)) * 100));

  const shopDoneCount = nutrition.shoppingList.filter((i) => checklists.shopping[i.foodId]).length;
  const groupedShopping = groupShoppingByAisle(nutrition.shoppingList);

  const isoTest = tafAssessment?.items.find((i) => i.key === 'barra_isometria_s');

  const handleDownloadXlsx = () => {
    const bytes = buildTreininhoWorkbookBytes(plan, {
      logs,
      swappedExercises: checklists.swappedExercises,
      exerciseLoads: checklists.exerciseLoads,
      completedExercises: checklists.exercises,
    });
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
      // Clipboard indisponível
    }
  };

  const navItems: Array<{ id: DashboardTab; label: string; short: string; icon: typeof LayoutDashboard; badge?: string }> = [
    { id: 'visao', label: 'Visão Tática', short: 'Visão', icon: LayoutDashboard },
    { id: 'treino', label: 'Treino Semanal', short: 'Treino', icon: Dumbbell, badge: `${weekProgressPct}%` },
    { id: 'alimentacao', label: 'Cardápio A/B', short: 'Dieta', icon: Utensils, badge: `${nutrition.meals.length}` },
    { id: 'timer', label: 'Cronômetro', short: 'Timer', icon: Timer },
    { id: 'evolucao', label: 'Diário & TAF', short: 'Diário', icon: TrendingUp, badge: logs.length > 0 ? String(logs.length) : undefined },
    { id: 'compras', label: 'Compras', short: 'Mercado', icon: ShoppingCart, badge: `${shopDoneCount}/${nutrition.shoppingList.length}` },
  ];

  return (
    <>
      <div className="no-print pb-20 lg:grid lg:grid-cols-[244px_minmax(0,1fr)] lg:items-start lg:gap-6 lg:pb-0">
        {/* ================= SIDEBAR TÁTICA DESKTOP (TACTIX MATTE) ================= */}
        <aside className="surface-card sticky top-20 hidden flex-col gap-4 rounded-xl p-4 lg:flex">
          {/* Card compacto do Atleta */}
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#ff5500]">
                {profile.mode === 'taf' ? `TAF // ${tafAssessment?.exam.shortName}` : 'SAÚDE PRO'}
              </span>
              <span className="font-mono text-[10px] tabular-nums text-slate-400">{profile.weightKg} kg</span>
            </div>
            <div className="font-display mt-1 truncate text-lg font-bold uppercase tracking-wide text-white">
              {profile.name}
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
              <div
                style={{ width: `${weekProgressPct}%` }}
                className="h-full rounded-full bg-[#ff5500] transition-all duration-300"
              />
            </div>
            <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-500">
              <span>Semana</span>
              <span className="text-zinc-200">{doneExercisesCount}/{totalExercisesCount} feitos</span>
            </div>
          </div>

          {/* Navegação Vertical */}
          <nav aria-label="Navegação principal do painel" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-xs font-bold transition active:scale-[0.98] ${
                    active
                      ? 'bg-[#ff5500] text-white'
                      : 'text-slate-300 hover:bg-[#18181d] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                        active ? 'bg-black/25 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Rastreador Interativo de Água Hoje */}
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-3.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-slate-300">
                <Droplets className="h-3.5 w-3.5 text-sky-400" /> Água Hoje
              </span>
              <span className="font-mono text-[11px] font-extrabold tabular-nums text-white">{waterPct}%</span>
            </div>
            <div className="mt-1.5 font-mono text-xs tabular-nums text-slate-300">
              <strong>{(checklists.waterMl / 1000).toFixed(2).replace('.', ',')} L</strong> /{' '}
              {physiology.hydrationLiters.toFixed(1).replace('.', ',')} L
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
              <div
                style={{ width: `${waterPct}%` }}
                className="h-full rounded-full bg-sky-400 transition-all duration-300"
              />
            </div>
            <div className="mt-2.5 flex gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onUpdateChecklists((prev) => ({ ...prev, waterMl: Math.min(6000, prev.waterMl + 250) }))
                }
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-slate-700 bg-slate-900 py-1.5 font-mono text-[11px] font-bold text-white transition hover:border-sky-400"
              >
                <Plus className="h-3 w-3" /> 250 ml
              </button>
              <button
                type="button"
                aria-label="Zerar água de hoje"
                onClick={() => onUpdateChecklists((prev) => ({ ...prev, waterMl: 0 }))}
                className="rounded-md border border-slate-800 px-2 py-1.5 text-slate-500 hover:text-slate-200"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Ações Rápidas */}
          <div className="space-y-1.5 border-t border-slate-800 pt-3">
            <button
              type="button"
              onClick={handleDownloadXlsx}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-100 py-2.5 text-xs font-extrabold text-zinc-950 transition hover:bg-white"
            >
              <FileSpreadsheet className="h-4 w-4" /> Baixar Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900 py-2 text-xs font-bold text-zinc-200 transition hover:border-zinc-500"
            >
              <Printer className="h-3.5 w-3.5" /> Salvar PDF / A4
            </button>
            <button
              type="button"
              onClick={onEditProfile}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-800 bg-slate-950 py-2 text-xs font-semibold text-slate-400 transition hover:border-slate-700 hover:text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Editar Perfil
            </button>
          </div>
        </aside>

        {/* ================= CONTEÚDO PRINCIPAL ================= */}
        <div className="min-w-0 space-y-6">
          {/* HERO MISSION STRIP — TACTIX MATTE (ZERO ORBES, ZERO SPARKLES) */}
          <SpotlightCard
            elevated
            backdrop={<HeroPulseBackdrop mode={profile.mode} />}
            className="bg-tactical-grid p-5 pl-6 sm:p-7 sm:pl-8"
          >
            <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em]">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#ff5500]">
                    <span className="h-2 w-2 rounded-full bg-[#ff5500]" />
                    {profile.mode === 'taf'
                      ? `MODO TAF // ${tafAssessment?.exam.shortName} · ${tafAssessment?.weeksUntilExam} SEM`
                      : `PROTOCOLO // ${profile.healthGoal.replace('_', ' ')}`}
                  </span>
                  <span className="text-slate-600">|</span>
                  <span className="tabular-nums text-slate-400">
                    {profile.heightCm} cm · {profile.weightKg} kg · IMC {physiology.bmi}
                  </span>
                </div>

                <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide text-white sm:text-4xl text-balance">
                  Central Tática — {profile.name}
                </h1>
                <p className="max-w-2xl text-xs leading-relaxed text-slate-400 sm:text-sm text-pretty">
                  {workout.weeklySummary}
                </p>

                <div className="flex flex-wrap gap-2 pt-1.5">
                  {workout.days[0] ? (
                    <button
                      type="button"
                      onClick={() => {
                        const pendingDay =
                          workout.days.find((d) =>
                            d.exercises.some((_, i) => !checklists.exercises[`${d.dayLabel}_${i}`])
                          ) ?? workout.days[0];
                        setLiveDay(pendingDay);
                      }}
                      className="btn-tactix-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs uppercase tracking-wide"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" /> Iniciar Treino de Hoje
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setTab('timer')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-zinc-200 transition hover:border-[#ff5500]"
                  >
                    <Timer className="h-4 w-4 text-[#ff5500]" /> Cronômetro
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDossierPreview((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:border-slate-600 hover:text-white"
                  >
                    <Eye className="h-4 w-4" /> {showDossierPreview ? 'Ocultar A4' : 'Prévia A4'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadXlsx}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3.5 py-2 text-xs font-extrabold text-zinc-950 transition hover:bg-white lg:hidden"
                  >
                    <FileSpreadsheet className="h-4 w-4" /> Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-zinc-200 lg:hidden"
                  >
                    <Printer className="h-4 w-4" /> PDF
                  </button>
                  <button
                    type="button"
                    onClick={onEditProfile}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-slate-300 lg:hidden"
                  >
                    <SlidersHorizontal className="h-4 w-4" /> Editar
                  </button>
                </div>
              </div>

              <div className="flex w-fit shrink-0 items-center gap-4 self-start rounded-xl border border-slate-800 bg-[#09090b] px-4 py-3 md:self-center">
                <ExerciseModelSvg
                  kind={
                    profile.mode === 'taf'
                      ? 'pullup'
                      : profile.healthGoal === 'vo2_max'
                        ? 'run'
                        : profile.healthGoal === 'forca'
                          ? 'squat'
                          : 'pushup'
                  }
                  width={136}
                  height={90}
                  showCaption
                />
                {tafAssessment ? (
                  <ReadinessRing
                    pct={tafAssessment.overallReadinessPct}
                    label={`${tafAssessment.overallReadinessPct}%`}
                    sublabel={`Prontidão ${tafAssessment.exam.shortName}`}
                    status={tafAssessment.overallStatus}
                    size={106}
                  />
                ) : (
                  <ReadinessRing
                    pct={Math.min(100, Math.max(65, Math.round((profile.daysPerWeek / 5) * 100)))}
                    label={`${profile.daysPerWeek}x`}
                    sublabel="Ritmo Semanal"
                    status="saude"
                    size={106}
                  />
                )}
              </div>
            </div>

            {physiology.parqAlert ? (
              <div className="relative mt-4 flex items-start gap-3 rounded-lg border border-rose-500/50 bg-rose-500/10 p-3.5 text-xs text-rose-100">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <div>
                  <strong>Alerta PAR-Q ativo:</strong> {physiology.parqReasons.join(' ')} Intensidade travada em nível
                  moderado até liberação médica.
                </div>
              </div>
            ) : null}
          </SpotlightCard>

          {/* BARRA HORIZONTAL DE ABAS PARA TABLETS / NOTEBOOKS COM ZOOM (ABA-TOP < lg) */}
          <nav
            aria-label="Navegação rápida entre seções"
            className="surface-card flex items-center gap-1.5 overflow-x-auto rounded-xl p-1.5 lg:hidden"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition ${
                    active
                      ? 'bg-[#ff5500] text-white'
                      : 'text-slate-300 hover:bg-[#18181d] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.short}</span>
                </button>
              );
            })}
          </nav>

          {/* PRÉVIA A4 */}
          {showDossierPreview ? (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-xs text-sky-100">
                <span>Prévia fiel do Informativo Visual A4 — pronto para salvar em PDF ou imprimir.</span>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-lg bg-sky-400 px-3.5 py-1.5 font-extrabold text-slate-950 hover:bg-sky-300"
                >
                  Imprimir / PDF agora
                </button>
              </div>
              <PrintableDossier
                plan={plan}
                previewMode
                menuVariant={activeMenuVariant}
                swappedExercises={checklists.swappedExercises}
                exerciseLoads={checklists.exerciseLoads}
              />
            </section>
          ) : null}

          {/* ================= ABA 1: VISÃO TÁTICA ================= */}
          {tab === 'visao' ? (
            <div key="tab-visao" className="animate-panel-in space-y-6">
              {/* BENTO KPIs COM SPOTLIGHT DINÂMICO */}
              <section className="grid gap-4 xl:grid-cols-3">
                <SpotlightCard hoverFloat glowColor="rgba(16, 185, 129, 0.16)" className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Energia, Macros &amp; Fibras
                    </span>
                    <Flame className="h-4 w-4 text-emerald-400" />
                  </div>
                  <div className="mt-3 flex items-center gap-4">
                    <MacroDonut
                      kcal={physiology.targetKcal}
                      proteinPct={physiology.macros.proteinPct}
                      carbsPct={physiology.macros.carbsPct}
                      fatPct={physiology.macros.fatPct}
                      size={102}
                    />
                    <div className="flex-1 space-y-1.5 font-mono text-xs tabular-nums">
                      <div className="flex justify-between">
                        <span className="text-emerald-300">Prot</span>
                        <strong className="text-white">{physiology.macros.proteinG}g</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sky-300">Carb</span>
                        <strong className="text-white">{physiology.macros.carbsG}g</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-amber-300">Gord</span>
                        <strong className="text-white">{physiology.macros.fatG}g</strong>
                      </div>
                      <div className="border-t border-slate-800 pt-1 text-[10px] text-slate-400">
                        Fibras: <strong className="text-emerald-300">{nutrition.actualFiberG}g</strong>/{nutrition.fiberTargetG}g
                      </div>
                    </div>
                  </div>
                </SpotlightCard>

                <SpotlightCard hoverFloat glowColor="rgba(56, 189, 248, 0.16)" className="flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {workout.cooperPace ? 'Pace-Alvo Cooper (12 min)' : 'Zonas Cardíacas & VO2'}
                      </span>
                      <Gauge className="h-4 w-4 text-sky-400" />
                    </div>
                    {workout.cooperPace ? (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5">
                          <div className="text-[10px] font-bold text-amber-300">Mín. {workout.cooperPace.targetDistanceM}m</div>
                          <div className="font-mono text-base font-extrabold text-white">{workout.cooperPace.targetPacePerKm}</div>
                          <div className="font-mono text-[10px] text-amber-200/80">400m: {workout.cooperPace.lap400mSec}s</div>
                        </div>
                        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5">
                          <div className="text-[10px] font-bold text-emerald-300">Seg. {workout.cooperPace.safeDistanceM}m</div>
                          <div className="font-mono text-base font-extrabold text-white">{workout.cooperPace.safePacePerKm}</div>
                          <div className="font-mono text-[10px] text-emerald-200/80">400m: {workout.cooperPace.safeLap400mSec}s</div>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3">
                        <div className="font-mono text-2xl font-extrabold text-white">
                          {physiology.hrZones[1].minBpm}–{physiology.hrZones[1].maxBpm}{' '}
                          <span className="text-xs font-normal text-slate-400">bpm Z2</span>
                        </div>
                        <div className="text-xs text-slate-400">FCmáx: {physiology.maxHrBpm} bpm</div>
                      </div>
                    )}
                  </div>
                  <div className="mt-3">
                    <HeartZoneSpectrum zones={physiology.hrZones} />
                  </div>
                </SpotlightCard>

                <SpotlightCard hoverFloat glowColor="rgba(244, 63, 94, 0.14)" className="flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Escudo Zero-Alérgeno
                      </span>
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    </div>
                    <div className="mt-2.5 flex items-baseline justify-between">
                      <span className="font-mono text-2xl font-extrabold text-white">
                        {nutrition.activeRestrictions.length}{' '}
                        <span className="text-xs font-normal text-slate-400">bloqueio(s)</span>
                      </span>
                      <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                        100% AUDITADO
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-800/80 pt-3">
                    {nutrition.activeRestrictions.length > 0 ? (
                      nutrition.activeRestrictions.map((r) => (
                        <span
                          key={r}
                          className="rounded-md border border-rose-500/35 bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-200"
                        >
                          ✕ {RESTRICTION_LABELS[r].label}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">Cardápio amplo sem restrições</span>
                    )}
                  </div>
                </SpotlightCard>
              </section>

              {/* RADAR POLIGONAL + SEMÁFORO TAF */}
              {tafAssessment ? (
                <section className="surface-card rounded-3xl border border-slate-800/90 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-extrabold text-white">
                        Radar &amp; Semáforo de Prontidão — {tafAssessment.exam.fullName}
                      </h2>
                      <p className="text-xs text-slate-400">{tafAssessment.exam.referenceNote}</p>
                    </div>
                  </div>
                  {tafAssessment.timelineAlert ? (
                    <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-100">
                      {tafAssessment.timelineAlert}
                    </div>
                  ) : null}

                  <div className="mt-5 grid items-center gap-6 xl:grid-cols-[270px_minmax(0,1fr)]">
                    <div className="rounded-2xl border border-slate-800/80 bg-slate-950/70 p-4">
                      <TafRadarChart items={tafAssessment.items} />
                    </div>

                    <div className="grid gap-3.5 md:grid-cols-2">
                      {tafAssessment.items.map((item) => (
                        <div
                          key={item.key}
                          className="rounded-2xl border border-slate-800/90 bg-slate-950/75 p-4 transition hover:-translate-y-0.5 hover:border-slate-700"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-sm font-extrabold text-white">{item.label}</div>
                              <div className="mt-1 font-mono text-[11px] tabular-nums text-slate-400">
                                Atual <strong className="text-white">{item.current ?? '—'}</strong> · Mín{' '}
                                <strong className="text-amber-300">{item.minimumTarget}</strong> · Seg{' '}
                                <strong className="text-emerald-300">{item.safeTarget} {item.unit}</strong>
                              </div>
                            </div>
                            <span
                              className={`rounded-lg border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${STATUS_BADGE[item.status]}`}
                            >
                              {item.status}
                            </span>
                          </div>
                          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800/90">
                            <div
                              style={{ width: `${Math.max(8, item.readinessPct)}%` }}
                              className={`h-full rounded-full bg-gradient-to-r ${STATUS_BAR[item.status]}`}
                            />
                          </div>
                          <p className="mt-2.5 text-xs font-semibold text-slate-200">{item.gapLabel}</p>
                          <p className="mt-1 text-[11px] text-slate-400">{item.weeklyProgressHint}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              ) : null}

              {/* SIMULADOR DE NOTA COMPOSTA TAF (0..5 pts + ROI) */}
              {tafAssessment ? (
                <TafScoreSimulator key={`score_${profileSyncKey}`} taf={tafAssessment} />
              ) : null}

              {/* SIMULADOR "E SE..." */}
              <WhatIfSimulator key={`whatif_${profileSyncKey}`} plan={plan} />

              {/* VOLUME SEMANAL + ZONAS */}
              <div className="grid gap-6 xl:grid-cols-2">
                <section className="surface-card rounded-3xl border border-slate-800/90 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-extrabold text-white">Distribuição de Volume Semanal</h2>
                      <p className="text-xs text-slate-400">Séries efetivas por capacidade física</p>
                    </div>
                    <TrendingUp className="h-4 w-4 text-emerald-400" />
                  </div>
                  <div className="mt-4 space-y-3">
                    {workout.capacityVolumes.map((vol) => (
                      <div key={vol.label}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-200">{vol.label}</span>
                          <span className="font-mono text-[11px] tabular-nums text-slate-400">
                            <strong className="text-white">{vol.weeklySets} séries</strong> ({vol.sharePct}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-800/90">
                          <div
                            style={{ width: `${Math.max(8, vol.sharePct)}%` }}
                            className={`h-full rounded-full bg-gradient-to-r ${VOLUME_BAR_COLOR[vol.color]}`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="surface-card rounded-3xl border border-slate-800/90 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-extrabold text-white">Zonas Cardíacas (Tanaka / Karvonen)</h2>
                      <p className="text-xs text-slate-400">FC Máx: {physiology.maxHrBpm} bpm</p>
                    </div>
                    <HeartPulse className="h-4 w-4 text-sky-400" />
                  </div>
                  <div className="mt-4 space-y-2">
                    {physiology.hrZones.map((z) => (
                      <div
                        key={z.zone}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-950/70 px-3.5 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-white">{z.name}</div>
                          <div className="truncate text-[11px] text-slate-400">{z.purpose}</div>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-extrabold tabular-nums text-sky-300">
                          {z.minBpm}–{z.maxBpm} bpm
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          ) : null}

          {/* ================= ABA 2: TREINO ESTRUTURADO ================= */}
          {tab === 'treino' ? (
            <div key="tab-treino" className="animate-panel-in space-y-6">
              <section className="surface-card rounded-3xl border border-slate-800/90 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-emerald-400" />
                    <h2 className="text-sm font-extrabold uppercase tracking-wide text-white">
                      Calendário Semanal (7 dias)
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    {doneExercisesCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => onUpdateChecklists((prev) => ({ ...prev, exercises: {} }))}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-400 hover:text-white"
                      >
                        <RotateCcw className="h-3 w-3" /> Resetar checks
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setSelectedWorkoutIdx('all')}
                      className={`rounded-lg px-3 py-1 text-[11px] font-bold transition ${
                        selectedWorkoutIdx === 'all'
                          ? 'bg-[#ff5500] text-white'
                          : 'border border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                      }`}
                    >
                      Semana Completa
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                  {workout.weeklySchedule.map((slot) => {
                    const isWorkout = slot.type === 'treino' && typeof slot.workoutIndex === 'number';
                    const isSelected = isWorkout && selectedWorkoutIdx === slot.workoutIndex;
                    return (
                      <button
                        key={slot.weekday}
                        type="button"
                        disabled={!isWorkout}
                        onClick={() => {
                          if (isWorkout && typeof slot.workoutIndex === 'number') {
                            setSelectedWorkoutIdx(slot.workoutIndex);
                          }
                        }}
                        className={`flex flex-col justify-between rounded-lg border p-3 text-left transition ${
                          isSelected
                            ? 'border-[#ff5500] bg-[#ff5500]/14 ring-1 ring-[#ff5500]/60'
                            : isWorkout
                              ? 'border-slate-800 bg-slate-950 hover:border-slate-600'
                              : slot.type === 'recuperacao'
                                ? 'cursor-default border-slate-800/80 bg-slate-950/60 opacity-85'
                                : 'cursor-default border-slate-800/50 bg-slate-950/40 opacity-70'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] font-bold text-slate-400">{slot.shortDay}</span>
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                              isWorkout
                                ? 'bg-[#ff5500]/15 text-[#ff7a33]'
                                : slot.type === 'recuperacao'
                                  ? 'bg-slate-800 text-slate-300'
                                  : 'bg-slate-900 text-slate-500'
                            }`}
                          >
                            {isWorkout ? `T${(slot.workoutIndex ?? 0) + 1}` : slot.type === 'recuperacao' ? 'ATIVO' : 'OFF'}
                          </span>
                        </div>
                        <div className="mt-2 line-clamp-2 text-[11px] font-bold leading-snug text-white">
                          {slot.title}
                        </div>
                        <div className="mt-1 line-clamp-2 text-[10px] text-slate-400">{slot.note}</div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <div className="space-y-5">
                {visibleDays.map((day) => {
                  const dayDone = day.exercises.filter((_, i) => checklists.exercises[`${day.dayLabel}_${i}`]).length;
                  return (
                    <article
                      key={day.dayLabel}
                      className="surface-card rounded-3xl border border-slate-800/90 p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 font-mono text-[11px] font-extrabold text-emerald-300">
                              {day.dayLabel} · {day.weekday}
                            </span>
                            <span className="rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-[10px] uppercase text-slate-300">
                              Intensidade {day.intensity}
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                              <Clock className="h-3.5 w-3.5" /> ~{day.durationMin} min
                            </span>
                          </div>
                          <h3 className="mt-2 text-lg font-extrabold text-white">{day.title}</h3>
                          <p className="text-xs text-slate-400">Foco: {day.focus}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setLiveDay(day)}
                            className="btn-tactix-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs uppercase tracking-wide"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" /> Iniciar Treino Ao Vivo
                          </button>
                          <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-1.5 text-right font-mono text-xs tabular-nums">
                            <div className="text-[10px] uppercase text-slate-500">Progresso</div>
                            <div className="font-extrabold text-emerald-300">
                              {dayDone}/{day.exercises.length} feitos
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-3.5 text-xs">
                        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                          Aquecimento &amp; Ativação
                        </div>
                        <ul className="mt-1.5 space-y-1 text-slate-300">
                          {day.warmup.map((w, i) => (
                            <li key={i}>• {w}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-4 space-y-3">
                        {day.exercises.map((ex, idx) => {
                          const checkKey = `${day.dayLabel}_${idx}`;
                          const done = !!checklists.exercises[checkKey];
                          const isSwapped = !!checklists.swappedExercises[checkKey];
                          const activeName = isSwapped ? ex.substitute : ex.name;
                          const loadVal = checklists.exerciseLoads[checkKey] ?? '';
                          const blk = BLOCK_STYLE[ex.block];
                          const restSec = parseRestSeconds(ex.rest);
                          const animKind = inferExerciseAnimation(activeName, ex.focusTag);

                          return (
                            <div
                              key={checkKey}
                              className={`rounded-2xl border p-4 transition ${
                                done
                                  ? 'border-emerald-500/40 bg-emerald-500/5 opacity-80'
                                  : 'border-slate-800/90 bg-slate-950/75 hover:border-slate-700'
                              }`}
                            >
                              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                                {/* Modelo Biomecânico Animado SVG Explicativo */}
                                <div className="flex shrink-0 flex-col items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActiveExerciseGuide({
                                        exercise: { ...ex, name: activeName },
                                        kind: animKind,
                                      })
                                    }
                                    title="Ampliar guia biomecânico animado"
                                    className="group relative rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-400/60"
                                  >
                                    <ExerciseModelSvg kind={animKind} width={162} height={108} showCaption />
                                    <span className="pointer-events-none absolute right-1.5 top-1.5 inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-950/90 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-300 opacity-85 transition group-hover:border-emerald-400/70 group-hover:opacity-100">
                                      <Maximize2 className="h-2.5 w-2.5" /> AMPLIAR
                                    </span>
                                  </button>

                                  <div className="flex w-full items-center justify-center gap-1.5">
                                    <button
                                      type="button"
                                      aria-label={`Marcar ${activeName} como concluído`}
                                      onClick={() =>
                                        onUpdateChecklists((prev) => ({
                                          ...prev,
                                          exercises: { ...prev.exercises, [checkKey]: !prev.exercises[checkKey] },
                                        }))
                                      }
                                      className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                                        done
                                          ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                                          : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-emerald-400 hover:text-white'
                                      }`}
                                    >
                                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                                      {done ? 'Feito' : 'Marcar'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setActiveExerciseGuide({
                                          exercise: { ...ex, name: activeName },
                                          kind: animKind,
                                        })
                                      }
                                      className="inline-flex items-center gap-1 rounded-lg border border-sky-500/35 bg-sky-500/10 px-2 py-1 text-[11px] font-bold text-sky-200 transition hover:bg-sky-500/20"
                                    >
                                      <Eye className="h-3 w-3" /> Guia
                                    </button>
                                  </div>
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] font-extrabold text-white">
                                          {ex.code}
                                        </span>
                                        <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${blk.badge}`}>
                                          {blk.label}
                                        </span>
                                        {isSwapped ? (
                                          <span className="rounded-md border border-sky-400/50 bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-200">
                                            SUBSTITUTO ATIVO
                                          </span>
                                        ) : null}
                                        <span className="font-mono text-[10px] text-slate-400">{ex.focusTag}</span>
                                      </div>
                                      <h4
                                        className={`mt-1 text-sm font-extrabold ${
                                          done ? 'text-slate-400 line-through' : 'text-white'
                                        }`}
                                      >
                                        {activeName}
                                      </h4>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
                                      <span className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-emerald-300">
                                        <strong>{ex.sets}</strong> × {ex.reps}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setQuickRest({
                                            seconds: restSec,
                                            exerciseName: `${ex.code} · ${activeName}`,
                                            triggerId: Date.now(),
                                          });
                                          setTab('timer');
                                        }}
                                        title="Disparar cronômetro de descanso"
                                        className="inline-flex items-center gap-1 rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1 text-sky-200 transition hover:bg-sky-500/20"
                                      >
                                        <Timer className="h-3 w-3" /> {ex.rest}
                                      </button>
                                      <span className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-slate-400">
                                        {ex.tempo}
                                      </span>
                                      <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-amber-200">
                                        {ex.rpe}
                                      </span>
                                    </div>
                                  </div>

                                  <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                                    <strong className="text-slate-100">Execução:</strong> {ex.cue}
                                  </p>

                                  {/* Barra de Carga / Marca + Trocar Substituto em 1 clique */}
                                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                    <label className="flex min-w-[200px] flex-1 items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-[11px]">
                                      <span className="shrink-0 font-mono text-[10px] font-bold uppercase text-slate-500">
                                        Carga / Marca:
                                      </span>
                                      <input
                                        type="text"
                                        value={loadVal}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          onUpdateChecklists((prev) => ({
                                            ...prev,
                                            exerciseLoads: { ...prev.exerciseLoads, [checkKey]: val },
                                          }));
                                        }}
                                        placeholder="Ex.: 40 kg · 10 reps ou 7 barras limpas"
                                        className="w-full bg-transparent text-xs text-white placeholder:text-slate-600 focus:outline-none"
                                      />
                                    </label>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        onUpdateChecklists((prev) => ({
                                          ...prev,
                                          swappedExercises: {
                                            ...prev.swappedExercises,
                                            [checkKey]: !prev.swappedExercises[checkKey],
                                          },
                                        }))
                                      }
                                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${
                                        isSwapped
                                          ? 'border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                                          : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-sky-400/60 hover:text-sky-200'
                                      }`}
                                    >
                                      <ArrowRightLeft className="h-3 w-3" />
                                      {isSwapped ? 'Voltar ao Original' : 'Usar Substituto'}
                                    </button>
                                  </div>

                                  <details className="mt-2.5 rounded-xl border border-slate-800/80 bg-slate-900/50 px-3 py-2 text-xs">
                                    <summary className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">
                                      Ver {isSwapped ? 'Exercício Original' : 'Substituto Rápido'} &amp; Regra de Progressão
                                    </summary>
                                    <div className="mt-2 grid gap-2 border-t border-slate-800/70 pt-2 sm:grid-cols-2">
                                      <div>
                                        <span className="font-mono text-[10px] font-bold uppercase text-sky-400">
                                          {isSwapped ? 'Exercício Original' : 'Substituto (aparelho ocupado)'}
                                        </span>
                                        <p className="mt-0.5 text-slate-300">{isSwapped ? ex.name : ex.substitute}</p>
                                      </div>
                                      <div>
                                        <span className="font-mono text-[10px] font-bold uppercase text-emerald-400">
                                          Como Progredir
                                        </span>
                                        <p className="mt-0.5 text-slate-300">{ex.progressionHint}</p>
                                      </div>
                                    </div>
                                  </details>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-4 rounded-xl border border-slate-800/80 bg-slate-950/50 px-3.5 py-2.5 text-xs text-slate-400">
                        <strong className="text-slate-200">Volta à calma:</strong> {day.cooldown.join(' • ')}
                      </div>
                    </article>
                  );
                })}
              </div>

              <section className="surface-card rounded-3xl border border-slate-800/90 p-6">
                <h3 className="text-sm font-extrabold uppercase tracking-wide text-white">
                  Roadmap de Periodização
                </h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {workout.periodization.map((blk, i) => (
                    <div key={blk.weeks} className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-bold text-emerald-400">{blk.weeks}</span>
                        <span className="font-mono text-[10px] text-slate-600">0{i + 1}</span>
                      </div>
                      <div className="mt-1.5 text-xs font-extrabold text-white">{blk.phase}</div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">{blk.objective}</p>
                      <p className="mt-2 border-t border-slate-800/80 pt-2 text-[11px] text-slate-500">{blk.loadRule}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  {workout.progressionRules.map((rule, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 rounded-xl border border-slate-800/70 bg-slate-950/50 p-3 text-xs text-slate-300"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{rule}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          ) : null}

          {/* ================= ABA 3: ESTÚDIO ALIMENTAR MOLDÁVEL ================= */}
          {tab === 'alimentacao' ? (
            <div key="tab-alimentacao" className="animate-panel-in">
              <NutritionStudio
                nutrition={nutrition}
                physiology={physiology}
                activeVariant={activeMenuVariant}
                onVariantChange={setActiveMenuVariant}
                dislikedFoodIds={checklists.dislikedFoodIds}
                onBlockFood={onBlockFood}
                onUnblockFood={onUnblockFood}
                onSwapFood={onSwapFood}
                onUpdateGrams={onUpdateFoodGrams}
                onAddFood={onAddFood}
                onRemoveFood={onRemoveFood}
                onRebalance={onRebalanceMenu}
                onResetMenu={onResetMenu}
              />
            </div>
          ) : null}

          {/* ================= ABA 4: CRONÔMETRO TÁTICO ================= */}
          {tab === 'timer' ? (
            <div key="tab-timer" className="animate-panel-in">
              <TacticalTimer
                cooperPace={workout.cooperPace}
                isoTargetSec={isoTest?.minimumTarget ?? 20}
                quickRestRequest={quickRest}
                onSaveCooperResult={(distanceMeters, laps) => {
                  const entry = {
                    dateIso: new Date().toISOString(),
                    weightKg: profile.weightKg,
                    note: `Simulado Cooper via Cronômetro Tático (${laps} volta(s) · ${distanceMeters}m)`,
                    scores: { corrida_12min_m: distanceMeters },
                  };
                  onAddLog(entry);
                  onSyncLogToProfile({ ...entry, id: `cooper_${Date.now()}` });
                }}
              />
            </div>
          ) : null}

          {/* ================= ABA 5: DIÁRIO DE EVOLUÇÃO, CONSTÂNCIA & SIMULADOS ================= */}
          {tab === 'evolucao' ? (
            <div key="tab-evolucao" className="animate-panel-in space-y-6">
              <ConsistencyHeatmap
                sessions={sessions}
                workoutDays={workout.days}
                onLogQuickSession={onLogWorkoutSession}
                onDeleteSession={onDeleteWorkoutSession}
              />
              <ProgressJournal
                key={`journal_${profileSyncKey}`}
                plan={plan}
                logs={logs}
                onAddLog={onAddLog}
                onDeleteLog={onDeleteLog}
                onSyncLatestToProfile={onSyncLogToProfile}
              />
            </div>
          ) : null}

          {/* ================= ABA 6: LISTA DE COMPRAS & PREP DE DOMINGO ================= */}
          {tab === 'compras' ? (
            <div key="tab-compras" className="animate-panel-in space-y-6">
              <section className="surface-card rounded-3xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-white">Lista de Compras Semanal (7 dias)</h2>
                  <p className="text-xs text-slate-400">
                    Organizada por corredor · {shopDoneCount}/{nutrition.shoppingList.length} no carrinho.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {shopDoneCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => onUpdateChecklists((prev) => ({ ...prev, shopping: {} }))}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-400 hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Limpar
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleCopyShopping}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-300"
                  >
                    {copiedShop ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copiedShop ? 'Copiada!' : 'Copiar p/ WhatsApp'}
                  </button>
                </div>
              </div>

              <div className="mt-5 grid gap-5 md:grid-cols-2">
                {groupedShopping.map(([aisle, items]) => (
                  <div key={aisle} className="rounded-2xl border border-slate-800/80 bg-slate-950/60 p-4">
                    <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                      {aisle}
                    </h3>
                    <div className="mt-3 space-y-2">
                      {items.map((item) => {
                        const done = !!checklists.shopping[item.foodId];
                        return (
                          <label
                            key={item.foodId}
                            className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-xs transition ${
                              done
                                ? 'border-emerald-500/30 bg-emerald-500/5 text-slate-500 line-through'
                                : 'border-slate-800 bg-slate-900/70 text-slate-200 hover:border-slate-700'
                            }`}
                          >
                            <span className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={done}
                                onChange={(e) =>
                                  onUpdateChecklists((prev) => ({
                                    ...prev,
                                    shopping: { ...prev.shopping, [item.foodId]: e.target.checked },
                                  }))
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
                  </div>
                ))}
              </div>
              </section>

              <MealPrepStudio
                nutrition={nutrition}
                userName={profile.name}
                variant={activeMenuVariant}
              />
            </div>
          ) : null}
        </div>
      </div>

      {/* ================= BOTTOM DOCK MOBILE (TACTIX MATTE) ================= */}
      <nav
        aria-label="Navegação mobile"
        className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-[#222228] bg-[#09090b]/95 px-2 py-1.5 lg:hidden"
      >
        <div className="grid grid-cols-6 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center justify-center rounded-lg py-1.5 text-[10px] font-bold transition ${
                  active ? 'bg-[#ff5500] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="mt-0.5 truncate">{item.short}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* MODAL CINEMA: GUIA BIOMECÂNICO ANIMADO DO EXERCÍCIO */}
      <NativeDialog
        open={activeExerciseGuide !== null}
        onClose={() => setActiveExerciseGuide(null)}
        title={activeExerciseGuide ? `${activeExerciseGuide.exercise.code} · ${activeExerciseGuide.exercise.name}` : 'Guia Animado'}
        subtitle={
          activeExerciseGuide
            ? `${EXERCISE_GUIDES[activeExerciseGuide.kind].label} — ${EXERCISE_GUIDES[activeExerciseGuide.kind].muscle}`
            : undefined
        }
      >
        {activeExerciseGuide ? (
          <div className="space-y-4 text-xs">
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-800 bg-slate-950/90 p-4">
              <ExerciseModelSvg kind={activeExerciseGuide.kind} width={356} height={235} showCaption interactive />
              <div className="w-full space-y-2.5 border-t border-slate-800/80 pt-3">
                <div className="flex flex-wrap gap-1.5 font-mono text-[11px] tabular-nums">
                  <span className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 font-bold text-emerald-300">
                    {activeExerciseGuide.exercise.sets} × {activeExerciseGuide.exercise.reps}
                  </span>
                  <span className="rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1 text-sky-200">
                    Descanso: {activeExerciseGuide.exercise.rest}
                  </span>
                  <span className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-300">
                    Cadência: {activeExerciseGuide.exercise.tempo}
                  </span>
                  <span className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-amber-200">
                    {activeExerciseGuide.exercise.rpe}
                  </span>
                </div>
                <p className="leading-relaxed text-slate-300">
                  <strong className="text-white">Dica da prescrição:</strong> {activeExerciseGuide.exercise.cue}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const ex = activeExerciseGuide.exercise;
                    setQuickRest({
                      seconds: parseRestSeconds(ex.rest),
                      exerciseName: `${ex.code} · ${ex.name}`,
                      triggerId: Date.now(),
                    });
                    setActiveExerciseGuide(null);
                    setTab('timer');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-300"
                >
                  <Timer className="h-3.5 w-3.5" /> Iniciar Descanso ({activeExerciseGuide.exercise.rest})
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-3">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  1 · Posição Inicial
                </div>
                <p className="mt-1.5 leading-relaxed text-slate-300">
                  {EXERCISE_GUIDES[activeExerciseGuide.kind].setup}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  2 · Execução Correta
                </div>
                <p className="mt-1.5 leading-relaxed text-slate-300">
                  {EXERCISE_GUIDES[activeExerciseGuide.kind].execution}
                </p>
              </div>
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-3">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-300">
                  3 · Erro Comum a Evitar
                </div>
                <p className="mt-1.5 leading-relaxed text-slate-300">
                  {EXERCISE_GUIDES[activeExerciseGuide.kind].avoid}
                </p>
              </div>
            </div>

            <div className="grid gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3 sm:grid-cols-2">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase text-sky-400">Substituto Equivalente</div>
                <p className="mt-1 text-slate-300">{activeExerciseGuide.exercise.substitute}</p>
              </div>
              <div>
                <div className="font-mono text-[10px] font-bold uppercase text-emerald-400">Progressão Semanal</div>
                <p className="mt-1 text-slate-300">{activeExerciseGuide.exercise.progressionHint}</p>
              </div>
            </div>
          </div>
        ) : null}
      </NativeDialog>

      {/* MODAL MODO TREINO AO VIVO (HANDS-FREE) */}
      <LiveWorkoutModal
        day={liveDay}
        checklists={checklists}
        onClose={() => setLiveDay(null)}
        onMarkExerciseDone={(checkKey, done) =>
          onUpdateChecklists((prev) => ({
            ...prev,
            exercises: { ...prev.exercises, [checkKey]: done },
          }))
        }
        onUpdateLoad={(checkKey, loadText) =>
          onUpdateChecklists((prev) => ({
            ...prev,
            exerciseLoads: { ...prev.exerciseLoads, [checkKey]: loadText },
          }))
        }
        onSessionComplete={onLogWorkoutSession}
      />

      {/* VERSÃO IMPRESSÃO NATIVA A4 */}
      <PrintableDossier
        plan={plan}
        menuVariant={activeMenuVariant}
        swappedExercises={checklists.swappedExercises}
        exerciseLoads={checklists.exerciseLoads}
      />
    </>
  );
}
