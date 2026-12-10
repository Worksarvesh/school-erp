/* eslint-disable @typescript-eslint/no-require-imports -- React Native image assets are loaded with require() */
import type { Href } from 'expo-router';
import type { ImageSourcePropType } from 'react-native';

export interface HeroSlide {
  /** Text keys: dashboard:hero.slides.<key>.title / .subtitle (welcome uses hero.title / subtitle). */
  key:
    | 'welcome'
    | 'homework'
    | 'assignments'
    | 'attendance'
    | 'timetable'
    | 'exams'
    | 'syllabus'
    | 'notices'
    | 'events'
    | 'results';
  image: ImageSourcePropType;
  /** Screen opened when the slide is tapped (the welcome slide only informs). */
  href?: Href;
}

/** The Home carousel: ten slides, in this order, looping. */
export const HERO_SLIDES: readonly HeroSlide[] = [
  { key: 'welcome', image: require('../../../assets/images/home/hero.png') },
  {
    key: 'homework',
    image: require('../../../assets/images/home/homework.png'),
    href: '/homework',
  },
  {
    key: 'assignments',
    image: require('../../../assets/images/home/assignments.png'),
    href: '/assignments',
  },
  {
    key: 'attendance',
    image: require('../../../assets/images/home/attendance.png'),
    href: '/attendance',
  },
  {
    key: 'timetable',
    image: require('../../../assets/images/home/timetable.png'),
    href: '/timetable',
  },
  {
    key: 'exams',
    image: require('../../../assets/images/home/exam.png'),
    href: '/examinations/timetable',
  },
  {
    key: 'syllabus',
    image: require('../../../assets/images/home/syllabus.png'),
    href: '/syllabus',
  },
  {
    key: 'notices',
    image: require('../../../assets/images/home/notices.png'),
    href: '/notices',
  },
  { key: 'events', image: require('../../../assets/home/events.png'), href: '/events' },
  {
    key: 'results',
    image: require('../../../assets/home/gradcap.png'),
    href: '/examinations/results',
  },
];

/** Time each slide stays before the carousel moves on by itself. */
export const AUTO_ADVANCE_MS = 4000;
/** After the student swipes or touches it, auto-advance waits this long. */
export const RESUME_AFTER_MS = 8000;
