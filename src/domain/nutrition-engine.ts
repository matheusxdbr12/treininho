import { FOODS_TACO_DB, isFoodAllowed } from '../data/foods-taco';
import type {
  DietaryRestriction,
  FoodCategory,
  FoodItem,
  MealSlot,
  NutritionPlan,
  PhysiologySummary,
  PlannedFoodPortion,
  PlannedMeal,
  ShoppingItem,
  SupplementSuggestion,
  UserProfile,
} from './types';

interface MealBlueprint {
  id: string;
  slot: MealSlot;
  title: string;
  roleLabel: string;
  suggestedTime: string;
  kcalShare: number;
  waterShare: number;
  categories: FoodCategory[];
}

function getMealBlueprints(mealsPerDay: number): MealBlueprint[] {
  if (mealsPerDay <= 3) {
    return [
      {
        id: 'meal_cafe',
        slot: 'cafe',
        title: 'Café da Manhã',
        roleLabel: 'Ativação Metabólica & Saciedade',
        suggestedTime: '07:30',
        kcalShare: 0.28,
        waterShare: 0.30,
        categories: ['proteina', 'carboidrato', 'fruta', 'gordura'],
      },
      {
        id: 'meal_almoco',
        slot: 'almoco',
        title: 'Almoço',
        roleLabel: 'Base Energética & Recuperação',
        suggestedTime: '12:30',
        kcalShare: 0.39,
        waterShare: 0.40,
        categories: ['proteina', 'carboidrato', 'vegetal', 'gordura'],
      },
      {
        id: 'meal_jantar',
        slot: 'jantar',
        title: 'Jantar',
        roleLabel: 'Reparo Muscular & Sono Limpo',
        suggestedTime: '19:30',
        kcalShare: 0.33,
        waterShare: 0.30,
        categories: ['proteina', 'carboidrato', 'vegetal', 'gordura'],
      },
    ];
  }
  if (mealsPerDay === 4) {
    return [
      {
        id: 'meal_cafe',
        slot: 'cafe',
        title: 'Café da Manhã',
        roleLabel: 'Energia Estável & Foco Matinal',
        suggestedTime: '07:30',
        kcalShare: 0.23,
        waterShare: 0.25,
        categories: ['proteina', 'carboidrato', 'fruta'],
      },
      {
        id: 'meal_almoco',
        slot: 'almoco',
        title: 'Almoço',
        roleLabel: 'Base Principal de Glicogênio & Proteína',
        suggestedTime: '12:30',
        kcalShare: 0.32,
        waterShare: 0.30,
        categories: ['proteina', 'carboidrato', 'vegetal', 'gordura'],
      },
      {
        id: 'meal_lanche',
        slot: 'lanche',
        title: 'Lanche / Pré-Treino',
        roleLabel: 'Combustível Rápido (60–90 min antes do treino)',
        suggestedTime: '16:00',
        kcalShare: 0.17,
        waterShare: 0.25,
        categories: ['laticinio_alt', 'fruta', 'gordura'],
      },
      {
        id: 'meal_jantar',
        slot: 'jantar',
        title: 'Jantar / Pós-Treino',
        roleLabel: 'Síntese Proteica & Recuperação Noturna',
        suggestedTime: '20:00',
        kcalShare: 0.28,
        waterShare: 0.20,
        categories: ['proteina', 'carboidrato', 'vegetal', 'gordura'],
      },
    ];
  }
  return [
    {
      id: 'meal_cafe',
      slot: 'cafe',
      title: 'Café da Manhã',
      roleLabel: 'Ativação Metabólica & Foco',
      suggestedTime: '07:00',
      kcalShare: 0.20,
      waterShare: 0.20,
      categories: ['proteina', 'carboidrato', 'fruta'],
    },
    {
      id: 'meal_almoco',
      slot: 'almoco',
      title: 'Almoço',
      roleLabel: 'Base Principal de Macros & Fibras',
      suggestedTime: '12:00',
      kcalShare: 0.29,
      waterShare: 0.25,
      categories: ['proteina', 'carboidrato', 'vegetal', 'gordura'],
    },
    {
      id: 'meal_lanche',
      slot: 'lanche',
      title: 'Lanche / Pré-Treino',
      roleLabel: 'Energia de Alta Performance (60–90 min antes)',
      suggestedTime: '15:30',
      kcalShare: 0.16,
      waterShare: 0.25,
      categories: ['laticinio_alt', 'carboidrato', 'fruta'],
    },
    {
      id: 'meal_jantar',
      slot: 'jantar',
      title: 'Jantar / Pós-Treino',
      roleLabel: 'Reposição de Glicogênio & Proteína',
      suggestedTime: '19:30',
      kcalShare: 0.25,
      waterShare: 0.20,
      categories: ['proteina', 'carboidrato', 'vegetal', 'gordura'],
    },
    {
      id: 'meal_ceia',
      slot: 'ceia',
      title: 'Ceia Leve',
      roleLabel: 'Saciedade & Recuperação Noturna',
      suggestedTime: '22:00',
      kcalShare: 0.10,
      waterShare: 0.10,
      categories: ['proteina', 'gordura'],
    },
  ];
}

