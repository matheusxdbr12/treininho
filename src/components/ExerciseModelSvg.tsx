'use client';

export type ExerciseAnimKind =
  | 'pullup'
  | 'pushup'
  | 'situp'
  | 'run'
  | 'jump'
  | 'squat'
  | 'swim'
  | 'plank';

export function inferExerciseAnimation(name: string, focusTag = ''): ExerciseAnimKind {
  const text = `${name} ${focusTag}`.toLowerCase();
  if (text.includes('nata') || text.includes('crawl') || text.includes('aquátic')) return 'swim';
  if (text.includes('salto') || text.includes('impuls')) return 'jump';
  if (
    text.includes('corrida') ||
    text.includes('cooper') ||
    text.includes('tiro') ||
    text.includes('trote') ||
    text.includes('rodagem') ||
    text.includes('norueguês') ||
    text.includes('cardio') ||
    text.includes('shuttle')
  ) {
    return 'run';
  }
  if (text.includes('barra') || text.includes('puxada') || text.includes('remada')) return 'pullup';
  if (text.includes('abdominal') || text.includes('remador')) return 'situp';
  if (text.includes('prancha') || text.includes('core') || text.includes('dead bug')) return 'plank';
  if (text.includes('flexão') || text.includes('supino') || text.includes('desenvolvimento') || text.includes('empurrar')) {
    return 'pushup';
  }
  return 'squat';
}

const ANIM_META: Record<ExerciseAnimKind, { label: string; muscle: string; accent: string }> = {
  pullup: { label: 'Puxada / Barra', muscle: 'Dorsais · Bíceps', accent: '#34d399' },
  pushup: { label: 'Empurrar / Tronco', muscle: 'Peitoral · Tríceps', accent: '#38bdf8' },
  situp: { label: 'Abdominal Remador', muscle: 'Reto Abdominal', accent: '#fbbf24' },
  run: { label: 'Corrida / VO2', muscle: 'Cardio · Pernas', accent: '#38bdf8' },
  jump: { label: 'Impulsão Horizontal', muscle: 'Potência · Glúteo', accent: '#fbbf24' },
  squat: { label: 'Força Inferior', muscle: 'Quadríceps · Posterior', accent: '#34d399' },
  swim: { label: 'Natação Crawl', muscle: 'Ombros · Cardio', accent: '#38bdf8' },
  plank: { label: 'Isometria & Core', muscle: 'Core Profundo', accent: '#a78bfa' },
};

interface ExerciseModelSvgProps {
  kind: ExerciseAnimKind;
  size?: number;
  showCaption?: boolean;
}

/**
 * Modelo Biomecânico Vetorial Animado em Loop Contínuo (GPU-only CSS keyframes).
 * Mostra cinemática limpa e zona muscular alvo iluminada em neon.
 */
