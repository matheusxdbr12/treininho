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
  UserProfile,
} from './types';

interface MealBlueprint {
  id: string;
  slot: MealSlot;
  title: string;
  suggestedTime: string;
  kcalShare: number;
  categories: FoodCategory[];
}

function getMealBlueprints(mealsPerDay: number): MealBlueprint[] {
  if (mealsPerDay <= 3) {
    return [
      { id: 'meal_cafe', slot: 'cafe', title: 'Café da Manhã', suggestedTime: '07:30', kcalShare: 0.28, categories: ['proteina', 'carboidrato', 'fruta', 'gordura'] },
      { id: 'meal_almoco', slot: 'almoco', title: 'Almoço', suggestedTime: '12:30', kcalShare: 0.39, categories: ['proteina', 'carboidrato', 'vegetal', 'gordura'] },
      { id: 'meal_jantar', slot: 'jantar', title: 'Jantar', suggestedTime: '19:30', kcalShare: 0.33, categories: ['proteina', 'carboidrato', 'vegetal', 'gordura'] },
    ];
  }
  if (mealsPerDay === 4) {
    return [
      { id: 'meal_cafe', slot: 'cafe', title: 'Café da Manhã', suggestedTime: '07:30', kcalShare: 0.23, categories: ['proteina', 'carboidrato', 'fruta'] },
      { id: 'meal_almoco', slot: 'almoco', title: 'Almoço', suggestedTime: '12:30', kcalShare: 0.32, categories: ['proteina', 'carboidrato', 'vegetal', 'gordura'] },
      { id: 'meal_lanche', slot: 'lanche', title: 'Lanche / Pré-Treino', suggestedTime: '16:00', kcalShare: 0.17, categories: ['laticinio_alt', 'fruta', 'gordura'] },
      { id: 'meal_jantar', slot: 'jantar', title: 'Jantar', suggestedTime: '20:00', kcalShare: 0.28, categories: ['proteina', 'carboidrato', 'vegetal', 'gordura'] },
    ];
  }
  return [
    { id: 'meal_cafe', slot: 'cafe', title: 'Café da Manhã', suggestedTime: '07:00', kcalShare: 0.20, categories: ['proteina', 'carboidrato', 'fruta'] },
    { id: 'meal_almoco', slot: 'almoco', title: 'Almoço', suggestedTime: '12:00', kcalShare: 0.29, categories: ['proteina', 'carboidrato', 'vegetal', 'gordura'] },
    { id: 'meal_lanche', slot: 'lanche', title: 'Lanche da Tarde', suggestedTime: '15:30', kcalShare: 0.16, categories: ['laticinio_alt', 'carboidrato', 'fruta'] },
    { id: 'meal_jantar', slot: 'jantar', title: 'Jantar', suggestedTime: '19:30', kcalShare: 0.25, categories: ['proteina', 'carboidrato', 'vegetal', 'gordura'] },
    { id: 'meal_ceia', slot: 'ceia', title: 'Ceia Leve', suggestedTime: '22:00', kcalShare: 0.10, categories: ['proteina', 'gordura'] },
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
  };
}

function findCandidates(
  allowedFoods: FoodItem[],
  slot: MealSlot,
  category: FoodCategory
): FoodItem[] {
  // Se não houver laticinio_alt (ex.: vegano), usa proteína compatível com o slot
  const targetCat =
    category === 'laticinio_alt' &&
    !allowedFoods.some((f) => f.category === 'laticinio_alt' && f.slots.includes(slot))
      ? 'proteina'
      : category;

  const exact = allowedFoods.filter((f) => f.category === targetCat && f.slots.includes(slot));
  if (exact.length > 0) return exact;

  // Fallback seguro dentro da mesma categoria (sempre respeitando allowedFoods!)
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
      return {
        foodId: alt.id,
        name: alt.name,
        grams: targetG,
        kcal: altKcal,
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
    alternatives,
  };
}

function sumMeal(items: PlannedFoodPortion[]) {
  return {
    totalKcal: items.reduce((s, it) => s + it.kcal, 0),
    totalProteinG: Number(items.reduce((s, it) => s + it.proteinG, 0).toFixed(1)),
    totalCarbsG: Number(items.reduce((s, it) => s + it.carbsG, 0).toFixed(1)),
    totalFatG: Number(items.reduce((s, it) => s + it.fatG, 0).toFixed(1)),
  };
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
  return result.sort((a, b) => order[a.category] - order[b.category] || a.name.localeCompare(b.name));
}