function roundTo5(n: number): number {
  return Math.max(5, Math.round(n / 5) * 5);
}

function clampPortion(food: FoodItem, grams: number): number {
  const clamped = Math.max(food.minPortionG, Math.min(food.maxPortionG, grams));
  return roundTo5(clamped);
}

function computeMacrosForPortion(food: FoodItem, grams: number) {
  const factor = grams / 100;
  return {
    kcal: Math.round(food.kcalPer100g * factor),
    proteinG: Number((food.proteinPer100g * factor).toFixed(1)),
    carbsG: Number((food.carbsPer100g * factor).toFixed(1)),
    fatG: Number((food.fatPer100g * factor).toFixed(1)),
    fiberG: Number((food.fiberPer100g * factor).toFixed(1)),
  };
}

function findCandidates(
  allowedFoods: FoodItem[],
  slot: MealSlot,
  category: FoodCategory
): FoodItem[] {
  const targetCat =
    category === 'laticinio_alt' &&
    !allowedFoods.some((f) => f.category === 'laticinio_alt' && f.slots.includes(slot))
      ? 'proteina'
      : category;

  const exact = allowedFoods.filter((f) => f.category === targetCat && f.slots.includes(slot));
  if (exact.length > 0) return exact;

  return allowedFoods.filter((f) => f.category === targetCat);
}

function buildPortionWithAlternatives(
  food: FoodItem,
  grams: number,
  candidates: FoodItem[]
): PlannedFoodPortion {
  const finalG = clampPortion(food, grams);
  const m = computeMacrosForPortion(food, finalG);

  const alternatives = candidates
    .filter((alt) => alt.id !== food.id)
    .slice(0, 3)
    .map((alt) => {
      const targetG =
        alt.kcalPer100g > 0 ? clampPortion(alt, (m.kcal / alt.kcalPer100g) * 100) : alt.defaultPortionG;
      const altKcal = Math.round((alt.kcalPer100g * targetG) / 100);
      const altProt = Number(((alt.proteinPer100g * targetG) / 100).toFixed(1));
      return {
        foodId: alt.id,
        name: alt.name,
        grams: targetG,
        kcal: altKcal,
        proteinG: altProt,
      };
    });

  return {
    foodId: food.id,
    name: food.name,
    category: food.category,
    grams: finalG,
    measureHint: food.unitHint,
    kcal: m.kcal,
    proteinG: m.proteinG,
    carbsG: m.carbsG,
    fatG: m.fatG,
    fiberG: m.fiberG,
    alternatives,
  };
}

function sumMeal(items: PlannedFoodPortion[]) {
  return {
    totalKcal: items.reduce((s, it) => s + it.kcal, 0),
    totalProteinG: Number(items.reduce((s, it) => s + it.proteinG, 0).toFixed(1)),
    totalCarbsG: Number(items.reduce((s, it) => s + it.carbsG, 0).toFixed(1)),
    totalFatG: Number(items.reduce((s, it) => s + it.fatG, 0).toFixed(1)),
    totalFiberG: Number(items.reduce((s, it) => s + it.fiberG, 0).toFixed(1)),
  };
}