export function ExerciseModelSvg({ kind, size = 78, showCaption = false }: ExerciseModelSvgProps) {
  const meta = ANIM_META[kind];

  return (
    <div className="inline-flex flex-col items-center">
      <div
        className="relative flex items-center justify-center overflow-hidden rounded-2xl border border-slate-700/70 bg-gradient-to-b from-slate-900/95 to-slate-950 shadow-inner"
        style={{ width: size, height: size }}
        title={`${meta.label} — ${meta.muscle}`}
      >
        {/* Grade de laboratório sutil */}
        <svg viewBox="0 0 100 100" className="h-full w-full">
          <defs>
            <radialGradient id={`glow-${kind}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={meta.accent} stopOpacity="0.28" />
              <stop offset="100%" stopColor={meta.accent} stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="52" r="36" fill={`url(#glow-${kind})`} />
          <line x1="12" y1="86" x2="88" y2="86" stroke="rgba(148,163,184,0.22)" strokeWidth="1.5" strokeDasharray="3 3" />

          {/* 1. BARRA FIXA */}
          {kind === 'pullup' ? (
            <g>
              <line x1="16" y1="16" x2="84" y2="16" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />
              <g className="bio-pullup">
                {/* Braços segurando na barra */}
                <path d="M36 16 L40 34 L45 36" fill="none" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M64 16 L60 34 L55 36" fill="none" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                {/* Cabeça */}
                <circle cx="50" cy="26" r="6.5" fill="#e2e8f0" />
                {/* Tronco + dorsais destacados */}
                <path d="M43 35 L57 35 L54 57 L46 57 Z" fill={meta.accent} />
                {/* Pernas */}
                <line x1="47" y1="57" x2="46" y2="75" stroke="#94a3b8" strokeWidth="3.8" strokeLinecap="round" />
                <line x1="53" y1="57" x2="54" y2="75" stroke="#94a3b8" strokeWidth="3.8" strokeLinecap="round" />
              </g>
            </g>
          ) : null}

          {/* 2. FLEXÃO / EMPURRAR */}
          {kind === 'pushup' ? (
            <g>
              <g className="bio-pushup">
                <circle cx="24" cy="48" r="6" fill="#e2e8f0" />
                <line x1="30" y1="52" x2="54" y2="60" stroke={meta.accent} strokeWidth="6" strokeLinecap="round" />
                <line x1="54" y1="60" x2="78" y2="72" stroke="#94a3b8" strokeWidth="4.2" strokeLinecap="round" />
                <path d="M34 54 L30 72 L30 84" fill="none" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" />
              </g>
              <circle cx="78" cy="83" r="2.2" fill="#64748b" />
            </g>
          ) : null}

          {/* 3. ABDOMINAL REMADOR */}
          {kind === 'situp' ? (
            <g>
              {/* Pernas dobradas */}
              <path d="M48 70 L66 56 L78 78" fill="none" stroke="#94a3b8" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
              {/* Tronco articulado */}
              <g className="bio-situp-torso">
                <line x1="48" y1="68" x2="48" y2="42" stroke={meta.accent} strokeWidth="6" strokeLinecap="round" />
                <circle cx="48" cy="33" r="6" fill="#e2e8f0" />
                <line x1="48" y1="45" x2="62" y2="38" stroke="#cbd5e1" strokeWidth="3.2" strokeLinecap="round" />
              </g>
            </g>
          ) : null}

          {/* 4. CORRIDA COOPER / VO2 */}
          {kind === 'run' ? (
            <g className="bio-run-bob">
              {/* Linhas de velocidade */}
              <line x1="12" y1="36" x2="26" y2="36" stroke={meta.accent} strokeWidth="1.5" opacity="0.6" strokeLinecap="round" />
              <line x1="16" y1="46" x2="28" y2="46" stroke={meta.accent} strokeWidth="1.5" opacity="0.4" strokeLinecap="round" />
              <circle cx="56" cy="24" r="6.2" fill="#e2e8f0" />
              <line x1="54" y1="31" x2="50" y2="54" stroke={meta.accent} strokeWidth="5.8" strokeLinecap="round" />
              <g className="bio-run-leg-a">
                <path d="M50 54 L61 68 L53 82" fill="none" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              </g>
              <g className="bio-run-leg-b">
                <path d="M50 54 L39 68 L30 78" fill="none" stroke="#64748b" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              </g>
              <path d="M53 38 L66 44" fill="none" stroke="#cbd5e1" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M53 38 L38 44" fill="none" stroke="#94a3b8" strokeWidth="3.2" strokeLinecap="round" />
            </g>
          ) : null}

          {/* 5. IMPULSÃO HORIZONTAL */}
          {kind === 'jump' ? (
            <g>
              <path d="M26 84 Q50 38 74 84" fill="none" stroke={meta.accent} strokeWidth="1.4" strokeDasharray="3 3" opacity="0.55" />
              <g className="bio-jump-arc">
                <circle cx="52" cy="34" r="6" fill="#e2e8f0" />
                <line x1="50" y1="41" x2="46" y2="60" stroke={meta.accent} strokeWidth="5.5" strokeLinecap="round" />
                <path d="M46 60 L56 72 L48 82" fill="none" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                <line x1="50" y1="46" x2="65" y2="38" stroke="#e2e8f0" strokeWidth="3.2" strokeLinecap="round" />
              </g>
            </g>
          ) : null}

          {/* 6. AGACHAMENTO / FORÇA INFERIOR */}
          {kind === 'squat' ? (
            <g className="bio-squat">
              <circle cx="50" cy="24" r="6.2" fill="#e2e8f0" />
              <line x1="50" y1="31" x2="48" y2="54" stroke="#cbd5e1" strokeWidth="5.5" strokeLinecap="round" />
              <path d="M48 54 L62 66 L54 84" fill="none" stroke={meta.accent} strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M48 54 L38 66 L44 84" fill="none" stroke={meta.accent} strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="34" y1="36" x2="66" y2="36" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
            </g>
          ) : null}

          {/* 7. NATAÇÃO CRAWL */}
          {kind === 'swim' ? (
            <g>
              <path d="M12 62 Q28 56 44 62 T76 62 T92 62" fill="none" stroke="#38bdf8" strokeWidth="2.2" opacity="0.7" />
              <circle cx="72" cy="46" r="5.8" fill="#e2e8f0" />
              <line x1="32" y1="50" x2="64" y2="48" stroke={meta.accent} strokeWidth="5.5" strokeLinecap="round" />
              <line x1="16" y1="53" x2="32" y2="50" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />
              <g className="bio-swim-arm">
                <line x1="56" y1="46" x2="72" y2="30" stroke="#e2e8f0" strokeWidth="3.4" strokeLinecap="round" />
              </g>
            </g>
          ) : null}

          {/* 8. PRANCHA / CORE */}
          {kind === 'plank' ? (
            <g>
              <ellipse cx="50" cy="58" rx="14" ry="8" fill={meta.accent} opacity="0.22" className="bio-plank-pulse" />
              <circle cx="24" cy="54" r="5.5" fill="#e2e8f0" />
              <line x1="30" y1="58" x2="76" y2="66" stroke={meta.accent} strokeWidth="5.5" strokeLinecap="round" />
              <path d="M32 60 L30 78 L38 78" fill="none" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="76" y1="66" x2="80" y2="78" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />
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
