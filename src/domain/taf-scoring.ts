import type { TafAssessment, TafMetricKey, TafReadinessItem } from './types';

export interface TafItemScore {
  key: TafMetricKey;
  label: string;
  unit: string;
  higherIsBetter: boolean;
  simulatedValue: number;
  minimumTarget: number;
  safeTarget: number;
  maxRefTarget: number;
  points: number; // 0.0 .. 5.0 (2.0 = mínimo, 3.5 = meta segura, 5.0 = máximo)
  eliminated: boolean;
  sliderMin: number;
  sliderMax: number;
  sliderStep: number;
}

export interface TafCompositeResult {
  examName: string;
  requiredAverage: number;
  compositeAverage: number;
  maxPossibleAverage: number;
  eliminatedCount: number;
  approved: boolean;
  verdictLabel: string;
  items: TafItemScore[];
  bestRoiTip: string;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function scoreSingleTest(item: TafReadinessItem, value: number): {
  points: number;
  maxRefTarget: number;
  sliderMin: number;
  sliderMax: number;
  sliderStep: number;
} {
  const minT = item.minimumTarget;
  const safeT = item.safeTarget;

  if (item.higherIsBetter) {
    const stepRange = Math.max(1, safeT - minT);
    const maxRef = Number((safeT + stepRange * 0.9).toFixed(1));
    let points = 0;

    if (value < minT) {
      // Abaixo do mínimo: escala proporcional 0 .. 1.9
      const ratio = clamp(value / Math.max(1, minT), 0, 1);
      points = Number((ratio * 1.9).toFixed(2));
    } else if (value <= safeT) {
      // Entre mínimo (2.0) e meta segura (3.5)
      const ratio = (value - minT) / Math.max(0.01, safeT - minT);
      points = Number((2.0 + ratio * 1.5).toFixed(2));
    } else {
      // Entre meta segura (3.5) e teto de referência (5.0)
      const ratio = clamp((value - safeT) / Math.max(0.01, maxRef - safeT), 0, 1);
      points = Number((3.5 + ratio * 1.5).toFixed(2));
    }

    const sliderStep = item.unit === 'm' ? 50 : item.unit === 'cm' ? 5 : 1;
    const sliderMin = item.unit === 'm' ? Math.max(1000, Math.round(minT * 0.55 / 50) * 50) : item.unit === 'cm' ? Math.max(100, Math.round(minT * 0.65 / 5) * 5) : 0;
    const sliderMax = Math.ceil((maxRef * 1.15) / sliderStep) * sliderStep;
    return { points: clamp(points, 0, 5), maxRefTarget: maxRef, sliderMin, sliderMax, sliderStep };
  }

  // Provas de tempo (quanto menor, melhor: natação 50m, corrida 50m, shuttle)
  const gap = Math.max(0.4, minT - safeT);
  const maxRef = Number(Math.max(safeT * 0.78, safeT - gap * 0.85).toFixed(1));
  let points = 0;

  if (value > minT) {
    const overRatio = clamp((value - minT) / Math.max(1, minT * 0.35), 0, 1);
    points = Number(((1 - overRatio) * 1.9).toFixed(2));
  } else if (value >= safeT) {
    const ratio = (minT - value) / Math.max(0.01, minT - safeT);
    points = Number((2.0 + ratio * 1.5).toFixed(2));
  } else {
    const ratio = clamp((safeT - value) / Math.max(0.01, safeT - maxRef), 0, 1);
    points = Number((3.5 + ratio * 1.5).toFixed(2));
  }

  const sliderStep = item.unit === 'seg' && minT < 20 ? 0.2 : 1;
  const sliderMin = Number(Math.max(4, maxRef * 0.88).toFixed(1));
  const sliderMax = Number((minT * 1.35).toFixed(1));
  return { points: clamp(points, 0, 5), maxRefTarget: maxRef, sliderMin, sliderMax, sliderStep };
}

/**
 * Calcula a pontuação composta (0,0 a 5,0) inspirada nas bancas de concursos policiais
 * (PRF exige média composta >= 3,0 sem zerar provas; PF/PM/PC referência >= 2,5).
 */
export function computeTafCompositeScore(
  taf: TafAssessment,
  overrides: Partial<Record<TafMetricKey, number>> = {}
): TafCompositeResult {
  const requiredAverage = taf.exam.id === 'prf' ? 3.0 : 2.5;

  const scoredItems: TafItemScore[] = taf.items.map((item) => {
    const fallbackVal = item.current ?? item.minimumTarget;
    const simulatedValue =
      typeof overrides[item.key] === 'number' && Number.isFinite(overrides[item.key])
        ? (overrides[item.key] as number)
        : fallbackVal;

    const scored = scoreSingleTest(item, simulatedValue);
    return {
      key: item.key,
      label: item.label,
      unit: item.unit,
      higherIsBetter: item.higherIsBetter,
      simulatedValue,
      minimumTarget: item.minimumTarget,
      safeTarget: item.safeTarget,
      maxRefTarget: scored.maxRefTarget,
      points: scored.points,
      eliminated: scored.points < 2.0,
      sliderMin: scored.sliderMin,
      sliderMax: scored.sliderMax,
      sliderStep: scored.sliderStep,
    };
  });

  const sumPoints = scoredItems.reduce((s, i) => s + i.points, 0);
  const compositeAverage =
    scoredItems.length > 0 ? Number((sumPoints / scoredItems.length).toFixed(2)) : 0;
  const eliminatedCount = scoredItems.filter((i) => i.eliminated).length;
  const approved = eliminatedCount === 0 && compositeAverage >= requiredAverage;

  // Calcula qual prova traz maior retorno (ROI) na nota composta com um incremento realista (~10%)
  let bestGain = -1;
  let bestRoiTip = 'Todas as provas já estão em patamar excelente — mantenha consistência e técnica limpa.';

  for (const sc of scoredItems) {
    const rawItem = taf.items.find((it) => it.key === sc.key);
    if (!rawItem || sc.points >= 4.9) continue;

    const delta = sc.higherIsBetter
      ? Math.max(sc.sliderStep, Math.round((sc.safeTarget * 0.1) / sc.sliderStep) * sc.sliderStep)
      : -Math.max(sc.sliderStep, Number((sc.minimumTarget * 0.07).toFixed(1)));
    const nextVal = Number((sc.simulatedValue + delta).toFixed(1));
    const nextPoints = scoreSingleTest(rawItem, nextVal).points;
    const gain = nextPoints - sc.points;

    if (gain > bestGain) {
      bestGain = gain;
      const avgBoost = (gain / Math.max(1, scoredItems.length)).toFixed(2);
      const actionStr = sc.higherIsBetter ? `+${delta} ${sc.unit}` : `${delta} ${sc.unit}`;
      bestRoiTip = `Maior retorno agora: evoluir ${actionStr} em ${sc.label} (para ${nextVal} ${sc.unit}) soma +${gain.toFixed(1)} pts na prova (+${avgBoost} na média geral).`;
    }
  }

  let verdictLabel = 'APROVADO COM FOLGA NA BANCA';
  if (eliminatedCount > 0) {
    verdictLabel = `ELIMINADO EM ${eliminatedCount} PROVA${eliminatedCount > 1 ? 'S' : ''} (< 2,0 pts)`;
  } else if (compositeAverage < requiredAverage) {
    verdictLabel = `MÉDIA ABAIXO DO CORTE (${compositeAverage.toFixed(2)} / ${requiredAverage.toFixed(1)})`;
  } else if (compositeAverage < requiredAverage + 0.5) {
    verdictLabel = 'APROVADO NO LIMITE — AUMENTE A MARGEM';
  }

  return {
    examName: taf.exam.shortName,
    requiredAverage,
    compositeAverage,
    maxPossibleAverage: 5.0,
    eliminatedCount,
    approved,
    verdictLabel,
    items: scoredItems,
    bestRoiTip,
  };
}