/** Gera dica de preparo 100% segura usando somente os nomes reais dos itens filtrados */
function buildSafePrepTip(slot: MealSlot, items: PlannedFoodPortion[]): string {
  const names = items.map((i) => i.name.toLowerCase());
  const hasAzeite = names.some((n) => n.includes('azeite'));
  const hasVeg = items.some((i) => i.category === 'vegetal');

  if (slot === 'cafe') {
    return 'Prepare com temperos naturais (canela na fruta ou ervas na proteína); evite açúcar refinado para manter energia estável.';
  }
  if (slot === 'almoco' || slot === 'jantar') {
    if (hasAzeite && hasVeg) {
      return 'Grelhe ou asse a proteína com alho, limão e páprica; regue a salada/legumes com o azeite cru ao finalizar no prato.';
    }
    return 'Monte metade do prato com vegetais/fibras e tempere com limão, alho e ervas naturais para alta saciedade.';
  }
  if (slot === 'lanche') {
    return 'Consuma 60–90 min antes do treino para energia estável sem peso estomacal na corrida ou barra.';
  }
  return 'Refeição leve e de boa digestão 60–90 min antes de dormir para otimizar sono e recuperação.';
}

export function buildShoppingList(meals: PlannedMeal[]): ShoppingItem[] {
  const map = new Map<string, ShoppingItem>();
  for (const meal of meals) {
    for (const item of meal.items) {
      const prev = map.get(item.foodId);
      const addG = item.grams * 7;
      if (prev) {
        prev.weeklyGrams += addG;
      } else {
        map.set(item.foodId, {
          foodId: item.foodId,
          name: item.name,
          category: item.category,
          weeklyGrams: addG,
          displayQty: '',
        });
      }
    }
  }
  const result = Array.from(map.values()).map((entry) => ({
    ...entry,
    displayQty:
      entry.weeklyGrams >= 1000
        ? `${(entry.weeklyGrams / 1000).toFixed(2).replace('.', ',')} kg`
        : `${entry.weeklyGrams} g`,
  }));

  const order: Record<FoodCategory, number> = {
    proteina: 1,
    laticinio_alt: 2,
    carboidrato: 3,
    fruta: 4,
    vegetal: 5,
    gordura: 6,
  };
  return result.toSorted((a, b) => order[a.category] - order[b.category] || a.name.localeCompare(b.name));
}

function buildMealsVariant(
  blueprints: MealBlueprint[],
  allowedFoods: FoodItem[],
  physiology: PhysiologySummary,
  variantOffset: number
): PlannedMeal[] {
  const usedCounter = new Map<string, number>();
  const totalWaterMl = Math.round(physiology.hydrationLiters * 1000);

  const pickBest = (candidates: FoodItem[], mealIdx: number): FoodItem | null => {
    if (candidates.length === 0) return null;
    const sorted = candidates.toSorted((a, b) => {
      const ua = usedCounter.get(a.id) ?? 0;
      const ub = usedCounter.get(b.id) ?? 0;
      if (ua !== ub) return ua - ub;
      const hashA = (a.id.charCodeAt(0) + a.id.length * 3 + mealIdx + variantOffset * 5) % 13;
      const hashB = (b.id.charCodeAt(0) + b.id.length * 3 + mealIdx + variantOffset * 5) % 13;
      return hashA - hashB;
    });
    const pickIdx = variantOffset > 0 && sorted.length > 1 ? 1 : 0;
    const chosen = sorted[pickIdx];
    usedCounter.set(chosen.id, (usedCounter.get(chosen.id) ?? 0) + 1);
    return chosen;
  };

  return blueprints.map((bp, idx) => {
    const mealTargetKcal = Math.round(physiology.targetKcal * bp.kcalShare);
    const mealTargetProt = Math.round(physiology.macros.proteinG * bp.kcalShare);
    const mealTargetCarb = Math.round(physiology.macros.carbsG * bp.kcalShare);
    const mealTargetFat = Math.round(physiology.macros.fatG * bp.kcalShare);

    const items: PlannedFoodPortion[] = [];

    for (const cat of bp.categories) {
      const candidates = findCandidates(allowedFoods, bp.slot, cat);
      const chosen = pickBest(candidates, idx);
      if (!chosen) continue;

      let targetG = chosen.defaultPortionG;
      if (chosen.category === 'proteina' && chosen.proteinPer100g >= 8) {
        targetG = ((mealTargetProt * 0.78) / chosen.proteinPer100g) * 100;
      } else if (chosen.category === 'laticinio_alt') {
        targetG = chosen.defaultPortionG;
      } else if (chosen.category === 'carboidrato' && chosen.carbsPer100g >= 10) {
        targetG = ((mealTargetCarb * 0.72) / chosen.carbsPer100g) * 100;
      } else if (chosen.category === 'gordura' && chosen.fatPer100g >= 8) {
        targetG = ((mealTargetFat * 0.55) / chosen.fatPer100g) * 100;
      } else {
        targetG = chosen.defaultPortionG;
      }

      items.push(buildPortionWithAlternatives(chosen, targetG, candidates));
    }

    const currentSum = sumMeal(items);
    const kcalDiff = mealTargetKcal - currentSum.totalKcal;
    const carbIdx = items.findIndex((it) => it.category === 'carboidrato');
    if (carbIdx >= 0 && Math.abs(kcalDiff) >= 45) {
      const carbItem = items[carbIdx];
      const foodObj = allowedFoods.find((f) => f.id === carbItem.foodId);
      if (foodObj && foodObj.kcalPer100g > 0) {
        const deltaG = (kcalDiff / foodObj.kcalPer100g) * 100;
        const candidates = findCandidates(allowedFoods, bp.slot, 'carboidrato');
        items[carbIdx] = buildPortionWithAlternatives(foodObj, carbItem.grams + deltaG, candidates);
      }
    }

    const totals = sumMeal(items);
    const hydrationMl = Math.round((totalWaterMl * bp.waterShare) / 50) * 50;

    return {
      id: variantOffset === 0 ? bp.id : `${bp.id}_b`,
      slot: bp.slot,
      title: bp.title,
      roleLabel: bp.roleLabel,
      suggestedTime: bp.suggestedTime,
      hydrationMl,
      prepTip: buildSafePrepTip(bp.slot, items),
      items,
      ...totals,
    };
  });
}

