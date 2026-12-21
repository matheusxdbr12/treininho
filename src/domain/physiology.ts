import type {
  BiologicalSex,
  DailyActivity,
  HeartRateZone,
  PhysiologySummary,
  UserProfile,
} from './types';

const ACTIVITY_BASE_MULTIPLIER: Record<DailyActivity, number> = {
  sedentario: 1.2,
  leve: 1.32,
  moderado: 1.48,
  intenso: 1.62,
};

export function calculateBmi(weightKg: number, heightCm: number): { bmi: number; category: string } {
  const heightM = heightCm / 100;
  const bmi = Number((weightKg / (heightM * heightM)).toFixed(1));
  let category = 'Peso adequado';
  if (bmi < 18.5) category = 'Abaixo do peso';
  else if (bmi < 25) category = 'Peso adequado';
  else if (bmi < 30) category = 'Sobrepeso (avaliar massa muscular)';
  else if (bmi < 35) category = 'Obesidade grau I';
  else category = 'Obesidade grau II+ (acompanhamento recomendado)';
  return { bmi, category };
}

/** Equação de Mifflin-St Jeor (padrão-ouro clínico para estimativa de TMB) */
export function calculateBmrMifflin(
  weightKg: number,
  heightCm: number,
  age: number,
  sex: BiologicalSex
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'masculino' ? 5 : -161);
  return Math.round(Math.max(1000, base));
}

export function calculateTdee(
  bmr: number,
  dailyActivity: DailyActivity,
  daysPerWeek: number,
  sessionMinutes: number
): number {
  const baseMult = ACTIVITY_BASE_MULTIPLIER[dailyActivity];
  // Incremento proporcional ao volume semanal de treino estruturado
  const weeklyHours = (daysPerWeek * sessionMinutes) / 60;
  const trainingBonus = Math.min(0.32, weeklyHours * 0.042);
  return Math.round(bmr * (baseMult + trainingBonus));
}

/** Estimativa de FC Máxima por Tanaka (208 - 0.7 * idade) */
export function calculateMaxHr(age: number): number {
  return Math.round(208 - 0.7 * age);
}

/** Zonas cardíacas por Karvonen (se FC repouso informada) ou % FCmáx */
export function calculateHrZones(age: number, restingHr?: number): HeartRateZone[] {
  const maxHr = calculateMaxHr(age);
  const specs: Array<{ zone: 1 | 2 | 3 | 4 | 5; name: string; low: number; high: number; purpose: string }> = [
    { zone: 1, name: 'Z1 · Recuperação', low: 0.5, high: 0.6, purpose: 'Aquecimento, regenerativo e soltura' },
    { zone: 2, name: 'Z2 · Base Aeróbica', low: 0.6, high: 0.7, purpose: 'Queima de gordura e volume de corrida (80% da semana)' },
    { zone: 3, name: 'Z3 · Ritmo / Tempo', low: 0.7, high: 0.8, purpose: 'Ritmo sustentado de prova (Cooper 12 min)' },
    { zone: 4, name: 'Z4 · Limiar Anaeróbico', low: 0.8, high: 0.9, purpose: 'Tiros longos e aumento de velocidade de cruzeiro' },
    { zone: 5, name: 'Z5 · VO2 Máximo', low: 0.9, high: 1.0, purpose: 'Intervalados curtos (4×4 / 400m) para teto aeróbico' },
  ];

  return specs.map((s) => {
    const calc = (pct: number) =>
      restingHr && restingHr >= 38 && restingHr < maxHr - 30
        ? Math.round(restingHr + (maxHr - restingHr) * pct)
        : Math.round(maxHr * pct);
    return {
      zone: s.zone,
      name: s.name,
      minBpm: calc(s.low),
      maxBpm: calc(s.high),
      purpose: s.purpose,
    };
  });
}

/** Estimativa de VO2 Máx pelo Teste de Cooper (12 min): VO2 = (dist_m - 504.9) / 44.73 */
export function estimateVo2FromCooper(distanceMeters: number, sex: BiologicalSex): {
  vo2Max: number;
  classification: string;
} {
  const raw = (distanceMeters - 504.9) / 44.73;
  const vo2Max = Number(Math.max(18, Math.min(82, raw)).toFixed(1));
  const isMale = sex === 'masculino';
  let classification = 'Regular';
  if (vo2Max >= (isMale ? 52 : 45)) classification = 'Excelente (nível competitivo)';
  else if (vo2Max >= (isMale ? 45 : 39)) classification = 'Bom (acima da média)';
  else if (vo2Max >= (isMale ? 38 : 33)) classification = 'Regular (em construção)';
  else classification = 'Abaixo do ideal (foco em base Z2)';
  return { vo2Max, classification };
}

