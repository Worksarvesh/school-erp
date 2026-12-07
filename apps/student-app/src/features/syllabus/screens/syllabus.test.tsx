/// <reference types="jest" />
import { render, screen } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider } from '@school-erp/ui';
import { i18n } from '@/i18n';
import { mockMySyllabi, splitSubtopics } from '@/mock/syllabus';
import { useSession } from '@/state/session';
import { SyllabusChapterScreen } from './SyllabusChapterScreen';
import { SyllabusScreen, matchesSubject } from './SyllabusScreen';
import { SyllabusSubjectScreen, matchesChapter } from './SyllabusSubjectScreen';

const wrap = (ui: React.ReactElement) =>
  render(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider initialMode="light">{ui}</ThemeProvider>
    </I18nextProvider>,
  );
// The shared expo-router mock from jest.setup.ts; screens read params through it.
const router = jest.requireMock<{ useLocalSearchParams: () => Record<string, string> }>(
  'expo-router',
);
const params = (p: Record<string, string>) => {
  router.useLocalSearchParams = () => p;
};

describe('Syllabus (published chapters, no progress)', () => {
  const items = mockMySyllabi.items;
  afterEach(() => {
    mockMySyllabi.items = items;
    router.useLocalSearchParams = () => ({});
  });

  it('lists each published subject with its chapter count and no progress', async () => {
    useSession.setState({ role: 'student', isHydrated: true });
    await wrap(<SyllabusScreen />);
    expect(screen.getByText('Mathematics')).toBeTruthy();
    expect(screen.getByText('8 chapters')).toBeTruthy();
    expect(screen.queryByText(/%|Completed|In Progress|Teacher/)).toBeNull();
  });

  it.each([
    [
      'student',
      'Your school has not published the syllabus for your class yet. Check again later.',
    ],
    [
      'parent',
      "The school has not published the syllabus for your child's class yet. Check again later.",
    ],
  ] as const)('shows the not-published empty state to a %s', async (role, text) => {
    mockMySyllabi.items = [];
    useSession.setState({ role, isHydrated: true });
    await wrap(<SyllabusScreen />);
    expect(screen.getByTestId('syllabus-empty')).toBeTruthy();
    expect(screen.getByText('No syllabus yet')).toBeTruthy();
    expect(screen.getByText(text)).toBeTruthy();
  });

  it('shows the chapters in order with units, and a chapter its topics', async () => {
    params({ id: 'english' });
    await wrap(<SyllabusSubjectScreen />);
    expect(screen.getByText('Unit One')).toBeTruthy();
    expect(screen.getByText('Unit Two')).toBeTruthy();
    expect(screen.getByText('A Wonderful World')).toBeTruthy();
    expect(screen.getByText('3 topics')).toBeTruthy();

    params({ chapterId: 'mathematics-ch1' });
    await wrap(<SyllabusChapterScreen />);
    expect(screen.getByText('Chapter 1')).toBeTruthy();
    expect(screen.getByText('Number line')).toBeTruthy();

    params({ chapterId: 'mathematics-ch4' });
    await wrap(<SyllabusChapterScreen />);
    expect(screen.getByTestId('topics-none')).toBeTruthy();
  });

  it('searches subjects, chapters and topics', () => {
    const maths = items.find((s) => s.id === 'mathematics')!;
    expect(matchesSubject(maths, 'math')).toBe(true);
    expect(matchesSubject(maths, 'science')).toBe(false);
    expect(matchesChapter(maths.chapters[0]!, 'number line')).toBe(true);
    expect(splitSubtopics(' a, b ,,c ')).toEqual(['a', 'b', 'c']);
    expect(splitSubtopics(null)).toEqual([]);
  });
});