function buildOptionalSupplements(
  profile: UserProfile,
  physiology: PhysiologySummary,
  restrictions: DietaryRestriction[]
): SupplementSuggestion[] {
  const isVegan = restrictions.includes('vegano');
  const isLactoseFree = restrictions.includes('lactose');

  const list: SupplementSuggestion[] = [
    {
      name: 'Creatina Monohidratada (opcional · Evidência Grau A)',
      dose: `${Math.max(3, Math.min(5, Math.round(profile.weightKg * 0.05)))} g/dia (uso contínuo)`,
      timing: 'Qualquer horário junto de uma refeição',
      evidence: 'Auxilia ganho de força em barra fixa, impulsão horizontal e recuperação entre séries.',
      caution: 'Mantenha hidratação diária em dia; valide com médico/nutricionista se houver histórico renal.',
    },
  ];

  if (!physiology.parqAlert) {
    const cafMg = Math.min(250, Math.round(profile.weightKg * 3));
    list.push({
      name: 'Café preto / Cafeína pré-treino (opcional)',
      dose: `~100–${cafMg} mg (1 a 2 xícaras de café coado)`,
      timing: '30–45 min antes de treinos intensos ou simulados TAF',
      evidence: 'Reduz percepção de esforço na corrida Cooper (12 min) e melhora foco neuromuscular.',
      caution: 'Evite após 16h para não prejudicar o sono ou em caso de ansiedade/taquicardia.',
    });
  }

  list.push({
    name: isVegan
      ? 'Proteína Vegetal Isolada (Ervilha + Arroz — opcional)'
      : isLactoseFree
        ? 'Whey Isolado Zero Lactose (opcional)'
        : 'Whey Protein Concentrado/Isolado (opcional)',
    dose: '1 scoop (~30 g) apenas por praticidade',
    timing: 'Lanches corridos ou pós-treino quando faltar tempo para comida sólida',
    evidence: 'Não é obrigatório: serve apenas para facilitar o alcance da meta diária de proteína.',
    caution: 'Comida de verdade sempre é prioridade; confira o rótulo quanto a traços de alérgenos.',
  });

  return list;
}

