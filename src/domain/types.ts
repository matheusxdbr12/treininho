import { z } from 'zod';

export const BiologicalSexSchema = z.enum(['masculino', 'feminino']);
export type BiologicalSex = z.infer<typeof BiologicalSexSchema>;

export const PlanModeSchema = z.enum(['taf', 'saude']);
export type PlanMode = z.infer<typeof PlanModeSchema>;

export const TafExamIdSchema = z.enum(['pf', 'prf', 'pm', 'pc', 'custom']);
export type TafExamId = z.infer<typeof TafExamIdSchema>;

export const HealthGoalSchema = z.enum([
  'forca',
  'hipertrofia',
  'emagrecimento',
  'vo2_max',
  'condicionamento',
]);
export type HealthGoal = z.infer<typeof HealthGoalSchema>;

export const ExperienceLevelSchema = z.enum(['iniciante', 'intermediario', 'avancado']);
export type ExperienceLevel = z.infer<typeof ExperienceLevelSchema>;

export const TrainingLocationSchema = z.enum(['academia', 'parque', 'casa']);
export type TrainingLocation = z.infer<typeof TrainingLocationSchema>;

export const DailyActivitySchema = z.enum(['sedentario', 'leve', 'moderado', 'intenso']);
export type DailyActivity = z.infer<typeof DailyActivitySchema>;

export const DietaryRestrictionSchema = z.enum([
  // Alergias e intolerâncias (bloqueio rígido)
  'lactose',
  'gluten',
  'ovo',
  'peixe',
  'frutos_do_mar',
  'amendoim',
  'oleaginosas',
  'soja',
  // Preferências / estilo alimentar
  'carne_vermelha',
  'carne_suina',
  'frango',
  'vegetariano',
  'vegano',
]);
export type DietaryRestriction = z.infer<typeof DietaryRestrictionSchema>;

export const ParqAnswersSchema = z.object({
  chestPainOrHeartCondition: z.boolean().default(false),
  dizzinessOrFainting: z.boolean().default(false),
  boneOrJointProblem: z.boolean().default(false),
  medicalRestriction: z.boolean().default(false),
});
export type ParqAnswers = z.infer<typeof ParqAnswersSchema>;

export const TafMetricKeySchema = z.enum([
  'barra_dinamica',
  'barra_isometria_s',
  'flexao_braco',
  'abdominal_1min',
  'impulsao_cm',
  'corrida_12min_m',
  'corrida_50m_s',
  'natacao_50m_s',
  'shuttle_run_s',
]);
export type TafMetricKey = z.infer<typeof TafMetricKeySchema>;

export const CustomTafTargetSchema = z.object({
  key: TafMetricKeySchema,
  enabled: z.boolean(),
  target: z.number().positive(),
});
export type CustomTafTarget = z.infer<typeof CustomTafTargetSchema>;

