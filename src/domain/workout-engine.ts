import type {
  PeriodizationBlock,
  PhysiologySummary,
  TafAssessment,
  TrainingLocation,
  UserProfile,
  WorkoutDay,
  WorkoutExercise,
  WorkoutPlan,
} from './types';

function pickEquip(location: TrainingLocation, gym: string, park: string, home: string): string {
  if (location === 'academia') return gym;
  if (location === 'parque') return park;
  return home;
}

function buildPeriodization(weeks: number, mode: 'taf' | 'saude', parqAlert: boolean): PeriodizationBlock[] {
  const safeRule = parqAlert
    ? 'PAR-Q ativo: manter RPE ≤ 7, sem exaustão máxima, sob liberação médica.'
    : 'Aumentar volume de corrida em no máximo +10%/semana; registrar cargas e marcas a cada 14 dias.';

  if (mode === 'taf') {
    const w = Math.max(4, weeks);
    if (w <= 6) {
      return [
        {
          weeks: `Sem 1–${Math.max(2, w - 2)}`,
          phase: 'Específico Intensivo',
          objective: 'Atacar provas em déficit crítico e ajustar técnica de banca.',
          loadRule: safeRule,
        },
        {
          weeks: `Sem ${Math.max(3, w - 1)}–${w}`,
          phase: 'Simulado & Polimento (Taper)',
          objective: 'Simulado completo com regras do edital na penúltima semana; reduzir volume em 40% na semana da prova.',
          loadRule: 'Zero treinos extenuantes nos 4 dias anteriores ao TAF. Priorize sono e hidratação.',
        },
      ];
    }

    const baseEnd = Math.max(2, Math.round(w * 0.3));
    const buildEnd = Math.max(baseEnd + 2, Math.round(w * 0.7));
    const specEnd = Math.max(buildEnd + 1, w - 1);

    return [
      {
        weeks: `Sem 1–${baseEnd}`,
        phase: 'Fase 1 · Base Neuromuscular & Aeróbica',
        objective: 'Construir força de puxada/core, base de corrida Z2 e blindar articulações contra canelite.',
        loadRule: safeRule,
      },
      {
        weeks: `Sem ${baseEnd + 1}–${buildEnd}`,
        phase: 'Fase 2 · Construção de Volume & Potência',
        objective: 'Subir repetições na barra, incluir intervalados Z4 (Cooper) e pliometria de impulsão.',
        loadRule: 'Simulado parcial no fim de cada 4ª semana para recalibrar o Semáforo TAF.',
      },
      {
        weeks: `Sem ${buildEnd + 1}–${specEnd}`,
        phase: 'Fase 3 · Específico de Edital',
        objective: 'Reproduzir a sequência real de provas do edital (fadiga combinada) e ritmo exato dos 12 min.',
        loadRule: 'Execução estrita no padrão da banca (sem balanço/kipping na barra, extensão completa).',
      },
      {
        weeks: `Sem ${w}`,
        phase: 'Fase 4 · Polimento (Taper)',
        objective: 'Chegar 100% recuperado e explosivo no dia da prova.',
        loadRule: 'Reduzir volume total em 45%, mantendo apenas estímulos curtos de ativação até D-3.',
      },
    ];
  }

  return [
    {
      weeks: 'Sem 1–3',
      phase: 'Adaptação & Técnica',
      objective: 'Consolidar execução limpa, cadência controlada e ritmo semanal sustentável.',
      loadRule: safeRule,
    },
    {
      weeks: 'Sem 4–7',
      phase: 'Progressão Estruturada',
      objective: 'Progredir carga (+2,5–5%) ou repetições mantendo 1–2 repetições na reserva (RPE 7–8).',
      loadRule: 'Se atingir o teto de repetições com boa forma em 2 sessões seguidas, suba a carga.',
    },
    {
      weeks: 'Sem 8',
      phase: 'Deload & Reavaliação',
      objective: 'Reduzir 35% das séries para supercompensação e atualizar medidas/metas no app.',
      loadRule: 'Reavalie peso, circunferências e marcas de força/corrida antes do próximo ciclo.',
    },
  ];
}