export function generateNutritionPlan(
  profile: UserProfile,
  physiology: PhysiologySummary
): NutritionPlan {
  const restrictions: DietaryRestriction[] = Array.from(new Set(profile.restrictions));
  const allowedFoods = FOODS_TACO_DB.filter((f) => isFoodAllowed(f, restrictions));
  const blueprints = getMealBlueprints(profile.mealsPerDay);

  const meals = buildMealsVariant(blueprints, allowedFoods, physiology, 0);
  const alternateMeals = buildMealsVariant(blueprints, allowedFoods, physiology, 1);

  const actualKcal = meals.reduce((s, m) => s + m.totalKcal, 0);
  const actualProteinG = Number(meals.reduce((s, m) => s + m.totalProteinG, 0).toFixed(1));
  const actualCarbsG = Number(meals.reduce((s, m) => s + m.totalCarbsG, 0).toFixed(1));
  const actualFatG = Number(meals.reduce((s, m) => s + m.totalFatG, 0).toFixed(1));
  const actualFiberG = Number(meals.reduce((s, m) => s + m.totalFiberG, 0).toFixed(1));

  const totalWaterMl = Math.round(physiology.hydrationLiters * 1000);
  const hydrationSchedule = [
    { time: 'Ao acordar', ml: Math.round((totalWaterMl * 0.18) / 50) * 50, cue: 'Rehidratação pós-sono' },
    { time: 'Manhã (09h–11h)', ml: Math.round((totalWaterMl * 0.22) / 50) * 50, cue: 'Garrafa fixa na mesa' },
    { time: 'Tarde (14h–16h)', ml: Math.round((totalWaterMl * 0.22) / 50) * 50, cue: 'Preparo pré-treino' },
    { time: 'Durante o Treino', ml: Math.round((totalWaterMl * 0.23) / 50) * 50, cue: 'Goles a cada 15 min' },
    { time: 'Noite (até 21h)', ml: Math.round((totalWaterMl * 0.15) / 50) * 50, cue: 'Fechamento sem atrapalhar o sono' },
  ];

  return {
    targetKcal: physiology.targetKcal,
    actualKcal,
    actualProteinG,
    actualCarbsG,
    actualFatG,
    actualFiberG,
    fiberTargetG: physiology.macros.fiberTargetG,
    activeRestrictions: restrictions,
    meals,
    alternateMeals,
    shoppingList: buildShoppingList(meals),
    hydrationSchedule,
    hydrationNote: `Meta diária sugerida: ${physiology.hydrationLiters.toFixed(1).replace('.', ',')} L de água (+500 ml em dias muito quentes ou simulados).`,
    supplements: buildOptionalSupplements(profile, physiology, restrictions),
    safetyDisclaimer:
      'Sugestão alimentar educativa baseada em médias TACO/IBGE e filtrada deterministicamente pelas suas restrições. Não substitui prescrição individualizada de Nutricionista (CRN). Confira sempre rótulos para traços de alérgenos.',
  };
}

/**
 * Troca determinística de 1 item em uma refeição (Cardápio A ou B) respeitando estritamente as restrições ativas.
 */
export function swapMealItem(
  plan: NutritionPlan,
  mealId: string,
  itemIndex: number,
  newFoodId: string
): NutritionPlan {
  const allowedFoods = FOODS_TACO_DB.filter((f) => isFoodAllowed(f, plan.activeRestrictions));
  const newFood = allowedFoods.find((f) => f.id === newFoodId);
  if (!newFood) return plan;

  const updateList = (list: PlannedMeal[]) =>
    list.map((meal) => {
      if (meal.id !== mealId) return meal;
      const oldItem = meal.items[itemIndex];
      if (!oldItem) return meal;

      const candidates = findCandidates(allowedFoods, meal.slot, newFood.category);
      const targetG =
        newFood.kcalPer100g > 0 ? (oldItem.kcal / newFood.kcalPer100g) * 100 : newFood.defaultPortionG;
      const replacement = buildPortionWithAlternatives(newFood, targetG, candidates);
      const nextItems = meal.items.map((it, i) => (i === itemIndex ? replacement : it));
      return {
        ...meal,
        items: nextItems,
        prepTip: buildSafePrepTip(meal.slot, nextItems),
        ...sumMeal(nextItems),
      };
    });

  const updatedMeals = updateList(plan.meals);
  const updatedAlternate = updateList(plan.alternateMeals);

  return {
    ...plan,
    meals: updatedMeals,
    alternateMeals: updatedAlternate,
    actualKcal: updatedMeals.reduce((s, m) => s + m.totalKcal, 0),
    actualProteinG: Number(updatedMeals.reduce((s, m) => s + m.totalProteinG, 0).toFixed(1)),
    actualCarbsG: Number(updatedMeals.reduce((s, m) => s + m.totalCarbsG, 0).toFixed(1)),
    actualFatG: Number(updatedMeals.reduce((s, m) => s + m.totalFatG, 0).toFixed(1)),
    actualFiberG: Number(updatedMeals.reduce((s, m) => s + m.totalFiberG, 0).toFixed(1)),
    shoppingList: buildShoppingList(updatedMeals),
  };
}

