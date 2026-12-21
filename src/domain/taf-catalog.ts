import type {
  ReadinessStatus,
  TafAssessment,
  TafExamId,
  TafExamSpec,
  TafMetricKey,
  TafReadinessItem,
  TafTestSpec,
  UserProfile,
} from './types';

export const TAF_TEST_CATALOG: Record<TafMetricKey, TafTestSpec> = {
  barra_dinamica: {
    key: 'barra_dinamica',
    label: 'Barra Fixa (Dinâmica)',
    unit: 'reps',
    higherIsBetter: true,
    targetMale: 5,
    targetFemale: 2,
    recommendedMale: 8,
    recommendedFemale: 4,
    notes: 'Pegada pronada, queixo ultrapassando a barra e extensão total dos cotovelos na descida.',
  },
  barra_isometria_s: {
    key: 'barra_isometria_s',
    label: 'Barra Fixa (Isometria)',
    unit: 'seg',
    higherIsBetter: true,
    targetMale: 25,
    targetFemale: 15,
    recommendedMale: 35,
    recommendedFemale: 25,
    notes: 'Suspensão com queixo acima da linha da barra sem tocar o queixo na barra.',
  },
  flexao_braco: {
    key: 'flexao_braco',
    label: 'Flexão de Braço',
    unit: 'reps',
    higherIsBetter: true,
    targetMale: 28,
    targetFemale: 20,
    recommendedMale: 36,
    recommendedFemale: 26,
    notes: 'Corpo alinhado; peito aproxima do solo e cotovelos estendem na subida.',
  },
  abdominal_1min: {
    key: 'abdominal_1min',
    label: 'Abdominal Remador (1 min)',
    unit: 'reps',
    higherIsBetter: true,
    targetMale: 36,
    targetFemale: 30,
    recommendedMale: 44,
    recommendedFemale: 38,
    notes: 'Braços estendidos acima da cabeça na fase inicial e cotovelos passando a linha dos joelhos.',
  },
  impulsao_cm: {
    key: 'impulsao_cm',
    label: 'Impulsão Horizontal',
    unit: 'cm',
    higherIsBetter: true,
    targetMale: 205,
    targetFemale: 162,
    recommendedMale: 225,
    recommendedFemale: 180,
    notes: 'Salto parado com os dois pés simultâneos; medida vale pela marca mais próxima da linha de saída.',
  },
  corrida_12min_m: {
    key: 'corrida_12min_m',
    label: 'Corrida 12 min (Cooper)',
    unit: 'm',
    higherIsBetter: true,
    targetMale: 2300,
    targetFemale: 1900,
    recommendedMale: 2550,
    recommendedFemale: 2150,
    notes: 'Manter ritmo constante (evitar saída explosiva nos primeiros 2 minutos).',
  },
  corrida_50m_s: {
    key: 'corrida_50m_s',
    label: 'Corrida de 50 metros',
    unit: 'seg',
    higherIsBetter: false,
    targetMale: 8.0,
    targetFemale: 9.2,
    recommendedMale: 7.4,
    recommendedFemale: 8.5,
    notes: 'Velocidade máxima em linha reta com largada em pé — quanto menor o tempo, melhor.',
  },
  natacao_50m_s: {
    key: 'natacao_50m_s',
    label: 'Natação 50 metros',
    unit: 'seg',
    higherIsBetter: false,
    targetMale: 41,
    targetFemale: 51,
    recommendedMale: 36,
    recommendedFemale: 45,
    notes: 'Estilo livre em piscina de 25m ou 50m; atenção à virada sem tocar o fundo.',
  },
  shuttle_run_s: {
    key: 'shuttle_run_s',
    label: 'Shuttle Run (Ir e Vir)',
    unit: 'seg',
    higherIsBetter: false,
    targetMale: 11.5,
    targetFemale: 13.0,
    recommendedMale: 10.6,
    recommendedFemale: 12.0,
    notes: 'Agilidade e frenagem baixa; pratique troca de direção com tênis de boa aderência.',
  },
};

