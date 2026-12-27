import { describe, expect, it } from 'vitest';
import {
  accuracyToCismScaled,
  createInitialCatState,
  selectNextCatQuestion,
  thetaToCisspScaled,
  updateCatState,
} from '../src/lib/cat.js';
import { CISSP_QUESTIONS } from '../src/data/questionsCissp.js';

describe('CAT Adaptive Engine & Scaled Scoring', () => {
  it('increases theta and scaled score after correct responses and drops after incorrect', () => {
    const init = createInitialCatState();
    const q = CISSP_QUESTIONS[0];
    const up = updateCatState(init, q, true, 8, 16);
    const down = updateCatState(init, q, false, 8, 16);

    expect(up.theta).toBeGreaterThan(init.theta);
    expect(down.theta).toBeLessThan(init.theta);
    expect(thetaToCisspScaled(up.theta)).toBeGreaterThan(thetaToCisspScaled(down.theta));
  });

  it('clamps CISSP and CISM scaled scores inside official bounds', () => {
    expect(thetaToCisspScaled(10)).toBe(1000);
    expect(thetaToCisspScaled(-10)).toBe(200);
    expect(accuracyToCismScaled(100)).toBe(800);
    expect(accuracyToCismScaled(0)).toBe(200);
    expect(accuracyToCismScaled(50)).toBe(500);
  });

  it('selects unused items balancing difficulty proximity and domain coverage', () => {
    const used = new Set([CISSP_QUESTIONS[0].id]);
    const next = selectNextCatQuestion(CISSP_QUESTIONS, used, 1.1, {
      [CISSP_QUESTIONS[0].domainId]: 3,
    });
    expect(next).not.toBeNull();
    expect(used.has(next!.id)).toBe(false);
  });
});