function buildTafWorkout(
  profile: UserProfile,
  physiology: PhysiologySummary,
  taf: TafAssessment
): WorkoutPlan {
  const loc = profile.location;
  const parq = physiology.parqAlert;
  const rpeCap = parq ? 'RPE 6–7 (moderado)' : 'RPE 7,5–8,5';
  const z2 = physiology.hrZones[1];
  const z4 = physiology.hrZones[3];

  const hasBarDeficit =
    taf.priorityKeys.includes('barra_dinamica') || taf.priorityKeys.includes('barra_isometria_s');
  const isFemaleIso = profile.sex === 'feminino' && taf.exam.tests.some((t) => t.key === 'barra_isometria_s');
  const needsSwim = taf.exam.tests.some((t) => t.key === 'natacao_50m_s');
  const needsJump = taf.exam.tests.some((t) => t.key === 'impulsao_cm');
  const needsSprint =
    taf.exam.tests.some((t) => t.key === 'corrida_50m_s') ||
    taf.exam.tests.some((t) => t.key === 'shuttle_run_s');

  const barExercises: WorkoutExercise[] = isFemaleIso
    ? [
        {
          name: hasBarDeficit
            ? 'Isometria na Barra Fixa (subida assistida + segurar no topo)'
            : 'Isometria na Barra Fixa (tempo-alvo do edital)',
          sets: '5',
          reps: hasBarDeficit ? '60–75% do seu tempo máximo' : '85% do índice',
          rest: '2 min',
          rpe: rpeCap,
          focusTag: 'TAF · Barra',
          cue: 'Queixo acima da barra sem encostar; escápulas deprimidas e abdômen firme.',
        },
        {
          name: pickEquip(
            loc,
            'Puxada Frontal Pronada (pegada na largura dos ombros)',
            'Remada Australiana em barra baixa (pegada pronada)',
            'Remada Invertida sob mesa firme ou com elástico resistente'
          ),
          sets: '4',
          reps: '8–10',
          rest: '90 s',
          rpe: rpeCap,
          focusTag: 'Força Puxada',
          cue: 'Puxe o peito em direção à barra e segure 1 segundo no ponto alto.',
        },
        {
          name: 'Negativas Excêntricas na Barra (descida controlada)',
          sets: '3',
          reps: '3–4 descidas de 5s',
          rest: '2 min',
          rpe: rpeCap,
          focusTag: 'Força Puxada',
          cue: 'Desça o mais devagar possível até estender totalmente os cotovelos.',
        },
      ]
    : [
        {
          name: hasBarDeficit
            ? 'Barra Fixa Pronada (séries técnicas + negativas 4s ou elástico)'
            : 'Barra Fixa Pronada (padrão estrito de edital)',
          sets: '5',
          reps: hasBarDeficit ? 'Submáximas limpas + 3 negativas' : '70–80% do máx. limpo',
          rest: '2 min',
          rpe: rpeCap,
          focusTag: 'TAF · Barra',
          cue: 'Zero impulso de pernas; extensão completa embaixo e queixo acima da barra.',
        },
        {
          name: pickEquip(
            loc,
            'Puxada Aberta / Barra Graviton',
            'Remada Australiana na barra paralela',
            'Remada Curvada com mochila pesada / elástico forte'
          ),
          sets: '4',
          reps: '8–12',
          rest: '90 s',
          rpe: rpeCap,
          focusTag: 'Força Puxada',
          cue: 'Controle total da descida para fortalecer latíssimo e pegada.',
        },
      ];

  const dayA: WorkoutDay = {
    dayLabel: 'Dia 1',
    title: 'Força Superior TAF (Barra + Core + Estabilidade)',
    focus: 'Barra Fixa / Flexão + Abdominal Remador',
    durationMin: profile.sessionMinutes,
    warmup: [
      '5 min de mobilidade de ombros, escápulas (scapular pull-ups) e punhos',
      '2×20s de suspensão passiva na barra para ativar pegada',
    ],
    exercises: [
      ...barExercises,
      {
        name: pickEquip(
          loc,
          'Supino com Halteres ou Flexão de Braço no Solo',
          'Flexão de Braço Estrita (padrão TAF)',
          'Flexão de Braço Estrita (ou inclinada para progressão)'
        ),
        sets: '4',
        reps: '10–15',
        rest: '75 s',
        rpe: rpeCap,
        focusTag: 'Empurrar / TAF',
        cue: 'Tronco em prancha rígida; cotovelos a ~45° do tronco.',
      },
      {
        name: 'Abdominal Remador (padrão edital)',
        sets: '4',
        reps: '15–25 (ritmo contínuo)',
        rest: '60 s',
        rpe: rpeCap,
        focusTag: 'TAF · Core',
        cue: 'Braços estendidos acima da cabeça na saída e cotovelos passando os joelhos.',
      },
      {
        name: 'Prancha Isométrica + Farmer Hold (pegada)',
        sets: '3',
        reps: '40–60 s',
        rest: '45 s',
        rpe: 'RPE 7',
        focusTag: 'Antebraço & Core',
        cue: 'Respiração nasal ritmada sem deixar o quadril cair.',
      },
    ],
    cooldown: ['Alongamento de dorsais, peitoral e flexores de antebraço (5 min)'],
  };

  const dayB: WorkoutDay = {
    dayLabel: 'Dia 2',
    title: 'Corrida Cooper (Intervalado) + Potência de Pernas',
    focus: needsJump ? 'Corrida 12 min + Impulsão Horizontal' : 'Corrida 12 min + Velocidade',
    durationMin: profile.sessionMinutes,
    warmup: [
      '8 min de trote leve em Z1 + educativos de corrida (skipping, anfersen, mobilidade de tornozelo)',
    ],
    exercises: [
      {
        name: parq
          ? `Corrida Contínua Controlada em Z2 (${z2.minBpm}–${z2.maxBpm} bpm)`
          : `Tiros Específicos Cooper — 6×400m em Z4 (${z4.minBpm}–${z4.maxBpm} bpm)`,
        sets: parq ? '1 bloco' : '6 tiros',
        reps: parq ? '22–28 min' : '400m no pace-alvo do edital',
        rest: parq ? '—' : '90 s caminhando/trote leve',
        rpe: parq ? 'RPE 6–7' : 'RPE 8',
        focusTag: 'TAF · Cooper',
        cue: 'Foque em cadência alta (~170–180 passos/min) e ritmo uniforme do 1º ao último tiro.',
      },
      ...(needsJump
        ? [
            {
              name: 'Salto Horizontal Parado (técnica de impulsão + aterrissagem)',
              sets: '5',
              reps: '3 saltos explosivos',
              rest: '90 s',
              rpe: parq ? 'RPE 6 (baixo impacto)' : 'RPE 8',
              focusTag: 'TAF · Impulsão',
              cue: 'Balanço coordenado dos braços, extensão total de quadril e aterrissagem projetando o tronco à frente.',
            },
          ]
        : []),
      {
        name: pickEquip(
          loc,
          'Agachamento Livre / Goblet + Panturrilha em Pé',
          'Agachamento Explosivo (ou afundo búlgaro no banco)',
          'Agachamento Unilateral Assistido + Elevação de Panturrilha'
        ),
        sets: '3',
        reps: '8–10',
        rest: '90 s',
        rpe: rpeCap,
        focusTag: 'Força Inferior',
        cue: 'Fortalecer panturrilha e tibial anterior previne canelite na corrida.',
      },
    ],
    cooldown: ['5 min de caminhada desacelerando + soltura de panturrilhas e posteriores'],
  };

  const dayC: WorkoutDay = {
    dayLabel: 'Dia 3',
    title: needsSwim
      ? 'Técnica de Natação 50m + Mobilidade & Core'
      : 'Volume Aeróbico Base (Z2) + Core & Prevenção',
    focus: needsSwim ? 'Natação 50m (PF) + Base Aeróbica' : 'Base Aeróbica Z2 + Abdominal',
    durationMin: Math.min(profile.sessionMinutes, 55),
    warmup: [
      needsSwim
        ? 'Mobilidade de ombros e 150m soltos de crawl com foco em respiração bilateral'
        : '5 min de caminhada acelerada + mobilidade de quadril e tornozelos',
    ],
    exercises: needsSwim
      ? [
          {
            name: 'Tiros de Natação 25m / 50m Crawl (ritmo de prova)',
            sets: '6–8',
            reps: '50m (ou 2×25m com virada)',
            rest: '60–90 s',
            rpe: rpeCap,
            focusTag: 'TAF · Natação PF',
            cue: 'Treine mergulho/saída em bloco (ou parede) e evite levantar demais a cabeça ao respirar.',
          },
          {
            name: 'Nado Contínuo Técnico (foco em deslize e braçada longa)',
            sets: '1 bloco',
            reps: '200–300m contínuos',
            rest: '—',
            rpe: 'RPE 6,5',
            focusTag: 'Resistência Aquática',
            cue: 'Conte as braçadas por piscina para economizar energia nos 50m.',
          },
        ]
      : [
          {
            name: `Rodagem Aeróbica Contínua em Z2 (${z2.minBpm}–${z2.maxBpm} bpm)`,
            sets: '1 bloco',
            reps: '30–40 min contínuos',
            rest: '—',
            rpe: 'RPE 6 (ritmo conversável)',
            focusTag: 'Base VO2 / Cooper',
            cue: 'Construa a base mitocondrial sem desgastar articulações.',
          },
          {
            name: 'Circuito Preventivo (Tibial Anterior + Glúteo Médio + Core)',
            sets: '3',
            reps: '12–15 cada lado',
            rest: '45 s',
            rpe: 'RPE 6,5',
            focusTag: 'Prevenção de Lesão',
            cue: 'Movimentos controlados; essencial para suportar corrida semanal.',
          },
        ],
    cooldown: ['Respiração diafragmática e alongamento global (5 min)'],
  };

  const dayD: WorkoutDay = {
    dayLabel: 'Dia 4',
    title: 'Específico Combinado TAF (Força + Velocidade / Simulado)',
    focus: needsSprint ? 'Barra + Tiro 50m/Agilidade + Remador' : 'Barra + Impulsão + Tempo Run 12 min',
    durationMin: profile.sessionMinutes,
    warmup: ['6 min de ativação geral + 2 progressões curtas de corrida a 75%'],
    exercises: [
      barExercises[0],
      ...(needsSprint
        ? [
            {
              name: 'Saídas Explosivas / Tiros de 50m (ou Shuttle Run)',
              sets: '5',
              reps: '50m com saída em pé',
              rest: '2 min completos',
              rpe: parq ? 'RPE 7' : 'RPE 8,5',
              focusTag: 'TAF · Velocidade',
              cue: 'Aceleração progressiva nos primeiros 15m com tronco inclinado à frente.',
            },
          ]
        : [
            {
              name: 'Corrida Ritmada de Prova (2×6 min no pace dos 12 min)',
              sets: '2 blocos',
              reps: '6 min',
              rest: '3 min caminhando',
              rpe: rpeCap,
              focusTag: 'TAF · Ritmo Cooper',
              cue: 'A cada 14 dias, substitua este bloco por um Simulado Cronometrado de 12 min.',
            },
          ]),
      {
        name: 'Abdominal Remador Cronometrado (séries de 30s)',
        sets: '4',
        reps: '30 s em ritmo de prova',
        rest: '60 s',
        rpe: rpeCap,
        focusTag: 'TAF · Core',
        cue: 'Mantenha cadência estável do segundo 1 ao 30 sem quebrar a postura.',
      },
      {
        name: pickEquip(
          loc,
          'Levantamento Terra Romeno (RDL) com halteres',
          'Ponte de Glúteo Unilateral + Salto em Profundidade leve',
          'Elevação Pélvica Unilateral + Stiff com mochila'
        ),
        sets: '3',
        reps: '10',
        rest: '75 s',
        rpe: 'RPE 7,5',
        focusTag: 'Cadeia Posterior',
        cue: 'Protege posteriores de coxa contra estiramentos em tiros e saltos.',
      },
    ],
    cooldown: ['Alongamento de cadeia posterior, lombar e ombros (6 min)'],
  };

  const allPool = [dayA, dayB, dayC, dayD];
  const selectedDays: WorkoutDay[] = [];
  const count = Math.max(2, Math.min(6, profile.daysPerWeek));

  for (let i = 0; i < count; i++) {
    if (i < allPool.length) {
      selectedDays.push({ ...allPool[i], dayLabel: `Treino ${i + 1}` });
    } else if (i === 4) {
      selectedDays.push({
        ...dayA,
        dayLabel: 'Treino 5',
        title: 'Reforço de Barra Fixa + Mobilidade & Base Z2 Leve',
        durationMin: Math.min(45, profile.sessionMinutes),
        exercises: [
          barExercises[0],
          {
            name: `Trote Regenerativo Z2 (${z2.minBpm}–${z2.maxBpm} bpm)`,
            sets: '1 bloco',
            reps: '25 min',
            rest: '—',
            rpe: 'RPE 6',
            focusTag: 'Volume Seguro',
            cue: 'Terminar sentindo que poderia correr mais 15 minutos.',
          },
        ],
      });
    } else {
      selectedDays.push({
        ...dayC,
        dayLabel: 'Treino 6',
        title: 'Recuperação Ativa, Técnica & Mobilidade TAF',
        durationMin: 35,
      });
    }
  }

  return {
    splitName: `Preparação Tática TAF · ${taf.exam.shortName} (${count}x/semana)`,
    weeklySummary: `Foco prioritário nas provas do edital ${taf.exam.shortName} em ${taf.weeksUntilExam} semanas, combinando força de puxada, corrida estruturada e prevenção de lesões.`,
    intensityGuardrail: parq
      ? 'ATENÇÃO PAR-Q: intensidade travada em RPE ≤ 7 até liberação médica presencial.'
      : 'Regra de segurança: nunca ultrapasse +10% de distância semanal na corrida e respeite 1 dia de descanso total.',
    days: selectedDays,
    periodization: buildPeriodization(taf.weeksUntilExam, 'taf', parq),
    progressionRules: [
      'Barra fixa: só conte repetições com extensão total de cotovelos e queixo acima da barra.',
      'Corrida 12 min: alterne dias de base Z2 com intervalados de ritmo; faça simulado cronometrado a cada 14 dias.',
      'Se sentir dor aguda na canela (canelite) ou ombro, reduza o impacto em 50% e procure avaliação profissional.',
    ],
  };
}

