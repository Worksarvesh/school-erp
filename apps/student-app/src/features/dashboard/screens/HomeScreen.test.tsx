/// <reference types="jest" />
import { fireEvent, render, screen } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider } from '@school-erp/ui';
import { i18n } from '@/i18n';
import { studentApi } from '@/api/studentApi';
import type * as StudentApiModule from '@/api/studentApi';
import { mockStudentCard } from '@/mock/account';
import { mockMySyllabi } from '@/mock/syllabus';
import { settle, withQueries } from '@/test-utils';
import { HomeScreen } from './HomeScreen';

const renderHome = async () => {
  await render(
    withQueries(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider initialMode="light">
          <HomeScreen />
        </ThemeProvider>
      </I18nextProvider>,
    ),
  );
  await settle();
};

describe('Home (layout of commit 6e5e646, real student)', () => {
  afterEach(() => jest.mocked(studentApi.studentProfile).mockClear());

  it('shows the school, greeting, class, hero card and the tiles in order', async () => {
    await renderHome();
    expect(screen.getByText(mockStudentCard.school.name)).toBeTruthy();
    expect(screen.getByText(/, Aarav!$/)).toBeTruthy();
    expect(screen.getByText(/ • Class 8-A$/)).toBeTruthy();
    expect(screen.getByTestId('home-hero')).toBeTruthy();
    expect(screen.getByText('Ready to Learn? ⭐')).toBeTruthy();
    expect(
      screen.getByText('Assignments, and upcoming events with your personalized dashboard.'),
    ).toBeTruthy();
    const tiles = screen
      .getAllByTestId(/^quick-/)
      .map((n) => (n.props as { testID: string }).testID);
    expect(tiles).toEqual([
      'quick-timetable',
      'quick-homework',
      'quick-attendance',
      'quick-assignments',
      'quick-syllabus',
      'quick-puzzle',
      'quick-exam',
    ]);
    expect(screen.getByTestId('school-notices')).toBeTruthy();
    expect(screen.getByTestId('events')).toBeTruthy(); // sample mode keeps the design's card
  });

  it('shows the error state with Retry when the account cannot be read, and retries', async () => {
    jest.mocked(studentApi.studentProfile).mockRejectedValueOnce(new Error('offline'));
    await renderHome();
    expect(screen.getByText('Could not load your details')).toBeTruthy();
    fireEvent.press(screen.getByText('Retry'));
    await settle();
    expect(studentApi.studentProfile).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('home-hero')).toBeTruthy();
  });
});

describe('studentApi: sample-data mode and live mode', () => {
  /** studentApi as loaded with or without EXPO_PUBLIC_API_URL, and the client GET it uses. */
  const load = (apiUrl: string | undefined) => {
    const saved = process.env.EXPO_PUBLIC_API_URL;
    if (apiUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = apiUrl;
    const get = jest.fn(async () => ({
      data: { student: { ...mockStudentCard, fullName: 'Live Student' } },
    }));
    let api!: typeof StudentApiModule.studentApi;
    jest.isolateModules(() => {
      jest.requireMock<{ apiClient: { get: typeof get } }>(
        '@school-erp/mobile-core',
      ).apiClient.get = get;
      api = jest.requireActual<typeof StudentApiModule>('@/api/studentApi').studentApi;
    });
    if (saved === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = saved;
    return { api, get };
  };

  it('without an API URL, serves the sample student and syllabi and calls no server', async () => {
    const { api, get } = load(undefined);
    await expect(api.studentProfile()).resolves.toEqual(mockStudentCard);
    await expect(api.mySyllabi('school-sunrise')).resolves.toEqual(mockMySyllabi);
    expect(get).not.toHaveBeenCalled();
  });

  it('with an API URL, reads the signed-in student from the API', async () => {
    const { api, get } = load('http://localhost:3000');
    await expect(api.studentProfile()).resolves.toMatchObject({ fullName: 'Live Student' });
    expect(get).toHaveBeenCalledWith('/v1/me/student');
  });

  it('reads the school logo with the session and returns it as a data URI (images only)', async () => {
    const { api, get } = load('http://localhost:3000');
    get.mockResolvedValueOnce({
      status: 200,
      headers: { 'content-type': 'image/png' },
      data: new Uint8Array([137, 80, 78, 71]).buffer,
    } as never);
    await expect(api.schoolLogo('/v1/schools/s1/logo?v=1')).resolves.toBe(
      'data:image/png;base64,iVBORw==',
    );
    expect(get).toHaveBeenCalledWith('/v1/schools/s1/logo?v=1', { responseType: 'arraybuffer' });
    get.mockResolvedValueOnce({ status: 204, headers: {}, data: new ArrayBuffer(0) } as never);
    await expect(api.schoolLogo('/v1/schools/s1/logo')).resolves.toBeNull();
  });
});
