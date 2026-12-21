'use client';

import { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Ban,
  ChefHat,
  Columns2,
  Droplets,
  Minus,
  Pill,
  Plus,
  RefreshCw,
  RotateCcw,
  Rows3,
  Scale,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { FOODS_TACO_DB, RESTRICTION_LABELS } from '@/data/foods-taco';
import { getAllowedFoodsCatalog } from '@/domain/nutrition-engine';
import type { FoodCategory, FoodItem, NutritionPlan, PhysiologySummary } from '@/domain/types';
import { NativeDialog } from './NativeDialog';
import { SpotlightCard } from './SpotlightCard';

interface NutritionStudioProps {
  nutrition: NutritionPlan;
  physiology: PhysiologySummary;
  activeVariant: 'A' | 'B';
  onVariantChange: (v: 'A' | 'B') => void;
  dislikedFoodIds: string[];
  onBlockFood: (foodId: string) => void;
  onUnblockFood: (foodId: string) => void;
  onSwapFood: (mealId: string, itemIndex: number, newFoodId: string) => void;
  onUpdateGrams: (mealId: string, itemIndex: number, grams: number) => void;
  onAddFood: (mealId: string, foodId: string) => void;
  onRemoveFood: (mealId: string, itemIndex: number) => void;
  onRebalance: (variant: 'A' | 'B') => void;
  onResetMenu: () => void;
}

const CAT_FILTER_LABELS: Array<{ id: 'all' | FoodCategory; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'proteina', label: 'Proteínas' },
  { id: 'laticinio_alt', label: 'Laticínios / Alt.' },
  { id: 'carboidrato', label: 'Carboidratos' },
  { id: 'fruta', label: 'Frutas' },
  { id: 'vegetal', label: 'Vegetais' },
  { id: 'gordura', label: 'Gorduras Boas' },
];

