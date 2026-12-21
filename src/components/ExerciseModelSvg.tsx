'use client';

export type ExerciseAnimKind =
  | 'pullup'
  | 'pullup_iso'
  | 'row'
  | 'pushup'
  | 'bench'
  | 'situp'
  | 'plank'
  | 'run'
  | 'sprint'
  | 'jump'
  | 'squat'
  | 'lunge'
  | 'rdl'
  | 'calf'
  | 'swim';

export interface ExerciseVisualGuide {
  label: string;
  muscle: string;
  accent: string;
  phaseBadge: string;
  setup: string;
  execution: string;
  avoid: string;
}

export function inferExerciseAnimation(name: string, focusTag = ''): ExerciseAnimKind {
  const text = `${name} ${focusTag}`.toLowerCase();
  if (text.includes('nata') || text.includes('crawl') || text.includes('aquátic')) return 'swim';
  if (text.includes('salto') || text.includes('impuls')) return 'jump';
  if (text.includes('tiros de 50m') || text.includes('shuttle') || text.includes('explosiv') || text.includes('velocidade')) {
    return 'sprint';
  }
  if (
    text.includes('corrida') ||
    text.includes('cooper') ||
    text.includes('trote') ||
    text.includes('rodagem') ||
    text.includes('norueguês') ||
    text.includes('cardio') ||
    text.includes('tiros')
  ) {
    return 'run';
  }
  if (text.includes('isometria na barra') || text.includes('barra iso')) return 'pullup_iso';
  if (text.includes('remada') || text.includes('puxada')) return 'row';
  if (text.includes('barra') || text.includes('negativas')) return 'pullup';
  if (text.includes('panturrilha') || text.includes('tibial') || text.includes('canelite')) return 'calf';
  if (text.includes('terra') || text.includes('rdl') || text.includes('stiff') || text.includes('posterior') || text.includes('ponte')) {
    return 'rdl';
  }
  if (text.includes('afundo') || text.includes('búlgaro') || text.includes('unilateral')) return 'lunge';
  if (text.includes('abdominal') || text.includes('remador')) return 'situp';
  if (text.includes('prancha') || text.includes('dead bug') || text.includes('estabilidade') || text.includes('core')) {
    return 'plank';
  }
  if (text.includes('supino') || text.includes('desenvolvimento') || text.includes('ombro')) return 'bench';
  if (text.includes('flexão') || text.includes('empurrar')) return 'pushup';
  return 'squat';
}

