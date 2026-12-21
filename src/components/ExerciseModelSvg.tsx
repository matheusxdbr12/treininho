'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Gauge, Pause, Play } from 'lucide-react';
import {
  EXERCISE_CYCLE_MS,
  solveExerciseFrame,
  type ExerciseAnimKind,
  type MuscleGroup,
  type Vec2,
} from './biomechanics-rig';

export type { ExerciseAnimKind };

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
    label: 'Estabilidade de Core (Prancha)',
    muscle: 'Transverso · Oblíquos · Lombar',
    accent: '#fbbf24',
    phaseBadge: 'ALINHAMENTO 180°',
    setup: 'Antebraços paralelos no chão, cotovelos sob os ombros e pontas dos pés firmes.',
    execution: 'Contraia glúteos e abdômen como se puxasse o umbigo para dentro; mantenha respiração nasal constante.',
    avoid: 'Não eleve demais o quadril nem deixe a lombar ceder em arco.',
  },
  run: {
    label: 'Corrida Ritmada / Cooper 12 min',
    muscle: 'Cardiorrespiratório · Pernas · Core',
    accent: '#38bdf8',
    phaseBadge: 'CADÊNCIA 170–180',
    setup: 'Tronco levemente inclinado à frente a partir dos tornozelos, ombros relaxados e olhar no horizonte.',
    execution: 'Passadas curtas e econômicas aterrissando sob o centro de massa com braços balançando em 90°.',
    avoid: 'Evite sair no primeiro minuto rápido demais (erro clássico que quebra o ritmo no minuto 7 do Cooper).',
  },
  sprint: {
    label: 'Sprint 50m / Shuttle Run',
    muscle: 'Potência · Glúteos · Isquiotibiais',
    accent: '#fbbf24',
    phaseBadge: 'EXPLOSÃO MÁXIMA',
    setup: 'Base baixa inclinada, peso sobre o antepé e braços prontos para impulsionar.',
    execution: 'Empurre o chão para trás com vigor elevando os joelhos e coordenando braçada explosiva.',
    avoid: 'Não corra ereto nos primeiros 15 metros — mantenha a fase de aceleração progressiva.',
  },
  jump: {
    label: 'Impulsão Horizontal (Salto TAF)',
    muscle: 'Quadríceps · Glúteos · Panturrilha',
    accent: '#34d399',
    phaseBadge: 'BALANÇO + VOO',
    setup: 'Pés paralelos atrás da linha de partida sem pisá-la, joelhos semiflexionados.',
    execution: 'Balance os braços para trás ao agachar e lance-os vigorosamente à frente/alto saltando com os dois pés simultâneos; aterrisse projetando o tronco à frente.',
    avoid: 'Não caia para trás apoiando as mãos (a banca mede a marca mais próxima da linha de saída!).',
  },
  squat: {
    label: 'Agachamento Profundo',
    muscle: 'Quadríceps · Glúteos · Core',
    accent: '#34d399',
    phaseBadge: 'PARALELO 90°',
    setup: 'Pés na largura dos ombros com pontas levemente abertas (~15°), peito alto e core firme.',
    execution: 'Desça levando o quadril para trás e joelhos alinhados aos pés até a coxa atingir o paralelo; suba empurrando o chão.',
    avoid: 'Não deixe os joelhos fecharem para dentro (valgo) nem tire o calcanhar do solo.',
  },
  lunge: {
    label: 'Afundo / Búlgaro Unilateral',
    muscle: 'Glúteo Médio · Quadríceps · Estabilidade',
    accent: '#34d399',
    phaseBadge: '90° / 90°',
    setup: 'Passo amplo com tronco ereto, quadril alinhado e peso concentrado no pé dianteiro.',
    execution: 'Desça verticalmente até o joelho traseiro quase tocar o solo e empurre o chão com a perna da frente.',
    avoid: 'Não dê passo curto demais (sobrecarrega o joelho) nem deixe o tronco tombar para o lado.',
  },
  rdl: {
    label: 'Terra Romeno / Posterior',
    muscle: 'Isquiotibiais · Glúteos · Eretores',
    accent: '#34d399',
    phaseBadge: 'DOBRADIÇA QUADRIL',
    setup: 'Pés na largura do quadril, joelhos destravados (~15°) e coluna totalmente neutra.',
    execution: 'Empurre o quadril para trás deslizando a carga rente às coxas até sentir alongamento posterior; volte contraindo glúteos.',
    avoid: 'Não arredonde a lombar para tentar descer mais — a amplitude termina quando o quadril para de recuar.',
  },
  calf: {
    label: 'Panturrilha & Anti-Canelite',
    muscle: 'Gastrocnêmio · Sóleo · Tibial',
    accent: '#34d399',
    phaseBadge: 'AMPLITUDE TOTAL',
    setup: 'Antepés apoiados em degrau ou chão firme, joelhos alinhados e abdômen estável.',
    execution: 'Suba até o pico máximo na ponta dos pés, segure 1 segundo e desça lentamente em 3 segundos.',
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

/**
 * Gera um polígono anatômico afilado (capsule tapered limb) entre dois pontos A e B,
 * dando volume real a coxas, panturrilhas, braços e tronco em vez de linhas "palito".
 */
function buildTaperedLimbPath(a: Vec2, b: Vec2, rStart: number, rEnd: number): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const p1x = a.x + nx * rStart;
  const p1y = a.y + ny * rStart;
  const p2x = b.x + nx * rEnd;
  const p2y = b.y + ny * rEnd;
  const p3x = b.x - nx * rEnd;
  const p3y = b.y - ny * rEnd;
  const p4x = a.x - nx * rStart;
  const p4y = a.y - ny * rStart;

  return `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} L ${p2x.toFixed(1)} ${p2y.toFixed(1)} A ${rEnd} ${rEnd} 0 0 1 ${p3x.toFixed(1)} ${p3y.toFixed(1)} L ${p4x.toFixed(1)} ${p4y.toFixed(1)} A ${rStart} ${rStart} 0 0 1 ${p1x.toFixed(1)} ${p1y.toFixed(1)} Z`;
}

