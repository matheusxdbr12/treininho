import { describe, expect, it } from 'vitest';
import { FOODS_TACO_DB, isFoodAllowed } from '@/data/foods-taco';
import { buildWeeklyMealPrepGuide } from '@/domain/meal-prep';
import {
  addMealItem,
  blockFoodAndReplace,
  generateNutritionPlan,
  rebalanceMenuToTarget,
  removeMealItem,
  swapMealItem,
  updateMealItemGrams,
} from '@/domain/nutrition-engine';
import {
  calculateBmi,
  calculateBmrMifflin,
  calculateHrZones,
  computePhysiology,
  estimateVo2FromCooper,
} from '@/domain/physiology';
import { DEFAULT_USER_PROFILE, generateCompletePlan } from '@/domain/plan-generator';
import { evaluateTafReadiness } from '@/domain/taf-catalog';
import { computeTafCompositeScore } from '@/domain/taf-scoring';
import type { DietaryRestriction, UserProfile } from '@/domain/types';
import { EXERCISE_CYCLE_MS, solveExerciseFrame, type ExerciseAnimKind } from '@/components/biomechanics-rig';
import { buildTreininhoWorkbookBytes } from '@/export/xlsx-writer';
import { buildNutritionSignature, computeConsistencyStats, parseBackupJson } from '@/lib/storage';

describe('Treininho Core — Fisiologia & Guardrails de Segurança', () => {
  it('calcula IMC, TMB Mifflin-St Jeor, Zonas FC e VO2 Cooper corretamente', () => {
    expect(calculateBmi(78, 176).bmi).toBe(25.2);
    // Mifflin masculino: 10*78 + 6.25*176 - 5*26 + 5 = 780 + 1100 - 130 + 5 = 1755
    expect(calculateBmrMifflin(78, 176, 26, 'masculino')).toBe(1755);

    const zones = calculateHrZones(26, 60);
    expect(zones).toHaveLength(5);
    expect(zones[1].minBpm).toBeLessThan(zones[1].maxBpm);
    expect(zones[4].maxBpm).toBe(190); // Tanaka: round(208 - 0.7*26) = 190

    const vo2 = estimateVo2FromCooper(2400, 'masculino');
    expect(vo2.vo2Max).toBeCloseTo(42.4, 1);
  });

  it('aplica piso calórico de segurança em perfis leves em emagrecimento', () => {
    const lightFemale: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      sex: 'feminino',
      age: 42,
      heightCm: 152,
      weightKg: 46,
      dailyActivity: 'sedentario',
      daysPerWeek: 2,
      sessionMinutes: 30,
      mode: 'saude',
      healthGoal: 'emagrecimento',
    };
    const phys = computePhysiology(lightFemale);
    expect(phys.targetKcal).toBeGreaterThanOrEqual(1200);
  });

  it('trava intensidade do treino quando PAR-Q possui alerta médico', () => {
    const profileWithAlert: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      mode: 'saude',
      healthGoal: 'vo2_max',
      parq: {
        chestPainOrHeartCondition: true,
        dizzinessOrFainting: false,
        boneOrJointProblem: false,
        medicalRestriction: false,
      },
    };
    const plan = generateCompletePlan(profileWithAlert);
    expect(plan.physiology.parqAlert).toBe(true);
    expect(plan.workout.intensityGuardrail).toContain('PAR-Q');
    // Não deve prescrever protocolo máximo Z4-Z5 quando há alerta cardíaco
    const titles = plan.workout.days.map((d) => d.title).join(' ');
    expect(titles).not.toContain('Norueguês');
  });
});