export const EXERCISE_GUIDES: Record<ExerciseAnimKind, ExerciseVisualGuide> = {
  pullup: {
    label: 'Barra Fixa Dinâmica',
    muscle: 'Dorsais · Bíceps · Pegada',
    accent: '#34d399',
    phaseBadge: 'QUEIXO ACIMA',
    setup: 'Pegada pronada na largura dos ombros, braços 100% estendidos e corpo imóvel.',
    execution: 'Puxe o peito em direção à barra até o queixo ultrapassar a linha superior; desça controlando até estender os cotovelos.',
    avoid: 'Evite balançar as pernas (kipping) ou deixar os cotovelos semi-flexionados embaixo (anula repetição no TAF).',
  },
  pullup_iso: {
    label: 'Barra Fixa Isometria',
    muscle: 'Dorsais · Flexores · Core',
    accent: '#fbbf24',
    phaseBadge: 'SUSTENTAÇÃO',
    setup: 'Pegada pronada firme com escápulas deprimidas e queixo claramente acima da barra.',
    execution: 'Mantenha o corpo estável, abdômen travado e respiração curta e ritmada durante todo o tempo-alvo.',
    avoid: 'Não apoie o queixo sobre a barra e não deixe os ombros subirem em direção às orelhas.',
  },
  row: {
    label: 'Remada / Puxada',
    muscle: 'Dorsais · Romboides · Posterior Ombro',
    accent: '#34d399',
    phaseBadge: 'RETRAÇÃO',
    setup: 'Coluna neutra, peito aberto e braços estendidos na frente do corpo.',
    execution: 'Puxe os cotovelos para trás fechando as escápulas e segure 1 segundo no pico da contração.',
    avoid: 'Evite dar tranco com a lombar ou encolher o trapézio superior.',
  },
  pushup: {
    label: 'Flexão de Braço Estrita',
    muscle: 'Peitoral · Tríceps · Core',
    accent: '#38bdf8',
    phaseBadge: 'PRANCHA RÍGIDA',
    setup: 'Mãos alinhadas sob os ombros, glúteos e abdômen contraídos formando uma linha reta dos pés à cabeça.',
    execution: 'Desça o peito até poucos centímetros do solo com cotovelos a ~45° do tronco e empurre estendendo totalmente.',
    avoid: 'Não deixe o quadril afundar nem abra os cotovelos a 90° (sobrecarrega ombros).',
  },
  bench: {
    label: 'Empurrar Vertical / Supino',
    muscle: 'Peitoral · Deltóides · Tríceps',
    accent: '#38bdf8',
    phaseBadge: 'TRAJETÓRIA LIMPA',
    setup: 'Pés firmes no chão, escápulas estabilizadas e punhos alinhados sobre os cotovelos.',
    execution: 'Desça a carga em 2–3 segundos controlados e empurre com potência sem perder a postura.',
    avoid: 'Não quique a barra no peito nem hiperestenda a lombar.',
  },
  situp: {
    label: 'Abdominal Remador (TAF)',
    muscle: 'Reto Abdominal · Flexores Quadril',
    accent: '#fbbf24',
    phaseBadge: 'COTOVELO > JOELHO',
    setup: 'Deitado em decúbito dorsal, pernas e braços totalmente estendidos (mãos tocando o solo atrás da cabeça).',
    execution: 'Flexione tronco e joelhos simultaneamente até os cotovelos ultrapassarem a linha dos joelhos e retorne estendendo tudo.',
    avoid: 'Não pare pela metade na volta — as escápulas e os braços precisam retornar à posição inicial de edital.',
  },
  plank: {
    label: 'Prancha / Estabilidade Core',
    muscle: 'Core Profundo · Transverso · Glúteos',
    accent: '#a78bfa',
    phaseBadge: 'COLUNA NEUTRA',
    setup: 'Antebraços alinhados sob os ombros e pelve em leve retroversão (encaixada).',
    execution: 'Mantenha tensão contínua no abdômen e glúteos respirando de forma controlada.',
    avoid: 'Não deixe a lombar ceder em arco nem levante demais o quadril.',
  },
  run: {
    label: 'Corrida Cooper / Base Z2',
    muscle: 'Sistema Cardiorrespiratório · Pernas',
    accent: '#38bdf8',
    phaseBadge: 'CADÊNCIA 175+',
    setup: 'Tronco levemente inclinado à frente a partir dos tornozelos, ombros relaxados e braços a ~90°.',
    execution: 'Passadas curtas e rápidas aterrissando sob o centro de massa, mantendo ritmo constante volta a volta.',
    avoid: 'Evite sair forte demais nos primeiros 2 minutos do Cooper e quebrar na segunda metade.',
  },
  sprint: {
    label: 'Tiro 50m / Aceleração',
    muscle: 'Potência · Posteriores · Glúteos',
    accent: '#fb7185',
    phaseBadge: 'EXPLOSÃO',
    setup: 'Largada em pé com pé dominante à frente, joelho semiflexionado e olhar 5 metros adiante.',
    execution: 'Empurre o solo para trás com força máxima nos primeiros 15m (fase de aceleração) antes de erguer o tronco.',
    avoid: 'Evite frear bruscamente antes da linha dos 50m — atravesse a linha em velocidade máxima.',
  },
  jump: {
    label: 'Impulsão Horizontal (TAF)',
    muscle: 'Potência Inferior · Glúteos · Core',
    accent: '#fbbf24',
    phaseBadge: 'ARCO 45°',
    setup: 'Pés paralelos atrás da linha de partida (sem pisar na faixa), braços projetados atrás no agachamento preparatório.',
    execution: 'Balance os braços vigorosamente à frente estendendo quadris, joelhos e tornozelos juntos; caia projetando o tronco à frente.',
    avoid: 'Nunca apoie as mãos atrás ao cair (a banca mede a marca mais próxima da linha de saída!).',
  },
  squat: {
    label: 'Agachamento / Força Pernas',
    muscle: 'Quadríceps · Glúteos · Core',
    accent: '#34d399',
    phaseBadge: 'PROFUNDIDADE',
    setup: 'Pés na largura dos ombros, pontas levemente abertas e abdômen pressurizado (bracing).',
    execution: 'Desça controlando em 3s até o quadril atingir a linha dos joelhos e suba empurrando o chão com o pé inteiro.',
    avoid: 'Não deixe os joelhos colapsarem para dentro (valgo) nem tire os calcanhares do solo.',
  },
  lunge: {
    label: 'Afundo / Búlgaro Unilateral',
    muscle: 'Glúteo · Quadríceps · Estabilidade',
    accent: '#34d399',
    phaseBadge: 'CONTROLE UNILATERAL',
    setup: 'Passada firme com tronco ligeiramente inclinado à frente e quadril nivelado.',
    execution: 'Desça o joelho de trás em direção ao chão de forma vertical e suba fazendo força na perna da frente.',
    avoid: 'Evite desequilibrar o joelho frontal para dentro ou encurtar demais a passada.',
  },
  rdl: {
    label: 'Terra Romeno / Posterior',
    muscle: 'Isquiotibiais · Glúteos · Lombar',
    accent: '#fbbf24',
    phaseBadge: 'DOBRADIÇA QUADRIL',
    setup: 'Joelhos destravados (~15°), ombros encaixados e carga rente às coxas.',
    execution: 'Empurre o quadril para trás mantendo a coluna reta até sentir alongamento firme nos posteriores e retorne contraindo glúteos.',
    avoid: 'Não arredonde a coluna lombar nem afaste o peso do corpo.',
  },
  calf: {
    label: 'Panturrilha & Anti-Canelite',
    muscle: 'Gastrocnêmio · Sóleo · Tibial Anterior',
    accent: '#38bdf8',
    phaseBadge: 'BLINDAGEM CORRIDA',
    setup: 'Apoio firme na borda do degrau (panturrilha) ou costas na parede (tibial anterior).',
    execution: 'Suba ao topo máximo com pausa de 1s e desça alongando completamente o tendão.',
    avoid: 'Evite fazer repetições curtas quicando sem controle — a amplitude total protege a canela.',
  },
  swim: {
    label: 'Natação 50m Crawl (PF)',
    muscle: 'Dorsais · Ombros · Fôlego',
    accent: '#38bdf8',
    phaseBadge: 'DESLIZE & VIRADA',
    setup: 'Corpo totalmente horizontal na superfície, olhar voltado para o fundo da piscina e pernada curta.',
    execution: 'Braçada longa entrando à frente do ombro, expiração contínua na água e giro lateral rápido apenas para inspirar.',
    avoid: 'Não levante a cabeça para frente (afunda o quadril e dobra o arrasto na água).',
  },
};

