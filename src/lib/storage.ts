import { isFoodAllowed, FOODS_TACO_DB } from '@/data/foods-taco';
import { DEFAULT_USER_PROFILE } from '@/domain/plan-generator';
import {
  UserProfileSchema,
  type NutritionPlan,
  type TafMetricKey,
  type UserProfile,
} from '@/domain/types';

const STORAGE_KEY_PROFILE = 'treininho:v1:profile';
const STORAGE_KEY_SAVED = 'treininho:v1:saved_profiles';
const STORAGE_KEY_LOGS = 'treininho:v1:progress_logs';
const STORAGE_KEY_CHECKLISTS = 'treininho:v1:checklists';
const STORAGE_KEY_CUSTOM_NUTRITION = 'treininho:v1:custom_nutrition';

export interface SavedProfileEntry {
  id: string;
  label: string;
  updatedAtIso: string;
  profile: UserProfile;
}

export interface ProgressLogEntry {
  id: string;
  dateIso: string;
  weightKg: number;
  note: string;
  scores: Partial<Record<TafMetricKey, number>>;
}

export interface LocalChecklistsState {
  exercises: Record<string, boolean>;
  shopping: Record<string, boolean>;
  waterDateKey: string;
  waterMl: number;
  /** Cargas ou marcas anotadas por exercício (chave `${dayLabel}_${idx}`) */
  exerciseLoads: Record<string, string>;
  /** Exercícios trocados pelo substituto em 1 clique (chave `${dayLabel}_${idx}`) */
  swappedExercises: Record<string, boolean>;
  /** Aversões livres de alimentos bloqueados por gosto pessoal */
  dislikedFoodIds: string[];
}

interface StoredCustomNutrition {
  signature: string;
  nutrition: NutritionPlan;
}

export type ImportBackupResult =
  | {
      ok: true;
      profile: UserProfile;
      savedProfiles: SavedProfileEntry[];
      progressLogs: ProgressLogEntry[];
      checklists: LocalChecklistsState;
      customNutrition: NutritionPlan | null;
    }
  | {
      ok: false;
      error: string;
    };

function todayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Assinatura determinística que vincula o cardápio customizado ao perfil e às restrições atuais.
 * Se o usuário mudar peso, meta, refeições ou restrições, o cardápio salvo antigo é descartado
 * automaticamente para nunca vazar alérgenos ou metas defasadas.
 */
export function buildNutritionSignature(profile: UserProfile): string {
  const sortedRestrictions = profile.restrictions.toSorted().join(',');
  return [
    profile.mode,
    profile.tafExam,
    profile.healthGoal,
    profile.sex,
    profile.age,
    profile.heightCm,
    profile.weightKg,
    profile.daysPerWeek,
    profile.dailyActivity,
    profile.mealsPerDay,
    sortedRestrictions,
  ].join('|');
}

function isNutritionSafeForProfile(nutrition: unknown, profile: UserProfile): nutrition is NutritionPlan {
  if (!nutrition || typeof nutrition !== 'object') return false;
  const n = nutrition as Partial<NutritionPlan>;
  if (!Array.isArray(n.meals) || n.meals.length === 0 || !Array.isArray(n.alternateMeals)) {
    return false;
  }
  const foodById = new Map(FOODS_TACO_DB.map((f) => [f.id, f]));
  const allMeals = [...n.meals, ...n.alternateMeals];
  for (const meal of allMeals) {
    if (!meal || !Array.isArray(meal.items) || meal.items.length === 0) return false;
    for (const item of meal.items) {
      const food = foodById.get(item.foodId);
      if (!food || !isFoodAllowed(food, profile.restrictions)) {
        return false;
      }
    }
  }
  return true;
}

export function loadCustomNutrition(profile: UserProfile): NutritionPlan | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_CUSTOM_NUTRITION);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredCustomNutrition>;
    if (parsed.signature !== buildNutritionSignature(profile)) return null;
    return isNutritionSafeForProfile(parsed.nutrition, profile) ? parsed.nutrition : null;
  } catch {
    return null;
  }
}

