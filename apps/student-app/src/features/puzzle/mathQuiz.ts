/** Offline Maths quiz (AUDIT.md finding 13): generated sums, nothing stored, no network. */
export type Op = '+' | '−' | '×';

export interface MathQuestion {
  a: number;
  b: number;
  op: Op;
  answer: number;
  /** Four different whole numbers, the answer among them. */
  choices: number[];
}

export const QUIZ_LENGTH = 10;

const int = (rand: () => number, min: number, max: number) =>
  min + Math.floor(rand() * (max - min + 1));

/** One question: addition up to 50 + 50, subtraction with a result of 0 or more, tables to 10. */
export function makeQuestion(rand: () => number = Math.random): MathQuestion {
  const op: Op = (['+', '−', '×'] as const)[int(rand, 0, 2)]!;
  let a: number;
  let b: number;
  if (op === '×') {
    a = int(rand, 2, 10);
    b = int(rand, 2, 10);
  } else {
    a = int(rand, 1, 50);
    b = int(rand, 1, 50);
    if (op === '−' && b > a) [a, b] = [b, a];
  }
  const answer = op === '+' ? a + b : op === '−' ? a - b : a * b;
  const choices = new Set([answer]);
  for (let step = 1; choices.size < 4; step++) {
    const near = answer + (rand() < 0.5 ? -step : step) * int(rand, 1, 3);
    if (near >= 0) choices.add(near);
  }
  const list = [...choices];
  for (let i = list.length - 1; i > 0; i--) {
    const j = int(rand, 0, i);
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return { a, b, op, answer, choices: list };
}
