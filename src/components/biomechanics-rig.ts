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

export type MuscleGroup =
  | 'back'
  | 'chest'
  | 'core'
  | 'quads'
  | 'hamstrings'
  | 'arms'
  | 'calves'
  | 'shoulders';

export interface Vec2 {
  x: number;
  y: number;
}

export interface AthleteRig {
  head: Vec2;
  neck: Vec2;
  hip: Vec2;
  shoulderNear: Vec2;
  shoulderFar: Vec2;
  elbowNear: Vec2;
  elbowFar: Vec2;
  handNear: Vec2;
  handFar: Vec2;
  kneeNear: Vec2;
  kneeFar: Vec2;
  ankleNear: Vec2;
  ankleFar: Vec2;
  toeNear: Vec2;
  toeFar: Vec2;
  facing: 1 | -1;
}

export interface GuideLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label?: string;
  active?: boolean;
}

export interface MotionArrow {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface BarbellProp {
  x: number;
  y: number;
  plateRadius?: number;
  horizontalBar?: { x1: number; y1: number; x2: number; y2: number };
}

export interface KinematicFrame {
  rig: AthleteRig;
  accent: string;
  muscles: MuscleGroup[];
  effort: number; // 0..1 intensidade do brilho muscular
  phaseLabel: string;
  criterionMet: boolean;
  groundY: number;
  shadow?: { cx: number; rx: number; opacity: number };
  guides?: GuideLine[];
  arrow?: MotionArrow;
  barbell?: BarbellProp;
  pullupBarY?: number;
  benchBox?: { x: number; y: number; w: number; h: number };
  stepBox?: { x: number; y: number; w: number; h: number };
  waterY?: number;
  trackOffset?: number;
  jumpRuler?: { startX: number; endX: number; y: number };
  isoPulse?: number;
}

export const EXERCISE_CYCLE_MS: Record<ExerciseAnimKind, number> = {
  pullup: 2800,
  pullup_iso: 2400,
  row: 2400,
  pushup: 2500,
  bench: 2600,
  situp: 2600,
  plank: 3200,
  run: 980,
  sprint: 740,
  jump: 2800,
  squat: 2700,
  lunge: 2600,
  rdl: 2800,
  calf: 2200,
  swim: 1450,
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpVec(a: Vec2, b: Vec2, t: number): Vec2 {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

function easeInOut(t: number): number {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

/**
 * Onda cíclica 0 -> 1 -> 0 com pequena pausa fisiológica no pico e na base.
 * Ideal para movimentos de força (barra, flexão, agachamento, remador, supino).
 */
function repWave(phase: number, holdPeak = 0.14, holdBase = 0.1): number {
  const p = ((phase % 1) + 1) % 1;
  const upEnd = 0.5 - holdPeak / 2;
  const peakEnd = 0.5 + holdPeak / 2;
  const downEnd = 1 - holdBase;

  if (p < upEnd) return easeInOut(p / Math.max(0.01, upEnd));
  if (p < peakEnd) return 1;
  if (p < downEnd) return 1 - easeInOut((p - peakEnd) / Math.max(0.01, downEnd - peakEnd));
  return 0;
}

/**
 * Solver analítico de Cinemática Inversa (2-Bone IK — Lei dos Cossenos).
 * Calcula a articulação intermediária (cotovelo ou joelho) mantendo os comprimentos reais dos ossos.
 */
export function solveTwoBoneIK(
  root: Vec2,
  target: Vec2,
  len1: number,
  len2: number,
  bendSign: 1 | -1
): Vec2 {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy);
  const minDist = Math.abs(len1 - len2) + 0.5;
  const maxDist = len1 + len2 - 0.15;
  const dist = clamp(rawDist, minDist, maxDist);

  const baseAngle = Math.atan2(dy, dx);
  const cosAngle = clamp((len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist), -1, 1);
  const localAngle = Math.acos(cosAngle);
  const jointAngle = baseAngle + bendSign * localAngle;

  return {
    x: root.x + Math.cos(jointAngle) * len1,
    y: root.y + Math.sin(jointAngle) * len1,
  };
}

function fromAngle(origin: Vec2, deg: number, len: number): Vec2 {
  const rad = (deg * Math.PI) / 180;
  return { x: origin.x + Math.cos(rad) * len, y: origin.y + Math.sin(rad) * len };
}

function makeFoot(ankle: Vec2, facing: 1 | -1, liftY = 0): Vec2 {
  return { x: ankle.x + facing * 10, y: ankle.y + liftY };
}

/* ==========================================================================
 * 15 SOLVERS BIOMECÂNICOS DE ALTA PRECISÃO (VIEWBOX 200 x 132 · SOLO Y=114)
 * ========================================================================== */

function solvePullup(phase: number, isoOnly: boolean): KinematicFrame {
  const barY = 22;
  const w = isoOnly ? 0.96 + Math.sin(phase * Math.PI * 6) * 0.025 : repWave(phase, 0.18, 0.12);
  const shoulderY = lerp(60, 24, w);
  const hipY = shoulderY + 30;
  const legTuck = lerp(2, 5, w);

  const handNear: Vec2 = { x: 109, y: barY };
  const handFar: Vec2 = { x: 91, y: barY };
  const shoulderNear: Vec2 = { x: 106, y: shoulderY };
  const shoulderFar: Vec2 = { x: 94, y: shoulderY };

  // Cotovelos abrem anatomicamente para fora e descem durante a puxada
  const elbowNear = solveTwoBoneIK(shoulderNear, handNear, 19, 19, 1);
  const elbowFar = solveTwoBoneIK(shoulderFar, handFar, 19, 19, -1);

  const neck: Vec2 = { x: 100, y: shoulderY - 3 };
  const head: Vec2 = { x: 100, y: shoulderY - 11 };
  const hip: Vec2 = { x: 100, y: hipY };

  const kneeNear: Vec2 = { x: 105, y: hipY + 19 - legTuck * 0.3 };
  const kneeFar: Vec2 = { x: 95, y: hipY + 19 - legTuck * 0.3 };
  const ankleNear: Vec2 = { x: 104, y: hipY + 37 - legTuck };
  const ankleFar: Vec2 = { x: 96, y: hipY + 37 - legTuck };

  const chinAbove = head.y + 6 <= barY;
  const phaseLabel = isoOnly
    ? 'ISOMETRIA · QUEIXO ACIMA'
    : chinAbove
      ? '✓ QUEIXO ACIMA DA BARRA'
      : phase < 0.5
        ? 'PUXADA CONCÊNTRICA'
        : 'DESCIDA CONTROLADA';

  return {
    rig: {
      head,
      neck,
      hip,
      shoulderNear,
      shoulderFar,
      elbowNear,
      elbowFar,
      handNear,
      handFar,
      kneeNear,
      kneeFar,
      ankleNear,
      ankleFar,
      toeNear: { x: ankleNear.x + 6, y: ankleNear.y + 2 },
      toeFar: { x: ankleFar.x - 6, y: ankleFar.y + 2 },
      facing: 1,
    },
    accent: isoOnly ? '#fbbf24' : '#34d399',
    muscles: ['back', 'arms'],
    effort: isoOnly ? 0.72 + Math.sin(phase * Math.PI * 4) * 0.25 : 0.25 + w * 0.75,
    phaseLabel,
    criterionMet: chinAbove,
    groundY: 118,
    pullupBarY: barY,
    isoPulse: isoOnly ? (phase * 100) % 100 : undefined,
    shadow: { cx: 100, rx: lerp(18, 12, w), opacity: lerp(0.32, 0.16, w) },
    guides: [{ x1: 60, y1: barY, x2: 140, y2: barY, label: 'LINHA DO QUEIXO', active: chinAbove }],
    arrow: isoOnly
      ? undefined
      : {
          x1: 144,
          y1: phase < 0.5 ? 64 : 34,
          x2: 144,
          y2: phase < 0.5 ? 32 : 64,
        },
  };
}

function solvePushup(phase: number): KinematicFrame {
  const groundY = 108;
  const w = repWave(phase, 0.14, 0.12); // 0 = topo (braços estendidos), 1 = fundo (peito perto do solo)
  const toe: Vec2 = { x: 42, y: groundY - 1 };
  const ankle: Vec2 = { x: 46, y: groundY - 5 };

  // Corpo inteiro rotaciona em prancha rígida sobre os pés
  const bodyAngleDeg = lerp(-24, -5.5, w);
  const knee = fromAngle(ankle, bodyAngleDeg, 29);
  const hip = fromAngle(ankle, bodyAngleDeg, 58);
  const shoulder = fromAngle(ankle, bodyAngleDeg, 102);
  const neck = fromAngle(ankle, bodyAngleDeg, 107);
  const head = fromAngle(ankle, bodyAngleDeg - 2, 118);

  const handNear: Vec2 = { x: 141, y: groundY - 1 };
  const handFar: Vec2 = { x: 147, y: groundY - 3 };
  const shoulderFar: Vec2 = { x: shoulder.x + 4, y: shoulder.y - 3 };

  // Cotovelos dobram para trás (45° rente ao tronco) via IK
  const elbowNear = solveTwoBoneIK(shoulder, handNear, 22, 22, 1);
  const elbowFar = solveTwoBoneIK(shoulderFar, handFar, 22, 22, 1);

  const bottomReached = w > 0.84;
  return {
    rig: {
      head,
      neck,
      hip,
      shoulderNear: shoulder,
      shoulderFar,
      elbowNear,
      elbowFar,
      handNear,
      handFar,
      kneeNear: knee,
      kneeFar: { x: knee.x + 2, y: knee.y - 2 },
      ankleNear: ankle,
      ankleFar: { x: ankle.x + 2, y: ankle.y - 2 },
      toeNear: toe,
      toeFar: { x: toe.x + 2, y: toe.y - 2 },
      facing: 1,
    },
    accent: '#38bdf8',
    muscles: ['chest', 'arms', 'core'],
    effort: 0.25 + w * 0.75,
    phaseLabel: bottomReached ? '✓ PEITO A 5 CM DO SOLO' : phase < 0.5 ? 'DESCIDA CONTROLADA' : 'EMPURRADA EXPLOSIVA',
    criterionMet: bottomReached,
    groundY,
    shadow: { cx: 96, rx: lerp(54, 62, w), opacity: lerp(0.25, 0.45, w) },
    guides: [
      { x1: ankle.x, y1: ankle.y - 6, x2: shoulder.x, y2: shoulder.y - 6, label: 'PRANCHA ALINHADA', active: true },
    ],
    arrow: {
      x1: 168,
      y1: phase < 0.5 ? 58 : 92,
      x2: 168,
      y2: phase < 0.5 ? 92 : 58,
    },
  };
}

function solveSquat(phase: number): KinematicFrame {
  const groundY = 112;
  const w = repWave(phase, 0.16, 0.12); // 0 = em pé, 1 = paralelo 90°
  const ankleNear: Vec2 = { x: 98, y: groundY - 3 };
  const ankleFar: Vec2 = { x: 91, y: groundY - 4 };

  // Quadril recua e desce mantendo peso no meio do pé
  const hip: Vec2 = { x: lerp(94, 72, w), y: lerp(65, 86, w) };
  const torsoDeg = lerp(-86, -54, w);
  const shoulderNear = fromAngle(hip, torsoDeg, 31);
  const shoulderFar: Vec2 = { x: shoulderNear.x - 4, y: shoulderNear.y - 2 };
  const neck = fromAngle(hip, torsoDeg, 35);
  const head = fromAngle(neck, torsoDeg + 4, 10);

  // Joelhos flexionam para frente via IK (pés 100% cravados no chão!)
  const kneeNear = solveTwoBoneIK(hip, ankleNear, 24, 24, -1);
  const kneeFar = solveTwoBoneIK({ x: hip.x - 4, y: hip.y - 1 }, ankleFar, 24, 24, -1);

  // Braços estendem à frente para contrabalanço durante a descida
  const handNear: Vec2 = { x: lerp(shoulderNear.x + 8, shoulderNear.x + 30, w), y: lerp(shoulderNear.y + 24, shoulderNear.y + 6, w) };
  const handFar: Vec2 = { x: handNear.x - 5, y: handNear.y - 3 };
  const elbowNear = solveTwoBoneIK(shoulderNear, handNear, 17, 17, 1);
  const elbowFar = solveTwoBoneIK(shoulderFar, handFar, 17, 17, 1);

  const parallel = w > 0.82;
  return {
    rig: {
      head,
      neck,
      hip,
      shoulderNear,
      shoulderFar,
      elbowNear,
      elbowFar,
      handNear,
      handFar,
      kneeNear,
      kneeFar,
      ankleNear,
      ankleFar,
      toeNear: makeFoot(ankleNear, 1, 2),
      toeFar: makeFoot(ankleFar, 1, 2),
      facing: 1,
    },
    accent: '#34d399',
    muscles: ['quads', 'hamstrings', 'core'],
    effort: 0.2 + w * 0.8,
    phaseLabel: parallel ? '✓ QUADRIL PARALELO (90°)' : phase < 0.5 ? 'DESCIDA EXCÊNTRICA' : 'SUBIDA POTENTE',
    criterionMet: parallel,
    groundY,
    shadow: { cx: 95, rx: lerp(18, 26, w), opacity: lerp(0.28, 0.42, w) },
    guides: [{ x1: 56, y1: 86, x2: 126, y2: 86, label: '90° PARALELO', active: parallel }],
    arrow: {
      x1: 42,
      y1: phase < 0.5 ? 58 : 88,
      x2: 42,
      y2: phase < 0.5 ? 88 : 58,
    },
  };
}

function solveSitup(phase: number): KinematicFrame {
  const groundY = 110;
  const w = repWave(phase, 0.16, 0.14); // 0 = deitado estendido, 1 = remador fechado (cotovelo > joelho)
  const hip: Vec2 = { x: 98, y: groundY - 6 };

  // Tronco sobe de deitado (-175°) até sentado (-64°)
  const torsoDeg = lerp(-174, -64, w);
  const shoulderNear = fromAngle(hip, torsoDeg, 32);
  const shoulderFar: Vec2 = { x: shoulderNear.x - 3, y: shoulderNear.y - 2 };
  const neck = fromAngle(hip, torsoDeg, 36);
  const head = fromAngle(neck, torsoDeg + lerp(6, 18, w), 10);

  // Pernas puxam simultaneamente trazendo pés próximos ao quadril
  const ankleNear: Vec2 = { x: lerp(152, 126, w), y: groundY - 4 };
  const ankleFar: Vec2 = { x: ankleNear.x + 4, y: groundY - 5 };
  const kneeNear = solveTwoBoneIK(hip, ankleNear, 28, 27, -1);
  const kneeFar = solveTwoBoneIK({ x: hip.x + 2, y: hip.y - 2 }, ankleFar, 28, 27, -1);

  // Braços saem estendidos atrás da cabeça e avançam passando a linha dos joelhos!
  const handNear: Vec2 = lerpVec({ x: 34, y: groundY - 5 }, { x: kneeNear.x + 15, y: kneeNear.y - 3 }, w);
  const handFar: Vec2 = { x: handNear.x - 3, y: handNear.y - 3 };
  const elbowNear = solveTwoBoneIK(shoulderNear, handNear, 18, 17, 1);
  const elbowFar = solveTwoBoneIK(shoulderFar, handFar, 18, 17, 1);

  const validRep = elbowNear.x >= kneeNear.x - 4 && w > 0.8;
  return {
    rig: {
      head,
      neck,
      hip,
      shoulderNear,
      shoulderFar,
      elbowNear,
      elbowFar,
      handNear,
      handFar,
      kneeNear,
      kneeFar,
      ankleNear,
      ankleFar,
      toeNear: { x: ankleNear.x + 7, y: ankleNear.y - 4 },
      toeFar: { x: ankleFar.x + 7, y: ankleFar.y - 4 },
      facing: 1,
    },
    accent: '#fbbf24',
    muscles: ['core', 'quads'],
    effort: 0.25 + w * 0.75,
    phaseLabel: validRep ? '✓ COTOVELO > JOELHO' : phase < 0.5 ? 'FLEXÃO REMADOR' : 'EXTENSÃO TOTAL',
    criterionMet: validRep,
    groundY,
    shadow: { cx: 100, rx: lerp(58, 30, w), opacity: 0.34 },
    guides: [
      {
        x1: kneeNear.x,
        y1: 42,
        x2: kneeNear.x,
        y2: groundY,
        label: 'LINHA JOELHO',
        active: validRep,
      },
    ],
  };
}

function solvePlank(phase: number): KinematicFrame {
  const groundY = 108;
  const breathe = Math.sin(phase * Math.PI * 2);
  const toe: Vec2 = { x: 42, y: groundY - 1 };
  const ankle: Vec2 = { x: 46, y: groundY - 5 };
  const bodyAngleDeg = -13 + breathe * 0.9;

  const knee = fromAngle(ankle, bodyAngleDeg, 30);
  const hip = fromAngle(ankle, bodyAngleDeg, 60);
  const shoulder = fromAngle(ankle, bodyAngleDeg, 102);
  const neck = fromAngle(ankle, bodyAngleDeg, 107);
  const head = fromAngle(ankle, bodyAngleDeg + 2, 118);

  const elbowNear: Vec2 = { x: 144, y: groundY - 3 };
  const elbowFar: Vec2 = { x: 149, y: groundY - 5 };
  const handNear: Vec2 = { x: 162, y: groundY - 2 };
  const handFar: Vec2 = { x: 166, y: groundY - 4 };

  return {
    rig: {
      head,
      neck,
      hip,
      shoulderNear: shoulder,
      shoulderFar: { x: shoulder.x + 4, y: shoulder.y - 3 },
      elbowNear,
      elbowFar,
      handNear,
      handFar,
      kneeNear: knee,
      kneeFar: { x: knee.x + 2, y: knee.y - 2 },
      ankleNear: ankle,
      ankleFar: { x: ankle.x + 2, y: ankle.y - 2 },
      toeNear: toe,
      toeFar: { x: toe.x + 2, y: toe.y - 2 },
      facing: 1,
    },
    accent: '#fbbf24',
    muscles: ['core', 'shoulders'],
    effort: 0.55 + breathe * 0.35,
    phaseLabel: 'CORE TRAVADO · ALINHAMENTO 180°',
    criterionMet: true,
    groundY,
    isoPulse: (phase * 100) % 100,
    shadow: { cx: 102, rx: 60, opacity: 0.38 },
    guides: [
      { x1: ankle.x, y1: ankle.y - 7, x2: shoulder.x, y2: shoulder.y - 7, label: 'COLUNA NEUTRA', active: true },
    ],
  };
}

function solveRun(phase: number, sprint: boolean): KinematicFrame {
  const groundY = 112;
  const tau = phase * Math.PI * 2;
  const strideX = sprint ? 32 : 24;
  const liftAmp = sprint ? 16 : 11;
  const bounce = -Math.abs(Math.sin(tau)) * (sprint ? 7 : 4.5);

  const hip: Vec2 = { x: 96, y: 65 + bounce };
  const leanDeg = sprint ? -66 : -77;
  const shoulderNear = fromAngle(hip, leanDeg, 30);
  const shoulderFar: Vec2 = { x: shoulderNear.x - 3, y: shoulderNear.y - 2 };
  const neck = fromAngle(hip, leanDeg, 34);
  const head = fromAngle(neck, leanDeg + 6, 10);

  // Trajetória elíptica de passada real (fase oposta π entre perna direita e esquerda)
  const flightLift = sprint ? Math.max(0, Math.abs(Math.sin(tau)) - 0.55) * 14 : 0;
  const footCycle = (ang: number): Vec2 => {
    const x = hip.x + Math.cos(ang) * strideX;
    const rawLift = Math.sin(ang);
    const y = (rawLift < 0 ? groundY - 3 + rawLift * liftAmp : groundY - 3 - Math.sin(ang) * 2) - flightLift;
    return { x, y: Math.min(groundY - 3, y) };
  };

  const ankleNear = footCycle(tau);
  const ankleFar = footCycle(tau + Math.PI);
  const kneeNear = solveTwoBoneIK(hip, ankleNear, 25, 25, -1);
  const kneeFar = solveTwoBoneIK({ x: hip.x - 2, y: hip.y }, ankleFar, 25, 25, -1);

  // Braços em contra-rotação com as pernas (cotovelo ~90°)
  const armSwing = (ang: number, sh: Vec2): { elbow: Vec2; hand: Vec2 } => {
    const upperDeg = 90 + Math.cos(ang) * (sprint ? 52 : 36);
    const elbow = fromAngle(sh, upperDeg, 16);
    const hand = fromAngle(elbow, upperDeg - (sprint ? 82 : 74), 15);
    return { elbow, hand };
  };

  const armNear = armSwing(tau + Math.PI, shoulderNear);
  const armFar = armSwing(tau, shoulderFar);

  const flightPhase = ankleNear.y < groundY - 6 && ankleFar.y < groundY - 6;

  return {
    rig: {
      head,
      neck,
      hip,
      shoulderNear,
      shoulderFar,
      elbowNear: armNear.elbow,
      elbowFar: armFar.elbow,
      handNear: armNear.hand,
      handFar: armFar.hand,
      kneeNear,
      kneeFar,
      ankleNear,
      ankleFar,
      toeNear: makeFoot(ankleNear, 1, 2),
      toeFar: makeFoot(ankleFar, 1, 2),
      facing: 1,
    },
    accent: sprint ? '#fbbf24' : '#38bdf8',
    muscles: sprint ? ['quads', 'hamstrings', 'calves'] : ['quads', 'calves'],
    effort: 0.45 + Math.abs(Math.cos(tau)) * 0.55,
    phaseLabel: sprint
      ? flightPhase
        ? 'FASE DE VOO · SPRINT'
        : 'IMPULSO EXPLOSIVO'
      : 'CADÊNCIA 170–180 PPM · COOPER',
    criterionMet: sprint ? flightPhase : true,
    groundY,
    trackOffset: (phase * 48) % 24,
    shadow: { cx: 96, rx: lerp(22, 16, Math.abs(Math.sin(tau))), opacity: lerp(0.36, 0.2, Math.abs(Math.sin(tau))) },
    arrow: { x1: 144, y1: 42, x2: 172, y2: 42 },
  };
}

function solveJump(phase: number): KinematicFrame {
  const groundY = 112;
  const p = ((phase % 1) + 1) % 1;

  // Fases: 0..0.28 = carga/agachamento, 0.28..0.68 = voo parabólico, 0.68..0.88 = aterrissagem, 0.88..1 = reset
  let hipX = 56;
  let hipY = 66;
  let torsoDeg = -84;
  let ankleNear: Vec2 = { x: 58, y: groundY - 3 };
  let armSwingDeg = 95;
  let label = 'CARGA & BALANÇO';
  let criterionMet = false;

  if (p < 0.28) {
    const t = easeInOut(p / 0.28);
    hipX = lerp(56, 48, t);
    hipY = lerp(66, 86, t);
    torsoDeg = lerp(-84, -46, t);
    armSwingDeg = lerp(95, 160, t); // braços balançam para trás!
    label = 'AGACHAMENTO PREPARATÓRIO';
  } else if (p < 0.68) {
    const t = (p - 0.28) / 0.4;
    const arc = 4 * t * (1 - t); // parábola perfeita 0 -> 1 -> 0
    hipX = lerp(52, 138, t);
    hipY = lerp(74, 72, t) - arc * 34;
    torsoDeg = lerp(-56, -78, t);
    ankleNear = {
      x: lerp(54, 146, t) - Math.sin(t * Math.PI) * 14,
      y: Math.min(groundY - 3, hipY + 34 - arc * 8),
    };
    armSwingDeg = lerp(-35, 35, t); // braços lançados para frente/alto!
    label = 'IMPULSO & VOO PARABÓLICO';
    criterionMet = arc > 0.65;
  } else if (p < 0.88) {
    const t = easeInOut((p - 0.68) / 0.2);
    const absorb = Math.sin(t * Math.PI);
    hipX = lerp(138, 142, t);
    hipY = 70 + absorb * 16;
    torsoDeg = -76 + absorb * 22;
    ankleNear = { x: 146, y: groundY - 3 };
    armSwingDeg = lerp(35, 70, t);
    label = '✓ ATERRISSAGEM AMORTECIDA';
    criterionMet = true;
  } else {
    const t = easeInOut((p - 0.88) / 0.12);
    hipX = lerp(142, 56, t);
    hipY = 66;
    torsoDeg = -84;
    ankleNear = { x: lerp(146, 58, t), y: groundY - 3 };
    armSwingDeg = 95;
    label = 'POSICIONAR NA LINHA';
  }

  const hip: Vec2 = { x: hipX, y: hipY };
  const shoulderNear = fromAngle(hip, torsoDeg, 30);
  const shoulderFar: Vec2 = { x: shoulderNear.x - 3, y: shoulderNear.y - 2 };
  const neck = fromAngle(hip, torsoDeg, 34);
  const head = fromAngle(neck, torsoDeg + 6, 10);

  const ankleFar: Vec2 = { x: ankleNear.x - 5, y: ankleNear.y - 1 };
  const kneeNear = solveTwoBoneIK(hip, ankleNear, 24, 24, -1);
  const kneeFar = solveTwoBoneIK({ x: hip.x - 3, y: hip.y }, ankleFar, 24, 24, -1);

  const elbowNear = fromAngle(shoulderNear, armSwingDeg, 16);
  const handNear = fromAngle(elbowNear, armSwingDeg - 28, 15);
  const elbowFar = fromAngle(shoulderFar, armSwingDeg - 8, 16);
  const handFar = fromAngle(elbowFar, armSwingDeg - 34, 15);

  const airborne = Math.max(0, groundY - 3 - ankleNear.y);
  return {
    rig: {
      head,
      neck,
      hip,
      shoulderNear,
      shoulderFar,
      elbowNear,
      elbowFar,
      handNear,
      handFar,
      kneeNear,
      kneeFar,
      ankleNear,
      ankleFar,
      toeNear: makeFoot(ankleNear, 1, 2),
      toeFar: makeFoot(ankleFar, 1, 2),
      facing: 1,
    },
    accent: '#34d399',
    muscles: ['quads', 'hamstrings', 'calves'],
    effort: p >= 0.25 && p <= 0.72 ? 0.95 : 0.35,
    phaseLabel: label,
    criterionMet,
    groundY,
    jumpRuler: { startX: 58, endX: 152, y: groundY },
    shadow: { cx: hipX, rx: clamp(22 - airborne * 0.3, 10, 24), opacity: clamp(0.36 - airborne * 0.008, 0.12, 0.36) },
  };
}

function solveRow(phase: number): KinematicFrame {
  const groundY = 112;
  const w = repWave(phase, 0.18, 0.12); // 0 = braços estendidos, 1 = barra puxada no abdômen
  const ankleNear: Vec2 = { x: 88, y: groundY - 3 };
  const ankleFar: Vec2 = { x: 80, y: groundY - 4 };

  const hip: Vec2 = { x: 74, y: 69 };
  const torsoDeg = -34;
  const shoulderNear = fromAngle(hip, torsoDeg, 33);
  const shoulderFar: Vec2 = { x: shoulderNear.x - 4, y: shoulderNear.y - 3 };
  const neck = fromAngle(hip, torsoDeg, 38);
  const head = fromAngle(neck, torsoDeg + 6, 10);

  const kneeNear = solveTwoBoneIK(hip, ankleNear, 24, 24, -1);
  const kneeFar = solveTwoBoneIK({ x: hip.x - 3, y: hip.y }, ankleFar, 24, 24, -1);

  const barPos: Vec2 = lerpVec({ x: 108, y: 88 }, { x: 92, y: 68 }, w);
  const handFar: Vec2 = { x: barPos.x - 4, y: barPos.y - 3 };
  const elbowNear = solveTwoBoneIK(shoulderNear, barPos, 19, 18, 1);
  const elbowFar = solveTwoBoneIK(shoulderFar, handFar, 19, 18, 1);

  const peak = w > 0.84;
  return {
    rig: {
      head,
      neck,
      hip,
      shoulderNear,
      shoulderFar,
      elbowNear,
      elbowFar,
      handNear: barPos,
      handFar,
      kneeNear,
      kneeFar,
      ankleNear,
      ankleFar,
      toeNear: makeFoot(ankleNear, 1, 2),
      toeFar: makeFoot(ankleFar, 1, 2),
      facing: 1,
    },
    accent: '#34d399',
    muscles: ['back', 'arms'],
    effort: 0.25 + w * 0.75,
    phaseLabel: peak ? '✓ RETRAÇÃO ESCAPULAR (1s)' : phase < 0.5 ? 'PUXADA AO ABDÔMEN' : 'CONTROLE EXCÊNTRICO',
    criterionMet: peak,
    groundY,
    barbell: { x: barPos.x, y: barPos.y, plateRadius: 8 },
    shadow: { cx: 88, rx: 24, opacity: 0.34 },
    arrow: { x1: 136, y1: phase < 0.5 ? 86 : 62, x2: 124, y2: phase < 0.5 ? 62 : 86 },
  };
}

function solveBench(phase: number): KinematicFrame {
  const groundY = 112;
  const benchY = 80;
  const w = repWave(phase, 0.14, 0.14); // 0 = barra em cima travada, 1 = barra no peito

  const hip: Vec2 = { x: 108, y: benchY - 5 };
  const shoulderNear: Vec2 = { x: 70, y: benchY - 6 };
  const shoulderFar: Vec2 = { x: 73, y: benchY - 9 };
  const neck: Vec2 = { x: 64, y: benchY - 6 };
  const head: Vec2 = { x: 54, y: benchY - 7 };

  const kneeNear: Vec2 = { x: 132, y: benchY - 2 };
  const kneeFar: Vec2 = { x: 136, y: benchY - 4 };
  const ankleNear: Vec2 = { x: 134, y: groundY - 3 };
  const ankleFar: Vec2 = { x: 140, y: groundY - 4 };

  const barPos: Vec2 = { x: lerp(72, 76, w), y: lerp(38, 66, w) };
  const handFar: Vec2 = { x: barPos.x + 4, y: barPos.y - 3 };
  const elbowNear = solveTwoBoneIK(shoulderNear, barPos, 19, 19, -1);
  const elbowFar = solveTwoBoneIK(shoulderFar, handFar, 19, 19, -1);

  const pressTop = w < 0.16;
  return {
    rig: {
      head,
      neck,
      hip,
      shoulderNear,
      shoulderFar,
      elbowNear,
      elbowFar,
      handNear: barPos,
      handFar,
      kneeNear,
      kneeFar,
      ankleNear,
      ankleFar,
      toeNear: makeFoot(ankleNear, 1, 2),
      toeFar: makeFoot(ankleFar, 1, 2),
      facing: 1,
    },
    accent: '#38bdf8',
    muscles: ['chest', 'shoulders', 'arms'],
    effort: 0.3 + w * 0.7,
    phaseLabel: w > 0.84 ? 'TOQUE CONTROLADO NO PEITO' : pressTop ? '✓ EXTENSÃO COMPLETA' : 'EMPURRADA VERTICAL',
    criterionMet: pressTop,
    groundY,
    benchBox: { x: 46, y: benchY, w: 86, h: 7 },
    barbell: { x: barPos.x, y: barPos.y, plateRadius: 9 },
    shadow: { cx: 96, rx: 52, opacity: 0.3 },
    arrow: { x1: 112, y1: phase < 0.5 ? 38 : 66, x2: 112, y2: phase < 0.5 ? 66 : 38 },
  };
}

function solveLunge(phase: number): KinematicFrame {
  const groundY = 112;
  const w = repWave(phase, 0.16, 0.12); // 0 = base alta, 1 = joelho trás próximo ao solo (90°/90°)

  const ankleFront: Vec2 = { x: 122, y: groundY - 3 };
  const ankleBack: Vec2 = { x: 64, y: lerp(groundY - 4, groundY - 9, w) };
  const hip: Vec2 = { x: 93, y: lerp(65, 84, w) };

  const torsoDeg = lerp(-87, -80, w);
  const shoulderNear = fromAngle(hip, torsoDeg, 30);
  const shoulderFar: Vec2 = { x: shoulderNear.x - 4, y: shoulderNear.y - 2 };
  const neck = fromAngle(hip, torsoDeg, 34);
  const head = fromAngle(neck, torsoDeg + 4, 10);

  const kneeNear = solveTwoBoneIK(hip, ankleFront, 25, 25, -1);
  const kneeFar = solveTwoBoneIK({ x: hip.x - 2, y: hip.y }, ankleBack, 25, 25, -1);

  const handNear: Vec2 = { x: hip.x + 2, y: hip.y + 12 };
  const handFar: Vec2 = { x: hip.x - 6, y: hip.y + 10 };
  const elbowNear = solveTwoBoneIK(shoulderNear, handNear, 16, 16, 1);
  const elbowFar = solveTwoBoneIK(shoulderFar, handFar, 16, 16, 1);

  const deep90 = w > 0.82;
  return {
    rig: {
      head,
      neck,
      hip,
      shoulderNear,
      shoulderFar,
      elbowNear,
      elbowFar,
      handNear,
      handFar,
      kneeNear,
      kneeFar,
      ankleNear: ankleFront,
      ankleFar: ankleBack,
      toeNear: makeFoot(ankleFront, 1, 2),
      toeFar: { x: ankleBack.x + 4, y: groundY - 1 },
      facing: 1,
    },
    accent: '#34d399',
    muscles: ['quads', 'hamstrings'],
    effort: 0.25 + w * 0.75,
    phaseLabel: deep90 ? '✓ 90° / 90° UNILATERAL' : phase < 0.5 ? 'DESCIDA VERTICAL' : 'IMPULSO PERNA FRONTAL',
    criterionMet: deep90,
    groundY,
    shadow: { cx: 95, rx: 36, opacity: 0.34 },
    guides: [{ x1: 60, y1: 106, x2: 126, y2: 106, label: 'JOELHO SEM BATER', active: deep90 }],
    arrow: { x1: 152, y1: phase < 0.5 ? 58 : 86, x2: 152, y2: phase < 0.5 ? 86 : 58 },
  };
}

function solveRdl(phase: number): KinematicFrame {
  const groundY = 112;
  const w = repWave(phase, 0.16, 0.14); // 0 = ereto, 1 = dobradiça de quadril (hip hinge)

  const ankleNear: Vec2 = { x: 96, y: groundY - 3 };
  const ankleFar: Vec2 = { x: 90, y: groundY - 4 };
  const hip: Vec2 = { x: lerp(94, 70, w), y: lerp(65, 70, w) };
  const torsoDeg = lerp(-87, -14, w);

  const shoulderNear = fromAngle(hip, torsoDeg, 32);
  const shoulderFar: Vec2 = { x: shoulderNear.x - 3, y: shoulderNear.y - 2 };
  const neck = fromAngle(hip, torsoDeg, 37);
  const head = fromAngle(neck, torsoDeg + 3, 10);

  const kneeNear = solveTwoBoneIK(hip, ankleNear, 24, 24, -1);
  const kneeFar = solveTwoBoneIK({ x: hip.x - 3, y: hip.y }, ankleFar, 24, 24, -1);

  // Barra desliza verticalmente rente à coxa/canela
  const barPos: Vec2 = { x: lerp(shoulderNear.x + 2, 102, w), y: lerp(shoulderNear.y + 32, 88, w) };
  const handFar: Vec2 = { x: barPos.x - 4, y: barPos.y - 2 };
  const elbowNear = solveTwoBoneIK(shoulderNear, barPos, 17, 17, 1);
  const elbowFar = solveTwoBoneIK(shoulderFar, handFar, 17, 17, 1);

  const hinge = w > 0.8;
  return {
    rig: {
      head,
      neck,
      hip,
      shoulderNear,
      shoulderFar,
      elbowNear,
      elbowFar,
      handNear: barPos,
      handFar,
      kneeNear,
      kneeFar,
      ankleNear,
      ankleFar,
      toeNear: makeFoot(ankleNear, 1, 2),
      toeFar: makeFoot(ankleFar, 1, 2),
      facing: 1,
    },
    accent: '#34d399',
    muscles: ['hamstrings', 'back', 'core'],
    effort: 0.25 + w * 0.75,
    phaseLabel: hinge ? '✓ DOBRADIÇA QUADRIL · COLUNA NEUTRA' : phase < 0.5 ? 'QUADRIL PARA TRÁS' : 'EXTENSÃO DE GLÚTEOS',
    criterionMet: hinge,
    groundY,
    barbell: { x: barPos.x, y: barPos.y, plateRadius: 8 },
    shadow: { cx: 92, rx: 22, opacity: 0.32 },
    arrow: { x1: 56, y1: 68, x2: 38, y2: 68 },
  };
}

function solveCalf(phase: number): KinematicFrame {
  const groundY = 112;
  const stepTopY = 102;
  const w = repWave(phase, 0.22, 0.16); // 0 = calcanhar alongado abaixo do degrau, 1 = ponta máxima

  const toeNear: Vec2 = { x: 106, y: stepTopY - 1 };
  const toeFar: Vec2 = { x: 100, y: stepTopY - 2 };
  const liftY = lerp(5, -13, w);

  const ankleNear: Vec2 = { x: 96, y: stepTopY + liftY };
  const ankleFar: Vec2 = { x: 90, y: stepTopY + liftY - 1 };

  const kneeNear: Vec2 = { x: 97, y: ankleNear.y - 23 };
  const kneeFar: Vec2 = { x: 91, y: ankleFar.y - 23 };
  const hip: Vec2 = { x: 94, y: kneeNear.y - 24 };
  const shoulderNear: Vec2 = { x: 95, y: hip.y - 29 };
  const shoulderFar: Vec2 = { x: 90, y: hip.y - 30 };
  const neck: Vec2 = { x: 95, y: shoulderNear.y - 4 };
  const head: Vec2 = { x: 95, y: neck.y - 9 };

  const handNear: Vec2 = { x: 98, y: hip.y + 4 };
  const handFar: Vec2 = { x: 90, y: hip.y + 3 };
  const elbowNear = solveTwoBoneIK(shoulderNear, handNear, 15, 15, 1);
  const elbowFar = solveTwoBoneIK(shoulderFar, handFar, 15, 15, 1);

  const peak = w > 0.84;
  return {
    rig: {
      head,
      neck,
      hip,
      shoulderNear,
      shoulderFar,
      elbowNear,
      elbowFar,
      handNear,
      handFar,
      kneeNear,
      kneeFar,
      ankleNear,
      ankleFar,
      toeNear,
      toeFar,
      facing: 1,
    },
    accent: '#34d399',
    muscles: ['calves'],
    effort: 0.25 + w * 0.75,
    phaseLabel: peak ? '✓ PICO NA PONTA DOS PÉS' : phase < 0.5 ? 'ELEVAÇÃO COMPLETA' : 'ALONGAMENTO NO DEGRAU',
    criterionMet: peak,
    groundY,
    stepBox: { x: 92, y: stepTopY, w: 32, h: 10 },
    shadow: { cx: 108, rx: 22, opacity: 0.34 },
    arrow: { x1: 138, y1: phase < 0.5 ? 92 : 66, x2: 138, y2: phase < 0.5 ? 66 : 92 },
  };
}

function solveSwim(phase: number): KinematicFrame {
  const waterY = 66;
  const tau = phase * Math.PI * 2;
  const roll = Math.sin(tau) * 2.5;

  const hip: Vec2 = { x: 82, y: waterY + 2 + roll * 0.4 };
  const shoulderNear: Vec2 = { x: 120, y: waterY - 1 + roll * 0.5 };
  const shoulderFar: Vec2 = { x: 118, y: waterY - 4 - roll * 0.5 };
  const neck: Vec2 = { x: 127, y: waterY - 1 };
  const head: Vec2 = { x: 137, y: waterY - 1 + Math.sin(tau) * 1.5 };

  // Pernada alternada contínua (flutter kick)
  const kickNear = Math.sin(tau * 3) * 8;
  const kickFar = Math.sin(tau * 3 + Math.PI) * 8;
  const kneeNear: Vec2 = { x: 58, y: hip.y + 2 + kickNear * 0.4 };
  const kneeFar: Vec2 = { x: 56, y: hip.y - 1 + kickFar * 0.4 };
  const ankleNear: Vec2 = { x: 35, y: hip.y + 4 + kickNear };
  const ankleFar: Vec2 = { x: 33, y: hip.y + 1 + kickFar };

  // Braçada crawl 360° em oposição de fase (entrada longa -> puxada subaquática -> recuperação aérea)
  const strokeArm = (ang: number, sh: Vec2): { elbow: Vec2; hand: Vec2 } => {
    const hand: Vec2 = {
      x: sh.x + Math.cos(ang) * 28,
      y: sh.y + Math.sin(ang) * 19,
    };
    const bendSign: 1 | -1 = Math.sin(ang) < 0 ? -1 : 1;
    const elbow = solveTwoBoneIK(sh, hand, 17, 17, bendSign);
    return { elbow, hand };
  };

  const armNear = strokeArm(tau, shoulderNear);
  const armFar = strokeArm(tau + Math.PI, shoulderFar);

  return {
    rig: {
      head,
      neck,
      hip,
      shoulderNear,
      shoulderFar,
      elbowNear: armNear.elbow,
      elbowFar: armFar.elbow,
      handNear: armNear.hand,
      handFar: armFar.hand,
      kneeNear,
      kneeFar,
      ankleNear,
      ankleFar,
      toeNear: { x: ankleNear.x - 8, y: ankleNear.y + 1 },
      toeFar: { x: ankleFar.x - 8, y: ankleFar.y + 1 },
      facing: 1,
    },
    accent: '#38bdf8',
    muscles: ['back', 'shoulders', 'arms'],
    effort: 0.5 + Math.abs(Math.sin(tau)) * 0.5,
    phaseLabel: Math.sin(tau) > 0 ? 'PUXADA SUBAQUÁTICA' : 'RECUPERAÇÃO AÉREA · CRAWL',
    criterionMet: true,
    groundY: 116,
    waterY,
    trackOffset: (phase * 60) % 30,
    arrow: { x1: 154, y1: 42, x2: 180, y2: 42 },
  };
}

export function solveExerciseFrame(kind: ExerciseAnimKind, phase: number): KinematicFrame {
  const p = ((phase % 1) + 1) % 1;
  switch (kind) {
    case 'pullup':
      return solvePullup(p, false);
    case 'pullup_iso':
      return solvePullup(p, true);
    case 'row':
      return solveRow(p);
    case 'pushup':
      return solvePushup(p);
    case 'bench':
      return solveBench(p);
    case 'situp':
      return solveSitup(p);
    case 'plank':
      return solvePlank(p);
    case 'run':
      return solveRun(p, false);
    case 'sprint':
      return solveRun(p, true);
    case 'jump':
      return solveJump(p);
    case 'squat':
      return solveSquat(p);
    case 'lunge':
      return solveLunge(p);
    case 'rdl':
      return solveRdl(p);
    case 'calf':
      return solveCalf(p);
    case 'swim':
      return solveSwim(p);
  }
}