function buildHealthWorkout(profile: UserProfile, physiology: PhysiologySummary): WorkoutPlan {
  const loc = profile.location;
  const parq = physiology.parqAlert;
  const count = Math.max(2, Math.min(6, profile.daysPerWeek));
  const z2 = physiology.hrZones[1];
  const z4 = physiology.hrZones[3];
  const z5 = physiology.hrZones[4];

  const goal = profile.healthGoal;
  const isStrength = goal === 'forca';
  const isVo2 = goal === 'vo2_max';
  const repRange = isStrength ? '4–6' : goal === 'hipertrofia' ? '8–12' : '10–15';
  const mainRest = isStrength ? '2–3 min' : '75–90 s';
  const rpe = parq ? 'RPE 6–7 (segurança PAR-Q)' : isStrength ? 'RPE 8–8,5' : 'RPE 7,5–8';

  const splitName = isVo2
    ? `VO2 Máx Polarizado 80/20 + Força Preventiva (${count}x/semana)`
    : count <= 3
      ? `Full Body Estruturado · ${goal.toUpperCase()} (${count}x/semana)`
      : count === 4
        ? `Upper / Lower · ${goal.toUpperCase()} (4x/semana)`
        : `Push / Pull / Legs + Cardio · ${goal.toUpperCase()} (${count}x/semana)`;

  const days: WorkoutDay[] = [];

  if (isVo2) {
    const vo2Templates: WorkoutDay[] = [
      {
        dayLabel: 'Treino 1',
        title: 'Base Aeróbica Zona 2 (Construção Mitocondrial)',
        focus: `Cardio Contínuo Z2 (${z2.minBpm}–${z2.maxBpm} bpm)`,
        durationMin: profile.sessionMinutes,
        warmup: ['5 min caminhada progressiva + mobilidade de tornozelo e quadril'],
        exercises: [
          {
            name: `Corrida / Bike / Remo Contínuo em Z2 (${z2.minBpm}–${z2.maxBpm} bpm)`,
            sets: '1 bloco',
            reps: `${Math.max(25, profile.sessionMinutes - 15)} min contínuos`,
            rest: '—',
            rpe: 'RPE 5,5–6,5 (consegue falar frases curtas)',
            focusTag: 'VO2 · 80% Base',
            cue: 'Não acelere além do teto da Z2; consistência vence intensidade excessiva.',
          },
          {
            name: 'Core Antirrotação (Prancha + Dead Bug)',
            sets: '3',
            reps: '10 por lado / 40s',
            rest: '45 s',
            rpe: 'RPE 6,5',
            focusTag: 'Economia de Corrida',
            cue: 'Tronco estável reduz desperdício energético em provas longas.',
          },
        ],
        cooldown: ['5 min caminhada leve + alongamento de panturrilhas e quadris'],
      },
      {
        dayLabel: 'Treino 2',
        title: parq ? 'Aeróbico Ritmado Moderado Z2–Z3' : 'Protocolo 4×4 Norueguês (Teto de VO2 Máx)',
        focus: parq ? 'Estímulo Seguro Z2–Z3' : `Intervalado Z4–Z5 (${z4.minBpm}–${z5.maxBpm} bpm)`,
        durationMin: Math.min(profile.sessionMinutes, 50),
        warmup: ['10 min de aquecimento progressivo em Z1→Z2 + 2 acelerações de 15s'],
        exercises: [
          {
            name: parq
              ? `Blocos Controlados 4×4 min em Z2–Z3 (${z2.minBpm}–${physiology.hrZones[2].maxBpm} bpm)`
              : `Protocolo Norueguês 4×4 min em Z4–Z5 (${z4.minBpm}–${z5.maxBpm} bpm)`,
            sets: '4 blocos',
            reps: '4 min forte controlado',
            rest: '3 min recuperação ativa em Z1',
            rpe: parq ? 'RPE 7 máx.' : 'RPE 8,5–9',
            focusTag: 'VO2 · 20% Alta',
            cue: 'Ritmo alto mas sustentável pelos 4 minutos inteiros — sem explodir no 1º minuto.',
          },
        ],
        cooldown: ['8 min de volta à calma em Z1 até baixar a FC abaixo de 120 bpm'],
      },
      {
        dayLabel: 'Treino 3',
        title: 'Força Preventiva de Pernas, Core & Postura',
        focus: 'Economia de Movimento e Blindagem Articular',
        durationMin: profile.sessionMinutes,
        warmup: ['5 min de mobilidade articular + ativação de glúteo médio'],
        exercises: [
          {
            name: pickEquip(loc, 'Agachamento Livre ou Hack', 'Agachamento Búlgaro no banco', 'Agachamento Goblet/Mochila + Búlgaro'),
            sets: '4',
            reps: '6–8',
            rest: '2 min',
            rpe,
            focusTag: 'Força Corredor',
            cue: 'Força pesada com baixo volume melhora economia de corrida sem gerar fadiga crônica.',
          },
          {
            name: pickEquip(loc, 'Levantamento Terra Romeno (RDL)', 'Ponte de Glúteo Unilateral', 'Stiff Unilateral com peso'),
            sets: '3',
            reps: '8–10',
            rest: '90 s',
            rpe,
            focusTag: 'Posterior',
            cue: 'Coluna neutra e foco na tensão controlada de isquiotibiais.',
          },
          {
            name: 'Elevação de Panturrilha + Remada / Flexão',
            sets: '3',
            reps: '12–15',
            rest: '60 s',
            rpe: 'RPE 7,5',
            focusTag: 'Prevenção & Postura',
            cue: 'Panturrilhas fortes absorvem o impacto de cada passada.',
          },
        ],
        cooldown: ['Soltura miofascial / alongamento de cadeia posterior (5 min)'],
      },
    ];

    for (let i = 0; i < count; i++) {
      const tpl = vo2Templates[i % vo2Templates.length];
      days.push({
        ...tpl,
        dayLabel: `Treino ${i + 1}`,
        title: i >= 3 ? `Base Aeróbica Extra Z2 (${z2.minBpm}–${z2.maxBpm} bpm)` : tpl.title,
      });
    }
  } else {
    const upperA: WorkoutDay = {
      dayLabel: 'Treino 1',
      title: 'Superiores A — Empurrar & Puxar Horizontal',
      focus: isStrength ? 'Força de Tronco' : 'Hipertrofia / Tônus Superior',
      durationMin: profile.sessionMinutes,
      warmup: ['5 min de mobilidade torácica, manguito rotador e 2 séries leves de aquecimento'],
      exercises: [
        {
          name: pickEquip(loc, 'Supino Reto (Barra ou Halteres)', 'Flexão de Braço (ou Paralelas)', 'Flexão de Braço Estrita / Inclinada'),
          sets: '4',
          reps: repRange,
          rest: mainRest,
          rpe,
          focusTag: 'Peito / Empurrar',
          cue: 'Escápulas retraídas e descida controlada em 2 segundos.',
        },
        {
          name: pickEquip(loc, 'Remada Curvada ou Máquina', 'Remada Australiana na Barra Baixa', 'Remada Unilateral com Mochila/Halter'),
          sets: '4',
          reps: repRange,
          rest: mainRest,
          rpe,
          focusTag: 'Costas / Puxar',
          cue: 'Puxe pelos cotovelos evitando balançar a lombar.',
        },
        {
          name: pickEquip(loc, 'Desenvolvimento de Ombros com Halteres', 'Flexão Pike (ombros)', 'Desenvolvimento com Halteres/Elástico'),
          sets: '3',
          reps: isStrength ? '6–8' : '10–12',
          rest: '90 s',
          rpe,
          focusTag: 'Ombros',
          cue: 'Core contraído para evitar hiperextensão lombar.',
        },
        {
          name: pickEquip(loc, 'Puxada Frontal + Tríceps Corda', 'Barra Fixa Assistida + Mergulho Banco', 'Remada Alta + Tríceps Banco'),
          sets: '3',
          reps: '10–12',
          rest: '60 s',
          rpe: 'RPE 7,5',
          focusTag: 'Acessório',
          cue: 'Amplitude completa sem roubar com impulso.',
        },
      ],
      cooldown: ['Alongamento de peitoral, dorsais e respiração profunda (5 min)'],
    };

    const lowerA: WorkoutDay = {
      dayLabel: 'Treino 2',
      title: 'Inferiores & Core — Quadríceps, Posterior e Glúteos',
      focus: isStrength ? 'Força Máxima Inferior' : 'Pernas + Estabilidade',
      durationMin: profile.sessionMinutes,
      warmup: ['5 min mobilidade de quadril/tornozelo + 2 séries leves de agachamento'],
      exercises: [
        {
          name: pickEquip(loc, 'Agachamento Livre ou Leg Press 45°', 'Agachamento Búlgaro / Pistol Assistido', 'Agachamento Goblet / Búlgaro'),
          sets: '4',
          reps: repRange,
          rest: mainRest,
          rpe,
          focusTag: 'Quadríceps',
          cue: 'Joelhos acompanhando a ponta dos pés e controle total na base.',
        },
        {
          name: pickEquip(loc, 'Levantamento Terra Romeno (RDL)', 'Ponte de Glúteo Unilateral', 'Stiff com Halteres / Mochila'),
          sets: '4',
          reps: isStrength ? '5–7' : '8–12',
          rest: mainRest,
          rpe,
          focusTag: 'Posterior & Glúteo',
          cue: 'Empurre o quadril para trás mantendo a barra/peso rente às pernas.',
        },
        {
          name: pickEquip(loc, 'Cadeira Extensora / Mesa Flexora', 'Afundo Caminhando', 'Afundo Estático Alternado'),
          sets: '3',
          reps: '10–12 cada perna',
          rest: '75 s',
          rpe: 'RPE 7,5',
          focusTag: 'Unilateral',
          cue: 'Corrige assimetrias entre perna esquerda e direita.',
        },
        {
          name: 'Panturrilha em Pé + Prancha Abdominal',
          sets: '3',
          reps: '15 reps + 45s prancha',
          rest: '45 s',
          rpe: 'RPE 7',
          focusTag: 'Base & Core',
          cue: 'Pausa de 1 segundo no topo da panturrilha.',
        },
      ],
      cooldown: ['Alongamento de quadríceps, posteriores e flexores de quadril (5 min)'],
    };

    const metabolicOrFull: WorkoutDay = {
      dayLabel: 'Treino 3',
      title:
        goal === 'emagrecimento'
          ? 'Full Body Metabólico + Cardio Zona 2'
          : 'Full Body Complementar + Condicionamento',
      focus: `Força Global + Z2 (${z2.minBpm}–${z2.maxBpm} bpm)`,
      durationMin: profile.sessionMinutes,
      warmup: ['5 min de aquecimento articular dinâmico'],
      exercises: [
        {
          name: pickEquip(loc, 'Puxada Supinada ou Barra Fixa', 'Barra Fixa (ou Australiana)', 'Remada Invertida / Elástico'),
          sets: '3',
          reps: '8–12',
          rest: '75 s',
          rpe,
          focusTag: 'Costas & Bíceps',
          cue: 'Peito aberto em toda a puxada.',
        },
        {
          name: pickEquip(loc, 'Afundo com Halteres + Supino Inclinado', 'Agachamento + Flexão de Braço', 'Agachamento + Flexão + Elevação Lateral'),
          sets: '3',
          reps: '10–12',
          rest: '60 s',
          rpe: 'RPE 7,5',
          focusTag: 'Composto Global',
          cue: 'Ritmo constante para manter bom gasto calórico sem perder técnica.',
        },
        {
          name: `Cardio Contínuo Z2 (${z2.minBpm}–${z2.maxBpm} bpm — esteira inclinada, bike ou caminhada rápida)`,
          sets: '1 bloco',
          reps: goal === 'emagrecimento' ? '25–30 min' : '20 min',
          rest: '—',
          rpe: 'RPE 6',
          focusTag: 'Saúde Cardiovascular',
          cue: 'Aumenta gasto energético semanal sem elevar demais a fome ou fadiga.',
        },
      ],
      cooldown: ['5 min desaceleração + alongamento geral'],
    };

    const pool = [upperA, lowerA, metabolicOrFull];
    for (let i = 0; i < count; i++) {
      const base = pool[i % pool.length];
      days.push({
        ...base,
        dayLabel: `Treino ${i + 1}`,
        title: i >= 3 ? `${base.title} (Variação B)` : base.title,
      });
    }
  }

  return {
    splitName,
    weeklySummary: `Rotina de ${count}x/semana (~${profile.sessionMinutes} min) calibrada para ${goal.replace('_', ' ')} em ambiente de ${loc}.`,
    intensityGuardrail: parq
      ? 'ATENÇÃO PAR-Q: intensidade limitada a RPE ≤ 7 e sem picos máximos até avaliação médica.'
      : 'Mantenha 1–2 repetições na reserva nas primeiras 3 semanas e priorize sono (7–8h/noite).',
    days,
    periodization: buildPeriodization(8, 'saude', parq),
    progressionRules: [
      'Progressão dupla: só aumente carga quando completar o topo da faixa de repetições com técnica limpa.',
      'Meta complementar de saúde: busque 7.500–9.000 passos diários nos dias sem cardio.',
      'Reavalie peso, energia e marcas a cada 4 semanas.',
    ],
  };
}

export function generateWorkoutPlan(
  profile: UserProfile,
  physiology: PhysiologySummary,
  taf: TafAssessment | null
): WorkoutPlan {
  if (profile.mode === 'taf' && taf) {
    return buildTafWorkout(profile, physiology, taf);
  }
  return buildHealthWorkout(profile, physiology);
}