function midPoint(a: Vec2, b: Vec2, t = 0.5): Vec2 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function hasMuscle(list: MuscleGroup[], m: MuscleGroup): boolean {
  return list.includes(m);
}

interface ExerciseModelSvgProps {
  kind: ExerciseAnimKind;
  width?: number;
  height?: number;
  size?: number;
  showCaption?: boolean;
  /** Ativa barra interativa (Play/Pause, Velocidade 0.5x/1x/1.5x e Scrubber manual) no Modal Guia */
  interactive?: boolean;
}

/**
 * Motor Biomecânico SVG Articulado (2-Bone IK · 60 FPS · 15 movimentos específicos).
 * Pausa automaticamente fora da tela via IntersectionObserver e respeita prefers-reduced-motion.
 */
export function ExerciseModelSvg({
  kind,
  width,
  height,
  size,
  showCaption = false,
  interactive = false,
}: ExerciseModelSvgProps) {
  const uid = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState(0.5);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<0.5 | 1 | 1.5>(1);
  const [inView, setInView] = useState(true);

  const meta = EXERCISE_GUIDES[kind];
  const finalW = width ?? (size ? Math.round(size * 1.48) : 156);
  const finalH = height ?? (size ? Math.round(size * 1.02) : 106);

  // Pausa automaticamente quando o card sai do viewport (0% CPU desperdiçada)
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        setInView(entries[0]?.isIntersecting ?? true);
      },
      { rootMargin: '60px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Loop suave requestAnimationFrame respeitando prefers-reduced-motion
  useEffect(() => {
    if (!playing || !inView) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();
    const cycleMs = EXERCISE_CYCLE_MS[kind];

    const tick = (now: number) => {
      const dt = Math.min(50, now - lastTs);
      lastTs = now;
      setPhase((prev) => (prev + (dt * speed) / cycleMs) % 1);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [kind, playing, speed, inView]);

  const frame = solveExerciseFrame(kind, phase);
  const { rig, accent, muscles, effort } = frame;

  const torsoMid = midPoint(rig.hip, rig.shoulderNear, 0.52);
  const glowOpacity = Number((0.28 + effort * 0.68).toFixed(2));
  const farTone = '#475569';
  const nearTone = '#e2e8f0';
  const jointColor = '#0f172a';

  const arrowHead = frame.arrow
    ? (() => {
        const { x1, y1, x2, y2 } = frame.arrow;
        const ang = Math.atan2(y2 - y1, x2 - x1);
        const h = 5.5;
        const lx = x2 - h * Math.cos(ang - 0.55);
        const ly = y2 - h * Math.sin(ang - 0.55);
        const rx = x2 - h * Math.cos(ang + 0.55);
        const ry = y2 - h * Math.sin(ang + 0.55);
        return `M ${lx.toFixed(1)} ${ly.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} L ${rx.toFixed(1)} ${ry.toFixed(1)}`;
      })()
    : null;

  return (
    <div ref={containerRef} className="inline-flex flex-col items-center">
      <div
        className="relative overflow-hidden rounded-2xl border border-slate-700/80 bg-gradient-to-b from-[#0b1322] via-[#070d18] to-[#04070e] shadow-inner"
        style={{ width: finalW, height: finalH }}
        title={`${meta.label} — ${meta.muscle}`}
      >
        <svg viewBox="0 0 200 132" className="h-full w-full select-none" aria-label={`Demonstração animada: ${meta.label}`}>
          <defs>
            <radialGradient id={`bg-${uid}`} cx="50%" cy="54%" r="52%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.22" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`torso-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>
            <filter id={`glow-${uid}`} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="2.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Grade de laboratório biomecânico sutil */}
          <rect width="200" height="132" fill={`url(#bg-${uid})`} />
          <g stroke="rgba(148,163,184,0.06)" strokeWidth="0.7">
            <line x1="0" y1="36" x2="200" y2="36" />
            <line x1="0" y1="68" x2="200" y2="68" />
            <line x1="0" y1="100" x2="200" y2="100" />
            <line x1="50" y1="18" x2="50" y2="118" />
            <line x1="100" y1="18" x2="100" y2="118" />
            <line x1="150" y1="18" x2="150" y2="118" />
          </g>

          {/* Piso ou Água */}
          {frame.waterY ? (
            <g>
              <rect x="0" y={frame.waterY} width="200" height={132 - frame.waterY} fill="rgba(14,165,233,0.12)" />
              <path
                d={`M ${-(frame.trackOffset ?? 0)} ${frame.waterY} Q ${15 - (frame.trackOffset ?? 0)} ${frame.waterY - 4} ${30 - (frame.trackOffset ?? 0)} ${frame.waterY} T ${90 - (frame.trackOffset ?? 0)} ${frame.waterY} T ${150 - (frame.trackOffset ?? 0)} ${frame.waterY} T ${210 - (frame.trackOffset ?? 0)} ${frame.waterY} T ${270 - (frame.trackOffset ?? 0)} ${frame.waterY}`}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.8"
                opacity="0.75"
              />
              {/* Bolhas na pernada */}
              <circle cx={rig.ankleNear.x - 4} cy={rig.ankleNear.y} r="2.2" fill="#7dd3fc" opacity="0.55" />
              <circle cx={rig.ankleFar.x - 8} cy={rig.ankleFar.y - 3} r="1.5" fill="#bae6fd" opacity="0.45" />
            </g>
          ) : (
            <g>
              <line x1="10" y1={frame.groundY} x2="190" y2={frame.groundY} stroke="rgba(148,163,184,0.32)" strokeWidth="1.4" />
              {/* Marcas deslizantes de pista para corrida/sprint */}
              {typeof frame.trackOffset === 'number' ? (
                <g stroke="rgba(56,189,248,0.45)" strokeWidth="1.5" strokeLinecap="round">
                  {[0, 24, 48, 72, 96, 120, 144, 168, 192].map((x) => {
                    const mx = x - frame.trackOffset!;
                    return <line key={x} x1={mx} y1={frame.groundY + 3} x2={mx + 10} y2={frame.groundY + 3} />;
                  })}
                </g>
              ) : null}
            </g>
          )}

          {/* Sombra dinâmica no solo */}
          {frame.shadow ? (
            <ellipse
              cx={frame.shadow.cx}
              cy={frame.groundY + 1}
              rx={frame.shadow.rx}
              ry="3"
              fill="#000000"
              opacity={frame.shadow.opacity}
            />
          ) : null}

          {/* Equipamentos de fundo */}
          {frame.pullupBarY ? (
            <g>
              <line x1="52" y1={frame.pullupBarY} x2="52" y2={frame.groundY} stroke="#334155" strokeWidth="3.2" strokeLinecap="round" />
              <line x1="148" y1={frame.pullupBarY} x2="148" y2={frame.groundY} stroke="#334155" strokeWidth="3.2" strokeLinecap="round" />
              <line x1="46" y1={frame.pullupBarY} x2="154" y2={frame.pullupBarY} stroke="#cbd5e1" strokeWidth="4.2" strokeLinecap="round" />
            </g>
          ) : null}

          {frame.benchBox ? (
            <g>
              <rect
                x={frame.benchBox.x}
                y={frame.benchBox.y}
                width={frame.benchBox.w}
                height={frame.benchBox.h}
                rx="3"
                fill="#1e293b"
                stroke="#475569"
                strokeWidth="1"
              />
              <line x1={frame.benchBox.x + 12} y1={frame.benchBox.y + 7} x2={frame.benchBox.x + 12} y2={frame.groundY} stroke="#334155" strokeWidth="4" />
              <line x1={frame.benchBox.x + frame.benchBox.w - 14} y1={frame.benchBox.y + 7} x2={frame.benchBox.x + frame.benchBox.w - 14} y2={frame.groundY} stroke="#334155" strokeWidth="4" />
            </g>
          ) : null}

          {frame.stepBox ? (
            <rect
              x={frame.stepBox.x}
              y={frame.stepBox.y}
              width={frame.stepBox.w}
              height={frame.stepBox.h}
              rx="2.5"
              fill="#1e293b"
              stroke="#475569"
              strokeWidth="1.2"
            />
          ) : null}

          {frame.jumpRuler ? (
            <g>
              <line x1={frame.jumpRuler.startX} y1={frame.jumpRuler.y - 4} x2={frame.jumpRuler.startX} y2={frame.jumpRuler.y + 5} stroke="#f43f5e" strokeWidth="2.2" />
              <line x1={frame.jumpRuler.startX} y1={frame.jumpRuler.y + 4} x2={frame.jumpRuler.endX} y2={frame.jumpRuler.y + 4} stroke="#34d399" strokeWidth="1.4" strokeDasharray="3 3" />
              <line x1={frame.jumpRuler.endX} y1={frame.jumpRuler.y - 3} x2={frame.jumpRuler.endX} y2={frame.jumpRuler.y + 5} stroke="#34d399" strokeWidth="2" />
              <text x={(frame.jumpRuler.startX + frame.jumpRuler.endX) / 2} y={frame.jumpRuler.y + 11} textAnchor="middle" fill="#34d399" fontSize="6.5" fontFamily="monospace" fontWeight="700">
                META EDITAL (2,00m+)
              </text>
            </g>
          ) : null}

          {/* Linhas-guia técnicas (ex.: linha do queixo, paralelo 90°, coluna neutra) */}
          {frame.guides?.map((g, idx) => (
            <g key={idx}>
              <line
                x1={g.x1}
                y1={g.y1}
                x2={g.x2}
                y2={g.y2}
                stroke={g.active ? '#34d399' : 'rgba(148,163,184,0.45)'}
                strokeWidth={g.active ? '1.4' : '1'}
                strokeDasharray="3.5 3"
              />
            </g>
          ))}

          {/* Vetor direcional de movimento */}
          {frame.arrow && arrowHead ? (
            <g stroke={accent} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.8">
              <line x1={frame.arrow.x1} y1={frame.arrow.y1} x2={frame.arrow.x2} y2={frame.arrow.y2} />
              <path d={arrowHead} fill="none" />
            </g>
          ) : null}

          {/* ===================== ESQUELETO ARTICULADO 2.5D ===================== */}
          {/* 1. LADO DISTANTE (FAR SIDE — profundidade escurecida) */}
          <g opacity="0.72">
            {/* Perna Far */}
            <path d={buildTaperedLimbPath(rig.hip, rig.kneeFar, 4.4, 3.2)} fill={farTone} />
            <path d={buildTaperedLimbPath(rig.kneeFar, rig.ankleFar, 3.1, 2.2)} fill={farTone} />
            <line x1={rig.ankleFar.x} y1={rig.ankleFar.y} x2={rig.toeFar.x} y2={rig.toeFar.y} stroke={farTone} strokeWidth="3.6" strokeLinecap="round" />
            {/* Braço Far */}
            <path d={buildTaperedLimbPath(rig.shoulderFar, rig.elbowFar, 3.2, 2.5)} fill={farTone} />
            <path d={buildTaperedLimbPath(rig.elbowFar, rig.handFar, 2.4, 1.9)} fill={farTone} />
          </g>

          {/* 2. TRONCO ESCULPIDO + CABEÇA */}
          <g>
            {/* Tronco principal */}
            <path d={buildTaperedLimbPath(rig.hip, rig.shoulderNear, 5.2, 6.4)} fill={`url(#torso-${uid})`} />

            {/* Destaque muscular no tronco (Peitoral / Dorsais / Core) */}
            {hasMuscle(muscles, 'core') ? (
              <path
                d={buildTaperedLimbPath(rig.hip, torsoMid, 4.2, 4.6)}
                fill={accent}
                opacity={glowOpacity}
                filter={`url(#glow-${uid})`}
              />
            ) : null}
            {hasMuscle(muscles, 'back') || hasMuscle(muscles, 'chest') ? (
              <path
                d={buildTaperedLimbPath(torsoMid, rig.shoulderNear, 4.8, 5.8)}
                fill={accent}
                opacity={glowOpacity}
                filter={`url(#glow-${uid})`}
              />
            ) : null}

            {/* Pescoço + Cabeça com orientação atlética */}
            <line x1={rig.shoulderNear.x} y1={rig.shoulderNear.y} x2={rig.neck.x} y2={rig.neck.y} stroke="#cbd5e1" strokeWidth="4.2" strokeLinecap="round" />
            <circle cx={rig.head.x} cy={rig.head.y} r="6.8" fill="#f8fafc" stroke="#1e293b" strokeWidth="1.2" />
            <circle cx={rig.head.x + rig.facing * 2.6} cy={rig.head.y - 0.8} r="1.4" fill={accent} />
          </g>

          {/* 3. LADO PRÓXIMO (NEAR SIDE — iluminação principal + brilho muscular ativo) */}
          <g>
            {/* Coxa Near */}
            <path
              d={buildTaperedLimbPath(rig.hip, rig.kneeNear, 4.8, 3.5)}
              fill={hasMuscle(muscles, 'quads') || hasMuscle(muscles, 'hamstrings') ? accent : nearTone}
              opacity={hasMuscle(muscles, 'quads') || hasMuscle(muscles, 'hamstrings') ? glowOpacity : 1}
              filter={hasMuscle(muscles, 'quads') || hasMuscle(muscles, 'hamstrings') ? `url(#glow-${uid})` : undefined}
            />
            {hasMuscle(muscles, 'quads') || hasMuscle(muscles, 'hamstrings') ? (
              <path d={buildTaperedLimbPath(rig.hip, rig.kneeNear, 4.4, 3.2)} fill={nearTone} opacity="0.32" />
            ) : null}

            {/* Panturrilha Near */}
            <path
              d={buildTaperedLimbPath(rig.kneeNear, rig.ankleNear, 3.4, 2.3)}
              fill={hasMuscle(muscles, 'calves') ? accent : nearTone}
              opacity={hasMuscle(muscles, 'calves') ? glowOpacity : 1}
              filter={hasMuscle(muscles, 'calves') ? `url(#glow-${uid})` : undefined}
            />
            {/* Tênis Near */}
            <line x1={rig.ankleNear.x} y1={rig.ankleNear.y} x2={rig.toeNear.x} y2={rig.toeNear.y} stroke="#f8fafc" strokeWidth="4.2" strokeLinecap="round" />
            <line x1={rig.ankleNear.x} y1={rig.ankleNear.y + 1.4} x2={rig.toeNear.x} y2={rig.toeNear.y + 1.4} stroke={accent} strokeWidth="1.4" strokeLinecap="round" />

            {/* Braço Superior Near */}
            <path
              d={buildTaperedLimbPath(rig.shoulderNear, rig.elbowNear, 3.5, 2.7)}
              fill={hasMuscle(muscles, 'arms') || hasMuscle(muscles, 'shoulders') ? accent : nearTone}
              opacity={hasMuscle(muscles, 'arms') || hasMuscle(muscles, 'shoulders') ? glowOpacity : 1}
              filter={hasMuscle(muscles, 'arms') || hasMuscle(muscles, 'shoulders') ? `url(#glow-${uid})` : undefined}
            />
            {/* Antebraço Near */}
            <path d={buildTaperedLimbPath(rig.elbowNear, rig.handNear, 2.6, 2.0)} fill={nearTone} />

            {/* Pivôs articulares biomecânicos */}
            {[rig.shoulderNear, rig.elbowNear, rig.hip, rig.kneeNear].map((pt, i) => (
              <circle key={i} cx={pt.x} cy={pt.y} r="1.9" fill={jointColor} stroke={accent} strokeWidth="0.9" />
            ))}
            <circle cx={rig.handNear.x} cy={rig.handNear.y} r="2.2" fill="#f8fafc" />
          </g>

          {/* Carga / Barra com Anilha em primeiro plano (Remada, Supino, Terra Romeno) */}
          {frame.barbell ? (
            <g>
              <circle
                cx={frame.barbell.x}
                cy={frame.barbell.y}
                r={frame.barbell.plateRadius ?? 8.5}
                fill="#0f172a"
                stroke="#fbbf24"
                strokeWidth="2.4"
              />
              <circle cx={frame.barbell.x} cy={frame.barbell.y} r="2.5" fill="#e2e8f0" />
            </g>
          ) : null}

          {/* Anel de sustentação isométrica (Prancha / Barra Isometria) */}
          {typeof frame.isoPulse === 'number' ? (
            <g transform="translate(174, 34)">
              <circle cx="0" cy="0" r="11" fill="rgba(15,23,42,0.85)" stroke="#334155" strokeWidth="2.2" />
              <circle
                cx="0"
                cy="0"
                r="11"
                fill="none"
                stroke={accent}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray="69.1"
                strokeDashoffset={69.1 * (1 - frame.isoPulse / 100)}
                transform="rotate(-90)"
              />
              <text x="0" y="2.5" textAnchor="middle" fill="#f8fafc" fontSize="6.5" fontFamily="monospace" fontWeight="800">
                ISO
              </text>
            </g>
          ) : null}

          {/* HUD SUPERIOR: Fase Biomecânica ao Vivo */}
          <rect
            x="6"
            y="5"
            width={Math.min(188, Math.max(82, frame.phaseLabel.length * 4.9 + 14))}
            height="13"
            rx="4"
            fill={frame.criterionMet ? 'rgba(16,185,129,0.2)' : 'rgba(15,23,42,0.84)'}
            stroke={frame.criterionMet ? 'rgba(52,211,153,0.75)' : 'rgba(148,163,184,0.28)'}
            strokeWidth="0.8"
          />
          <text
            x="12"
            y="13.8"
            fill={frame.criterionMet ? '#6ee7b7' : '#cbd5e1'}
            fontSize="6.6"
            fontFamily="monospace"
            fontWeight="700"
          >
            {frame.phaseLabel}
          </text>

          {/* Barra de progresso do ciclo na base */}
          <rect x="6" y="126.5" width="188" height="2.4" rx="1.2" fill="rgba(51,65,85,0.65)" />
          <rect x="6" y="126.5" width={188 * phase} height="2.4" rx="1.2" fill={accent} />
        </svg>
      </div>

      {/* CONTROLES DE CÂMERA LENTA & SCRUBBER (no Modal Ampliado) */}
      {interactive ? (
        <div className="mt-2.5 flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-[11px]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-400 px-2.5 py-1 font-bold text-slate-950 transition hover:bg-emerald-300"
            >
              {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {playing ? 'Pausar' : 'Reproduzir'}
            </button>
            <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5 font-mono text-[10px]">
              <Gauge className="mx-1 h-3 w-3 text-slate-500" />
              {([0.5, 1, 1.5] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`rounded px-1.5 py-0.5 font-bold transition ${
                    speed === s ? 'bg-sky-400 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>

          <label className="flex flex-1 items-center gap-2 font-mono text-[10px] text-slate-400">
            <span>Ciclo</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(phase * 100)}
              onChange={(e) => {
                setPlaying(false);
                setPhase(Number(e.target.value) / 100);
              }}
              aria-label="Controlar fase da repetição manualmente"
              className="flex-1"
            />
            <span className="min-w-[30px] text-right font-bold tabular-nums text-emerald-300">
              {Math.round(phase * 100)}%
            </span>
          </label>
        </div>
      ) : null}

      {showCaption ? (
        <span className="mt-1 font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
          {meta.muscle}
        </span>
      ) : null}
    </div>
  );
}
