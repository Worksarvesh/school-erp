/// <reference types="jest" />
import { makeQuestion } from './mathQuiz';

it('makes questions with a correct answer among four different, non-negative choices', () => {
  for (let i = 0; i < 500; i++) {
    const q = makeQuestion();
    const expected = q.op === '+' ? q.a + q.b : q.op === '−' ? q.a - q.b : q.a * q.b;
    expect(q.answer).toBe(expected);
    expect(q.answer).toBeGreaterThanOrEqual(0);
    expect(new Set(q.choices).size).toBe(4);
    expect(q.choices).toContain(q.answer);
    expect(q.choices.every((c) => Number.isInteger(c) && c >= 0)).toBe(true);
  }
});