interface ExerciseModelSvgProps {
  kind: ExerciseAnimKind;
  width?: number;
  height?: number;
  showCaption?: boolean;
  size?: number;
}

/**
 * Modelo Biomecânico Explicativo Animado (15 movimentos específicos · viewBox 140x104).
 * Inclui linhas-guia de postura/edital, vetores de movimento e musculatura destacada em neon.
 */
export function ExerciseModelSvg({
  kind,
  width,
  height,
  size,
  showCaption = false,
}: ExerciseModelSvgProps) {
  const meta = EXERCISE_GUIDES[kind];
  const finalW = width ?? (size ? Math.round(size * 1.25) : 132);
  const finalH = height ?? (size ?? 98);

  return (
    <div className="inline-flex flex-col items-center">
      <div
        className="relative flex items-center justify-center overflow-hidden rounded-2xl border border-slate-700/80 bg-gradient-to-b from-slate-900/95 via-slate-950 to-[#050810] shadow-inner"
        style={{ width: finalW, height: finalH }}
        title={`${meta.label} — ${meta.muscle}`}
      >
        <svg viewBox="0 0 140 104" className="h-full w-full">
          <defs>
            <radialGradient id={`bio-glow-${kind}`} cx="50%" cy="52%" r="48%">
              <stop offset="0%" stopColor={meta.accent} stopOpacity="0.24" />
              <stop offset="100%" stopColor={meta.accent} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Fundo de laboratório biomecânico */}
          <circle cx="70" cy="54" r="46" fill={`url(#bio-glow-${kind})`} />
          <line x1="12" y1="90" x2="128" y2="90" stroke="rgba(148,163,184,0.22)" strokeWidth="1.4" strokeDasharray="3 3" />

          {/* Badge de fase no canto superior */}
          <rect x="6" y="5" width="64" height="12" rx="4" fill="rgba(15,23,42,0.85)" stroke="rgba(148,163,184,0.2)" strokeWidth="0.7" />
          <text x="38" y="13.2" textAnchor="middle" fill={meta.accent} fontSize="6.2" fontWeight="700" fontFamily="monospace">
            {meta.phaseBadge}
          </text>

          {/* 1. BARRA FIXA DINÂMICA */}
          {kind === 'pullup' ? (
            <g>
              <line x1="28" y1="22" x2="112" y2="22" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="28" y1="18" x2="112" y2="18" stroke={meta.accent} strokeWidth="0.9" strokeDasharray="3 2" opacity="0.65" />
              {/* Seta vertical */}
              <path d="M118 32 L118 58 M114 36 L118 31 L122 36 M114 54 L118 59 L122 54" fill="none" stroke={meta.accent} strokeWidth="1.4" strokeLinecap="round" />
              <g className="bio-pullup">
                <path d="M52 22 L57 38 L64 41" fill="none" stroke="#e2e8f0" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M88 22 L83 38 L76 41" fill="none" stroke="#e2e8f0" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="70" cy="30" r="6.5" fill="#f1f5f9" />
                <path d="M62 39 L78 39 L75 61 L65 61 Z" fill={meta.accent} />
                <line x1="66" y1="61" x2="65" y2="80" stroke="#94a3b8" strokeWidth="3.8" strokeLinecap="round" />
                <line x1="74" y1="61" x2="75" y2="80" stroke="#94a3b8" strokeWidth="3.8" strokeLinecap="round" />
              </g>
            </g>
          ) : null}

          {/* 2. BARRA ISOMETRIA */}
          {kind === 'pullup_iso' ? (
            <g>
              <line x1="28" y1="30" x2="112" y2="30" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" />
              <ellipse cx="70" cy="48" rx="18" ry="12" fill={meta.accent} opacity="0.22" className="bio-plank-pulse" />
              <path d="M52 30 L56 44 L63 40" fill="none" stroke="#e2e8f0" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M88 30 L84 44 L77 40" fill="none" stroke="#e2e8f0" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="70" cy="23" r="6.5" fill="#f1f5f9" />
              <path d="M62 36 L78 36 L75 58 L65 58 Z" fill={meta.accent} />
              <line x1="66" y1="58" x2="66" y2="79" stroke="#94a3b8" strokeWidth="3.8" strokeLinecap="round" />
              <line x1="74" y1="58" x2="74" y2="79" stroke="#94a3b8" strokeWidth="3.8" strokeLinecap="round" />
            </g>
          ) : null}

          {/* 3. REMADA / PUXADA */}
          {kind === 'row' ? (
            <g>
              <line x1="26" y1="38" x2="54" y2="38" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="96" cy="34" r="6.2" fill="#f1f5f9" />
              <line x1="92" y1="41" x2="74" y2="62" stroke={meta.accent} strokeWidth="6" strokeLinecap="round" />
              <path d="M74 62 L62 88 M74 62 L84 88" fill="none" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
              <g className="bio-row-pull">
                <line x1="88" y1="45" x2="54" y2="48" stroke="#e2e8f0" strokeWidth="3.6" strokeLinecap="round" />
                <circle cx="52" cy="48" r="4.5" fill="#fbbf24" />
              </g>
              <path d="M40 58 L62 58 M58 55 L63 58 L58 61" fill="none" stroke={meta.accent} strokeWidth="1.4" strokeLinecap="round" />
            </g>
          ) : null}

          {/* 4. FLEXÃO DE BRAÇO */}
          {kind === 'pushup' ? (
            <g>
              <g className="bio-pushup">
                <line x1="34" y1="46" x2="108" y2="74" stroke={meta.accent} strokeWidth="0.9" strokeDasharray="3 2" opacity="0.6" />
                <circle cx="34" cy="49" r="6" fill="#f1f5f9" />
                <line x1="41" y1="54" x2="72" y2="64" stroke={meta.accent} strokeWidth="6.2" strokeLinecap="round" />
                <line x1="72" y1="64" x2="108" y2="78" stroke="#94a3b8" strokeWidth="4.4" strokeLinecap="round" />
                <path d="M46 56 L42 74 L42 88" fill="none" stroke="#e2e8f0" strokeWidth="3.6" strokeLinecap="round" />
              </g>
              <path d="M22 52 L22 76 M19 56 L22 51 L25 56 M19 72 L22 77 L25 72" fill="none" stroke={meta.accent} strokeWidth="1.3" strokeLinecap="round" />
            </g>
          ) : null}

          {/* 5. SUPINO / EMPURRAR VERTICAL */}
          {kind === 'bench' ? (
            <g>
              <rect x="34" y="66" width="72" height="7" rx="3" fill="#334155" />
              <line x1="44" y1="73" x2="44" y2="88" stroke="#475569" strokeWidth="3" />
              <line x1="96" y1="73" x2="96" y2="88" stroke="#475569" strokeWidth="3" />
              <circle cx="44" cy="58" r="5.8" fill="#f1f5f9" />
              <line x1="51" y1="61" x2="88" y2="61" stroke={meta.accent} strokeWidth="6" strokeLinecap="round" />
              <g className="bio-bench-press">
                <line x1="62" y1="58" x2="62" y2="34" stroke="#e2e8f0" strokeWidth="3.4" strokeLinecap="round" />
                <line x1="46" y1="32" x2="78" y2="32" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
                <circle cx="46" cy="32" r="4.5" fill="#fbbf24" />
                <circle cx="78" cy="32" r="4.5" fill="#fbbf24" />
              </g>
            </g>
          ) : null}

          {/* 6. ABDOMINAL REMADOR */}
          {kind === 'situp' ? (
            <g>
              <path d="M64 74 L86 58 L104 84" fill="none" stroke="#94a3b8" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="86" y1="36" x2="86" y2="62" stroke={meta.accent} strokeWidth="1" strokeDasharray="3 2" opacity="0.65" />
              <g className="bio-situp-torso">
                <line x1="64" y1="72" x2="64" y2="44" stroke={meta.accent} strokeWidth="6.2" strokeLinecap="round" />
                <circle cx="64" cy="34" r="6.2" fill="#f1f5f9" />
                <line x1="64" y1="47" x2="84" y2="42" stroke="#e2e8f0" strokeWidth="3.2" strokeLinecap="round" />
              </g>
            </g>
          ) : null}

          {/* 7. PRANCHA / CORE */}
          {kind === 'plank' ? (
            <g>
              <line x1="30" y1="54" x2="114" y2="68" stroke={meta.accent} strokeWidth="1" strokeDasharray="3 2" opacity="0.6" />
              <ellipse cx="72" cy="63" rx="18" ry="9" fill={meta.accent} opacity="0.22" className="bio-plank-pulse" />
              <circle cx="34" cy="56" r="5.8" fill="#f1f5f9" />
              <line x1="41" y1="60" x2="106" y2="72" stroke={meta.accent} strokeWidth="5.8" strokeLinecap="round" />
              <path d="M44 62 L41 84 L52 84" fill="none" stroke="#e2e8f0" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="106" y1="72" x2="111" y2="86" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />
            </g>
          ) : null}

          {/* 8. CORRIDA COOPER */}
          {kind === 'run' ? (
            <g className="bio-run-bob">
              <line x1="16" y1="40" x2="36" y2="40" stroke={meta.accent} strokeWidth="1.6" opacity="0.7" strokeLinecap="round" />
              <line x1="22" y1="50" x2="40" y2="50" stroke={meta.accent} strokeWidth="1.4" opacity="0.45" strokeLinecap="round" />
              <circle cx="76" cy="24" r="6.4" fill="#f1f5f9" />
              <line x1="74" y1="31" x2="70" y2="54" stroke={meta.accent} strokeWidth="6" strokeLinecap="round" />
              <g className="bio-run-leg-a">
                <path d="M70 54 L83 68 L74 84" fill="none" stroke="#f1f5f9" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
              </g>
              <g className="bio-run-leg-b">
                <path d="M70 54 L58 68 L48 80" fill="none" stroke="#64748b" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
              </g>
              <path d="M73 39 L88 45" fill="none" stroke="#e2e8f0" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M73 39 L56 46" fill="none" stroke="#94a3b8" strokeWidth="3.2" strokeLinecap="round" />
            </g>
          ) : null}

          {/* 9. SPRINT 50M / ACELERAÇÃO */}
          {kind === 'sprint' ? (
            <g className="bio-sprint-lean">
              <line x1="12" y1="36" x2="42" y2="36" stroke={meta.accent} strokeWidth="2" opacity="0.8" strokeLinecap="round" />
              <line x1="18" y1="48" x2="44" y2="48" stroke="#fbbf24" strokeWidth="1.5" opacity="0.6" strokeLinecap="round" />
              <circle cx="84" cy="28" r="6.2" fill="#f1f5f9" />
              <line x1="80" y1="34" x2="66" y2="56" stroke={meta.accent} strokeWidth="6" strokeLinecap="round" />
              <path d="M66 56 L84 68 L78 86" fill="none" stroke="#f1f5f9" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M66 56 L48 70 L36 82" fill="none" stroke="#64748b" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="76" y1="40" x2="96" y2="44" stroke="#e2e8f0" strokeWidth="3.4" strokeLinecap="round" />
            </g>
          ) : null}

          {/* 10. IMPULSÃO HORIZONTAL */}
          {kind === 'jump' ? (
            <g>
              <line x1="34" y1="84" x2="34" y2="94" stroke="#fbbf24" strokeWidth="2.5" />
              <text x="34" y="99" textAnchor="middle" fill="#fbbf24" fontSize="6" fontFamily="monospace">0m</text>
              <path d="M36 86 Q70 30 106 86" fill="none" stroke={meta.accent} strokeWidth="1.6" strokeDasharray="4 3" opacity="0.7" />
              <g className="bio-jump-arc">
                <circle cx="72" cy="36" r="6" fill="#f1f5f9" />
                <line x1="70" y1="43" x2="66" y2="62" stroke={meta.accent} strokeWidth="5.8" strokeLinecap="round" />
                <path d="M66 62 L77 74 L68 85" fill="none" stroke="#e2e8f0" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
                <line x1="70" y1="48" x2="86" y2="39" stroke="#f1f5f9" strokeWidth="3.2" strokeLinecap="round" />
              </g>
            </g>
          ) : null}

          {/* 11. AGACHAMENTO */}
          {kind === 'squat' ? (
            <g>
              <line x1="36" y1="68" x2="104" y2="68" stroke={meta.accent} strokeWidth="0.9" strokeDasharray="3 2" opacity="0.55" />
              <g className="bio-squat">
                <circle cx="70" cy="24" r="6.4" fill="#f1f5f9" />
                <line x1="70" y1="31" x2="68" y2="56" stroke="#cbd5e1" strokeWidth="5.8" strokeLinecap="round" />
                <path d="M68 56 L84 69 L75 88" fill="none" stroke={meta.accent} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M68 56 L55 69 L63 88" fill="none" stroke={meta.accent} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
                <line x1="50" y1="37" x2="90" y2="37" stroke="#94a3b8" strokeWidth="3.2" strokeLinecap="round" />
              </g>
            </g>
          ) : null}

          {/* 12. AFUNDO / BÚLGARO */}
          {kind === 'lunge' ? (
            <g className="bio-lunge-drop">
              <circle cx="70" cy="24" r="6.2" fill="#f1f5f9" />
              <line x1="70" y1="31" x2="70" y2="54" stroke="#cbd5e1" strokeWidth="5.6" strokeLinecap="round" />
              <path d="M70 54 L90 66 L90 88" fill="none" stroke={meta.accent} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M70 54 L52 68 L40 68" fill="none" stroke="#94a3b8" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="26" y="68" width="20" height="6" rx="2" fill="#334155" />
            </g>
          ) : null}

          {/* 13. TERRA ROMENO / RDL */}
          {kind === 'rdl' ? (
            <g>
              <line x1="64" y1="56" x2="62" y2="88" stroke={meta.accent} strokeWidth="4.8" strokeLinecap="round" />
              <g className="bio-rdl-hinge">
                <line x1="64" y1="56" x2="64" y2="28" stroke="#cbd5e1" strokeWidth="5.8" strokeLinecap="round" />
                <circle cx="64" cy="20" r="6" fill="#f1f5f9" />
                <line x1="66" y1="34" x2="74" y2="58" stroke="#e2e8f0" strokeWidth="3.4" strokeLinecap="round" />
                <circle cx="75" cy="61" r="4.5" fill="#fbbf24" />
              </g>
              <path d="M46 56 L36 56 M40 53 L35 56 L40 59" fill="none" stroke={meta.accent} strokeWidth="1.4" strokeLinecap="round" />
            </g>
          ) : null}

          {/* 14. PANTURRILHA & ANTI-CANELITE */}
          {kind === 'calf' ? (
            <g>
              <rect x="46" y="82" width="48" height="8" rx="2" fill="#334155" />
              <g className="bio-calf-raise">
                <circle cx="70" cy="22" r="6" fill="#f1f5f9" />
                <line x1="70" y1="29" x2="70" y2="54" stroke="#cbd5e1" strokeWidth="5.5" strokeLinecap="round" />
                <line x1="66" y1="54" x2="66" y2="81" stroke={meta.accent} strokeWidth="4.6" strokeLinecap="round" />
                <line x1="74" y1="54" x2="74" y2="81" stroke={meta.accent} strokeWidth="4.6" strokeLinecap="round" />
              </g>
              <path d="M98 44 L98 70 M94 48 L98 43 L102 48" fill="none" stroke={meta.accent} strokeWidth="1.5" strokeLinecap="round" />
            </g>
          ) : null}

          {/* 15. NATAÇÃO CRAWL (PF) */}
          {kind === 'swim' ? (
            <g>
              <g className="bio-wave-slide">
                <path
                  d="M0 64 Q15 58 30 64 T60 64 T90 64 T120 64 T150 64 T180 64"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2.2"
                  opacity="0.72"
                />
              </g>
              <circle cx="96" cy="46" r="6" fill="#f1f5f9" />
              <line x1="46" y1="50" x2="88" y2="48" stroke={meta.accent} strokeWidth="5.8" strokeLinecap="round" />
              <line x1="24" y1="54" x2="46" y2="50" stroke="#94a3b8" strokeWidth="3.6" strokeLinecap="round" />
              <g className="bio-swim-arm">
                <line x1="76" y1="46" x2="94" y2="28" stroke="#f1f5f9" strokeWidth="3.6" strokeLinecap="round" />
              </g>
            </g>
          ) : null}
        </svg>
      </div>
      {showCaption ? (
        <span className="mt-1 font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
          {meta.muscle}
        </span>
      ) : null}
    </div>
  );
}