function finalizeNutritionMutation(
  plan: NutritionPlan,
  updatedMeals: PlannedMeal[],
  updatedAlternate: PlannedMeal[]
): NutritionPlan {
  return {
    ...plan,
    meals: updatedMeals,
    alternateMeals: updatedAlternate,
    actualKcal: updatedMeals.reduce((s, m) => s + m.totalKcal, 0),
    actualProteinG: Number(updatedMeals.reduce((s, m) => s + m.totalProteinG, 0).toFixed(1)),
    actualCarbsG: Number(updatedMeals.reduce((s, m) => s + m.totalCarbsG, 0).toFixed(1)),
    actualFatG: Number(updatedMeals.reduce((s, m) => s + m.totalFatG, 0).toFixed(1)),
    actualFiberG: Number(updatedMeals.reduce((s, m) => s + m.totalFiberG, 0).toFixed(1)),
    shoppingList: buildShoppingList(updatedMeals),
  };
}

/** Ajusta a gramagem exata de um alimento em qualquer refeição (Cardápio A ou B) */
export function updateMealItemGrams(
  plan: NutritionPlan,
  mealId: string,
  itemIndex: number,
  nextGrams: number
): NutritionPlan {
  const allowedFoods = FOODS_TACO_DB.filter((f) => isFoodAllowed(f, plan.activeRestrictions));
  const safeG = Math.max(5, Math.min(600, roundTo5(nextGrams)));

  const updateList = (list: PlannedMeal[]) =>
    list.map((meal) => {
      if (meal.id !== mealId) return meal;
      const target = meal.items[itemIndex];
      if (!target) return meal;
      const food = allowedFoods.find((f) => f.id === target.foodId);
      if (!food) return meal;

      const m = computeMacrosForPortion(food, safeG);
      const nextItems = meal.items.map((it, idx) =>
        idx === itemIndex
          ? {
              ...it,
              grams: safeG,
              kcal: m.kcal,
              proteinG: m.proteinG,
              carbsG: m.carbsG,
              fatG: m.fatG,
              fiberG: m.fiberG,
            }
          : it
      );
      return { ...meal, items: nextItems, ...sumMeal(nextItems) };
    });

  return finalizeNutritionMutation(plan, updateList(plan.meals), updateList(plan.alternateMeals));
}

/** Adiciona um alimento seguro (validado contra restrições) a uma refeição */
export function addMealItem(
  plan: NutritionPlan,
  mealId: string,
  foodId: string,
  customGrams?: number
): NutritionPlan {
  const allowedFoods = FOODS_TACO_DB.filter((f) => isFoodAllowed(f, plan.activeRestrictions));
  const food = allowedFoods.find((f) => f.id === foodId);
  if (!food) return plan; // Bloqueio rígido contra alérgenos!

  const updateList = (list: PlannedMeal[]) =>
    list.map((meal) => {
      if (meal.id !== mealId) return meal;
      const candidates = findCandidates(allowedFoods, meal.slot, food.category);
      const portion = buildPortionWithAlternatives(food, customGrams ?? food.defaultPortionG, candidates);
      const nextItems = [...meal.items, portion];
      return {
        ...meal,
        items: nextItems,
        prepTip: buildSafePrepTip(meal.slot, nextItems),
        ...sumMeal(nextItems),
      };
    });

  return finalizeNutritionMutation(plan, updateList(plan.meals), updateList(plan.alternateMeals));
}

/** Remove um item de uma refeição (mantendo pelo menos 1 item para não esvaziar completamente) */
export function removeMealItem(
  plan: NutritionPlan,
  mealId: string,
  itemIndex: number
): NutritionPlan {
  const updateList = (list: PlannedMeal[]) =>
    list.map((meal) => {
      if (meal.id !== mealId || meal.items.length <= 1) return meal;
      const nextItems = meal.items.filter((_, idx) => idx !== itemIndex);
      return {
        ...meal,
        items: nextItems,
        prepTip: buildSafePrepTip(meal.slot, nextItems),
        ...sumMeal(nextItems),
      };
    });

  return finalizeNutritionMutation(plan, updateList(plan.meals), updateList(plan.alternateMeals));
}

