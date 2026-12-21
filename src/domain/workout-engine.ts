import type {
  CapacityVolume,
  CooperPaceGuide,
  PeriodizationBlock,
  PhysiologySummary,
  TafAssessment,
  TrainingLocation,
  UserProfile,
  WeeklyScheduleSlot,
  WorkoutDay,
  WorkoutExercise,
  WorkoutPlan,
} from './types';

function pickEquip(location: TrainingLocation, gym: string, park: string, home: string): string {
  if (location === 'academia') return gym;
  if (location === 'parque') return park;
  return home;
}

function formatPacePerKm(distanceMetersIn12Min: number): string {
  const km = Math.max(0.8, distanceMetersIn12Min / 1000);
  const minPerKm = 12 / km;
  const mins = Math.floor(minPerKm);
  const secs = Math.round((minPerKm - mins) * 60);
  if (secs === 60) return `${mins + 1}:00 /km`;
  return `${mins}:${String(secs).padStart(2, '0')} /km`;
}

function computeCooperPace(taf: TafAssessment | null): CooperPaceGuide | null {
  if (!taf) return null;
  const cooper = taf.items.find((i) => i.key === 'corrida_12min_m');
  if (!cooper) return null;
  const targetM = cooper.minimumTarget;
  const safeM = cooper.safeTarget;
  return {
    targetDistanceM: targetM,
    safeDistanceM: safeM,
    targetPacePerKm: formatPacePerKm(targetM),
    safePacePerKm: formatPacePerKm(safeM),
    lap400mSec: Math.round((720 / targetM) * 400),
    safeLap400mSec: Math.round((720 / safeM) * 400),
  };
}

function buildWeeklySchedule(days: WorkoutDay[]): WeeklyScheduleSlot[] {
  const WEEKDAYS = [
    { full: 'Segunda-feira', short: 'SEG' },
    { full: 'Terça-feira', short: 'TER' },
    { full: 'Quarta-feira', short: 'QUA' },
    { full: 'Quinta-feira', short: 'QUI' },
    { full: 'Sexta-feira', short: 'SEX' },
    { full: 'Sábado', short: 'SÁB' },
    { full: 'Domingo', short: 'DOM' },
  ];

  // Distribuição inteligente que evita 2 dias pesados consecutivos quando possível
  const mapByCount: Record<number, number[]> = {
    2: [0, 3],
    3: [0, 2, 4],
    4: [0, 1, 3, 4],
    5: [0, 1, 2, 4, 5],
    6: [0, 1, 2, 3, 4, 5],
  };
  const workoutIndices = mapByCount[days.length] ?? [0, 1, 3, 4];

  let nextWorkout = 0;
  return WEEKDAYS.map((wd, dayIdx) => {
    if (workoutIndices.includes(dayIdx) && nextWorkout < days.length) {
      const idx = nextWorkout++;
      days[idx].weekday = wd.full;
      return {
        weekday: wd.full,
        shortDay: wd.short,
        type: 'treino',
        title: days[idx].title,
        workoutIndex: idx,
        note: `${days[idx].focus} · ~${days[idx].durationMin} min`,
      };
    }
    if (dayIdx === 6) {
      return {
        weekday: wd.full,
        shortDay: wd.short,
        type: 'off',
        title: 'Descanso Total & Sono',
        note: 'Supercompensação neural, hidratação e preparação de marmitas.',
      };
    }
    return {
      weekday: wd.full,
      shortDay: wd.short,
      type: 'recuperacao',
      title: 'Recuperação Ativa & Mobilidade',
      note: '20–30 min caminhada leve + 10 min de mobilidade torácica/quadril.',
    };
  });
}

function parseSetsCount(setsStr: string): number {
  const m = setsStr.match(/\d+/);
  return m ? Number(m[0]) : 3;
}