export const TAF_EXAMS: Record<TafExamId, TafExamSpec> = {
  pf: {
    id: 'pf',
    shortName: 'PF',
    fullName: 'Polícia Federal (Referência Cebraspe)',
    referenceNote:
      'Referência educacional inspirada nos editais recentes da PF (Agente/Escrivão/Papiloscopista). Confira sempre o edital publicado da sua banca.',
    requiresPool: true,
    tests: [
      { ...TAF_TEST_CATALOG.barra_dinamica, targetMale: 3, recommendedMale: 6, targetFemale: 1, recommendedFemale: 2 },
      { ...TAF_TEST_CATALOG.barra_isometria_s, targetMale: 20, recommendedMale: 30, targetFemale: 15, recommendedFemale: 25 },
      { ...TAF_TEST_CATALOG.impulsao_cm, targetMale: 214, recommendedMale: 230, targetFemale: 166, recommendedFemale: 185 },
      { ...TAF_TEST_CATALOG.natacao_50m_s, targetMale: 41, recommendedMale: 36, targetFemale: 51, recommendedFemale: 45 },
      { ...TAF_TEST_CATALOG.corrida_12min_m, targetMale: 2300, recommendedMale: 2550, targetFemale: 1900, recommendedFemale: 2150 },
    ],
  },
  prf: {
    id: 'prf',
    shortName: 'PRF',
    fullName: 'Polícia Rodoviária Federal (Referência Cebraspe)',
    referenceNote:
      'Referência educacional inspirada nos editais recentes da PRF. Além do mínimo em cada prova, a PRF exige pontuação média composta.',
    requiresPool: false,
    tests: [
      { ...TAF_TEST_CATALOG.barra_dinamica, targetMale: 3, recommendedMale: 7, targetFemale: 1, recommendedFemale: 2 },
      { ...TAF_TEST_CATALOG.barra_isometria_s, targetMale: 20, recommendedMale: 30, targetFemale: 12, recommendedFemale: 24 },
      { ...TAF_TEST_CATALOG.impulsao_cm, targetMale: 200, recommendedMale: 225, targetFemale: 160, recommendedFemale: 180 },
      { ...TAF_TEST_CATALOG.abdominal_1min, targetMale: 35, recommendedMale: 46, targetFemale: 28, recommendedFemale: 38 },
      { ...TAF_TEST_CATALOG.corrida_12min_m, targetMale: 2200, recommendedMale: 2500, targetFemale: 1800, recommendedFemale: 2100 },
    ],
  },
  pm: {
    id: 'pm',
    shortName: 'PM',
    fullName: 'Polícia Militar (Referência Estadual PMESP / PMMG)',
    referenceNote:
      'Referência estadual típica de Soldado/Oficial da PM. Ajuste índices exatos no modo Customizado conforme o edital do seu estado.',
    requiresPool: false,
    tests: [
      { ...TAF_TEST_CATALOG.barra_dinamica, targetMale: 5, recommendedMale: 9, targetFemale: 2, recommendedFemale: 4 },
      { ...TAF_TEST_CATALOG.flexao_braco, targetMale: 28, recommendedMale: 38, targetFemale: 20, recommendedFemale: 28 },
      { ...TAF_TEST_CATALOG.abdominal_1min, targetMale: 38, recommendedMale: 46, targetFemale: 32, recommendedFemale: 40 },
      { ...TAF_TEST_CATALOG.corrida_50m_s, targetMale: 8.0, recommendedMale: 7.3, targetFemale: 9.2, recommendedFemale: 8.4 },
      { ...TAF_TEST_CATALOG.corrida_12min_m, targetMale: 2400, recommendedMale: 2650, targetFemale: 2000, recommendedFemale: 2250 },
    ],
  },
  pc: {
    id: 'pc',
    shortName: 'PC',
    fullName: 'Polícia Civil (Referência Estadual)',
    referenceNote:
      'Referência educacional combinando as provas mais recorrentes nas Polícias Civis estaduais.',
    requiresPool: false,
    tests: [
      { ...TAF_TEST_CATALOG.barra_dinamica, targetMale: 4, recommendedMale: 7, targetFemale: 1, recommendedFemale: 3 },
      { ...TAF_TEST_CATALOG.barra_isometria_s, targetMale: 20, recommendedMale: 30, targetFemale: 15, recommendedFemale: 25 },
      { ...TAF_TEST_CATALOG.abdominal_1min, targetMale: 36, recommendedMale: 44, targetFemale: 30, recommendedFemale: 38 },
      { ...TAF_TEST_CATALOG.impulsao_cm, targetMale: 195, recommendedMale: 215, targetFemale: 155, recommendedFemale: 175 },
      { ...TAF_TEST_CATALOG.corrida_12min_m, targetMale: 2200, recommendedMale: 2450, targetFemale: 1850, recommendedFemale: 2100 },
    ],
  },
  custom: {
    id: 'custom',
    shortName: 'CUSTOM',
    fullName: 'Edital Personalizado (GCM, Polícia Penal, Bombeiros, etc.)',
    referenceNote:
      'Índices definidos diretamente pelo candidato conforme o edital oficial do concurso.',
    requiresPool: false,
    tests: [
      TAF_TEST_CATALOG.barra_dinamica,
      TAF_TEST_CATALOG.abdominal_1min,
      TAF_TEST_CATALOG.impulsao_cm,
      TAF_TEST_CATALOG.corrida_12min_m,
    ],
  },
};

