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
const STORAGE_KEY_SESSIONS = 'treininho:v1:workout_sessions';

export interface WorkoutSessionRecord {
  id: string;
  dateKey: string; // YYYY-MM-DD
  dayLabel: string;
  title: string;
  durationMin: number;
  completedCount: number;
  totalCount: number;
  completedAtIso: string;
}

export interface ConsistencyDayCell {
  dateKey: string;
  label: string;
  count: number;
  minutes: number;
}

export interface ConsistencyStats {
  totalSessions: number;
  totalMinutes: number;
  sessionsLast28d: number;
  activeDaysLast28d: number;
  currentStreakDays: number;
  bestStreakDays: number;
  cells84d: ConsistencyDayCell[];
}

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
      workoutSessions: WorkoutSessionRecord[];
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

/** Carrega histórico de sessões de treino concluídas (para o Heatmap de Constância 84d) */
export function loadWorkoutSessions(): WorkoutSessionRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SESSIONS);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter(
      (s): s is WorkoutSessionRecord =>
        Boolean(s) && typeof s.id === 'string' && typeof s.dateKey === 'string' && typeof s.durationMin === 'number'
    );
  } catch {
    return [];
  }
}

export function addWorkoutSession(
  entry: Omit<WorkoutSessionRecord, 'id' | 'dateKey' | 'completedAtIso'> & { dateKey?: string }
): WorkoutSessionRecord[] {
  const existing = loadWorkoutSessions();
  const created: WorkoutSessionRecord = {
    ...entry,
    id: `sess_${Date.now()}`,
    dateKey: entry.dateKey ?? todayDateKey(),
    completedAtIso: new Date().toISOString(),
  };
  const next = [created, ...existing].slice(0, 240);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function deleteWorkoutSession(id: string): WorkoutSessionRecord[] {
  const next = loadWorkoutSessions().filter((s) => s.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

/** Calcula Heatmap de 84 dias (12 semanas), streaks e volume acumulado */
export function computeConsistencyStats(
  sessions: readonly WorkoutSessionRecord[],
  referenceDateIso?: string
): ConsistencyStats {
  const ref = referenceDateIso ? new Date(referenceDateIso) : new Date();
  const refUtc = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate()));

  const byDate = new Map<string, { count: number; minutes: number }>();
  for (const s of sessions) {
    const prev = byDate.get(s.dateKey);
    if (prev) {
      prev.count += 1;
      prev.minutes += s.durationMin;
    } else {
      byDate.set(s.dateKey, { count: 1, minutes: s.durationMin });
    }
  }

  const cells84d: ConsistencyDayCell[] = [];
  let sessionsLast28d = 0;
  let activeDaysLast28d = 0;

  for (let offset = 83; offset >= 0; offset--) {
    const d = new Date(refUtc.getTime() - offset * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    const info = byDate.get(key) ?? { count: 0, minutes: 0 };
    const label = `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    cells84d.push({ dateKey: key, label, count: info.count, minutes: info.minutes });
    if (offset < 28 && info.count > 0) {
      sessionsLast28d += info.count;
      activeDaysLast28d += 1;
    }
  }

  // Melhor sequência dentro dos últimos 84 dias
  let bestStreakDays = 0;
  let runningStreak = 0;
  for (const c of cells84d) {
    if (c.count > 0) {
      runningStreak += 1;
      if (runningStreak > bestStreakDays) bestStreakDays = runningStreak;
    } else {
      runningStreak = 0;
    }
  }

  // Sequência atual (aceita hoje ainda em aberto se ontem houve treino)
  let currentStreakDays = 0;
  const startIdx = cells84d[cells84d.length - 1]?.count > 0 ? cells84d.length - 1 : cells84d.length - 2;
  for (let i = startIdx; i >= 0; i--) {
    if (cells84d[i].count > 0) currentStreakDays += 1;
    else break;
  }

  return {
    totalSessions: sessions.length,
    totalMinutes: sessions.reduce((s, x) => s + x.durationMin, 0),
    sessionsLast28d,
    activeDaysLast28d,
    currentStreakDays,
    bestStreakDays,
    cells84d,
  };
}

/** Direito ao Esquecimento (Art. 18 LGPD): purga atômica local */
export function purgeAllLocalData(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY_PROFILE);
  window.localStorage.removeItem(STORAGE_KEY_SAVED);
  window.localStorage.removeItem(STORAGE_KEY_LOGS);
  window.localStorage.removeItem(STORAGE_KEY_CHECKLISTS);
  window.localStorage.removeItem(STORAGE_KEY_CUSTOM_NUTRITION);
  window.localStorage.removeItem(STORAGE_KEY_SESSIONS);
}

/** Portabilidade (Art. 18 LGPD): exportação JSON completa */
export function exportLocalDataJson(profile: UserProfile, customNutrition?: NutritionPlan | null): string {
  return JSON.stringify(
    {
      app: 'Treininho',
      version: '3.0.0',
      exportedAtIso: new Date().toISOString(),
      currentProfile: profile,
      savedProfiles: loadSavedProfiles(),
      progressLogs: loadProgressLogs(),
      checklists: loadLocalChecklists(),
      customNutrition: customNutrition ?? loadCustomNutrition(profile),
      workoutSessions: loadWorkoutSessions(),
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

  const workoutSessions: WorkoutSessionRecord[] = Array.isArray(obj.workoutSessions)
    ? obj.workoutSessions
        .filter(
          (s): s is WorkoutSessionRecord =>
            Boolean(s) &&
            typeof (s as WorkoutSessionRecord).id === 'string' &&
            typeof (s as WorkoutSessionRecord).dateKey === 'string' &&
            typeof (s as WorkoutSessionRecord).durationMin === 'number'
        )
        .slice(0, 240)
    : [];

  return {
    ok: true,
    profile,
    savedProfiles,
    progressLogs,
    checklists,
    customNutrition,
    workoutSessions,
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
      window.localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(result.workoutSessions));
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
