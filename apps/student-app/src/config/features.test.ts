/// <reference types="jest" />
import { TABS } from '../../app/(tabs)/_layout';
import { QUICK_ACTIONS } from '../features/dashboard/quickActions';
import { FEATURES, isRouteEnabled } from './features';

describe('V1 feature flag (off by default)', () => {
  it('keeps every out-of-V1 module off', () => {
    expect(Object.values(FEATURES).every((on) => !on)).toBe(true);
  });

  it('shows Home and Profile tabs only (Academic left the bar on main)', () => {
    expect(TABS.map((t) => t.name)).toEqual(['index', 'profile']);
  });

  it('hides the Assignments, Sports and Puzzle tiles and keeps Syllabus and Exam', () => {
    expect(QUICK_ACTIONS.map((a) => a.key)).toEqual([
      'timetable',
      'homework',
      'attendance',
      'syllabus',
      'exam',
    ]);
  });

  it('closes the routes of hidden modules, and screens under them', () => {
    for (const route of [
      '/messages',
      '/community/announcements',
      '/assignments',
      '/assignments/as-5',
      '/fees',
    ]) {
      expect(isRouteEnabled(route)).toBe(false);
    }
    for (const route of [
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
