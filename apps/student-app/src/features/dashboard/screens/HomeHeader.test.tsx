/// <reference types="jest" />
import { render, screen } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider } from '@school-erp/ui';
import { i18n } from '@/i18n';
import { studentApi } from '@/api/studentApi';
import { mockStudentCard } from '@/mock/account';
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

describe('Home header: school logo and default avatar', () => {
  afterEach(() => jest.mocked(studentApi.studentProfile).mockReset());

  it('shows the school icon and a male avatar for the sample student without a logo', async () => {
    jest.mocked(studentApi.studentProfile).mockResolvedValue(mockStudentCard);
    await renderHome();
    expect(await screen.findByTestId('avatar-male', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId('school-logo', { includeHiddenElements: true })).toBeNull();
    expect(studentApi.schoolLogo).not.toHaveBeenCalled();
  });

  it("shows the school's logo when it has one, and other for an unknown gender", async () => {
    const logoUrl = '/v1/schools/school-sunrise/logo?v=1';
    jest.mocked(studentApi.studentProfile).mockResolvedValue({
      ...mockStudentCard,
      gender: null,
      school: { ...mockStudentCard.school, logoUrl },
    });
    jest.mocked(studentApi.schoolLogo).mockResolvedValueOnce('data:image/png;base64,iVBORw==');
    await renderHome();
    expect(
      (await screen.findByTestId('school-logo', { includeHiddenElements: true })).props.source,
    ).toEqual({
      uri: 'data:image/png;base64,iVBORw==',
    });
    expect(studentApi.schoolLogo).toHaveBeenCalledWith(logoUrl);
    expect(screen.getByTestId('avatar-other', { includeHiddenElements: true })).toBeTruthy();
  });
});
