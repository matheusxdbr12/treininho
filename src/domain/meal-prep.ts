import type { FoodCategory, NutritionPlan } from './types';

export type PrepStationId = 'proteinas' | 'carboidratos' | 'hortifruti' | 'lanches_gorduras';

export interface PrepBatchItem {
  foodId: string;
  name: string;
  weeklyGrams: number;
  weeklyDisplay: string;
  portionsPerWeek: number;
  avgPortionG: number;
  estimatedWeeklyBrl: number;
  prepAction: string;
}

export interface PrepStation {
  id: PrepStationId;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  items: PrepBatchItem[];
}

export interface WeeklyMealPrepGuide {
  variant: 'A' | 'B';
  totalPrepMinutes: number;
  totalMarmitasPerWeek: number;
  estimatedWeeklyBrl: number;
  estimatedMonthlyBrl: number;
  estimatedDailyBrl: number;
  stations: PrepStation[];
  storageTips: string[];
}

/**
 * Faixa média educacional de varejo brasileiro (R$ por kg ou litro) por categoria TACO.
 * Referência aproximada para ajudar no planejamento de orçamento semanal.
 */
const AVG_BRL_PER_KG: Record<FoodCategory, number> = {
  proteina: 34,
  laticinio_alt: 18,
  carboidrato: 11,
  fruta: 10,
  vegetal: 12,
  gordura: 48,
};

function formatWeight(grams: number): string {
  if (grams >= 1000) return `${(grams / 1000).toFixed(2).replace('.', ',')} kg`;
  return `${Math.round(grams)} g`;
}

function getStationForCategory(cat: FoodCategory): PrepStationId {
  if (cat === 'proteina') return 'proteinas';
  if (cat === 'carboidrato') return 'carboidratos';
  if (cat === 'fruta' || cat === 'vegetal') return 'hortifruti';
  return 'lanches_gorduras';
}

function inferPrepAction(name: string, cat: FoodCategory): string {
  const low = name.toLowerCase();
  if (low.includes('ovo') || low.includes('omelete')) {
    return 'Preparar na hora ou deixar ovos cozidos com casca (duram 4 dias na geladeira).';
  }
  if (cat === 'proteina') {
    return 'Temperar e grelhar/assar em lote único; porcionar em potes herméticos (3d geladeira + 4d freezer).';
  }
  if (low.includes('arroz') || low.includes('feijão') || low.includes('lentilha') || low.includes('grão') || low.includes('macarrão')) {
    return 'Cozinhar lote semanal em panela grande e dividir nas marmitas principais.';
  }
  if (low.includes('batata') || low.includes('mandioca') || low.includes('inhame') || low.includes('abóbora') || low.includes('mandioquinha')) {
    return 'Cozinhar no vapor ou assar em cubos com ervas; dura até 5 dias refrigerado.';
  }
  if (cat === 'carboidrato') {
    return 'Porcionar seco/pronto em potes individuais para agilizar o café e lanches.';
  }
  if (cat === 'vegetal') {
    return 'Higienizar em hipoclorito (15 min), secar bem e guardar em pote forrado com papel-toalha.';
  }
  if (cat === 'fruta') {
    return 'Lavar e deixar fácil para consumo; congelar porções extras para vitaminas.';
  }
  return 'Deixar já porcionado em potinhos ou colheres-medida para não errar as calorias.';
}

/**
 * Gera o roteiro prático de "Prep de Domingo" (Batch Cooking) + estimativa de orçamento
 * a partir do cardápio ativo (A ou B) respeitando 100% das restrições e personalizações do usuário.
 */