describe('Treininho Core — Editais TAF (PF, PRF, PM, PC & Custom)', () => {
  it('avalia PF masculino com natação e feminino com isometria na barra', () => {
    const pfMale = evaluateTafReadiness({
      ...DEFAULT_USER_PROFILE,
      mode: 'taf',
      sex: 'masculino',
      tafExam: 'pf',
      tafCurrentScores: {
        barra_dinamica: 1,
        impulsao_cm: 220,
        natacao_50m_s: 48,
        corrida_12min_m: 2350,
      },
    });
    expect(pfMale).not.toBeNull();
    const keysM = pfMale!.items.map((i) => i.key);
    expect(keysM).toContain('natacao_50m_s');
    expect(keysM).toContain('barra_dinamica');
    expect(keysM).not.toContain('barra_isometria_s');
    expect(pfMale!.items.find((i) => i.key === 'barra_dinamica')?.status).toBe('critico');
    expect(pfMale!.items.find((i) => i.key === 'natacao_50m_s')?.status).toBe('evolucao');
    expect(pfMale!.items.find((i) => i.key === 'corrida_12min_m')?.status).toBe('apto');

    const pfFemale = evaluateTafReadiness({
      ...DEFAULT_USER_PROFILE,
      mode: 'taf',
      sex: 'feminino',
      tafExam: 'pf',
      tafCurrentScores: { barra_isometria_s: 20, impulsao_cm: 170, natacao_50m_s: 48, corrida_12min_m: 1950 },
    });
    const keysF = pfFemale!.items.map((i) => i.key);
    expect(keysF).toContain('barra_isometria_s');
    expect(keysF).not.toContain('barra_dinamica');
    expect(pfFemale!.overallStatus).toBe('apto');
  });

  it('suporta edital customizado com provas e metas escolhidas pelo candidato', () => {
    const custom = evaluateTafReadiness({
      ...DEFAULT_USER_PROFILE,
      mode: 'taf',
      tafExam: 'custom',
      tafCustomTargets: [
        { key: 'flexao_braco', enabled: true, target: 30 },
        { key: 'corrida_12min_m', enabled: true, target: 2500 },
        { key: 'natacao_50m_s', enabled: false, target: 40 },
      ],
      tafCurrentScores: { flexao_braco: 32, corrida_12min_m: 2100 },
    });
    expect(custom!.items).toHaveLength(2);
    expect(custom!.items.find((i) => i.key === 'flexao_braco')?.status).toBe('apto');
    expect(custom!.items.find((i) => i.key === 'corrida_12min_m')?.status).toBe('evolucao');
  });
});

