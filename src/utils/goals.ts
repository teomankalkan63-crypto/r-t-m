import type { Goal, GoalPeriod, GoalStage } from '../types';
import { daysBetween } from './dates';

export const GOAL_SLOT_COUNT: Record<GoalPeriod, number> = {
  weekly: 7,
  monthly: 30,
  yearly: 52,
};

export const GOAL_STAGES: GoalStage[] = [0, 25, 50, 75, 100];

export function nextGoalStage(current: GoalStage): GoalStage {
  const idx = GOAL_STAGES.indexOf(current);
  return GOAL_STAGES[(idx + 1) % GOAL_STAGES.length];
}

export function getGoalStageLabel(stage: GoalStage): string {
  switch (stage) {
    case 0:
      return 'Dinlenme günü (ay)';
    case 25:
      return '%25 çekirdek';
    case 50:
      return '%50 daire';
    case 75:
      return '%75 ışınlar';
    case 100:
      return '%100 parlayan tam güneş';
  }
}

export function percentToGoalStage(percent: number): GoalStage {
  if (!Number.isFinite(percent) || percent <= 0) return 0;
  if (percent >= 100) return 100;
  if (percent >= 63) return 75;
  if (percent >= 38) return 50;
  return 25;
}

export function getGoalSlotIndexForDate(goal: Goal, dateKey: string): number {
  const totalSlots = GOAL_SLOT_COUNT[goal.period];
  const diff = daysBetween(goal.createdDate, dateKey);
  if (diff <= 0) return 0;
  if (goal.period === 'yearly') {
    const weekIdx = Math.floor(diff / 7);
    return Math.min(totalSlots - 1, Math.max(0, weekIdx));
  }
  return Math.min(totalSlots - 1, Math.max(0, diff));
}

export function getGoalStats(goal: Goal): {
  totalSlots: number;
  activeSlots: number;
  restSlots: number;
  averagePercent: number;
  fullSunCount: number;
} {
  const totalSlots = GOAL_SLOT_COUNT[goal.period];
  let sum = 0;
  let activeSlots = 0;
  let fullSunCount = 0;

  for (let i = 0; i < totalSlots; i++) {
    const val = (goal.cells?.[String(i)] ?? 0) as GoalStage;
    if (val > 0) {
      activeSlots += 1;
      sum += val;
    }
    if (val === 100) fullSunCount += 1;
  }

  return {
    totalSlots,
    activeSlots,
    restSlots: totalSlots - activeSlots,
    averagePercent: totalSlots > 0 ? Math.round(sum / totalSlots) : 0,
    fullSunCount,
  };
}

/**
 * Lemniscate (sonsuzluk ∞) eğrisi üzerinde `count` adet eşit aralıklı nokta üretir.
 * SVG viewBox koordinatları: x ∈ [padding, width-padding], y ∈ [padding, height-padding].
 */
export function computeInfinityPoints(
  count: number,
  width: number,
  height: number,
  paddingX: number,
  paddingY: number
): { x: number; y: number }[] {
  const rx = (width - paddingX * 2) / 2;
  const ry = (height - paddingY * 2) / 2;
  const cx = width / 2;
  const cy = height / 2;

  const points: { x: number; y: number }[] = [];
  // Parametric Lemniscate of Bernoulli-like curve with uniform visual spacing
  const sampleCount = 720;
  const samples: { x: number; y: number; dist: number }[] = [];
  let totalDist = 0;

  for (let i = 0; i <= sampleCount; i++) {
    const t = (i / sampleCount) * Math.PI * 2;
    const sinT = Math.sin(t);
    const cosT = Math.cos(t);
    const denom = 1 + sinT * sinT;
    const x = cx + (rx * cosT) / denom;
    const y = cy + (ry * 1.42 * sinT * cosT) / denom;
    if (i > 0) {
      const prev = samples[i - 1];
      totalDist += Math.hypot(x - prev.x, y - prev.y);
    }
    samples.push({ x, y, dist: totalDist });
  }

  for (let k = 0; k < count; k++) {
    const targetDist = (k / count) * totalDist;
    let found = samples[0];
    for (let i = 1; i < samples.length; i++) {
      if (samples[i].dist >= targetDist) {
        found = samples[i];
        break;
      }
    }
    points.push({ x: Math.round(found.x * 10) / 10, y: Math.round(found.y * 10) / 10 });
  }

  return points;
}