export function buildWeeklyMealPrepGuide(
  nutrition: NutritionPlan,
  variant: 'A' | 'B' = 'A'
): WeeklyMealPrepGuide {
  const meals = variant === 'B' ? nutrition.alternateMeals : nutrition.meals;

  const agg = new Map<
    string,
    {
      foodId: string;
      name: string;
      category: FoodCategory;
      dailyGrams: number;
      dailyOccurrences: number;
    }
  >();

  for (const meal of meals) {
    for (const item of meal.items) {
      const prev = agg.get(item.foodId);
      if (prev) {
        prev.dailyGrams += item.grams;
        prev.dailyOccurrences += 1;
      } else {
        agg.set(item.foodId, {
          foodId: item.foodId,
          name: item.name,
          category: item.category,
          dailyGrams: item.grams,
          dailyOccurrences: 1,
        });
      }
    }
  }

  const buckets: Record<PrepStationId, PrepBatchItem[]> = {
    proteinas: [],
    carboidratos: [],
    hortifruti: [],
    lanches_gorduras: [],
  };

  let totalWeeklyBrl = 0;

  for (const entry of agg.values()) {
    const weeklyGrams = Math.round(entry.dailyGrams * 7);
    const portionsPerWeek = entry.dailyOccurrences * 7;
    const avgPortionG = Math.round(weeklyGrams / Math.max(1, portionsPerWeek));
    const estBrl = Number(((weeklyGrams / 1000) * AVG_BRL_PER_KG[entry.category]).toFixed(2));
    totalWeeklyBrl += estBrl;

    const stationId = getStationForCategory(entry.category);
    buckets[stationId].push({
      foodId: entry.foodId,
      name: entry.name,
      weeklyGrams,
      weeklyDisplay: formatWeight(weeklyGrams),
      portionsPerWeek,
      avgPortionG,
      estimatedWeeklyBrl: estBrl,
      prepAction: inferPrepAction(entry.name, entry.category),
    });
  }

  const allStations: PrepStation[] = [
    {
      id: 'proteinas',
      title: '1. Estação Proteínas (Forno / Grelha)',
      subtitle: 'Base de saciedade e recuperação muscular da semana',
      estimatedMinutes: buckets.proteinas.length > 0 ? 30 : 0,
      items: buckets.proteinas.toSorted((a, b) => b.weeklyGrams - a.weeklyGrams),
    },
    {
      id: 'carboidratos',
      title: '2. Estação Carboidratos (Panela / Vapor)',
      subtitle: 'Energia limpa para treinos, barra e corrida Cooper',
      estimatedMinutes: buckets.carboidratos.length > 0 ? 25 : 0,
      items: buckets.carboidratos.toSorted((a, b) => b.weeklyGrams - a.weeklyGrams),
    },
    {
      id: 'hortifruti',
      title: '3. Higienização Hortifruti (Folhas & Frutas)',
      subtitle: 'Fibras e micronutrientes prontos para pegar na geladeira',
      estimatedMinutes: buckets.hortifruti.length > 0 ? 15 : 0,
      items: buckets.hortifruti.toSorted((a, b) => b.weeklyGrams - a.weeklyGrams),
    },
    {
      id: 'lanches_gorduras',
      title: '4. Lanches, Laticínios & Gorduras Boas',
      subtitle: 'Porcionamento rápido para rotina corrida',
      estimatedMinutes: buckets.lanches_gorduras.length > 0 ? 10 : 0,
      items: buckets.lanches_gorduras.toSorted((a, b) => b.weeklyGrams - a.weeklyGrams),
    },
  ];
  const stations = allStations.filter((s) => s.items.length > 0);

  const totalPrepMinutes = stations.reduce((s, st) => s + st.estimatedMinutes, 0);
  const mainMealsPerDay = meals.filter((m) => m.slot === 'almoco' || m.slot === 'jantar').length;
  const totalMarmitasPerWeek = Math.max(7, mainMealsPerDay * 7);

  const weeklyRounded = Math.round(totalWeeklyBrl);
  return {
    variant,
    totalPrepMinutes,
    totalMarmitasPerWeek,
    estimatedWeeklyBrl: weeklyRounded,
    estimatedMonthlyBrl: Math.round(weeklyRounded * 4.3),
    estimatedDailyBrl: Number((weeklyRounded / 7).toFixed(2)),
    stations,
    storageTips: [
      'Deixe as marmitas de Segunda a Quarta na geladeira (até 3 dias) e congele Quinta a Domingo.',
      'Espere os alimentos esfriarem antes de tampar para evitar excesso de água ao descongelar.',
      'Mantenha saladas cruas e azeite em potes separados para preservar textura e crocância.',
    ],
  };
}

export function formatMealPrepForClipboard(guide: WeeklyMealPrepGuide, userName: string): string {
  const lines = [
    `🍱 Prep de Domingo — Treininho (${userName} · Cardápio ${guide.variant})`,
    `⏱️ Tempo estimado: ~${guide.totalPrepMinutes} min · ${guide.totalMarmitasPerWeek} marmitas/semana`,
    `💰 Orçamento médio estimado: R$ ${guide.estimatedWeeklyBrl}/sem (~R$ ${guide.estimatedDailyBrl.toFixed(2).replace('.', ',')}/dia)`,
    '',
  ];

  for (const st of guide.stations) {
    lines.push(`▸ ${st.title}`);
    for (const it of st.items) {
      lines.push(`  - ${it.name}: ${it.weeklyDisplay} (${it.portionsPerWeek}× ~${it.avgPortionG}g)`);
    }
    lines.push('');
  }
  return lines.join('\n');
}