export function saveCustomNutrition(profile: UserProfile, nutrition: NutritionPlan): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: StoredCustomNutrition = {
      signature: buildNutritionSignature(profile),
      nutrition,
    };
    window.localStorage.setItem(STORAGE_KEY_CUSTOM_NUTRITION, JSON.stringify(payload));
  } catch {
    // Quota indisponível
  }
}

export function clearCustomNutrition(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY_CUSTOM_NUTRITION);
}

export function loadLocalProfile(): UserProfile {
  if (typeof window === 'undefined') return DEFAULT_USER_PROFILE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PROFILE);
    if (!raw) return DEFAULT_USER_PROFILE;
    const parsed = UserProfileSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_USER_PROFILE;
  } catch {
    return DEFAULT_USER_PROFILE;
  }
}

export function saveLocalProfile(profile: UserProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
  } catch {
    // Quota indisponível
  }
}

export function loadSavedProfiles(): SavedProfileEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SAVED);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter((item) => item && typeof item.id === 'string' && UserProfileSchema.safeParse(item.profile).success);
  } catch {
    return [];
  }
}

export function saveProfileSnapshot(label: string, profile: UserProfile): SavedProfileEntry[] {
  const existing = loadSavedProfiles();
  const entry: SavedProfileEntry = {
    id: `prof_${Date.now()}`,
    label: label.trim() || profile.name,
    updatedAtIso: new Date().toISOString(),
    profile,
  };
  const next = [entry, ...existing].slice(0, 10);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function deleteSavedProfile(id: string): SavedProfileEntry[] {
  const next = loadSavedProfiles().filter((e) => e.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function loadProgressLogs(): ProgressLogEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_LOGS);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter((e) => e && typeof e.id === 'string' && typeof e.dateIso === 'string');
  } catch {
    return [];
  }
}

export function addProgressLog(entry: Omit<ProgressLogEntry, 'id'>): ProgressLogEntry[] {
  const existing = loadProgressLogs();
  const created: ProgressLogEntry = {
    ...entry,
    id: `log_${Date.now()}`,
  };
  const next = [created, ...existing].slice(0, 60);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function deleteProgressLog(id: string): ProgressLogEntry[] {
  const next = loadProgressLogs().filter((e) => e.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function loadLocalChecklists(): LocalChecklistsState {
  const today = todayDateKey();
  const fallback: LocalChecklistsState = {
    exercises: {},
    shopping: {},
    waterDateKey: today,
    waterMl: 0,
    exerciseLoads: {},
    swappedExercises: {},
    dislikedFoodIds: [],
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_CHECKLISTS);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<LocalChecklistsState>;
    const sameDay = parsed.waterDateKey === today;
    return {
      exercises: parsed.exercises ?? {},
      shopping: parsed.shopping ?? {},
      waterDateKey: today,
      waterMl: sameDay && typeof parsed.waterMl === 'number' ? parsed.waterMl : 0,
      exerciseLoads: parsed.exerciseLoads && typeof parsed.exerciseLoads === 'object' ? parsed.exerciseLoads : {},
      swappedExercises:
        parsed.swappedExercises && typeof parsed.swappedExercises === 'object' ? parsed.swappedExercises : {},
      dislikedFoodIds: Array.isArray(parsed.dislikedFoodIds)
        ? parsed.dislikedFoodIds.filter((id): id is string => typeof id === 'string')
        : [],
    };
  } catch {
    return fallback;
  }
}

export function saveLocalChecklists(state: LocalChecklistsState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_CHECKLISTS, JSON.stringify(state));
  } catch {
    // ignore
  }
}

/** Direito ao Esquecimento (Art. 18 LGPD): purga atômica local */
export function purgeAllLocalData(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY_PROFILE);
  window.localStorage.removeItem(STORAGE_KEY_SAVED);
  window.localStorage.removeItem(STORAGE_KEY_LOGS);
  window.localStorage.removeItem(STORAGE_KEY_CHECKLISTS);
  window.localStorage.removeItem(STORAGE_KEY_CUSTOM_NUTRITION);
}