export function getActiveTestsForProfile(profile: UserProfile): TafTestSpec[] {
  const baseExam = TAF_EXAMS[profile.tafExam];
  let tests = baseExam.tests;

  // Em PF/PRF/PC: barra dinâmica é tipicamente masculina e isometria é tipicamente feminina
  if (profile.tafExam === 'pf' || profile.tafExam === 'prf' || profile.tafExam === 'pc') {
    tests = tests.filter((t) => {
      if (profile.sex === 'masculino' && t.key === 'barra_isometria_s') return false;
      if (profile.sex === 'feminino' && t.key === 'barra_dinamica') return false;
      return true;
    });
  } else if (profile.tafExam === 'pm') {
    tests = tests.filter((t) => {
      if (profile.sex === 'masculino' && t.key === 'flexao_braco') return false;
      if (profile.sex === 'feminino' && t.key === 'barra_dinamica') return false;
      return true;
    });
  }

  if (profile.tafExam === 'custom' && profile.tafCustomTargets && profile.tafCustomTargets.length > 0) {
    const enabled = profile.tafCustomTargets.filter((c) => c.enabled);
    if (enabled.length > 0) {
      return enabled.map((c) => {
        const base = TAF_TEST_CATALOG[c.key];
        const safeFactor = base.higherIsBetter ? 1.12 : 0.92;
        const safe = Number((c.target * safeFactor).toFixed(1));
        return {
          ...base,
          targetMale: c.target,
          targetFemale: c.target,
          recommendedMale: safe,
          recommendedFemale: safe,
        };
      });
    }
  }

  return tests;
}

