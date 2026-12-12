/// <reference types="jest" />
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useRouter } from 'expo-router';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider } from '@school-erp/ui';
import { i18n } from '@/i18n';
import { QUIZ_LENGTH } from '../mathQuiz';
import { MathQuizScreen } from './MathQuizScreen';
import { PuzzleScreen } from './PuzzleScreen';

// AUDIT.md finding 13: one real offline game; the other cards say "Coming soon" up front.
const wrap = (ui: React.ReactElement) => (
  <I18nextProvider i18n={i18n}>
    <ThemeProvider initialMode="light">{ui}</ThemeProvider>
  </I18nextProvider>
);

/** The right answer of the question on screen. */
function answer(): number {
  const [a, op, b] = String(screen.getByTestId('quiz-question').props.children).split(' ');
  const x = Number(a);
  const y = Number(b);
  return op === '+' ? x + y : op === '−' ? x - y : x * y;
}

it('plays ten questions and shows the score', async () => {
  await render(wrap(<MathQuizScreen />));
  for (let i = 1; i <= QUIZ_LENGTH; i++) {
    const right = answer();
    await fireEvent.press(screen.getByTestId(`quiz-choice-${right}`));
    expect(screen.getByText('Correct!')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('quiz-next'));
  }
  expect(screen.getByText(`You got ${QUIZ_LENGTH} of ${QUIZ_LENGTH}`)).toBeTruthy();
});

it('the Puzzle grid opens the quiz and badges the other games', async () => {
  await render(wrap(<PuzzleScreen />));
  expect(screen.queryByTestId('puzzle-soon-math')).toBeNull();
  expect(screen.getByTestId('puzzle-soon-sudoku')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('puzzle-math'));
  expect(useRouter().push).toHaveBeenCalledWith('/math-quiz');
});
