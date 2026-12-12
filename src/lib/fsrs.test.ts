import { describe, expect, it } from 'vitest';
import {
  computeRetrievability,
  createInitialFsrsState,
  isCardDue,
  previewIntervalLabel,
  scheduleCard,
} from './fsrs';

describe('FSRS-5 + Leitner scheduler', () => {
  const fixedNow = Date.UTC(2026, 11, 12, 12, 0, 0);

  it('creates new card due immediately in Leitner box 1', () => {
    const state = createInitialFsrsState(fixedNow);
    expect(state.state).toBe('new');
    expect(state.leitnerBox).toBe(1);
    expect(isCardDue(state, fixedNow)).toBe(true);
  });

  it('schedules increasing intervals across Tekrar < Zor < İyi < Kolay', () => {
    const initial = createInitialFsrsState(fixedNow);
    const again = scheduleCard(initial, 1, fixedNow);
    const hard = scheduleCard(initial, 2, fixedNow);
    const good = scheduleCard(initial, 3, fixedNow);
    const easy = scheduleCard(initial, 4, fixedNow);

    expect(again.dueAt).toBeLessThan(hard.dueAt);
    expect(hard.dueAt).toBeLessThan(good.dueAt);
    expect(good.dueAt).toBeLessThan(easy.dueAt);

    expect(again.leitnerBox).toBe(1);
    expect(again.lapses).toBe(1);
    expect(good.leitnerBox).toBe(2);
    expect(easy.leitnerBox).toBe(3);
    expect(isCardDue(good, fixedNow + 1000)).toBe(false);
  });

  it('grows stability on consecutive Good recalls and resets Leitner box on lapse', () => {
    let state = createInitialFsrsState(fixedNow);
    state = scheduleCard(state, 3, fixedNow);
    const afterFirstGood = state.stability;

    const threeDaysLater = fixedNow + 3 * 24 * 60 * 60 * 1000;
    state = scheduleCard(state, 3, threeDaysLater);
    expect(state.stability).toBeGreaterThan(afterFirstGood);
    expect(state.leitnerBox).toBe(3);

    const tenDaysLater = threeDaysLater + 10 * 24 * 60 * 60 * 1000;
    const lapsed = scheduleCard(state, 1, tenDaysLater);
    expect(lapsed.state).toBe('relearning');
    expect(lapsed.leitnerBox).toBe(1);
    expect(lapsed.lapses).toBe(1);
    expect(lapsed.stability).toBeLessThanOrEqual(state.stability);
  });

  it('computes monotonically decreasing retrievability over time and readable Turkish labels', () => {
    const r1 = computeRetrievability(1, 5);
    const r5 = computeRetrievability(5, 5);
    const r20 = computeRetrievability(20, 5);
    expect(r1).toBeGreaterThan(r5);
    expect(r5).toBeGreaterThan(r20);

    const initial = createInitialFsrsState(fixedNow);
    expect(previewIntervalLabel(initial, 1, fixedNow)).toBe('10 dk');
    expect(previewIntervalLabel(initial, 3, fixedNow)).toMatch(/gün|sa/);
  });
});
