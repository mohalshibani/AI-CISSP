import { describe, expect, it } from 'vitest';
import { calculateNextSm2, isCardDue, isCardMastered } from '../src/lib/sm2.js';

describe('SM-2 spaced repetition algorithm', () => {
  const baseDate = new Date('2026-12-27T12:00:00Z');

  it('schedules Again rating for ~10 minutes and resets repetitions', () => {
    const first = calculateNextSm2(undefined, 3, 'c1', baseDate);
    expect(first.repetitions).toBe(1);
    const lapse = calculateNextSm2(first, 1, 'c1', baseDate);
    expect(lapse.repetitions).toBe(0);
    expect(lapse.interval).toBe(0);
    const diffMinutes =
      (new Date(lapse.nextReviewAt).getTime() - baseDate.getTime()) / (1000 * 60);
    expect(Math.round(diffMinutes)).toBe(10);
    expect(lapse.easeFactor).toBeLessThan(first.easeFactor);
  });

  it('advances intervals across Good ratings and marks card mastered', () => {
    const r1 = calculateNextSm2(undefined, 3, 'c2', baseDate);
    expect(r1.interval).toBe(1);
    expect(isCardMastered(r1)).toBe(false);

    const r2 = calculateNextSm2(r1, 3, 'c2', baseDate);
    expect(r2.interval).toBe(6);
    expect(isCardMastered(r2)).toBe(true);

    const r3 = calculateNextSm2(r2, 4, 'c2', baseDate);
    expect(r3.interval).toBeGreaterThan(r2.interval);
  });

  it('treats unseen cards as due and future cards as not due', () => {
    expect(isCardDue(undefined, baseDate)).toBe(true);
    const r1 = calculateNextSm2(undefined, 3, 'c3', baseDate);
    expect(isCardDue(r1, baseDate)).toBe(false);
    const later = new Date('2026-12-29T12:00:00Z');
    expect(isCardDue(r1, later)).toBe(true);
  });
});