describe('Treininho Core — Nutrição & Segurança Zero-Alérgeno', () => {
  const allergyScenarios: Array<{ restrictions: DietaryRestriction[] }> = [
    { restrictions: ['lactose'] },
    { restrictions: ['peixe'] },
    { restrictions: ['gluten'] },
    { restrictions: ['ovo'] },
    { restrictions: ['amendoim', 'oleaginosas'] },
    { restrictions: ['lactose', 'peixe', 'gluten', 'ovo'] },
    { restrictions: ['vegetariano', 'lactose'] },
    { restrictions: ['vegano', 'soja', 'amendoim', 'oleaginosas', 'gluten'] },
    { restrictions: ['carne_vermelha', 'carne_suina', 'frango', 'peixe'] },
  ];

  it.each(allergyScenarios)(
    'garante 0%% de vazamento de itens restritos em refeições, trocas e compras para $restrictions',
    ({ restrictions }) => {
      const profile: UserProfile = {
        ...DEFAULT_USER_PROFILE,
        mealsPerDay: 5,
        restrictions,
      };
      const phys = computePhysiology(profile);
      const nutrition = generateNutritionPlan(profile, phys);

      expect(nutrition.meals).toHaveLength(5);
      expect(nutrition.alternateMeals).toHaveLength(5);
      expect(nutrition.actualKcal).toBeGreaterThan(900);
      expect(nutrition.shoppingList.length).toBeGreaterThan(0);
      expect(nutrition.hydrationSchedule.length).toBeGreaterThan(0);

      for (const meal of [...nutrition.meals, ...nutrition.alternateMeals]) {
        expect(meal.items.length).toBeGreaterThan(0);
        expect(meal.prepTip.length).toBeGreaterThan(10);
        for (const portion of meal.items) {
          const food = FOODS_TACO_DB.find((f) => f.id === portion.foodId);
          expect(food).toBeDefined();
          expect(isFoodAllowed(food!, restrictions)).toBe(true);

          for (const alt of portion.alternatives) {
            const altFood = FOODS_TACO_DB.find((f) => f.id === alt.foodId);
            expect(altFood).toBeDefined();
            expect(isFoodAllowed(altFood!, restrictions)).toBe(true);
          }
        }
      }

      for (const shop of nutrition.shoppingList) {
        const food = FOODS_TACO_DB.find((f) => f.id === shop.foodId);
        expect(isFoodAllowed(food!, restrictions)).toBe(true);
      }
    }
  );

  it('permite troca de alimento em 1 clique e bloqueia troca por item proibido', () => {
    const profile: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      restrictions: ['lactose', 'peixe'],
    };
    const phys = computePhysiology(profile);
    const plan = generateNutritionPlan(profile, phys);
    const almoco = plan.meals.find((m) => m.slot === 'almoco')!;
    const firstAlt = almoco.items[0].alternatives[0];
    expect(firstAlt).toBeDefined();

    // Troca permitida funciona e atualiza lista de compras
    const swapped = swapMealItem(plan, almoco.id, 0, firstAlt.foodId);
    expect(swapped.meals.find((m) => m.id === almoco.id)!.items[0].foodId).toBe(firstAlt.foodId);

    // Tentativa de injetar item proibido (tilápia quando 'peixe' está restrito) é bloqueada
    const blocked = swapMealItem(swapped, almoco.id, 0, 'tilapia_grelhada');
    expect(blocked.meals.find((m) => m.id === almoco.id)!.items[0].foodId).toBe(firstAlt.foodId);
  });

  it('permite ajustar gramas, adicionar/remover alimentos seguros, rebalancear e bloqueia adição alergênica', () => {
    const profile: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      restrictions: ['lactose', 'peixe'],
    };
    const phys = computePhysiology(profile);
    const base = generateNutritionPlan(profile, phys);
    const almoco = base.meals.find((m) => m.slot === 'almoco')!;

    // 1. Ajuste de gramas recalcula kcal e macros
    const grown = updateMealItemGrams(base, almoco.id, 0, 200);
    expect(grown.meals.find((m) => m.id === almoco.id)!.items[0].grams).toBe(200);

    // 2. Adicionar alimento permitido funciona
    const added = addMealItem(grown, almoco.id, 'abacaxi_perola', 120);
    expect(added.meals.find((m) => m.id === almoco.id)!.items.some((i) => i.foodId === 'abacaxi_perola')).toBe(true);

    // 3. Tentar adicionar alimento com restrição ativa (queijo com lactose ou salmão) é bloqueado!
    const blockedAdd = addMealItem(added, almoco.id, 'salmao_grelhado', 120);
    expect(blockedAdd.meals.find((m) => m.id === almoco.id)!.items.some((i) => i.foodId === 'salmao_grelhado')).toBe(
      false
    );

    // 4. Remover item funciona e rebalancear aproxima da meta
    const removed = removeMealItem(blockedAdd, almoco.id, blockedAdd.meals.find((m) => m.id === almoco.id)!.items.length - 1);
    const rebalanced = rebalanceMenuToTarget(removed, 'A');
    expect(Math.abs(rebalanced.actualKcal - rebalanced.targetKcal)).toBeLessThan(350);
  });
});

