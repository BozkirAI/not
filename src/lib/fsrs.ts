import type { FsrsState, Rating } from '../types/study';

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

// Simplified FSRS-5 parameter vector (default w0..w18 calibrated for educational flashcard retention)
const W = {
  initStability: [0.40255, 1.18385, 3.173, 15.69105] as const,
  initDifficultyBase: 7.1949,
  initDifficultySlope: 0.5345,
  difficultyDelta: 1.4604,
  meanReversion: 0.0046,
  recallGain: 1.54575,
  recallStabilityDecay: 0.1192,
  recallRetrievabilityWeight: 1.01925,
  hardPenalty: 0.29605,
  easyBonus: 2.6195,
  forgetFactor: 1.9395,
  forgetDifficultyExp: 0.11,
  forgetStabilityExp: 0.29605,
  forgetRetrievabilityWeight: 0.26,
  targetRetention: 0.9,
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function createInitialFsrsState(now = Date.now()): FsrsState {
  return {
    stability: 0,
    difficulty: 5.0,
    reps: 0,
    lapses: 0,
    state: 'new',
    leitnerBox: 1,
    lastReviewAt: null,
    dueAt: now,
  };
}

/**
 * FSRS-5 power forgetting curve: R(t, S) = (1 + FACTOR * t / S)^DECAY
 */
export function computeRetrievability(elapsedDays: number, stability: number): number {
  if (stability <= 0) return 0;
  const safeDays = Math.max(0, elapsedDays);
  const factor = 19 / 81;
  return Math.pow(1 + (factor * safeDays) / stability, -0.5);
}

/**
 * Compute next interval in days for target retention (0.9 default).
 */
export function stabilityToIntervalDays(stability: number, retention = W.targetRetention): number {
  if (stability <= 0) return 0;
  const factor = 19 / 81;
  const raw = (stability / factor) * (Math.pow(retention, -2) - 1);
  return Math.max(1, Math.round(raw));
}

function nextLeitnerBox(current: 1 | 2 | 3 | 4 | 5, rating: Rating): 1 | 2 | 3 | 4 | 5 {
  if (rating === 1) return 1;
  if (rating === 2) return current;
  if (rating === 3) return Math.min(5, current + 1) as 1 | 2 | 3 | 4 | 5;
  return Math.min(5, current + 2) as 1 | 2 | 3 | 4 | 5;
}

export function scheduleCard(prev: FsrsState, rating: Rating, now = Date.now()): FsrsState {
  const box = nextLeitnerBox(prev.leitnerBox, rating);

  // First review of a brand-new card
  if (prev.state === 'new' || prev.reps === 0) {
    const initStability = W.initStability[rating - 1] ?? 1;
    const initDifficulty = clamp(
      W.initDifficultyBase - Math.exp(W.initDifficultySlope * (rating - 1)) + 1,
      1,
      10
    );

    if (rating === 1) {
      return {
        stability: Number(initStability.toFixed(2)),
        difficulty: Number(initDifficulty.toFixed(2)),
        reps: 1,
        lapses: prev.lapses + 1,
        state: 'learning',
        leitnerBox: 1,
        lastReviewAt: now,
        dueAt: now + 10 * MINUTE_MS,
      };
    }

    const intervalDays = rating === 2 ? 0.5 : stabilityToIntervalDays(initStability);
    const dueAt = rating === 2 ? now + 12 * 60 * MINUTE_MS : now + intervalDays * DAY_MS;

    return {
      stability: Number(initStability.toFixed(2)),
      difficulty: Number(initDifficulty.toFixed(2)),
      reps: 1,
      lapses: prev.lapses,
      state: rating === 2 ? 'learning' : 'review',
      leitnerBox: box,
      lastReviewAt: now,
      dueAt,
    };
  }

  const elapsedDays = prev.lastReviewAt ? Math.max(0.01, (now - prev.lastReviewAt) / DAY_MS) : 1;
  const retrievability = computeRetrievability(elapsedDays, Math.max(0.1, prev.stability));

  // FSRS-5 difficulty update with mean reversion toward D0(3)
  const d0Good = W.initDifficultyBase - Math.exp(W.initDifficultySlope * 2) + 1;
  const rawDifficulty = prev.difficulty - W.difficultyDelta * (rating - 3);
  const nextDifficulty = clamp(
    W.meanReversion * d0Good + (1 - W.meanReversion) * rawDifficulty,
    1,
    10
  );

  if (rating === 1) {
    const forgetStability =
      W.forgetFactor *
      Math.pow(nextDifficulty, -W.forgetDifficultyExp) *
      (Math.pow(prev.stability + 1, W.forgetStabilityExp) - 1) *
      Math.exp((1 - retrievability) * W.forgetRetrievabilityWeight);

    const clampedStability = Number(clamp(forgetStability, 0.2, prev.stability).toFixed(2));
    return {
      stability: clampedStability,
      difficulty: Number(nextDifficulty.toFixed(2)),
      reps: prev.reps + 1,
      lapses: prev.lapses + 1,
      state: 'relearning',
      leitnerBox: 1,
      lastReviewAt: now,
      dueAt: now + 10 * MINUTE_MS,
    };
  }

  const modifier = rating === 2 ? W.hardPenalty : rating === 4 ? W.easyBonus : 1;
  const stabilityIncrease =
    Math.exp(W.recallGain) *
    (11 - nextDifficulty) *
    Math.pow(Math.max(0.1, prev.stability), -W.recallStabilityDecay) *
    (Math.exp((1 - retrievability) * W.recallRetrievabilityWeight) - 1) *
    modifier;

  const nextStability = Number(
    Math.max(prev.stability + 0.1, prev.stability * (1 + Math.max(0.05, stabilityIncrease))).toFixed(2)
  );
  const intervalDays = stabilityToIntervalDays(nextStability);

  return {
    stability: nextStability,
    difficulty: Number(nextDifficulty.toFixed(2)),
    reps: prev.reps + 1,
    lapses: prev.lapses,
    state: 'review',
    leitnerBox: box,
    lastReviewAt: now,
    dueAt: now + intervalDays * DAY_MS,
  };
}

export function previewIntervalLabel(prev: FsrsState, rating: Rating, now = Date.now()): string {
  const next = scheduleCard(prev, rating, now);
  const diffMs = Math.max(0, next.dueAt - now);
  const mins = Math.round(diffMs / MINUTE_MS);
  if (mins < 60) return `${mins} dk`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} sa`;
  const days = Math.max(1, Math.round(diffMs / DAY_MS));
  if (days < 30) return `${days} gün`;
  const months = Math.round(days / 30);
  return `${months} ay`;
}

export function isCardDue(state: FsrsState, now = Date.now()): boolean {
  return state.state === 'new' || state.dueAt <= now;
}
