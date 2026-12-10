/// <reference types="jest" />
import { fireEvent, render, screen } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider } from '@school-erp/ui';
import { i18n } from '@/i18n';
import { studentApi } from '@/api/studentApi';
import { mockMySyllabi } from '@/mock/syllabus';
import { settle, withQueries } from '@/test-utils';
import { SyllabusChapterScreen } from './SyllabusChapterScreen';
import { SyllabusScreen, matchesSubject } from './SyllabusScreen';
import { SyllabusSubjectScreen, matchesChapter } from './SyllabusSubjectScreen';

const wrap = async (ui: React.ReactElement) => {
  await render(
    withQueries(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider initialMode="light">{ui}</ThemeProvider>
      </I18nextProvider>,
    ),
  );
  await settle();
};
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
    jest.mocked(studentApi.mySyllabi).mockClear();
  });

  it('lists each published subject with its chapter count and no progress', async () => {
    await wrap(<SyllabusScreen />);
    expect(screen.getByText('Mathematics')).toBeTruthy();
    expect(screen.getByText('8 chapters')).toBeTruthy();
    expect(screen.queryByText(/%|Completed|In Progress|Teacher/)).toBeNull();
  });

  it('shows the not-published empty state to a student', async () => {
    mockMySyllabi.items = [];
    await wrap(<SyllabusScreen />);
    expect(screen.getByTestId('syllabus-empty')).toBeTruthy();
    expect(screen.getByText('No syllabus yet')).toBeTruthy();
    expect(
      screen.getByText(
        'Your school has not published the syllabus for your class yet. Check again later.',
      ),
    ).toBeTruthy();
  });

  it("reads the student's own syllabi, from the student's school", async () => {
    await wrap(<SyllabusScreen />);
    expect(studentApi.mySyllabi).toHaveBeenCalledWith('school-sunrise');
  });

  it('shows the load error with Retry when the API fails', async () => {
    jest.mocked(studentApi.mySyllabi).mockRejectedValueOnce(new Error('offline'));
    await wrap(<SyllabusScreen />);
    expect(screen.getByTestId('syllabus-error')).toBeTruthy();
    expect(screen.getByText('Could not load the syllabus')).toBeTruthy();
    params({ id: 'nope' });
    await wrap(<SyllabusSubjectScreen />);
    expect(screen.getByText('Subject not found')).toBeTruthy();
  });

  it('only chapters with topics open; the others have no chevron and do nothing', async () => {
    const push = jest
      .requireMock<{ useRouter: () => { push: jest.Mock } }>('expo-router')
      .useRouter().push;
    push.mockClear();
    params({ id: 'english' });
    await wrap(<SyllabusSubjectScreen />);
    expect(screen.getByTestId('chapter-english-ch1').props.accessibilityRole).toBeUndefined();
    fireEvent.press(screen.getByTestId('chapter-english-ch1'));
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByTestId('chapter-english-ch2').props.accessibilityRole).toBe('button');
    fireEvent.press(screen.getByTestId('chapter-english-ch2'));
    expect(push).toHaveBeenCalledWith({
      pathname: '/syllabus/chapter/[chapterId]',
      params: { chapterId: 'english-ch2' },
    });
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
    expect(matchesChapter(maths.chapters[0]!, 'zzz')).toBe(false);
  });
});