export const UserProfileSchema = z.object({
  name: z.string().trim().min(1).max(80).default('Atleta'),
  sex: BiologicalSexSchema,
  age: z.number().int().min(14).max(85),
  heightCm: z.number().min(120).max(230),
  weightKg: z.number().min(35).max(220),
  restingHr: z.number().int().min(38).max(120).optional(),
  dailyActivity: DailyActivitySchema.default('leve'),
  experienceLevel: ExperienceLevelSchema.default('intermediario'),
  location: TrainingLocationSchema.default('academia'),
  daysPerWeek: z.number().int().min(2).max(6).default(4),
  sessionMinutes: z.number().int().min(30).max(120).default(60),
  mode: PlanModeSchema,
  tafExam: TafExamIdSchema.default('prf'),
  tafWeeksUntilExam: z.number().int().min(4).max(52).default(16),
  tafCurrentScores: z.record(z.string(), z.number().min(0)).default({}),
  tafCustomTargets: z.array(CustomTafTargetSchema).optional(),
  healthGoal: HealthGoalSchema.default('emagrecimento'),
  mealsPerDay: z.number().int().min(3).max(5).default(4),
  restrictions: z.array(DietaryRestrictionSchema).default([]),
  parq: ParqAnswersSchema.default({
    chestPainOrHeartCondition: false,
    dizzinessOrFainting: false,
    boneOrJointProblem: false,
    medicalRestriction: false,
  }),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export interface HeartRateZone {
  zone: 1 | 2 | 3 | 4 | 5;
  name: string;
  minBpm: number;
  maxBpm: number;
  purpose: string;
}

export interface PhysiologySummary {
  bmi: number;
  bmiCategory: string;
  bmrKcal: number;
  tdeeKcal: number;
  targetKcal: number;
  calorieDeltaKcal: number;
  safetyFloorApplied: boolean;
  macros: {
    proteinG: number;
    carbsG: number;
    fatG: number;
    proteinPct: number;
    carbsPct: number;
    fatPct: number;
    fiberTargetG: number;
  };
  hydrationLiters: number;
  maxHrBpm: number;
  hrZones: HeartRateZone[];
  estimatedVo2Max: number | null;
  vo2Classification: string | null;
  parqAlert: boolean;
  parqReasons: string[];
}

export interface TafTestSpec {
  key: TafMetricKey;
  label: string;
  unit: string;
  higherIsBetter: boolean;
  targetMale: number;
  targetFemale: number;
  recommendedMale: number;
  recommendedFemale: number;
  notes: string;
}

export interface TafExamSpec {
  id: TafExamId;
  shortName: string;
  fullName: string;
  referenceNote: string;
  requiresPool: boolean;
  tests: TafTestSpec[];
}

export type ReadinessStatus = 'apto' | 'evolucao' | 'critico';

export interface TafReadinessItem {
  key: TafMetricKey;
  label: string;
  unit: string;
  higherIsBetter: boolean;
  current: number | null;
  minimumTarget: number;
  safeTarget: number;
  readinessPct: number;
  status: ReadinessStatus;
  gapLabel: string;
  weeklyProgressHint: string;
  notes: string;
}

export interface TafAssessment {
  exam: TafExamSpec;
  weeksUntilExam: number;
  overallStatus: ReadinessStatus;
  overallReadinessPct: number;
  items: TafReadinessItem[];
  priorityKeys: TafMetricKey[];
  timelineAlert: string | null;
}

export interface WorkoutExercise {
  code: string;
  block: 'principal' | 'acessorio' | 'condicionamento';
  name: string;
  sets: string;
  reps: string;
  rest: string;
  tempo: string;
  rpe: string;
  focusTag: string;
  cue: string;
  substitute: string;
  progressionHint: string;
}

export interface WorkoutDay {
  dayLabel: string;
  weekday: string;
  title: string;
  focus: string;
  intensity: 'alta' | 'moderada' | 'leve';
  durationMin: number;
  warmup: string[];
  exercises: WorkoutExercise[];
  cooldown: string[];
}

export interface WeeklyScheduleSlot {
  weekday: string;
  shortDay: string;
  type: 'treino' | 'recuperacao' | 'off';
  title: string;
  workoutIndex?: number;
  note: string;
}

export interface CapacityVolume {
  label: string;
  weeklySets: number;
  sharePct: number;
  color: 'emerald' | 'amber' | 'sky' | 'rose' | 'violet';
}

export interface CooperPaceGuide {
  targetDistanceM: number;
  safeDistanceM: number;
  targetPacePerKm: string;
  safePacePerKm: string;
  lap400mSec: number;
  safeLap400mSec: number;
}

export interface PeriodizationBlock {
  weeks: string;
  phase: string;
  objective: string;
  loadRule: string;
}

export interface WorkoutPlan {
  splitName: string;
  weeklySummary: string;
  intensityGuardrail: string;
  weeklySchedule: WeeklyScheduleSlot[];
  capacityVolumes: CapacityVolume[];
  cooperPace: CooperPaceGuide | null;
  days: WorkoutDay[];
  periodization: PeriodizationBlock[];
  progressionRules: string[];
}

export type FoodCategory = 'proteina' | 'carboidrato' | 'gordura' | 'vegetal' | 'fruta' | 'laticinio_alt';
export type MealSlot = 'cafe' | 'almoco' | 'lanche' | 'jantar' | 'ceia';

export interface FoodItem {
  id: string;
  name: string;
  category: FoodCategory;
  slots: MealSlot[];
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  defaultPortionG: number;
  minPortionG: number;
  maxPortionG: number;
  unitHint: string;
  costTier: 'baixo' | 'medio' | 'alto';
  /** Tags de restrições que EXCLUEM este alimento */
  excludedBy: DietaryRestriction[];
  /** Indica origem animal (excluído automaticamente para vegano) */
  isAnimalProduct: boolean;
  /** Indica carne/peixe/frutos do mar (excluído automaticamente para vegetariano e vegano) */
  isMeatOrFish: boolean;
}

export interface PlannedFoodPortion {
  foodId: string;
  name: string;
  category: FoodCategory;
  grams: number;
  measureHint: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  alternatives: Array<{
    foodId: string;
    name: string;
    grams: number;
    kcal: number;
    proteinG: number;
  }>;
}

export interface PlannedMeal {
  id: string;
  slot: MealSlot;
  title: string;
  roleLabel: string;
  suggestedTime: string;
  hydrationMl: number;
  prepTip: string;
  items: PlannedFoodPortion[];
  totalKcal: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  totalFiberG: number;
}

export interface ShoppingItem {
  foodId: string;
  name: string;
  category: FoodCategory;
  weeklyGrams: number;
  displayQty: string;
}

export interface SupplementSuggestion {
  name: string;
  dose: string;
  timing: string;
  evidence: string;
  caution: string;
}

export interface NutritionPlan {
  targetKcal: number;
  actualKcal: number;
  actualProteinG: number;
  actualCarbsG: number;
  actualFatG: number;
  actualFiberG: number;
  fiberTargetG: number;
  activeRestrictions: DietaryRestriction[];
  meals: PlannedMeal[];
  alternateMeals: PlannedMeal[];
  shoppingList: ShoppingItem[];
  hydrationSchedule: Array<{ time: string; ml: number; cue: string }>;
  hydrationNote: string;
  supplements: SupplementSuggestion[];
  safetyDisclaimer: string;
}

export interface GeneratedPlan {
  generatedAtIso: string;
  profile: UserProfile;
  physiology: PhysiologySummary;
  tafAssessment: TafAssessment | null;
  workout: WorkoutPlan;
  nutrition: NutritionPlan;
}