export function NutritionStudio({
  nutrition,
  physiology,
  activeVariant,
  onVariantChange,
  dislikedFoodIds,
  onBlockFood,
  onUnblockFood,
  onSwapFood,
  onUpdateGrams,
  onAddFood,
  onRemoveFood,
  onRebalance,
  onResetMenu,
}: NutritionStudioProps) {
  const variant = activeVariant;
  const setVariant = onVariantChange;
  const [wideLayout, setWideLayout] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  // Modal de catálogo amplo (tanto para Adicionar quanto para Substituir)
  const [pickerState, setPickerState] = useState<{
    mode: 'add' | 'swap';
    mealId: string;
    mealTitle: string;
    itemIndex?: number;
    defaultCategory?: 'all' | FoodCategory;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | FoodCategory>('all');

  const activeMeals = variant === 'A' ? nutrition.meals : nutrition.alternateMeals;
  const totalKcal = activeMeals.reduce((s, m) => s + m.totalKcal, 0);
  const totalProt = Number(activeMeals.reduce((s, m) => s + m.totalProteinG, 0).toFixed(1));
  const totalCarb = Number(activeMeals.reduce((s, m) => s + m.totalCarbsG, 0).toFixed(1));
  const totalFat = Number(activeMeals.reduce((s, m) => s + m.totalFatG, 0).toFixed(1));
  const totalFiber = Number(activeMeals.reduce((s, m) => s + m.totalFiberG, 0).toFixed(1));

  const diffKcal = totalKcal - nutrition.targetKcal;
  const onTarget = Math.abs(diffKcal) <= 130;

  const allowedCatalog = useMemo(
    () => getAllowedFoodsCatalog(nutrition.activeRestrictions, dislikedFoodIds),
    [nutrition.activeRestrictions, dislikedFoodIds]
  );

  const dislikedFoodObjects = useMemo(
    () => dislikedFoodIds.map((id) => FOODS_TACO_DB.find((f) => f.id === id)).filter((f): f is FoodItem => Boolean(f)),
    [dislikedFoodIds]
  );

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allowedCatalog.filter((f) => {
      if (catFilter !== 'all' && f.category !== catFilter) return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.unitHint.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allowedCatalog, catFilter, searchQuery]);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2600);
  };

  const openAddCatalog = (mealId: string, mealTitle: string) => {
    setSearchQuery('');
    setCatFilter('all');
    setPickerState({ mode: 'add', mealId, mealTitle });
  };

  const openSwapCatalog = (mealId: string, mealTitle: string, itemIndex: number, category: FoodCategory) => {
    setSearchQuery('');
    setCatFilter(category);
    setPickerState({ mode: 'swap', mealId, mealTitle, itemIndex, defaultCategory: category });
  };

  const handlePickFood = (food: FoodItem) => {
    if (!pickerState) return;
    if (pickerState.mode === 'add') {
      onAddFood(pickerState.mealId, food.id);
      flashNotice(`Adicionado: ${food.name} em ${pickerState.mealTitle}`);
    } else if (typeof pickerState.itemIndex === 'number') {
      onSwapFood(pickerState.mealId, pickerState.itemIndex, food.id);
      flashNotice(`Substituído por ${food.name} em ${pickerState.mealTitle}`);
    }
    setPickerState(null);
  };

  const macroProgress = (actual: number, target: number) =>
    Math.min(100, Math.round((actual / Math.max(1, target)) * 100));

  return (
    <div className="space-y-6">
      {/* PAINEL DE CONTROLE DO CARDÁPIO MOLDÁVEL */}
      <SpotlightCard elevated glowColor="rgba(16, 185, 129, 0.14)" className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[11px] font-extrabold uppercase text-emerald-300">
                Estúdio Alimentar Moldável · Cardápio {variant}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                  onTarget
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                    : 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                }`}
              >
                {onTarget
                  ? `✓ No alvo (${diffKcal >= 0 ? `+${diffKcal}` : diffKcal} kcal)`
                  : `${diffKcal >= 0 ? `+${diffKcal}` : diffKcal} kcal vs meta`}
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                {allowedCatalog.length} alimentos seguros disponíveis
              </span>
            </div>
            <h2 className="mt-2 text-lg font-extrabold text-white sm:text-xl">
              Ajuste gramas, troque itens pelo catálogo completo ou adicione alimentos
            </h2>
          </div>

          {/* Controles de Layout, Variante A/B, Rebalancear e Restaurar */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-800 bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => setVariant('A')}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  variant === 'A' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <ArrowRightLeft className="h-3.5 w-3.5" /> Cardápio A
              </button>
              <button
                type="button"
                onClick={() => setVariant('B')}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  variant === 'B' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <ArrowRightLeft className="h-3.5 w-3.5" /> Cardápio B
              </button>
            </div>

            <div className="hidden rounded-xl border border-slate-800 bg-slate-950 p-1 sm:inline-flex">
              <button
                type="button"
                onClick={() => setWideLayout(true)}
                title="Visualização Ampla (1 coluna)"
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                  wideLayout ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Rows3 className="h-3.5 w-3.5" /> Amplo
              </button>
              <button
                type="button"
                onClick={() => setWideLayout(false)}
                title="Grade 2 Colunas"
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                  !wideLayout ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" /> 2 Cols
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onRebalance(variant);
                flashNotice('Porções rebalanceadas proporcionalmente para a sua meta calórica!');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25"
            >
              <Scale className="h-3.5 w-3.5" /> Rebalancear Meta
            </button>

            <button
              type="button"
              onClick={() => {
                onResetMenu();
                flashNotice('Cardápio restaurado para a sugestão inicial!');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Restaurar
            </button>
          </div>
        </div>

        {/* BARRAS DE ADERÊNCIA AO VIVO */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Calorias', actual: `${totalKcal}`, target: `${nutrition.targetKcal} kcal`, pct: macroProgress(totalKcal, nutrition.targetKcal), bar: 'from-emerald-400 to-teal-300' },
            { label: 'Proteína', actual: `${totalProt}g`, target: `${physiology.macros.proteinG}g`, pct: macroProgress(totalProt, physiology.macros.proteinG), bar: 'from-emerald-500 to-emerald-300' },
            { label: 'Carboidrato', actual: `${totalCarb}g`, target: `${physiology.macros.carbsG}g`, pct: macroProgress(totalCarb, physiology.macros.carbsG), bar: 'from-sky-500 to-cyan-300' },
            { label: 'Gorduras', actual: `${totalFat}g`, target: `${physiology.macros.fatG}g`, pct: macroProgress(totalFat, physiology.macros.fatG), bar: 'from-amber-500 to-yellow-300' },
            { label: 'Fibras', actual: `${totalFiber}g`, target: `${nutrition.fiberTargetG}g`, pct: macroProgress(totalFiber, nutrition.fiberTargetG), bar: 'from-violet-500 to-fuchsia-400' },
          ].map((m) => (
            <div key={m.label} className="rounded-2xl border border-slate-800/80 bg-slate-950/75 p-3">
              <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                <span className="text-slate-400">{m.label}</span>
                <span className="font-bold text-white">{m.actual}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div style={{ width: `${m.pct}%` }} className={`h-full rounded-full bg-gradient-to-r ${m.bar} transition-all duration-300`} />
              </div>
              <div className="mt-1 font-mono text-[10px] text-slate-500">Meta: {m.target}</div>
            </div>
          ))}
        </div>

        {dislikedFoodObjects.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center gap-1.5 rounded-2xl border border-rose-500/25 bg-rose-500/5 px-3.5 py-2.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-rose-300">
              <Ban className="h-3 w-3" /> Aversões bloqueadas:
            </span>
            {dislikedFoodObjects.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  onUnblockFood(f.id);
                  flashNotice(`${f.name} liberado novamente no catálogo!`);
                }}
                title="Clique para desbloquear este alimento"
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/15 px-2 py-0.5 font-semibold text-rose-100 transition hover:bg-rose-500/25"
              >
                {f.name} <X className="h-3 w-3" />
              </button>
            ))}
          </div>
        ) : null}

        {notice ? (
          <div className="animate-panel-in mt-4 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-200">
            ✓ {notice}
          </div>
        ) : null}
      </SpotlightCard>

      {/* CARDS AMPLOS DE REFEIÇÃO */}
      <div className={`grid gap-5 ${wideLayout ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-2'}`}>
        {activeMeals.map((meal) => {
          const mKcal = Math.max(1, meal.totalKcal);
          const pShare = Math.round(((meal.totalProteinG * 4) / mKcal) * 100);
          const cShare = Math.round(((meal.totalCarbsG * 4) / mKcal) * 100);
          const fShare = Math.max(0, 100 - pShare - cShare);

          return (
            <article key={meal.id} className="surface-card rounded-3xl p-5 sm:p-6">
              {/* Cabeçalho da Refeição */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-slate-800 px-2.5 py-0.5 font-mono text-xs font-extrabold text-sky-300">
                      {meal.suggestedTime}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg border border-sky-500/25 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                      <Droplets className="h-3 w-3" /> +{meal.hydrationMl} ml água
                    </span>
                    <span className="text-xs font-semibold text-emerald-300">{meal.roleLabel}</span>
                  </div>
                  <h3 className="mt-1.5 text-lg font-extrabold text-white">{meal.title}</h3>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-right font-mono text-xs tabular-nums">
                    <div className="text-lg font-extrabold text-white">{meal.totalKcal} kcal</div>
                    <div className="text-[11px] text-slate-400">
                      P <strong className="text-emerald-300">{meal.totalProteinG}g</strong> · C{' '}
                      <strong className="text-sky-300">{meal.totalCarbsG}g</strong> · G{' '}
                      <strong className="text-amber-300">{meal.totalFatG}g</strong> · Fib {meal.totalFiberG}g
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAddCatalog(meal.id, meal.title)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-md shadow-emerald-500/15 transition hover:bg-emerald-300 active:scale-[0.98]"
                  >
                    <Plus className="h-4 w-4" /> Adicionar Alimento
                  </button>
                </div>
              </div>

              {/* Barra proporcional de macros */}
              <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div style={{ width: `${pShare}%` }} className="bg-emerald-400 transition-all duration-300" />
                <div style={{ width: `${cShare}%` }} className="bg-sky-400 transition-all duration-300" />
                <div style={{ width: `${fShare}%` }} className="bg-amber-400 transition-all duration-300" />
              </div>

              {/* Lista de Alimentos Moldáveis */}
              <ul className="mt-4 space-y-3">
                {meal.items.map((item, idx) => (
                  <li
                    key={`${meal.id}_${item.foodId}_${idx}`}
                    className="rounded-2xl border border-slate-800/90 bg-slate-950/75 p-4 transition hover:border-slate-700"
                  >
                    <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                      {/* Nome + medida */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-white">{item.name}</span>
                          <span className="rounded-md bg-slate-800/90 px-2 py-0.5 font-mono text-[10px] uppercase text-slate-400">
                            {item.measureHint}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-3 font-mono text-[11px] tabular-nums text-slate-400">
                          <span className="font-bold text-white">{item.kcal} kcal</span>
                          <span className="text-emerald-300">Prot {item.proteinG}g</span>
                          <span className="text-sky-300">Carb {item.carbsG}g</span>
                          <span className="text-amber-300">Gord {item.fatG}g</span>
                          <span>Fib {item.fiberG}g</span>
                        </div>
                      </div>

                      {/* Controle de Gramas (-10 / Slider / +10) + Catálogo + Remover */}
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-2 py-1.5">
                          <button
                            type="button"
                            aria-label={`Diminuir porção de ${item.name}`}
                            onClick={() => onUpdateGrams(meal.id, idx, item.grams - 10)}
                            className="flex h-6 w-6 items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <input
                            type="range"
                            min={10}
                            max={350}
                            step={5}
                            value={Math.min(350, item.grams)}
                            onChange={(e) => onUpdateGrams(meal.id, idx, Number(e.target.value))}
                            aria-label={`Porção em gramas de ${item.name}`}
                            className="w-20 sm:w-28"
                          />
                          <span className="min-w-[46px] text-center font-mono text-xs font-extrabold tabular-nums text-emerald-300">
                            {item.grams}g
                          </span>
                          <button
                            type="button"
                            aria-label={`Aumentar porção de ${item.name}`}
                            onClick={() => onUpdateGrams(meal.id, idx, item.grams + 10)}
                            className="flex h-6 w-6 items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => openSwapCatalog(meal.id, meal.title, idx, item.category)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/10 px-3 py-2 text-[11px] font-bold text-sky-200 transition hover:bg-sky-500/20"
                        >
                          <Search className="h-3.5 w-3.5" /> Catálogo
                        </button>

                        <button
                          type="button"
                          title="Não gosto deste alimento — bloquear e trocar automaticamente"
                          onClick={() => {
                            onBlockFood(item.foodId);
                            flashNotice(`${item.name} bloqueado por gosto pessoal e substituído automaticamente!`);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-2 text-[11px] font-semibold text-slate-400 transition hover:border-amber-500/40 hover:bg-amber-500/10 hover:text-amber-200"
                        >
                          <Ban className="h-3.5 w-3.5" /> Não gosto
                        </button>

                        {meal.items.length > 1 ? (
                          <button
                            type="button"
                            aria-label={`Remover ${item.name}`}
                            onClick={() => {
                              onRemoveFood(meal.id, idx);
                              flashNotice(`${item.name} removido de ${meal.title}`);
                            }}
                            className="rounded-xl border border-slate-800 p-2 text-slate-500 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </div>

                    {/* Trocas rápidas 1-clique */}
                    {item.alternatives.length > 0 ? (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-800/70 pt-2.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500">
                          <RefreshCw className="h-3 w-3" /> Troca rápida:
                        </span>
                        {item.alternatives.map((alt) => (
                          <button
                            key={alt.foodId}
                            type="button"
                            onClick={() => {
                              onSwapFood(meal.id, idx, alt.foodId);
                              flashNotice(`Trocado para ${alt.name} (${alt.grams}g)`);
                            }}
                            className="rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-200 transition hover:border-emerald-400/70 hover:bg-emerald-500/10 hover:text-emerald-200 active:scale-[0.98]"
                          >
                            {alt.name} <span className="font-mono text-slate-400">({alt.grams}g)</span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>

              {/* Dica segura de preparo */}
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-slate-800/80 bg-slate-950/55 p-3.5 text-xs text-slate-300">
                <ChefHat className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  <strong className="text-slate-100">Preparo sugerido:</strong> {meal.prepTip}
                </span>
              </div>
            </article>
          );
        })}
      </div>

      {/* HIDRATAÇÃO & SUPLEMENTAÇÃO */}
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="surface-card rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-white">
              Cronograma de Hidratação ({physiology.hydrationLiters.toFixed(1).replace('.', ',')} L/dia)
            </h3>
            <Droplets className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-3.5 space-y-2">
            {nutrition.hydrationSchedule.map((h) => (
              <div
                key={h.time}
                className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/70 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-bold text-white">{h.time}</span>
                  <span className="ml-2 text-slate-400">· {h.cue}</span>
                </div>
                <span className="font-mono font-extrabold tabular-nums text-sky-300">{h.ml} ml</span>
              </div>
            ))}
          </div>
        </section>

        <section className="surface-card rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-white">
              Suplementação Opcional (Grau A)
            </h3>
            <Pill className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-3.5 space-y-2.5">
            {nutrition.supplements.map((sup) => (
              <div key={sup.name} className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-white">{sup.name}</strong>
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                    {sup.dose}
                  </span>
                </div>
                <p className="mt-1 text-slate-300">{sup.evidence}</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  {sup.timing} · {sup.caution}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* MODAL NATIVO: CATÁLOGO AMPLO ZERO-ALÉRGENO */}
      <NativeDialog
        open={pickerState !== null}
        onClose={() => setPickerState(null)}
        title={
          pickerState?.mode === 'add'
            ? `Adicionar em ${pickerState.mealTitle}`
            : `Substituir item em ${pickerState?.mealTitle ?? ''}`
        }
        subtitle={`Catálogo 100% filtrado (${allowedCatalog.length} alimentos seguros · ${
          nutrition.activeRestrictions.length > 0
            ? `sem ${nutrition.activeRestrictions.map((r) => RESTRICTION_LABELS[r].label).join(', ')}`
            : 'sem restrições'
        })`}
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar alimento (ex.: frango, batata, tapioca, abacaxi...)"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CAT_FILTER_LABELS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCatFilter(c.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  catFilter === c.id
                    ? 'bg-emerald-400 text-slate-950'
                    : 'border border-slate-800 bg-slate-950 text-slate-300 hover:text-white'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {filteredCatalog.length > 0 ? (
              filteredCatalog.map((food) => (
                <button
                  key={food.id}
                  type="button"
                  onClick={() => handlePickFood(food)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-left text-xs transition hover:border-emerald-400/70 hover:bg-emerald-500/10"
                >
                  <div>
                    <div className="font-bold text-white">{food.name}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {food.unitHint} · porção base {food.defaultPortionG}g
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-mono text-[10px] tabular-nums">
                    <div className="font-bold text-emerald-300">{food.kcalPer100g} kcal/100g</div>
                    <div className="text-slate-400">
                      P{food.proteinPer100g} C{food.carbsPer100g} G{food.fatPer100g}
                    </div>
                  </div>
                </button>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
                <Sparkles className="mx-auto mb-2 h-5 w-5 text-slate-600" />
                Nenhum alimento compatível com este filtro/busca.
              </div>
            )}
          </div>
        </div>
      </NativeDialog>
    </div>
  );
}
