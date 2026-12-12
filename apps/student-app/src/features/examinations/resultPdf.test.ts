/// <reference types="jest" />
import type { TFunction } from 'i18next';
import { mockExamResults } from '@/mock/exams';
import { resultHtml } from './resultPdf';

// AUDIT.md finding 12: the report card names the student's own school, not the sample one.
it('prints the school name it is given', () => {
  const html = resultHtml(
    mockExamResults[0]!,
    { max: 100, obtained: 80, percent: 80 },
    ((k: string) => k) as unknown as TFunction<'exams'>,
    {
      fullName: 'Asha Patil',
      rollNumber: 3,
      className: '5',
      section: 'A',
      schoolName: 'Real School',
    },
  );
  expect(html).toContain('Real School');
  expect(html).not.toContain('St. Joseph High School');
});