describe('Treininho Core — Exportação Planilha Excel (.xlsx OOXML)', () => {
  it('gera arquivo .xlsx ZIP válido com 4 abas, fórmulas SUM e sem itens proibidos', () => {
    const plan = generateCompletePlan({
      ...DEFAULT_USER_PROFILE,
      mode: 'taf',
      tafExam: 'pf',
      restrictions: ['lactose', 'peixe'],
    });
    const bytes = buildTreininhoWorkbookBytes(plan);

    // Assinatura mágica ZIP: PK\x03\x04
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(bytes[2]).toBe(0x03);
    expect(bytes[3]).toBe(0x04);
    expect(bytes.length).toBeGreaterThan(4000);

    // Como usamos ZIP STORE sem compressão, o XML é auditável diretamente no buffer
    const decoded = new TextDecoder().decode(bytes);
    expect(decoded).toContain('Resumo e Metas');
    expect(decoded).toContain('Treino Semanal');
    expect(decoded).toContain('Sugestao Alimentar');
    expect(decoded).toContain('TAF e Compras');
    expect(decoded).toContain('<f>SUM(F2:F');
    expect(decoded).not.toContain('Filé de tilápia');
    expect(decoded).not.toContain('Queijo minas frescal');
  });

  it('gera calendário de 7 dias, volume por capacidade e pace Cooper em planos TAF', () => {
    const plan = generateCompletePlan({
      ...DEFAULT_USER_PROFILE,
      mode: 'taf',
      tafExam: 'pm',
      daysPerWeek: 4,
    });
    expect(plan.workout.weeklySchedule).toHaveLength(7);
    expect(plan.workout.weeklySchedule.filter((s) => s.type === 'treino')).toHaveLength(4);
    expect(plan.workout.capacityVolumes.length).toBeGreaterThan(2);
    expect(plan.workout.cooperPace).not.toBeNull();
    expect(plan.workout.cooperPace!.targetPacePerKm).toBe('5:00 /km'); // 2400m em 12 min
    expect(plan.workout.cooperPace!.lap400mSec).toBe(120);
  });
});

describe('Treininho Core — Motor Biomecânico IK 2D (15 Exercícios)', () => {
  it('resolve coordenadas finitas (zero NaN) e critérios técnicos em todos os 15 modelos', () => {
    const kinds = Object.keys(EXERCISE_CYCLE_MS) as ExerciseAnimKind[];
    expect(kinds).toHaveLength(15);

    for (const kind of kinds) {
      let metCriterionOnce = false;
      for (let step = 0; step <= 20; step++) {
        const frame = solveExerciseFrame(kind, step / 20);
        if (frame.criterionMet) metCriterionOnce = true;

        const joints = [
          frame.rig.head,
          frame.rig.neck,
          frame.rig.hip,
          frame.rig.shoulderNear,
          frame.rig.shoulderFar,
          frame.rig.elbowNear,
          frame.rig.elbowFar,
          frame.rig.handNear,
          frame.rig.handFar,
          frame.rig.kneeNear,
          frame.rig.kneeFar,
          frame.rig.ankleNear,
          frame.rig.ankleFar,
          frame.rig.toeNear,
          frame.rig.toeFar,
        ];
        for (const j of joints) {
          expect(Number.isFinite(j.x)).toBe(true);
          expect(Number.isFinite(j.y)).toBe(true);
        }
      }
      expect(metCriterionOnce, `${kind} deve atingir critério técnico no ciclo`).toBe(true);
    }
  });
});

