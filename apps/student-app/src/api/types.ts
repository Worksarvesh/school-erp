/** Shapes of the Student App's API responses (docs/api/student-auth.md, school-syllabus.md). */

export interface SignInResult {
  accessToken: string;
  /** Seconds. */
  accessTokenExpiresIn: number;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  user: { id: string; fullName: string };
  /** A temporary password: the app asks for a new one before anything else. */
  mustChangePassword: boolean;
}

export interface MeResponse {
  id: string;
  fullName: string;
  preferredLanguage: string;
  mustChangePassword: boolean;
  /** When the temporary password stops working (ISO), or null without one. */
  temporaryPasswordExpiresAt: string | null;
  /** Active memberships; a Student App account has the `student` role in one. */
  schools: { schoolId: string; roles: string[] }[];
}

/** How the guardian saved on the student record is related to them. */
export type GuardianRelation = 'father' | 'mother' | 'guardian';

export interface SchoolCard {
  id: string;
  name: string;
  code: string;
  city: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  /** Not stored yet: the app shows the school's initials. */
  logoUrl: string | null;
}

/** GET /v1/me/student (`student`). */
export interface StudentCard {
  id: string;
  fullName: string;
  admissionNumber: string;
  dateOfBirth: string | null;
  gender: 'male' | 'female' | 'other' | null;
  status: string;
  guardianName: string | null;
  guardianPhone: string | null;
  /** School contact data only (no parent account in V1). */
  guardianRelation: GuardianRelation | null;
  address: string | null;
  username: string | null;
  enrollment: {
    sectionId: string;
    rollNumber: number | null;
    className: string | null;
    sectionName: string | null;
    academicYearName: string | null;
  } | null;
  school: SchoolCard;
}

export interface MySyllabusChapter {
  id: string;
  sortOrder: number;
  section: string | null;
  chapterNo: string | null;
  title: string;
  /** One entry per topic, in order; empty when the school listed none. */
  topics: string[];
}

export interface MySyllabus {
  id: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string | null;
  publishedAt: string;
  chapters: MySyllabusChapter[];
}

/** Why `items` is empty; null when there are syllabi. */
export type MySyllabiReason =
  'not_a_student' | 'not_enrolled' | 'section_medium_not_set' | 'none_published' | null;

export interface MySyllabi {
  reason: MySyllabiReason;
  items: MySyllabus[];
}

/** One school calendar entry (GET /v1/schools/:schoolId/calendar-events, docs/api/5b-notices-holidays.md). */
export interface CalendarEntry {
  id: string;
  name: string;
  kind: 'public_holiday' | 'school_holiday' | 'vacation' | 'exam_break' | 'event';
  audience: 'whole_school' | 'students' | 'staff';
  /** YYYY-MM-DD */
  startsOn: string;
  endsOn: string;
  description: string | null;
}

/** The signed-in member's in-app notifications (GET /v1/schools/:schoolId/notifications). */
export interface MyNotifications {
  unread: number;
  items: {
    id: string;
    kind: string;
    title: string;
    body: string | null;
    readAt: string | null;
    createdAt: string;
  }[];
}
