/// <reference types="jest" />
import { TABS } from '../../app/(tabs)/_layout';
import { QUICK_ACTIONS } from '../features/dashboard/quickActions';
import { FEATURES, isRouteEnabled } from './features';

describe('Student App feature flags (V1 testing, 2026-12-09)', () => {
  it('turns on fees, puzzle, community and assignments; sports and career stay off', () => {
    expect(FEATURES).toEqual({
      fees: true,
      puzzle: true,
      sports: false,
      community: true,
      assignments: true,
      career: false,
    });
  });

  it('shows the Home, Community, Fees and Profile tabs, in that order', () => {
    expect(TABS.map((t) => t.name)).toEqual(['index', 'messages', 'fees', 'profile']);
  });

  it('shows the tiles of commit 6e5e646 without Sports', () => {
    expect(QUICK_ACTIONS.map((a) => a.key)).toEqual([
      'timetable',
      'homework',
      'attendance',
      'assignments',
      'syllabus',
      'puzzle',
      'exam',
    ]);
  });

  it('closes only the routes of modules that are off, and screens under them', () => {
    expect(isRouteEnabled('/sports')).toBe(false);
    for (const route of [
      '/messages',
      '/community/announcements',
      '/assignments',
      '/assignments/as-5',
      '/fees',
      '/puzzle',
      '/homework/hw-1',
      '/attendance',
      '/notices',
      '/syllabus',
      '/examinations',
    ]) {
      expect(isRouteEnabled(route)).toBe(true);
    }
  });
});
