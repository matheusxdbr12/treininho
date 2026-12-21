import { generateNutritionPlan } from './nutrition-engine';
import { computePhysiology } from './physiology';
import { evaluateTafReadiness } from './taf-catalog';
import { UserProfileSchema, type GeneratedPlan, type UserProfile } from './types';
import { generateWorkoutPlan } from './workout-engine';

export function generateCompletePlan(rawProfile: UserProfile): GeneratedPlan {
  const profile = UserProfileSchema.parse(rawProfile);
  const physiology = computePhysiology(profile);
  const tafAssessment = evaluateTafReadiness(profile);
  const workout = generateWorkoutPlan(profile, physiology, tafAssessment);
  const nutrition = generateNutritionPlan(profile, physiology);

  return {
    generatedAtIso: new Date().toISOString(),
    profile,
    physiology,
    tafAssessment,
    workout,
    nutrition,
  };
}

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Matheus',
  sex: 'masculino',
  age: 26,
  heightCm: 176,
  weightKg: 78,
  restingHr: 64,
  dailyActivity: 'leve',
  experienceLevel: 'intermediario',
  location: 'academia',
  daysPerWeek: 4,
  sessionMinutes: 60,
  mode: 'taf',
  tafExam: 'prf',
  tafWeeksUntilExam: 16,
  tafCurrentScores: {
    barra_dinamica: 2,
    impulsao_cm: 190,
    abdominal_1min: 30,
    corrida_12min_m: 1950,
  },
  healthGoal: 'vo2_max',
  mealsPerDay: 4,
  restrictions: ['lactose', 'peixe'],
  parq: {
    chestPainOrHeartCondition: false,
    dizzinessOrFainting: false,
    boneOrJointProblem: false,
    medicalRestriction: false,
  },
};
