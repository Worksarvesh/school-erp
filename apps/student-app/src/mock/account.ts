import type { SchoolCard, StudentCard } from '@/api/types';

/**
 * A sample GET /v1/me/student answer: tests, and the app in sample-data mode (no API URL).
 */
const school = (id: string, name: string): SchoolCard => ({
  id,
  name,
  code: 'SCH0001',
  city: 'Pune',
  contactPhone: '+912012345678',
  contactEmail: 'office@school.test',
  logoUrl: null,
});

export const mockStudentCard: StudentCard = {
  id: 'student-aarav',
  fullName: 'Aarav Sharma',
  admissionNumber: 'ADM-1001',
  dateOfBirth: '2013-04-12',
  gender: 'male',
  status: 'active',
  guardianName: 'Rakesh Sharma',
  guardianPhone: '+919876543210',
  guardianRelation: 'father',
  address: null,
  username: 'sch0001s0001',
  enrollment: {
    sectionId: 'section-8a',
    rollNumber: 12,
    className: 'Class 8',
    sectionName: 'A',
    academicYearName: '2026-27',
  },
  school: school('school-sunrise', 'Sunrise Public School'),
};