function computeCapacityVolumes(days: WorkoutDay[]): CapacityVolume[] {
  const buckets = {
    puxada: 0,
    empurrar: 0,
    pernas: 0,
    core: 0,
    cardio: 0,
  };

  for (const day of days) {
    for (const ex of day.exercises) {
      const n = parseSetsCount(ex.sets);
      const tag = `${ex.focusTag} ${ex.name}`.toLowerCase();
      if (tag.includes('barra') || tag.includes('puxad') || tag.includes('costas') || tag.includes('remada')) {
        buckets.puxada += n;
      } else if (tag.includes('cooper') || tag.includes('vo2') || tag.includes('cardio') || tag.includes('nata') || tag.includes('velocidade') || tag.includes('trote')) {
        buckets.cardio += Math.max(2, n);
      } else if (tag.includes('core') || tag.includes('abdom') || tag.includes('prancha') || tag.includes('antebra')) {
        buckets.core += n;
      } else if (tag.includes('perna') || tag.includes('quadr') || tag.includes('posterior') || tag.includes('impuls') || tag.includes('inferior') || tag.includes('agach')) {
        buckets.pernas += n;
      } else {
        buckets.empurrar += n;
      }
    }
  }

  const total = Math.max(
    1,
    buckets.puxada + buckets.empurrar + buckets.pernas + buckets.core + buckets.cardio
  );

  const items: CapacityVolume[] = [
    { label: 'Puxada / Barra / Costas', weeklySets: buckets.puxada, sharePct: Math.round((buckets.puxada / total) * 100), color: 'emerald' },
    { label: 'Pernas / Impulsão / Base', weeklySets: buckets.pernas, sharePct: Math.round((buckets.pernas / total) * 100), color: 'amber' },
    { label: 'Aeróbico / Cooper / VO2', weeklySets: buckets.cardio, sharePct: Math.round((buckets.cardio / total) * 100), color: 'sky' },
    { label: 'Empurrar / Tronco Superior', weeklySets: buckets.empurrar, sharePct: Math.round((buckets.empurrar / total) * 100), color: 'violet' },
    { label: 'Core / Prevenção / Pegada', weeklySets: buckets.core, sharePct: Math.round((buckets.core / total) * 100), color: 'rose' },
  ];

  return items.filter((it) => it.weeklySets > 0);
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
          objective: 'Atacar provas em déficit crítico e ajustar técnica rigorosa de banca.',
          loadRule: safeRule,
        },
        {
          weeks: `Sem ${Math.max(3, w - 1)}–${w}`,
          phase: 'Simulado & Polimento (Taper)',
          objective: 'Simulado completo na penúltima semana; reduzir volume em 40% na semana da prova.',
          loadRule: 'Zero treinos extenuantes nos 4 dias anteriores ao TAF. Priorize sono e carboidrato.',
        },
      ];
    }

    const baseEnd = Math.max(2, Math.round(w * 0.3));
    const buildEnd = Math.max(baseEnd + 2, Math.round(w * 0.7));
    const specEnd = Math.max(buildEnd + 1, w - 1);

    return [
      {
        weeks: `Sem 1–${baseEnd}`,
        phase: 'Fase 1 · Base Neuromuscular & Z2',
        objective: 'Construir força de puxada/core, base de corrida Z2 e blindar canelas e ombros.',
        loadRule: safeRule,
      },
      {
        weeks: `Sem ${baseEnd + 1}–${buildEnd}`,
        phase: 'Fase 2 · Volume & Potência Específica',
        objective: 'Subir repetições na barra, incluir intervalados no pace Cooper e pliometria de impulsão.',
        loadRule: 'Simulado parcial no fim de cada 4ª semana para recalibrar o Semáforo TAF.',
      },
      {
        weeks: `Sem ${buildEnd + 1}–${specEnd}`,
        phase: 'Fase 3 · Simulação de Edital',
        objective: 'Reproduzir a sequência real de provas do edital (fadiga combinada) e padrão estrito.',
        loadRule: 'Execução idêntica à banca (sem balanço/kipping na barra, extensão completa dos cotovelos).',
      },
      {
        weeks: `Sem ${w}`,
        phase: 'Fase 4 · Polimento (Taper)',
        objective: 'Chegar 100% recuperado, leve e explosivo no dia da banca.',
        loadRule: 'Reduzir volume total em 45%, mantendo apenas estímulos curtos de ativação até D-3.',
      },
    ];
  }

  return [
    {
      weeks: 'Sem 1–3',
      phase: 'Adaptação & Técnica Limpa',
      objective: 'Consolidar execução controlada, amplitude completa e hábito semanal sem dores.',
      loadRule: safeRule,
    },
    {
      weeks: 'Sem 4–7',
      phase: 'Progressão Dupla Estruturada',
      objective: 'Progredir repetições até o teto da faixa e então subir +2,5–5% de carga (RPE 7,5–8,5).',
      loadRule: 'Anote todas as cargas e tempos na planilha Excel para garantir sobrecarga real.',
    },
    {
      weeks: 'Sem 8',
      phase: 'Deload & Reavaliação',
      objective: 'Reduzir 35% das séries mantendo a técnica para supercompensação e ajuste de metas.',
      loadRule: 'Atualize peso, medidas e marcas no Treininho para gerar o próximo mesociclo.',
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
  const rpeCap = parq ? 'RPE 6–7 (cautela)' : 'RPE 7,5–8,5';
  const z2 = physiology.hrZones[1];
  const z4 = physiology.hrZones[3];
  const cooperPace = computeCooperPace(taf);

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
          code: 'A1',
          block: 'principal',
          name: hasBarDeficit
            ? 'Isometria na Barra Fixa (subida assistida + sustentar no topo)'
            : 'Isometria na Barra Fixa (sustentação padrão edital)',
          sets: '5',
          reps: hasBarDeficit ? '65–75% do máx. atual' : '85% do tempo-alvo',
          rest: '2 min',
          tempo: 'Iso contínua',
          rpe: rpeCap,
          focusTag: 'TAF · Barra Iso',
          cue: 'Queixo acima da linha da barra sem encostar; escápulas baixas e abdômen travado.',
          substitute: 'Suspensão isométrica com elástico leve (superband) nos pés.',
          progressionHint: '+2 segundos por série a cada 14 dias até superar a meta segura.',
        },
        {
          code: 'A2',
          block: 'principal',
          name: pickEquip(
            loc,
            'Puxada Frontal Pronada (largura dos ombros)',
            'Remada Australiana na barra baixa (pegada pronada)',
            'Remada Invertida sob mesa firme / TRX'
          ),
          sets: '4',
          reps: '8–10',
          rest: '90 s',
          tempo: '2-1-1-0',
          rpe: rpeCap,
          focusTag: 'Força Puxada',
          cue: 'Puxe o peito em direção à barra e segure 1 segundo no ponto alto.',
          substitute: 'Puxada com elástico preso acima da porta.',
          progressionHint: 'Ao completar 4×10 limpas, aumente +2,5 kg ou incline mais o corpo.',
        },
        {
          code: 'B1',
          block: 'acessorio',
          name: 'Negativas Excêntricas na Barra Fixa',
          sets: '3',
          reps: '3–4 descidas de 5 s',
          rest: '2 min',
          tempo: '5-0-X-0',
          rpe: rpeCap,
          focusTag: 'Força Puxada',
          cue: 'Suba no caixote e desça o mais devagar possível até estender totalmente os cotovelos.',
          substitute: 'Puxada frontal com descida lenta de 4 segundos.',
          progressionHint: 'Aumente de 5s para 7s por descida antes de somar repetições.',
        },
      ]
    : [
        {
          code: 'A1',
          block: 'principal',
          name: hasBarDeficit
            ? 'Barra Fixa Pronada (séries técnicas limpas + negativas 4s)'
            : 'Barra Fixa Pronada (padrão estrito de edital)',
          sets: '5',
          reps: hasBarDeficit ? 'Submáximas limpas + 3 negativas' : '70–80% do máx. limpo',
          rest: '2 min',
          tempo: '2-0-1-1',
          rpe: rpeCap,
          focusTag: 'TAF · Barra Fixa',
          cue: 'Zero impulso de pernas (sem kipping); extensão total embaixo e queixo acima da barra.',
          substitute: 'Barra com superband média ou Graviton mantendo o tronco vertical.',
          progressionHint: 'Some +1 repetição total na semana até bater a meta segura com folga.',
        },
        {
          code: 'A2',
          block: 'principal',
          name: pickEquip(
            loc,
            'Puxada Frontal Pronada ou Remada Curvada',
            'Remada Australiana na barra paralela (pés elevados)',
            'Remada Unilateral com mochila carregada / halter'
          ),
          sets: '4',
          reps: '8–10',
          rest: '90 s',
          tempo: '2-1-1-0',
          rpe: rpeCap,
          focusTag: 'Força Puxada',
          cue: 'Controle total da fase excêntrica para construir dorsais e força de pegada.',
          substitute: 'Puxada na polia neutra ou remada baixa.',
          progressionHint: 'Suba +2,5–5% da carga sempre que fechar 4×10 com técnica impecável.',
        },
      ];

  const dayA: WorkoutDay = {
    dayLabel: 'Treino 1',
    weekday: 'Segunda-feira',
    title: 'Força Superior TAF (Barra + Empurrar + Core)',
    focus: 'Barra Fixa / Flexão + Abdominal Remador',
    intensity: 'alta',
    durationMin: profile.sessionMinutes,
    warmup: [
      '4 min mobilidade de ombros (círculos com bastão/elástico) + punhos',
      '2×10 scapular pull-ups (ativação escapular pendurado na barra)',
      '2×20s de suspensão passiva para aquecer pegada e antebraços',
    ],
    exercises: [
      ...barExercises,
      {
        code: 'B2',
        block: 'acessorio',
        name: pickEquip(
          loc,
          'Supino com Halteres ou Flexão de Braço no Solo',
          'Flexão de Braço Estrita (padrão TAF)',
          'Flexão de Braço Estrita (ou inclinada se iniciante)'
        ),
        sets: '4',
        reps: '10–15',
        rest: '75 s',
        tempo: '2-0-1-0',
        rpe: rpeCap,
        focusTag: 'Empurrar / TAF',
        cue: 'Corpo em prancha rígida, cotovelos a ~45° do tronco, peito próximo ao solo.',
        substitute: 'Supino reto máquina ou flexão com joelhos apoiados.',
        progressionHint: '+2 repetições por série a cada 2 semanas.',
      },
      {
        code: 'C1',
        block: 'condicionamento',
        name: 'Abdominal Remador (padrão edital)',
        sets: '4',
        reps: '18–25 em ritmo contínuo',
        rest: '60 s',
        tempo: 'Ritmo constante',
        rpe: rpeCap,
        focusTag: 'TAF · Core',
        cue: 'Braços estendidos acima da cabeça na saída e cotovelos passando a linha dos joelhos.',
        substitute: 'Abdominal supra + infra controlado se houver desconforto lombar.',
        progressionHint: 'Cronometre 1 minuto completo a cada 14 dias para aferir o índice.',
      },
      {
        code: 'C2',
        block: 'acessorio',
        name: 'Prancha Isométrica + Suspensão de Pegada (Dead Hang)',
        sets: '3',
        reps: '45 s prancha + 30 s barra',
        rest: '45 s',
        tempo: 'Isométrico',
        rpe: 'RPE 7',
        focusTag: 'Antebraço & Core',
        cue: 'Respiração nasal cadenciada sem deixar o quadril ceder.',
        substitute: 'Farmer walk com halteres pesados por 30 metros.',
        progressionHint: 'Aumente +5s de sustentação por semana.',
      },
    ],
    cooldown: ['Alongamento de dorsais na barra, peitoral na parede e flexores de antebraço (5 min)'],
  };

  const paceCue = cooperPace
    ? `Ritmo-alvo do edital: ${cooperPace.targetPacePerKm} (${cooperPace.lap400mSec}s por volta de 400m). Meta segura: ${cooperPace.safePacePerKm}.`
    : 'Mantenha cadência alta (~170–180 passos/min) e ritmo uniforme do 1º ao último tiro.';

  const dayB: WorkoutDay = {
    dayLabel: 'Treino 2',
    weekday: 'Terça-feira',
    title: 'Corrida Cooper (Intervalado) + Potência de Pernas',
    focus: needsJump ? 'Corrida 12 min + Impulsão Horizontal' : 'Corrida 12 min + Força Inferior',
    intensity: 'alta',
    durationMin: profile.sessionMinutes,
    warmup: [
      '8 min de trote muito leve em Z1 + educativos de corrida (skipping alto, anfersen, mobilidade de tornozelo)',
      '2 acelerações progressivas de 60m a 75% do esforço',
    ],
    exercises: [
      {
        code: 'A1',
        block: 'principal',
        name: parq
          ? `Corrida Contínua Controlada em Z2 (${z2.minBpm}–${z2.maxBpm} bpm)`
          : `Tiros Específicos Cooper — 6×400m em Z4 (${z4.minBpm}–${z4.maxBpm} bpm)`,
        sets: parq ? '1 bloco' : '6 tiros',
        reps: parq ? '24–28 min' : cooperPace ? `400m em ~${cooperPace.lap400mSec} s` : '400m no pace-alvo',
        rest: parq ? '—' : '90 s caminhando/trote leve',
        tempo: 'Ritmo uniforme',
        rpe: parq ? 'RPE 6–7' : 'RPE 8',
        focusTag: 'TAF · Cooper',
        cue: paceCue,
        substitute: 'Esteira com 1% de inclinação na velocidade equivalente ou bike ergométrica.',
        progressionHint: 'A cada 2 semanas, reduza 10s da pausa ou adicione +1 tiro (máx. 8×400m).',
      },
      ...(needsJump
        ? [
            {
              code: 'B1',
              block: 'principal' as const,
              name: 'Salto Horizontal Parado (técnica de impulsão + aterrissagem)',
              sets: '5',
              reps: '3 saltos explosivos (pausa entre saltos)',
              rest: '90 s',
              tempo: 'Explosivo',
              rpe: parq ? 'RPE 6 (baixo impacto)' : 'RPE 8',
              focusTag: 'TAF · Impulsão',
              cue: 'Balanço vigoroso dos braços, extensão total de tornozelo/joelho/quadril e tronco projetado à frente ao cair.',
              substitute: 'Salto em caixa baixa (box jump) ou agachamento com salto leve.',
              progressionHint: 'Meça com trena no fim da semana 2 e semana 4 para validar ganho em cm.',
            },
          ]
        : []),
      {
        code: 'B2',
        block: 'acessorio',
        name: pickEquip(
          loc,
          'Agachamento Livre / Goblet com Halter',
          'Agachamento Búlgaro no banco + Salto Vertical leve',
          'Agachamento Búlgaro + Agachamento Goblet com mochila'
        ),
        sets: '3',
        reps: '8–10',
        rest: '90 s',
        tempo: '3-1-1-0',
        rpe: rpeCap,
        focusTag: 'Força Inferior',
        cue: 'Joelhos alinhados aos pés, coluna neutra e subida potente.',
        substitute: 'Leg press 45° com amplitude completa.',
        progressionHint: 'Suba carga gradualmente sem sacrificar a recuperação da corrida.',
      },
      {
        code: 'C1',
        block: 'acessorio',
        name: 'Blindagem Anti-Canelite (Panturrilha + Tibial Anterior na Parede)',
        sets: '3',
        reps: '15 panturrilha + 20 dorsiflexões',
        rest: '45 s',
        tempo: '2-1-2-0',
        rpe: 'RPE 7',
        focusTag: 'Prevenção Corrida',
        cue: 'Apoie as costas na parede e levante a ponta dos pés até sentir queimar a frente da canela.',
        substitute: 'Elevação de panturrilha no degrau.',
        progressionHint: 'Indispensável 2×/semana para evitar canelite ao subir volume de Cooper.',
      },
    ],
    cooldown: ['5 min caminhada desacelerando + soltura de panturrilhas, posteriores e flexores de quadril'],
  };

  const dayC: WorkoutDay = {
    dayLabel: 'Treino 3',
    weekday: 'Quinta-feira',
    title: needsSwim
      ? 'Técnica de Natação 50m (PF) + Base Aeróbica'
      : 'Volume Aeróbico Base (Z2) + Core & Prevenção',
    focus: needsSwim ? 'Natação 50m + Mobilidade' : 'Base Aeróbica Z2 + Core',
    intensity: 'moderada',
    durationMin: Math.min(profile.sessionMinutes, 55),
    warmup: [
      needsSwim
        ? 'Mobilidade de ombros + 150m soltos de crawl com foco em deslize e respiração bilateral'
        : '5 min de caminhada acelerada + mobilidade de quadril e tornozelos',
    ],
    exercises: needsSwim
      ? [
          {
            code: 'A1',
            block: 'principal',
            name: 'Tiros de Natação 50m Crawl (ritmo de edital PF)',
            sets: '6',
            reps: '50m (ou 2×25m treinando virada)',
            rest: '75 s',
            tempo: 'Ritmo de prova',
            rpe: rpeCap,
            focusTag: 'TAF · Natação PF',
            cue: 'Mantenha quadril alto, cabeça neutra olhando o fundo e expire todo o ar dentro da água.',
            substitute: 'Se sem piscina no dia: 30 min de corrida Z2 + elástico simulando puxada crawl.',
            progressionHint: 'Cronometre o 1º e o último tiro para baixar 1–2 segundos por quinzena.',
          },
          {
            code: 'B1',
            block: 'condicionamento',
            name: 'Nado Contínuo Técnico (economia de braçada)',
            sets: '1 bloco',
            reps: '250–300m contínuos',
            rest: '—',
            tempo: 'Fluido',
            rpe: 'RPE 6,5',
            focusTag: 'Resistência Aquática',
            cue: 'Conte as braçadas por piscina e tente fazer 1 braçada a menos mantendo a velocidade.',
            substitute: '20 min de remo ergômetro ou corrida leve Z2.',
            progressionHint: 'Evolua para 400m contínuos com respiração relaxada.',
          },
        ]
      : [
          {
            code: 'A1',
            block: 'principal',
            name: `Rodagem Aeróbica Contínua em Z2 (${z2.minBpm}–${z2.maxBpm} bpm)`,
            sets: '1 bloco',
            reps: '30–38 min contínuos',
            rest: '—',
            tempo: 'Conversável',
            rpe: 'RPE 6',
            focusTag: 'Base VO2 / Cooper',
            cue: 'Se ficar ofegante demais para falar frases curtas, reduza o ritmo — Z2 constrói o motor do Cooper.',
            substitute: 'Bike ergométrica ou elíptico mantendo a FC dentro da Z2.',
            progressionHint: '+3 min de duração por semana até estabilizar em 40 min confortáveis.',
          },
          {
            code: 'B1',
            block: 'acessorio',
            name: 'Circuito de Estabilidade (Glúteo Médio + Prancha Lateral + Dead Bug)',
            sets: '3',
            reps: '12 por lado / 35 s',
            rest: '45 s',
            tempo: 'Controlado',
            rpe: 'RPE 6,5',
            focusTag: 'Prevenção & Core',
            cue: 'Evite rotação da pelve; estabiliza joelhos e lombar na corrida.',
            substitute: 'Prancha frontal + elevação pélvica unilateral.',
            progressionHint: 'Adicione faixa elástica (miniband) nos joelhos na semana 3.',
          },
        ],
    cooldown: ['Respiração diafragmática (4s inspira / 6s expira) + alongamento global (5 min)'],
  };

  const dayD: WorkoutDay = {
    dayLabel: 'Treino 4',
    weekday: 'Sexta-feira',
    title: 'Específico Combinado TAF (Barra + Ritmo de Prova)',
    focus: needsSprint ? 'Barra + Tiro 50m/Agilidade + Remador' : 'Barra + Tempo Run + Posterior',
    intensity: 'alta',
    durationMin: profile.sessionMinutes,
    warmup: ['6 min de ativação geral + mobilidade de ombro/quadril + 2 progressões de 50m'],
    exercises: [
      { ...barExercises[0], code: 'A1' },
      ...(needsSprint
        ? [
            {
              code: 'A2',
              block: 'principal' as const,
              name: 'Saídas Explosivas / Tiros de 50m (ou Shuttle Run)',
              sets: '5',
              reps: '50m saída em pé',
              rest: '2 min completos',
              tempo: 'Máxima aceleração',
              rpe: parq ? 'RPE 7' : 'RPE 8,5',
              focusTag: 'TAF · Velocidade',
              cue: 'Primeiros 15m com tronco inclinado à frente e braços potentes; evite frear bruscamente.',
              substitute: 'Tiros curtos em subida leve (30m) com pausa longa.',
              progressionHint: 'Cronometre 1 tiro limpo a cada 2 semanas após aquecimento completo.',
            },
          ]
        : [
            {
              code: 'A2',
              block: 'principal' as const,
              name: 'Tempo Run de Prova (2×6 min no pace dos 12 min)',
              sets: '2 blocos',
              reps: '6 min contínuos',
              rest: '3 min caminhando',
              tempo: cooperPace ? cooperPace.targetPacePerKm : 'Pace Cooper',
              rpe: rpeCap,
              focusTag: 'TAF · Ritmo Cooper',
              cue: 'A cada 14 dias substitua este bloco por 1 Simulado Cronometrado real de 12 minutos.',
              substitute: '3×4 min na esteira com 1% de inclinação.',
              progressionHint: 'Evolua para 1 bloco de 8 min + 1 de 4 min antes do simulado completo.',
            },
          ]),
      {
        code: 'B1',
        block: 'condicionamento',
        name: 'Abdominal Remador em Blocos Cronometrados (30 s)',
        sets: '4',
        reps: '30 s em cadência de edital',
        rest: '60 s',
        tempo: 'Ritmo de banca',
        rpe: rpeCap,
        focusTag: 'TAF · Core',
        cue: 'Mantenha cadência estável do segundo 1 ao 30 sem perder extensão de braços.',
        substitute: 'Abdominal supra no colchonete com ritmo controlado.',
        progressionHint: 'Busque 20–24 reps limpas em 30s para sobrar fôlego no teste de 1 min.',
      },
      {
        code: 'B2',
        block: 'acessorio',
        name: pickEquip(
          loc,
          'Levantamento Terra Romeno (RDL) com Halteres',
          'Ponte de Glúteo Unilateral + Salto Leve',
          'Stiff Unilateral com mochila + Ponte de Glúteo'
        ),
        sets: '3',
        reps: '10',
        rest: '75 s',
        tempo: '3-1-1-0',
        rpe: 'RPE 7,5',
        focusTag: 'Cadeia Posterior',
        cue: 'Protege posteriores de coxa contra estiramentos em tiros de 50m e impulsão.',
        substitute: 'Mesa flexora ou flexão nórdica assistida.',
        progressionHint: 'Priorize alongamento controlado da posterior sem arredondar a lombar.',
      },
    ],
    cooldown: ['Alongamento de cadeia posterior, glúteos, lombar e ombros (6 min)'],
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
        intensity: 'moderada',
        title: 'Reforço Técnico de Barra + Rodagem Leve Z2',
        durationMin: Math.min(45, profile.sessionMinutes),
        exercises: [
          { ...barExercises[0], code: 'A1', sets: '4', rpe: 'RPE 7 (técnico)' },
          {
            code: 'B1',
            block: 'condicionamento',
            name: `Trote Regenerativo Z2 (${z2.minBpm}–${z2.maxBpm} bpm)`,
            sets: '1 bloco',
            reps: '25 min',
            rest: '—',
            tempo: 'Leve',
            rpe: 'RPE 5,5–6',
            focusTag: 'Base VO2 / Cooper',
            cue: 'Terminar sentindo que poderia correr mais 15 minutos — foco em circulação e base.',
            substitute: 'Bike ergométrica ou caminhada inclinada em Z2.',
            progressionHint: 'Mantenha sempre leve para não roubar recuperação dos treinos principais.',
          },
        ],
      });
    } else {
      selectedDays.push({
        ...dayC,
        dayLabel: 'Treino 6',
        intensity: 'leve',
        title: 'Recuperação Ativa, Técnica de Banca & Mobilidade',
        durationMin: 35,
      });
    }
  }

  const weeklySchedule = buildWeeklySchedule(selectedDays);

  return {
    splitName: `Preparação Tática TAF · ${taf.exam.shortName} (${count}x/semana)`,
    weeklySummary: `Foco prioritário nas provas do edital ${taf.exam.shortName} em ${taf.weeksUntilExam} semanas, combinando força de puxada, corrida estruturada por zonas e prevenção de lesões.`,
    intensityGuardrail: parq
      ? 'ATENÇÃO PAR-Q: intensidade travada em RPE ≤ 7 até liberação médica presencial.'
      : 'Regra de segurança: nunca ultrapasse +10% de distância semanal na corrida e respeite 1 dia de descanso total.',
    weeklySchedule,
    capacityVolumes: computeCapacityVolumes(selectedDays),
    cooperPace,
    days: selectedDays,
    periodization: buildPeriodization(taf.weeksUntilExam, 'taf', parq),
    progressionRules: [
      'Barra fixa: só conte repetições com extensão total de cotovelos e queixo ultrapassando a barra.',
      'Corrida 12 min: respeite a divisão 80% base Z2 + 20% ritmo/tiros; faça simulado cronometrado a cada 14 dias.',
      'Canelite ou dor articular aguda: reduza 50% do impacto imediato e priorize bike/natação até reavaliação.',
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
  const rpe = parq ? 'RPE 6–7 (cautela PAR-Q)' : isStrength ? 'RPE 8–8,5' : 'RPE 7,5–8';

  const splitName = isVo2
    ? `VO2 Máx Polarizado 80/20 + Força Preventiva (${count}x/semana)`
    : count <= 3
      ? `Full Body Estruturado · ${goal.replace('_', ' ').toUpperCase()} (${count}x/semana)`
      : count === 4
        ? `Upper / Lower · ${goal.replace('_', ' ').toUpperCase()} (4x/semana)`
        : `Push / Pull / Legs + Cardio · ${goal.replace('_', ' ').toUpperCase()} (${count}x/semana)`;

  const days: WorkoutDay[] = [];

  if (isVo2) {
    const vo2Templates: WorkoutDay[] = [
      {
        dayLabel: 'Treino 1',
        weekday: 'Segunda-feira',
        title: 'Base Aeróbica Zona 2 (Construção Mitocondrial)',
        focus: `Cardio Contínuo Z2 (${z2.minBpm}–${z2.maxBpm} bpm)`,
        intensity: 'moderada',
        durationMin: profile.sessionMinutes,
        warmup: ['5 min caminhada progressiva + mobilidade de tornozelo e quadril'],
        exercises: [
          {
            code: 'A1',
            block: 'principal',
            name: `Corrida / Bike / Remo Contínuo em Z2 (${z2.minBpm}–${z2.maxBpm} bpm)`,
            sets: '1 bloco',
            reps: `${Math.max(25, profile.sessionMinutes - 15)} min contínuos`,
            rest: '—',
            tempo: 'Constante',
            rpe: 'RPE 5,5–6,5 (conversável)',
            focusTag: 'VO2 · 80% Base',
            cue: 'Não ultrapasse o teto da Z2; volume aeróbico limpo é o alicerce do ganho de VO2 Máx.',
            substitute: 'Caminhada inclinada na esteira (8–12%) mantendo a FC na Zona 2.',
            progressionHint: 'Adicione +3 min por semana até completar 45–50 min confortáveis.',
          },
          {
            code: 'B1',
            block: 'acessorio',
            name: 'Core Antirrotação (Prancha + Dead Bug)',
            sets: '3',
            reps: '10/lado + 40 s prancha',
            rest: '45 s',
            tempo: 'Controlado',
            rpe: 'RPE 6,5',
            focusTag: 'Economia de Corrida',
            cue: 'Tronco estável reduz desperdício energético em provas e treinos longos.',
            substitute: 'Pallof Press com elástico ou polia.',
            progressionHint: '+5 segundos de prancha a cada semana.',
          },
        ],
        cooldown: ['5 min caminhada leve + alongamento de panturrilhas e flexores de quadril'],
      },
      {
        dayLabel: 'Treino 2',
        weekday: 'Quarta-feira',
        title: parq ? 'Aeróbico Ritmado Moderado Z2–Z3' : 'Protocolo 4×4 Norueguês (Teto de VO2 Máx)',
        focus: parq ? 'Estímulo Seguro Z2–Z3' : `Intervalado Z4–Z5 (${z4.minBpm}–${z5.maxBpm} bpm)`,
        intensity: parq ? 'moderada' : 'alta',
        durationMin: Math.min(profile.sessionMinutes, 50),
        warmup: ['10 min de aquecimento progressivo em Z1→Z2 + 2 acelerações curtas de 15s'],
        exercises: [
          {
            code: 'A1',
            block: 'principal',
            name: parq
              ? `Blocos Controlados 4×4 min em Z2–Z3 (${z2.minBpm}–${physiology.hrZones[2].maxBpm} bpm)`
              : `Protocolo Norueguês 4×4 min em Z4–Z5 (${z4.minBpm}–${z5.maxBpm} bpm)`,
            sets: '4 blocos',
            reps: '4 min forte controlado',
            rest: '3 min recuperação ativa em Z1',
            tempo: 'Sustentado',
            rpe: parq ? 'RPE 7 máx.' : 'RPE 8,5–9',
            focusTag: 'VO2 · 20% Alta',
            cue: 'Ritmo alto mas sustentável pelos 4 minutos inteiros — sem explodir no 1º minuto.',
            substitute: 'Bike ergométrica ou remo mantendo a mesma janela de frequência cardíaca.',
            progressionHint: 'Aumente levemente a velocidade/potência mantendo o 4º bloco igual ao 1º.',
          },
        ],
        cooldown: ['8 min de volta à calma em Z1 até baixar a FC abaixo de 120 bpm'],
      },
      {
        dayLabel: 'Treino 3',
        weekday: 'Sexta-feira',
        title: 'Força Preventiva de Pernas, Core & Postura',
        focus: 'Economia de Movimento e Blindagem Articular',
        intensity: 'moderada',
        durationMin: profile.sessionMinutes,
        warmup: ['5 min de mobilidade articular + ativação de glúteo médio'],
        exercises: [
          {
            code: 'A1',
            block: 'principal',
            name: pickEquip(loc, 'Agachamento Livre ou Hack', 'Agachamento Búlgaro no banco', 'Agachamento Goblet + Búlgaro'),
            sets: '4',
            reps: '6–8',
            rest: '2 min',
            tempo: '3-1-1-0',
            rpe,
            focusTag: 'Força Corredor',
            cue: 'Força de qualidade com volume enxuto melhora a economia de corrida sem fadiga crônica.',
            substitute: 'Leg press 45° ou agachamento no Smith.',
            progressionHint: 'Suba +2,5 kg quando fechar 4×8 com controle total.',
          },
          {
            code: 'A2',
            block: 'principal',
            name: pickEquip(loc, 'Levantamento Terra Romeno (RDL)', 'Ponte de Glúteo Unilateral', 'Stiff Unilateral com peso'),
            sets: '3',
            reps: '8–10',
            rest: '90 s',
            tempo: '3-1-1-0',
            rpe,
            focusTag: 'Posterior',
            cue: 'Coluna neutra e foco na tensão controlada de isquiotibiais e glúteos.',
            substitute: 'Mesa flexora ou elevação pélvica na barra.',
            progressionHint: 'Mantenha amplitude segura sentindo alongar posteriores.',
          },
          {
            code: 'B1',
            block: 'acessorio',
            name: 'Panturrilha em Pé + Remada / Flexão Postural',
            sets: '3',
            reps: '12–15',
            rest: '60 s',
            tempo: '2-1-2-0',
            rpe: 'RPE 7,5',
            focusTag: 'Prevenção & Postura',
            cue: 'Panturrilhas fortes absorvem impacto e dorsais firmes mantêm postura aberta ao correr.',
            substitute: 'Panturrilha sentado + puxada frontal leve.',
            progressionHint: 'Pausa de 1 segundo no topo de cada repetição.',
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
      weekday: 'Segunda-feira',
      title: 'Superiores A — Empurrar & Puxar Horizontal',
      focus: isStrength ? 'Força de Tronco' : 'Hipertrofia / Tônus Superior',
      intensity: 'alta',
      durationMin: profile.sessionMinutes,
      warmup: ['5 min de mobilidade torácica, manguito rotador e 2 séries leves de aquecimento no 1º exercício'],
      exercises: [
        {
          code: 'A1',
          block: 'principal',
          name: pickEquip(loc, 'Supino Reto (Barra ou Halteres)', 'Flexão de Braço / Paralelas', 'Flexão de Braço Estrita / Inclinada'),
          sets: '4',
          reps: repRange,
          rest: mainRest,
          tempo: '3-1-1-0',
          rpe,
          focusTag: 'Peito / Empurrar',
          cue: 'Escápulas retraídas e descida controlada de 3 segundos sem quicar no peito.',
          substitute: 'Supino máquina articulado ou flexão declinada.',
          progressionHint: 'Quando fechar todas as séries no teto de reps, suba +2,5 kg.',
        },
        {
          code: 'A2',
          block: 'principal',
          name: pickEquip(loc, 'Remada Curvada ou Máquina Articulada', 'Remada Australiana na Barra Baixa', 'Remada Unilateral com Mochila/Halter'),
          sets: '4',
          reps: repRange,
          rest: mainRest,
          tempo: '2-1-1-0',
          rpe,
          focusTag: 'Costas / Puxar',
          cue: 'Puxe pelos cotovelos em direção ao quadril, evitando balançar a lombar.',
          substitute: 'Remada baixa na polia com triângulo.',
          progressionHint: 'Segure 1 segundo de contração máxima em cada repetição.',
        },
        {
          code: 'B1',
          block: 'acessorio',
          name: pickEquip(loc, 'Desenvolvimento de Ombros com Halteres', 'Flexão Pike (ombros)', 'Desenvolvimento com Halteres/Elástico'),
          sets: '3',
          reps: isStrength ? '6–8' : '10–12',
          rest: '90 s',
          tempo: '2-0-1-0',
          rpe,
          focusTag: 'Ombros',
          cue: 'Glúteos e abdômen firmes para não arquear a lombar ao empurrar acima da cabeça.',
          substitute: 'Desenvolvimento máquina ou elevação lateral + frontal.',
          progressionHint: 'Priorize estabilidade escapular antes de subir carga.',
        },
        {
          code: 'B2',
          block: 'acessorio',
          name: pickEquip(loc, 'Puxada Frontal + Tríceps Corda (Bi-set)', 'Barra Fixa Assistida + Mergulho Banco', 'Remada Alta + Tríceps Banco'),
          sets: '3',
          reps: '10–12',
          rest: '60 s',
          tempo: '2-0-1-0',
          rpe: 'RPE 7,5',
          focusTag: 'Braços & Costas',
          cue: 'Amplitude completa sem roubar com impulso do tronco.',
          substitute: 'Rosca direta + tríceps testa com halteres.',
          progressionHint: 'Mantenha descanso estrito de 60s para densidade metabólica.',
        },
      ],
      cooldown: ['Alongamento de peitoral, dorsais e respiração profunda (5 min)'],
    };

    const lowerA: WorkoutDay = {
      dayLabel: 'Treino 2',
      weekday: 'Terça-feira',
      title: 'Inferiores & Core — Quadríceps, Posterior e Glúteos',
      focus: isStrength ? 'Força Máxima Inferior' : 'Pernas + Estabilidade',
      intensity: 'alta',
      durationMin: profile.sessionMinutes,
      warmup: ['5 min mobilidade de quadril/tornozelo + 2 séries progressivas de agachamento'],
      exercises: [
        {
          code: 'A1',
          block: 'principal',
          name: pickEquip(loc, 'Agachamento Livre ou Leg Press 45°', 'Agachamento Búlgaro / Pistol Assistido', 'Agachamento Goblet / Búlgaro'),
          sets: '4',
          reps: repRange,
          rest: mainRest,
          tempo: '3-1-1-0',
          rpe,
          focusTag: 'Quadríceps',
          cue: 'Joelhos acompanhando a linha dos pés, tronco firme e controle total na base.',
          substitute: 'Agachamento Hack ou agachamento búlgaro com halteres.',
          progressionHint: 'Aumente carga somente mantendo profundidade consistente.',
        },
        {
          code: 'A2',
          block: 'principal',
          name: pickEquip(loc, 'Levantamento Terra Romeno (RDL)', 'Ponte de Glúteo Unilateral', 'Stiff com Halteres / Mochila'),
          sets: '4',
          reps: isStrength ? '5–7' : '8–12',
          rest: mainRest,
          tempo: '3-1-1-0',
          rpe,
          focusTag: 'Posterior & Glúteo',
          cue: 'Empurre o quadril para trás mantendo a carga rente às coxas e coluna neutra.',
          substitute: 'Mesa flexora ou elevação pélvica.',
          progressionHint: 'Foque no alongamento controlado dos posteriores.',
        },
        {
          code: 'B1',
          block: 'acessorio',
          name: pickEquip(loc, 'Afundo Búlgaro ou Cadeira Extensora', 'Afundo Caminhando', 'Afundo Estático Alternado'),
          sets: '3',
          reps: '10–12 cada perna',
          rest: '75 s',
          tempo: '2-1-1-0',
          rpe: 'RPE 7,5',
          focusTag: 'Unilateral',
          cue: 'Corrige assimetrias entre perna esquerda e direita e fortalece estabilidade do joelho.',
          substitute: 'Passada estática com peso corporal.',
          progressionHint: 'Comece sempre pela perna mais fraca.',
        },
        {
          code: 'C1',
          block: 'acessorio',
          name: 'Panturrilha em Pé + Prancha Abdominal',
          sets: '3',
          reps: '15 reps + 45 s prancha',
          rest: '45 s',
          tempo: '2-1-2-0',
          rpe: 'RPE 7',
          focusTag: 'Base & Core',
          cue: 'Pausa de 1 segundo no topo da panturrilha e abdômen contraído na prancha.',
          substitute: 'Panturrilha no leg press + Dead Bug.',
          progressionHint: '+5s de prancha a cada semana.',
        },
      ],
      cooldown: ['Alongamento de quadríceps, posteriores e flexores de quadril (5 min)'],
    };

    const metabolicOrFull: WorkoutDay = {
      dayLabel: 'Treino 3',
      weekday: 'Quinta-feira',
      title:
        goal === 'emagrecimento'
          ? 'Full Body Metabólico + Cardio Zona 2'
          : 'Full Body Complementar + Condicionamento',
      focus: `Força Global + Z2 (${z2.minBpm}–${z2.maxBpm} bpm)`,
      intensity: 'moderada',
      durationMin: profile.sessionMinutes,
      warmup: ['5 min de aquecimento articular dinâmico + 20 polichinelos leves'],
      exercises: [
        {
          code: 'A1',
          block: 'principal',
          name: pickEquip(loc, 'Puxada Supinada ou Barra Fixa', 'Barra Fixa (ou Australiana)', 'Remada Invertida / Elástico'),
          sets: '3',
          reps: '8–12',
          rest: '75 s',
          tempo: '2-1-1-0',
          rpe,
          focusTag: 'Costas & Bíceps',
          cue: 'Peito aberto em toda a puxada, sem encolher os ombros.',
          substitute: 'Remada baixa na polia ou halteres.',
          progressionHint: 'Progredir +1 repetição por série antes de subir carga.',
        },
        {
          code: 'A2',
          block: 'principal',
          name: pickEquip(loc, 'Afundo com Halteres + Supino Inclinado', 'Agachamento + Flexão de Braço', 'Agachamento + Flexão + Elevação Lateral'),
          sets: '3',
          reps: '10–12',
          rest: '60 s',
          tempo: '2-0-1-0',
          rpe: 'RPE 7,5',
          focusTag: 'Composto Global',
          cue: 'Ritmo constante para manter alto gasto calórico sem perder qualidade técnica.',
          substitute: 'Leg press + supino máquina em alternância.',
          progressionHint: 'Mantenha pausas cronometradas de 60s.',
        },
        {
          code: 'C1',
          block: 'condicionamento',
          name: `Cardio Contínuo Z2 (${z2.minBpm}–${z2.maxBpm} bpm — esteira inclinada, bike ou corrida leve)`,
          sets: '1 bloco',
          reps: goal === 'emagrecimento' ? '25–30 min' : '20 min',
          rest: '—',
          tempo: 'Contínuo Z2',
          rpe: 'RPE 6',
          focusTag: 'Saúde Cardiovascular',
          cue: 'Eleva gasto calórico e saúde mitocondrial sem disparar fome compensatória.',
          substitute: 'Caminhada acelerada ao ar livre mantendo FC na Zona 2.',
          progressionHint: '+3 min por semana se recuperação e sono estiverem ótimos.',
        },
      ],
      cooldown: ['5 min desaceleração + alongamento global'],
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

  const weeklySchedule = buildWeeklySchedule(days);

  return {
    splitName,
    weeklySummary: `Rotina de ${count}x/semana (~${profile.sessionMinutes} min) calibrada para ${goal.replace('_', ' ')} em ambiente de ${loc}, com distribuição inteligente na semana.`,
    intensityGuardrail: parq
      ? 'ATENÇÃO PAR-Q: intensidade limitada a RPE ≤ 7 e sem picos máximos até avaliação médica.'
      : 'Mantenha 1–2 repetições na reserva nas primeiras 3 semanas e priorize sono (7–8h/noite).',
    weeklySchedule,
    capacityVolumes: computeCapacityVolumes(days),
    cooperPace: null,
    days,
    periodization: buildPeriodization(8, 'saude', parq),
    progressionRules: [
      'Progressão dupla: só aumente carga quando completar o topo da faixa de repetições com técnica limpa.',
      'Meta complementar de saúde: busque 7.500–9.000 passos diários nos dias de recuperação ativa.',
      'Reavalie peso, medidas e cargas a cada 4 semanas para calibrar o próximo ciclo.',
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