export function generateNutritionPlan(
  profile: UserProfile,
  physiology: PhysiologySummary
): NutritionPlan {
  const restrictions: DietaryRestriction[] = Array.from(new Set(profile.restrictions));
  const allowedFoods = FOODS_TACO_DB.filter((f) => isFoodAllowed(f, restrictions));
  const blueprints = getMealBlueprints(profile.mealsPerDay);

  const usedCounter = new Map<string, number>();

  const pickBest = (candidates: FoodItem[], mealIdx: number): FoodItem | null => {
    if (candidates.length === 0) return null;
    // Prioriza variedade entre almoço/jantar e menor custo quando empatado
    const sorted = [...candidates].sort((a, b) => {
      const ua = usedCounter.get(a.id) ?? 0;
      const ub = usedCounter.get(b.id) ?? 0;
      if (ua !== ub) return ua - ub;
      return (a.id.charCodeAt(0) + mealIdx) % 7 - ((b.id.charCodeAt(0) + mealIdx) % 7);
    });
    const chosen = sorted[0];
    usedCounter.set(chosen.id, (usedCounter.get(chosen.id) ?? 0) + 1);
    return chosen;
  };

  const meals: PlannedMeal[] = blueprints.map((bp, idx) => {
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
        targetG = (mealTargetProt * 0.78 / chosen.proteinPer100g) * 100;
      } else if (chosen.category === 'laticinio_alt') {
        targetG = chosen.defaultPortionG;
      } else if (chosen.category === 'carboidrato' && chosen.carbsPer100g >= 10) {
        targetG = (mealTargetCarb * 0.72 / chosen.carbsPer100g) * 100;
      } else if (chosen.category === 'gordura' && chosen.fatPer100g >= 8) {
        targetG = (mealTargetFat * 0.55 / chosen.fatPer100g) * 100;
      } else if (chosen.category === 'fruta') {
        targetG = chosen.defaultPortionG;
      } else if (chosen.category === 'vegetal') {
        targetG = chosen.defaultPortionG;
      }

      items.push(buildPortionWithAlternatives(chosen, targetG, candidates));
    }

    // Ajuste fino no carboidrato principal da refeição para aproximar da meta calórica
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
    return {
      id: bp.id,
      slot: bp.slot,
      title: bp.title,
      suggestedTime: bp.suggestedTime,
      items,
      ...totals,
    };
  });

  const actualKcal = meals.reduce((s, m) => s + m.totalKcal, 0);
  const actualProteinG = Number(meals.reduce((s, m) => s + m.totalProteinG, 0).toFixed(1));
  const actualCarbsG = Number(meals.reduce((s, m) => s + m.totalCarbsG, 0).toFixed(1));
  const actualFatG = Number(meals.reduce((s, m) => s + m.totalFatG, 0).toFixed(1));

  return {
    targetKcal: physiology.targetKcal,
    actualKcal,
    actualProteinG,
    actualCarbsG,
    actualFatG,
    activeRestrictions: restrictions,
    meals,
    shoppingList: buildShoppingList(meals),
    hydrationNote: `Meta diária sugerida: ${physiology.hydrationLiters.toFixed(1).replace('.', ',')} L de água (+500 ml em dias de treino intenso ou calor).`,
    safetyDisclaimer:
      'Sugestão alimentar educativa baseada em médias TACO/IBGE e filtrada pelas suas restrições. Não substitui prescrição individualizada de Nutricionista (CRN). Confira sempre rótulos para traços de alérgenos.',
  };
}

/**
 * Troca determinística de 1 item em uma refeição respeitando estritamente as restrições ativas.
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

  const updatedMeals = plan.meals.map((meal) => {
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
      ...sumMeal(nextItems),
    };
  });

  return {
    ...plan,
    meals: updatedMeals,
    actualKcal: updatedMeals.reduce((s, m) => s + m.totalKcal, 0),
    actualProteinG: Number(updatedMeals.reduce((s, m) => s + m.totalProteinG, 0).toFixed(1)),
    actualCarbsG: Number(updatedMeals.reduce((s, m) => s + m.totalCarbsG, 0).toFixed(1)),
    actualFatG: Number(updatedMeals.reduce((s, m) => s + m.totalFatG, 0).toFixed(1)),
    shoppingList: buildShoppingList(updatedMeals),
  };
}
