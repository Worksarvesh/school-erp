/**
 * MOCK DATA ONLY for the Events screen (no API exists yet). Dates are set relative to today so
 * the screen always shows both upcoming and past events.
 */

export interface MockEvent {
  id: string;
  title: string;
  description: string;
  date: Date;
  /** Minutes from midnight. */
  start: number;
  venue: string;
}

const at = (h: number, m = 0) => h * 60 + m;

function dayFrom(today: Date, offset: number): Date {
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
}

export function mockEvents(today: Date = new Date()): MockEvent[] {
  const e = (
    id: string,
    offset: number,
    start: number,
    title: string,
    venue: string,
    description: string,
  ): MockEvent => ({ id, title, description, date: dayFrom(today, offset), start, venue });
  return [
    e(
      'ev-1',
      6,
      at(9, 30),
      'Science Exhibition',
      'School Hall',
      'Students of classes 6 to 10 show their working models and projects. Parents are welcome.',
    ),
    e(
      'ev-2',
      14,
      at(8),
      'Annual Sports Day',
      'School Ground',
      'Races, relay and team games for all houses. Wear your house colour T-shirt and sports shoes.',
    ),
    e(
      'ev-3',
      21,
      at(10),
      'Parent-Teacher Meeting',
      'Classrooms',
      'Meet your class teacher to talk about progress. Please bring the student diary.',
    ),
    e(
      'ev-4',
      40,
      at(17),
      'Annual Day Celebration',
      'Auditorium',
      'Dance, music and drama by our students, followed by prizes for the year.',
    ),
    e(
      'ev-5',
      -18,
      at(11),
      "Teachers' Day Programme",
      'Auditorium',
      'Students thanked their teachers with songs, skits and a small tribute.',
    ),
    e(
      'ev-6',
      -45,
      at(9),
      'Inter-School Quiz',
      'School Hall',
      'Our team of five reached the final round. Well done to everyone who took part!',
    ),
  ];
}
