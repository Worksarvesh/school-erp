import { Role } from '../generated/prisma/enums.js';
import {
  APPROVERS,
  approversFor,
  canDecide,
  requesterRolesFor,
  seniorRole,
} from './approval-rules.js';

describe('approval rules (who decides a request)', () => {
  it.each([
    ['school_admin', ['vice_principal', 'principal']],
    ['teacher', ['vice_principal', 'principal']],
    ['non_teaching_staff', ['vice_principal', 'principal']],
    ['office_clerk', ['vice_principal', 'principal']],
    ['accountant', ['vice_principal', 'principal']],
    ['other_staff', ['vice_principal', 'principal']],
    ['vice_principal', ['principal']],
    ['principal', []],
  ] as const)('a request from %s is decided by %j', (requester, approvers) => {
    expect([...approversFor(requester)]).toEqual(approvers);
  });

  it('uses one approver set for every type: Vice Principal or Principal', () => {
    expect(APPROVERS).toEqual(['vice_principal', 'principal']);
  });

  it('sends an academic year to the Principal only, whoever asks', () => {
    expect([...approversFor('school_admin', 'academic_year')]).toEqual(['principal']);
    expect([...approversFor('vice_principal', 'academic_year')]).toEqual(['principal']);
    expect([...approversFor('principal', 'academic_year')]).toEqual([]);
    expect(canDecide('vice_principal', 'school_admin', 'academic_year')).toBe(false);
    expect(canDecide('vice_principal', 'school_admin', 'setup_change')).toBe(true);
  });

  it('never lets a Vice Principal decide a Vice Principal request', () => {
    expect(canDecide('vice_principal', 'vice_principal')).toBe(false);
    expect(canDecide('principal', 'vice_principal')).toBe(true);
  });

  it('never lets staff without an approver role decide', () => {
    for (const decider of Object.values(Role)) {
      if (decider === 'principal' || decider === 'vice_principal') {
        continue;
      }
      for (const requester of Object.values(Role)) {
        expect(canDecide(decider, requester), `${decider} -> ${requester}`).toBe(false);
      }
    }
  });

  it("lists the requester roles each approver sees (a Principal's own requests never wait)", () => {
    expect(requesterRolesFor('vice_principal')).not.toContain('vice_principal');
    expect(requesterRolesFor('vice_principal')).not.toContain('principal');
    expect(requesterRolesFor('vice_principal')).toContain('school_admin');
    expect(requesterRolesFor('principal')).toContain('vice_principal');
    expect(requesterRolesFor('principal')).not.toContain('principal');
    expect(requesterRolesFor('teacher')).toEqual([]);
  });

  it('acts as the most senior staff role a member holds; students and parents never', () => {
    expect(
      seniorRole([
        { id: 't', role: 'teacher' as Role },
        { id: 'v', role: 'vice_principal' as Role },
      ])?.id,
    ).toBe('v');
    expect(seniorRole([{ id: 's', role: 'student' as Role }])).toBeUndefined();
    expect(seniorRole([{ id: 'p', role: 'parent' as Role }])).toBeUndefined();
  });
});