/** Rebalanceia proporcionalmente as porções do cardápio ativo para cravar a meta calórica */
export function rebalanceMenuToTarget(plan: NutritionPlan, variant: 'A' | 'B'): NutritionPlan {
  const allowedFoods = FOODS_TACO_DB.filter((f) => isFoodAllowed(f, plan.activeRestrictions));
  const targetList = variant === 'A' ? plan.meals : plan.alternateMeals;
  const currentTotal = targetList.reduce((s, m) => s + m.totalKcal, 0);
  if (currentTotal <= 0) return plan;

  const ratio = Math.max(0.65, Math.min(1.5, plan.targetKcal / currentTotal));
  const scaled = targetList.map((meal) => {
    const nextItems = meal.items.map((it) => {
      const food = allowedFoods.find((f) => f.id === it.foodId);
      if (!food || it.category === 'vegetal') return it;
      const scaledG = clampPortion(food, it.grams * ratio);
      const m = computeMacrosForPortion(food, scaledG);
      return {
        ...it,
        grams: scaledG,
        kcal: m.kcal,
        proteinG: m.proteinG,
        carbsG: m.carbsG,
        fatG: m.fatG,
        fiberG: m.fiberG,
      };
    });
    return { ...meal, items: nextItems, ...sumMeal(nextItems) };
  });

  return finalizeNutritionMutation(
    plan,
    variant === 'A' ? scaled : plan.meals,
    variant === 'B' ? scaled : plan.alternateMeals
  );
}

/**
 * Bloqueia um alimento por gosto pessoal ("não gosto"), substituindo todas as suas ocorrências
 * em Cardápio A e B por alternativas seguras (sem alérgenos e fora da lista de aversões)
 * e removendo-o das opções de troca e da lista de compras.
 */
export function blockFoodAndReplace(
  plan: NutritionPlan,
  foodId: string,
  dislikedFoodIds: readonly string[]
): NutritionPlan {
  const blocked = new Set([...dislikedFoodIds, foodId]);
  const allowedFoods = FOODS_TACO_DB.filter(
    (f) => isFoodAllowed(f, plan.activeRestrictions) && !blocked.has(f.id)
  );

  const sanitizeMeals = (list: PlannedMeal[]): PlannedMeal[] =>
    list.map((meal) => {
      const nextItems: PlannedFoodPortion[] = [];
      for (const item of meal.items) {
        const candidates = findCandidates(allowedFoods, meal.slot, item.category);
        if (blocked.has(item.foodId)) {
          const fallback =
            candidates[0] ?? allowedFoods.find((f) => f.category === item.category) ?? null;
          if (fallback) {
            const equivalentGrams =
              fallback.kcalPer100g > 0
                ? (item.kcal / fallback.kcalPer100g) * 100
                : fallback.defaultPortionG;
            nextItems.push(buildPortionWithAlternatives(fallback, equivalentGrams, candidates));
          } else if (meal.items.length === 1) {
            // Mantém somente se for o último item da refeição sem substituto no catálogo
            nextItems.push({
              ...item,
              alternatives: item.alternatives.filter((a) => !blocked.has(a.foodId)),
            });
          }
        } else {
          const origFood = allowedFoods.find((f) => f.id === item.foodId);
          nextItems.push({
            ...item,
            alternatives: origFood
              ? buildPortionWithAlternatives(origFood, item.grams, candidates).alternatives
              : item.alternatives.filter((a) => !blocked.has(a.foodId)),
          });
        }
      }
      const safeItems = nextItems.length > 0 ? nextItems : meal.items;
      return {
        ...meal,
        items: safeItems,
        prepTip: buildSafePrepTip(meal.slot, safeItems),
        ...sumMeal(safeItems),
      };
    });

  return finalizeNutritionMutation(plan, sanitizeMeals(plan.meals), sanitizeMeals(plan.alternateMeals));
}

/** Retorna todo o catálogo seguro para busca/adição no estúdio de cardápio */
export function getAllowedFoodsCatalog(
  restrictions: readonly DietaryRestriction[],
  dislikedFoodIds: readonly string[] = []
): FoodItem[] {
  const blocked = new Set(dislikedFoodIds);
  return FOODS_TACO_DB.filter((f) => isFoodAllowed(f, restrictions) && !blocked.has(f.id));
}
