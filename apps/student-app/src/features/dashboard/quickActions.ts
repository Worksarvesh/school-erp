/* eslint-disable @typescript-eslint/no-require-imports -- React Native image assets are loaded with require() */
import type { Href } from 'expo-router';
import type { ImageSourcePropType } from 'react-native';
import { FEATURES } from '@/config/features';

export interface QuickAction {
  /** Also its label: dashboard:quick.<key>. */
  key:
    | 'timetable'
    | 'homework'
    | 'attendance'
    | 'assignments'
    | 'sports'
    | 'syllabus'
    | 'puzzle'
    | 'exam';
  /** 3D icon artwork from the approved design (assets/images/home). */
  image: ImageSourcePropType;
  /** Screen to open; undefined while the module has no screen yet. */
  href?: Href;
}

/** Placeholder screen for items in the designs that are not built in V1.2. */
export function comingSoon(title: string): Href {
  return { pathname: '/coming-soon', params: { title } };
}

/** Home quick actions, in the approved design order (4 per row). */
const ALL_QUICK_ACTIONS: readonly QuickAction[] = [
  {
    key: 'timetable',
    image: require('../../../assets/images/home/timetable.png'),
    href: '/timetable',
  },
  {
    key: 'homework',
    image: require('../../../assets/images/home/homework.png'),
    href: '/homework',
  },
  {
    key: 'attendance',
    image: require('../../../assets/images/home/attendance.png'),
    href: '/attendance',
  },
  {
    key: 'assignments',
    image: require('../../../assets/images/home/assignments.png'),
    href: '/assignments',
  },
  {
    key: 'sports',
    image: require('../../../assets/images/home/sports.png'),
    href: '/sports',
  },
  {
    key: 'syllabus',
    image: require('../../../assets/images/home/syllabus.png'),
    href: '/syllabus',
  },
  {
    key: 'puzzle',
    image: require('../../../assets/images/home/puzzle.png'),
    href: '/puzzle',
  },
  {
    key: 'exam',
    image: require('../../../assets/images/home/exam.png'),
    href: '/examinations',
  },
];

/** The tiles shown: Sports, Puzzle and Assignments only when their feature is on (out of V1). */
export const QUICK_ACTIONS = ALL_QUICK_ACTIONS.filter(
  (a) =>
    (a.key !== 'sports' || FEATURES.sports) &&
    (a.key !== 'puzzle' || FEATURES.puzzle) &&
    (a.key !== 'assignments' || FEATURES.assignments),
);

/** Greeting key (dashboard namespace) by local time of day. */
export function greetingFor(
  date: Date,
): 'greeting.morning' | 'greeting.afternoon' | 'greeting.evening' {
  const hour = date.getHours();
  if (hour < 12) return 'greeting.morning';
  if (hour < 17) return 'greeting.afternoon';
  return 'greeting.evening';
}