export function evaluateTafReadiness(profile: UserProfile): TafAssessment | null {
  if (profile.mode !== 'taf') return null;

  const exam = TAF_EXAMS[profile.tafExam];
  const tests = getActiveTestsForProfile(profile);
  const weeks = Math.max(4, profile.tafWeeksUntilExam);

  const items: TafReadinessItem[] = tests.map((spec) => {
    const minimumTarget = profile.sex === 'masculino' ? spec.targetMale : spec.targetFemale;
    const safeTarget = profile.sex === 'masculino' ? spec.recommendedMale : spec.recommendedFemale;
    const rawCurrent = profile.tafCurrentScores?.[spec.key];
    const current = typeof rawCurrent === 'number' && Number.isFinite(rawCurrent) ? rawCurrent : null;

    if (current === null) {
      return {
        key: spec.key,
        label: spec.label,
        unit: spec.unit,
        higherIsBetter: spec.higherIsBetter,
        current: null,
        minimumTarget,
        safeTarget,
        readinessPct: 50,
        status: 'evolucao',
        gapLabel: `Sem marca atual (faça um simulado base — meta: ${minimumTarget} ${spec.unit})`,
        weeklyProgressHint: `Realize um teste diagnóstico na Semana 1 para calibrar o ritmo.`,
        notes: spec.notes,
      };
    }

    let readinessPct = 0;
    let status: ReadinessStatus = 'critico';
    let gapLabel = '';
    let weeklyProgressHint = '';

    if (spec.higherIsBetter) {
      readinessPct = Math.round(Math.min(100, (current / minimumTarget) * 100));
      const diff = Number((minimumTarget - current).toFixed(1));
      if (current >= safeTarget) {
        status = 'apto';
        gapLabel = `Acima da margem segura (+${Number((current - minimumTarget).toFixed(1))} ${spec.unit})`;
        weeklyProgressHint = 'Manutenção técnica e prevenção de lesões.';
      } else if (current >= minimumTarget) {
        status = 'apto';
        gapLabel = `No índice mínimo (busque +${Number((safeTarget - current).toFixed(1))} ${spec.unit} de folga)`;
        weeklyProgressHint = `Ganhar ~${Number(((safeTarget - current) / weeks).toFixed(1))} ${spec.unit}/sem até a folga de segurança.`;
      } else if (readinessPct >= 75) {
        status = 'evolucao';
        gapLabel = `Faltam ${diff} ${spec.unit} para o índice mínimo`;
        weeklyProgressHint = `Evolução necessária: +${Number((diff / weeks).toFixed(1))} ${spec.unit}/semana.`;
      } else {
        status = 'critico';
        gapLabel = `Déficit crítico: faltam ${diff} ${spec.unit}`;
        weeklyProgressHint = `Prioridade máxima: +${Number((diff / weeks).toFixed(1))} ${spec.unit}/sem com progressão dedicada.`;
      }
    } else {
      // Menor tempo é melhor (ex.: 50m corrida, 50m natação, shuttle run)
      readinessPct = current <= 0 ? 0 : Math.round(Math.min(100, (minimumTarget / current) * 100));
      const diff = Number((current - minimumTarget).toFixed(1));
      if (current <= safeTarget) {
        status = 'apto';
        gapLabel = `Abaixo da meta segura (${Number((minimumTarget - current).toFixed(1))} ${spec.unit} de folga)`;
        weeklyProgressHint = 'Manutenção de técnica, saída e ritmo de prova.';
      } else if (current <= minimumTarget) {
        status = 'apto';
        gapLabel = `No tempo mínimo (reduzir ${Number((current - safeTarget).toFixed(1))} ${spec.unit} para folga)`;
        weeklyProgressHint = 'Polir largada, virada/frenagem e velocidade específica.';
      } else if (readinessPct >= 82) {
        status = 'evolucao';
        gapLabel = `Precisa baixar ${diff} ${spec.unit}`;
        weeklyProgressHint = `Reduzir ~${Number((diff / weeks).toFixed(2))} ${spec.unit}/semana.`;
      } else {
        status = 'critico';
        gapLabel = `Déficit crítico: baixar ${diff} ${spec.unit}`;
        weeklyProgressHint = `Prioridade máxima: foco técnico e tiros específicos semanais.`;
      }
    }

    return {
      key: spec.key,
      label: spec.label,
      unit: spec.unit,
      higherIsBetter: spec.higherIsBetter,
      current,
      minimumTarget,
      safeTarget,
      readinessPct,
      status,
      gapLabel,
      weeklyProgressHint,
      notes: spec.notes,
    };
  });

  const overallReadinessPct = Math.round(
    items.reduce((acc, item) => acc + item.readinessPct, 0) / Math.max(1, items.length)
  );
  const hasCritical = items.some((i) => i.status === 'critico');
  const allApto = items.every((i) => i.status === 'apto');
  const overallStatus: ReadinessStatus = hasCritical ? 'critico' : allApto ? 'apto' : 'evolucao';

  const priorityKeys = items
    .filter((i) => i.status !== 'apto')
    .sort((a, b) => a.readinessPct - b.readinessPct)
    .map((i) => i.key);

  let timelineAlert: string | null = null;
  if (weeks <= 6 && hasCritical) {
    timelineAlert =
      'Prazo curto (≤ 6 semanas) com prova em déficit crítico: concentre energia nas provas vermelhas e evite lesões por excesso súbito de volume.';
  } else if (exam.requiresPool && profile.tafExam === 'pf') {
    timelineAlert =
      'Este edital exige Natação 50m: reserve 2 sessões semanais em piscina para técnica de respiração e virada.';
  }

  return {
    exam: { ...exam, tests },
    weeksUntilExam: weeks,
    overallStatus,
    overallReadinessPct,
    items,
    priorityKeys,
    timelineAlert,
  };
}