describe('Treininho Core — Persistência de Cardápio & Importação Backup LGPD (P0)', () => {
  it('muda assinatura de nutrição quando restrições/peso mudam e valida importação JSON', () => {
    const baseProfile: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      restrictions: ['lactose'],
    };
    const sameOrderDiff: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      restrictions: ['peixe', 'lactose'],
    };
    const reversedOrder: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      restrictions: ['lactose', 'peixe'],
    };

    expect(buildNutritionSignature(sameOrderDiff)).toBe(buildNutritionSignature(reversedOrder));
    expect(buildNutritionSignature(baseProfile)).not.toBe(buildNutritionSignature(sameOrderDiff));

    // Backup válido com cardápio customizado seguro
    const safePlan = generateCompletePlan(baseProfile);
    const validBackup = JSON.stringify({
      app: 'Treininho',
      version: '2.1.0',
      currentProfile: baseProfile,
      savedProfiles: [],
      progressLogs: [{ id: 'log_1', dateIso: '2026-12-21T12:00:00Z', weightKg: 78, note: 'OK', scores: {} }],
      checklists: { exercises: { 'Treino 1_0': true }, shopping: {}, waterDateKey: '', waterMl: 500 },
      customNutrition: safePlan.nutrition,
    });
    const parsedOk = parseBackupJson(validBackup);
    expect(parsedOk.ok).toBe(true);
    if (parsedOk.ok) {
      expect(parsedOk.profile.name).toBe(baseProfile.name);
      expect(parsedOk.progressLogs).toHaveLength(1);
      expect(parsedOk.customNutrition).not.toBeNull();
    }

    // Se o backup tentar injetar um cardápio COM lactose em perfil SEM lactose, customNutrition é descartado!
    const unrestrictedPlan = generateCompletePlan({ ...DEFAULT_USER_PROFILE, restrictions: [] });
    const poisonedBackup = JSON.stringify({
      currentProfile: { ...DEFAULT_USER_PROFILE, restrictions: ['lactose', 'peixe', 'ovo', 'gluten'] },
      customNutrition: unrestrictedPlan.nutrition,
    });
    const parsedPoisoned = parseBackupJson(poisonedBackup);
    expect(parsedPoisoned.ok).toBe(true);
    if (parsedPoisoned.ok) {
      expect(parsedPoisoned.customNutrition).toBeNull();
    }

    // JSON corrompido ou perfil inválido falha de forma controlada
    expect(parseBackupJson('{invalido').ok).toBe(false);
    expect(parseBackupJson(JSON.stringify({ currentProfile: { age: 3 } })).ok).toBe(false);
  });
});

describe('Treininho Core — Aversões Livres & Exportação Excel 5 Abas (P1)', () => {
  it('bloqueia alimento por gosto pessoal em A/B, alternativas e compras sem vazar alérgenos', () => {
    const profile: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      restrictions: ['lactose'],
    };
    const phys = computePhysiology(profile);
    const plan = generateNutritionPlan(profile, phys);
    const targetFoodId = plan.meals[0].items[0].foodId;

    const updated = blockFoodAndReplace(plan, targetFoodId, [targetFoodId]);
    const allIds = [...updated.meals, ...updated.alternateMeals].flatMap((m) =>
      m.items.map((it) => it.foodId)
    );
    expect(allIds).not.toContain(targetFoodId);
    expect(updated.shoppingList.map((s) => s.foodId)).not.toContain(targetFoodId);

    // Garante que o substituto escolhido respeitou lactose zero
    const foodMap = new Map(FOODS_TACO_DB.map((f) => [f.id, f]));
    for (const id of allIds) {
      expect(isFoodAllowed(foodMap.get(id)!, ['lactose'])).toBe(true);
    }
  });

  it('exporta Excel com 5 abas incluindo Cardapio B, cargas, substitutos e histórico de simulados', () => {
    const plan = generateCompletePlan({
      ...DEFAULT_USER_PROFILE,
      mode: 'taf',
      tafExam: 'prf',
    });
    const bytes = buildTreininhoWorkbookBytes(plan, {
      swappedExercises: { 'Treino 1_0': true },
      exerciseLoads: { 'Treino 1_0': '65 kg · 4x8' },
      completedExercises: { 'Treino 1_0': true },
      logs: [
        {
          id: 'log_p1',
          dateIso: '2026-12-21T12:30:00Z',
          weightKg: 77.5,
          note: 'Simulado pista 400m',
          scores: { corrida_12min_m: 2450 },
        },
      ],
    });
    const decoded = new TextDecoder().decode(bytes);
    expect(decoded).toContain('Cardapio B (Alt)');
    expect(decoded).toContain('65 kg');
    expect(decoded).toContain('(Subst.)');
    expect(decoded).toContain('[X]');
    expect(decoded).toContain('Simulado pista 400m');
  });
});

