/// <reference types="jest" />
import { i18n } from '@/i18n';
import { classParts } from './account';
import type { StudentCard } from './types';

const card = (className: string) =>
  ({
    enrollment: { className, sectionName: 'A', rollNumber: 1, academicYearName: '2026-27' },
  }) as unknown as StudentCard;

describe('classParts for pre-primary classes', () => {
  afterEach(() => i18n.changeLanguage('en'));

  it('translates Nursery, LKG, UKG (and KG1, KG2) and flags them', async () => {
    expect(classParts(card('Nursery'))).toMatchObject({ className: 'Nursery', pre: 'nursery' });
    expect(classParts(card('KG1'))).toMatchObject({ className: 'LKG', pre: 'lkg' });
    expect(classParts(card('KG 2'))).toMatchObject({ className: 'UKG', pre: 'ukg' });
    await i18n.changeLanguage('hi');
    expect(classParts(card('Nursery')).className).toBe('नर्सरी');
    await i18n.changeLanguage('mr');
    expect(classParts(card('LKG')).className).toBe('एलकेजी');
  });

  it('leaves numbered classes alone', () => {
    expect(classParts(card('Class 8'))).toMatchObject({ className: '8', pre: null });
  });
});