export function evaluateParq(profile: UserProfile): { alert: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (profile.parq.chestPainOrHeartCondition) {
    reasons.push('Relato de dor no peito ou condição cardíaca — avaliação cardiológica prévia obrigatória.');
  }
  if (profile.parq.dizzinessOrFainting) {
    reasons.push('Relato de tontura, perda de equilíbrio ou desmaio em esforço — evitar picos máximos sem liberação médica.');
  }
  if (profile.parq.boneOrJointProblem) {
    reasons.push('Relato de dor ou lesão óssea/articular — priorizar controle motor, baixo impacto e orientação presencial.');
  }
  if (profile.parq.medicalRestriction) {
    reasons.push('Restrição médica declarada — valide qualquer rotina com seu médico e profissional de Educação Física.');
  }
  return { alert: reasons.length > 0, reasons };
}

export function computePhysiology(profile: UserProfile): PhysiologySummary {
  const { bmi, category: bmiCategory } = calculateBmi(profile.weightKg, profile.heightCm);
  const bmrKcal = calculateBmrMifflin(profile.weightKg, profile.heightCm, profile.age, profile.sex);
  const tdeeKcal = calculateTdee(bmrKcal, profile.dailyActivity, profile.daysPerWeek, profile.sessionMinutes);

  // Calorias alvo conforme objetivo + pisos rígidos de segurança
  let rawDelta = 0;
  if (profile.mode === 'taf') {
    if (bmi >= 27.5) rawDelta = -350; // leve perda de peso para melhorar barra fixa e corrida sem perder força
    else if (bmi < 19.5) rawDelta = 220;
    else rawDelta = 0; // manutenção energética para performance e recuperação neuromuscular
  } else {
    switch (profile.healthGoal) {
      case 'emagrecimento':
        rawDelta = -Math.min(500, Math.round(tdeeKcal * 0.18));
        break;
      case 'hipertrofia':
        rawDelta = 260;
        break;
      case 'forca':
        rawDelta = 150;
        break;
      case 'vo2_max':
        rawDelta = bmi >= 28 ? -250 : 120;
        break;
      case 'condicionamento':
      default:
        rawDelta = bmi >= 27 ? -250 : 0;
        break;
    }
  }

  const safetyFloor = profile.sex === 'masculino' ? 1500 : 1200;
  let targetKcal = Math.round((tdeeKcal + rawDelta) / 10) * 10;
  let safetyFloorApplied = false;
  if (targetKcal < safetyFloor) {
    targetKcal = safetyFloor;
    safetyFloorApplied = true;
  }

  // Peso de referência para proteína (evita superestimar em obesidade)
  const idealUpperWeight = 25 * Math.pow(profile.heightCm / 100, 2);
  const proteinRefWeight = bmi > 30 ? idealUpperWeight + (profile.weightKg - idealUpperWeight) * 0.35 : profile.weightKg;

  const proteinFactor =
    profile.mode === 'taf' || profile.healthGoal === 'forca' || profile.healthGoal === 'hipertrofia'
      ? 1.85
      : profile.healthGoal === 'emagrecimento'
        ? 1.9
        : 1.65;

  const proteinG = Math.round(Math.max(80, Math.min(220, proteinRefWeight * proteinFactor)));
  const fatG = Math.round(Math.max(45, Math.min(95, proteinRefWeight * 0.8)));
  const usedKcal = proteinG * 4 + fatG * 9;
  const remainingKcal = Math.max(360, targetKcal - usedKcal);
  const carbsG = Math.round(remainingKcal / 4);
  const finalKcal = proteinG * 4 + fatG * 9 + carbsG * 4;

  const proteinPct = Math.round(((proteinG * 4) / finalKcal) * 100);
  const fatPct = Math.round(((fatG * 9) / finalKcal) * 100);
  const carbsPct = Math.max(0, 100 - proteinPct - fatPct);
  const fiberTargetG = Math.round(Math.max(24, Math.min(40, (finalKcal / 1000) * 14)));

  const hydrationLiters = Number(
    Math.max(2.0, Math.min(4.8, profile.weightKg * 0.035 + 0.45)).toFixed(1)
  );

  const maxHrBpm = calculateMaxHr(profile.age);
  const hrZones = calculateHrZones(profile.age, profile.restingHr);

  const cooperM = profile.tafCurrentScores?.corrida_12min_m;
  const vo2 = cooperM && cooperM >= 1000 ? estimateVo2FromCooper(cooperM, profile.sex) : null;

  const parqCheck = evaluateParq(profile);

  return {
    bmi,
    bmiCategory,
    bmrKcal,
    tdeeKcal,
    targetKcal: finalKcal,
    calorieDeltaKcal: finalKcal - tdeeKcal,
    safetyFloorApplied,
    macros: {
      proteinG,
      carbsG,
      fatG,
      proteinPct,
      carbsPct,
      fatPct,
      fiberTargetG,
    },
    hydrationLiters,
    maxHrBpm,
    hrZones,
    estimatedVo2Max: vo2 ? vo2.vo2Max : null,
    vo2Classification: vo2 ? vo2.classification : null,
    parqAlert: parqCheck.alert,
    parqReasons: parqCheck.reasons,
  };
}