/** Portabilidade (Art. 18 LGPD): exportação JSON completa */
export function exportLocalDataJson(profile: UserProfile, customNutrition?: NutritionPlan | null): string {
  return JSON.stringify(
    {
      app: 'Treininho',
      version: '2.1.0',
      exportedAtIso: new Date().toISOString(),
      currentProfile: profile,
      savedProfiles: loadSavedProfiles(),
      progressLogs: loadProgressLogs(),
      checklists: loadLocalChecklists(),
      customNutrition: customNutrition ?? loadCustomNutrition(profile),
    },
    null,
    2
  );
}

/**
 * Portabilidade (Art. 18 LGPD): valida e importa backup JSON com Zod + filtro zero-alérgeno.
 * Também pode ser usada em testes unitários sem depender de localStorage.
 */
export function parseBackupJson(rawJson: string): ImportBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Arquivo JSON inválido ou corrompido.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Estrutura de backup não reconhecida.' };
  }

  const obj = parsed as Record<string, unknown>;
  const profileResult = UserProfileSchema.safeParse(obj.currentProfile);
  if (!profileResult.success) {
    return { ok: false, error: 'Perfil principal ausente ou incompatível com o esquema do Treininho.' };
  }
  const profile = profileResult.data;

  const savedProfiles: SavedProfileEntry[] = Array.isArray(obj.savedProfiles)
    ? obj.savedProfiles
        .filter(
          (item): item is SavedProfileEntry =>
            Boolean(item) &&
            typeof (item as SavedProfileEntry).id === 'string' &&
            typeof (item as SavedProfileEntry).label === 'string' &&
            UserProfileSchema.safeParse((item as SavedProfileEntry).profile).success
        )
        .slice(0, 10)
    : [];

  const progressLogs: ProgressLogEntry[] = Array.isArray(obj.progressLogs)
    ? obj.progressLogs
        .filter(
          (e): e is ProgressLogEntry =>
            Boolean(e) &&
            typeof (e as ProgressLogEntry).id === 'string' &&
            typeof (e as ProgressLogEntry).dateIso === 'string' &&
            typeof (e as ProgressLogEntry).weightKg === 'number'
        )
        .slice(0, 60)
    : [];

  const rawChecks = (obj.checklists ?? {}) as Partial<LocalChecklistsState>;
  const checklists: LocalChecklistsState = {
    exercises:
      rawChecks.exercises && typeof rawChecks.exercises === 'object' ? rawChecks.exercises : {},
    shopping:
      rawChecks.shopping && typeof rawChecks.shopping === 'object' ? rawChecks.shopping : {},
    waterDateKey: todayDateKey(),
    waterMl:
      rawChecks.waterDateKey === todayDateKey() && typeof rawChecks.waterMl === 'number'
        ? rawChecks.waterMl
        : 0,
    exerciseLoads:
      rawChecks.exerciseLoads && typeof rawChecks.exerciseLoads === 'object' ? rawChecks.exerciseLoads : {},
    swappedExercises:
      rawChecks.swappedExercises && typeof rawChecks.swappedExercises === 'object' ? rawChecks.swappedExercises : {},
    dislikedFoodIds: Array.isArray(rawChecks.dislikedFoodIds)
      ? rawChecks.dislikedFoodIds.filter((id): id is string => typeof id === 'string')
      : [],
  };

  const customNutrition = isNutritionSafeForProfile(obj.customNutrition, profile)
    ? obj.customNutrition
    : null;

  return {
    ok: true,
    profile,
    savedProfiles,
    progressLogs,
    checklists,
    customNutrition,
  };
}

/** Valida e grava o backup completo no localStorage local */
export function importLocalDataJson(rawJson: string): ImportBackupResult {
  const result = parseBackupJson(rawJson);
  if (!result.ok) return result;

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(result.profile));
      window.localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(result.savedProfiles));
      window.localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(result.progressLogs));
      window.localStorage.setItem(STORAGE_KEY_CHECKLISTS, JSON.stringify(result.checklists));
      if (result.customNutrition) {
        saveCustomNutrition(result.profile, result.customNutrition);
      } else {
        clearCustomNutrition();
      }
    } catch {
      return { ok: false, error: 'Não foi possível gravar os dados no armazenamento local deste navegador.' };
    }
  }
  return result;
}