describe('Treininho v3.0 — Nota Composta TAF, Prep de Domingo & Constância 84d', () => {
  it('calcula nota composta PRF (corte 3,0), detecta eliminação (<2,0) e sugere ROI tático', () => {
    const profile: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      mode: 'taf',
      tafExam: 'prf',
      sex: 'masculino',
      tafCurrentScores: {
        barra_dinamica: 7,
        impulsao_cm: 225,
        abdominal_1min: 46,
        corrida_12min_m: 2500,
      },
    };
    const taf = evaluateTafReadiness(profile);
    expect(taf).not.toBeNull();
    const strong = computeTafCompositeScore(taf!);
    expect(strong.requiredAverage).toBe(3.0);
    expect(strong.approved).toBe(true);
    expect(strong.compositeAverage).toBeGreaterThanOrEqual(3.5);
    expect(strong.bestRoiTip.length).toBeGreaterThan(15);

    // Se zerar/ficar abaixo do mínimo em 1 prova, deve reprovar mesmo com média alta
    const failedOne = computeTafCompositeScore(taf!, { barra_dinamica: 1 });
    expect(failedOne.approved).toBe(false);
    expect(failedOne.eliminatedCount).toBeGreaterThanOrEqual(1);
  });

  it('gera roteiro Prep de Domingo com estações, orçamento positivo e zero alérgenos', () => {
    const profile: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      restrictions: ['lactose', 'peixe'],
    };
    const plan = generateCompletePlan(profile);
    const prep = buildWeeklyMealPrepGuide(plan.nutrition, 'A');
    expect(prep.stations.length).toBeGreaterThanOrEqual(2);
    expect(prep.totalPrepMinutes).toBeGreaterThan(0);
    expect(prep.estimatedWeeklyBrl).toBeGreaterThan(40);
    expect(prep.estimatedMonthlyBrl).toBeGreaterThan(prep.estimatedWeeklyBrl);

    const foodMap = new Map(FOODS_TACO_DB.map((f) => [f.id, f]));
    for (const st of prep.stations) {
      for (const it of st.items) {
        expect(isFoodAllowed(foodMap.get(it.foodId)!, ['lactose', 'peixe'])).toBe(true);
      }
    }
  });

  it('calcula Heatmap de 84 dias, streak atual e restaura workoutSessions no backup JSON', () => {
    const refIso = '2026-12-21T12:00:00.000Z';
    const sessions = [
      { id: 's1', dateKey: '2026-12-21', dayLabel: 'Treino 1', title: 'Força', durationMin: 50, completedCount: 6, totalCount: 6, completedAtIso: refIso },
      { id: 's2', dateKey: '2026-12-20', dayLabel: 'Treino 2', title: 'Cooper', durationMin: 45, completedCount: 5, totalCount: 5, completedAtIso: refIso },
      { id: 's3', dateKey: '2026-12-19', dayLabel: 'Treino 3', title: 'Pernas', durationMin: 55, completedCount: 6, totalCount: 6, completedAtIso: refIso },
    ];
    const stats = computeConsistencyStats(sessions, refIso);
    expect(stats.cells84d).toHaveLength(84);
    expect(stats.currentStreakDays).toBe(3);
    expect(stats.bestStreakDays).toBe(3);
    expect(stats.totalMinutes).toBe(150);

    const parsed = parseBackupJson(
      JSON.stringify({
        currentProfile: DEFAULT_USER_PROFILE,
        workoutSessions: sessions,
      })
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.workoutSessions).toHaveLength(3);
    }
  });
});
