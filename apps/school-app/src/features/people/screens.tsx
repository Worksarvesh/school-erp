import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  STAFF_TYPE_LABEL,
  sectionLabel,
  studentSection,
  useDesignations,
  useSchoolMutation,
  useSections,
  useStaff,
  useStudent,
  useStudents,
} from '@/core/api/queries';
import { staffApi, studentsApi, type StaffInput, type StudentInput } from '@/core/api/services';
import { errorMessage } from '@/core/api/http';
import type { Credentials, StaffMember, StaffType, Student } from '@/core/api/types';
import { usePermission } from '@/core/permissions';
import { useDb } from '@/core/local/db';
import { useSession } from '@/state/session';
import {
  Avatar,
  Badge,
  Banner,
  Button,
  Buttons,
  Card,
  Chips,
  DateField,
  Empty,
  Field,
  Input,
  KeyValues,
  Loading,
  Row,
  SearchBar,
  Section as Sec,
  Segments,
  Select,
  StatusBadge,
  T,
  confirm,
  fmtDate,
  toast,
  today,
} from '@/ui';
import { Screen } from '@/shell/Screen';
import { CredentialsSheet } from '@/shell/shared';
import { useLookups } from '@/shell/hooks';

type Mode = 'students' | 'teaching' | 'non_teaching' | 'leadership';

/** People tab (Principal, Admin): students and staff with search, filters and add buttons. */
export function PeopleTab() {
  const router = useRouter();
  const { mode: initial } = useLocalSearchParams<{ mode?: Mode }>();
  const [mode, setMode] = useState<Mode>(initial ?? 'students');
  const [q, setQ] = useState('');
  const [section, setSection] = useState('all');
  const students = useStudents();
  const staff = useStaff();
  const sections = useSections();
  const canAddStudents = usePermission('students.manage');
  const canAddStaff = usePermission('staff.manage');
  const canLeaders = usePermission('staff.leadership.manage');

  const shownStudents = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (students.data ?? [])
      .filter(
        (s) =>
          section === 'all' ||
          (section === 'none' ? !s.enrollment : s.enrollment?.sectionId === section),
      )
      .filter(
        (s) =>
          !needle ||
          s.fullName.toLowerCase().includes(needle) ||
          s.admissionNumber.toLowerCase().includes(needle) ||
          (s.username ?? '').toLowerCase().includes(needle),
      )
      .sort(
        (a, b) =>
          (a.enrollment?.rollNumber ?? 999) - (b.enrollment?.rollNumber ?? 999) ||
          a.fullName.localeCompare(b.fullName),
      );
  }, [students.data, q, section]);

  const types: Record<Mode, StaffType[]> = {
    students: [],
    teaching: ['teaching'],
    non_teaching: ['non_teaching'],
    leadership: ['admin', 'vice_principal'],
  };
  const shownStaff = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (staff.data ?? [])
      .filter((s) => types[mode].includes(s.staffType))
      .filter(
        (s) =>
          !needle ||
          s.fullName.toLowerCase().includes(needle) ||
          (s.username ?? '').toLowerCase().includes(needle),
      )
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [staff.data, q, mode]);

  const counts = {
    students: students.data?.length ?? 0,
    teaching: staff.data?.filter((s) => s.staffType === 'teaching').length ?? 0,
    non_teaching: staff.data?.filter((s) => s.staffType === 'non_teaching').length ?? 0,
    leadership:
      staff.data?.filter((s) => s.staffType === 'admin' || s.staffType === 'vice_principal')
        .length ?? 0,
  };
  const loading = mode === 'students' ? students.isLoading : staff.isLoading;
  const error = mode === 'students' ? students.error : staff.error;

  const addLabel =
    mode === 'students'
      ? 'Add student'
      : mode === 'teaching'
        ? 'Add teacher'
        : mode === 'non_teaching'
          ? 'Add non-teaching staff'
          : 'Add Admin or Vice Principal';
  const canAdd =
    mode === 'students' ? canAddStudents : mode === 'leadership' ? canLeaders : canAddStaff;

  return (
    <Screen
      title="People"
      sub={`${counts.students.toLocaleString('en-IN')} students · ${counts.teaching + counts.non_teaching + counts.leadership} staff`}
      tab
      onRefresh={() => void (mode === 'students' ? students.refetch() : staff.refetch())}
      refreshing={students.isRefetching || staff.isRefetching}
      dock={
        canAdd ? (
          <Button
            label={addLabel}
            icon="userplus"
            testID="people-add"
            onPress={() =>
              router.push(
                mode === 'students'
                  ? '/people/student-form'
                  : {
                      pathname: '/people/staff-form',
                      params: { type: mode === 'leadership' ? 'admin' : mode },
                    },
              )
            }
          />
        ) : undefined
      }
    >
      <Chips
        value={mode}
        onChange={(m) => {
          setMode(m);
          setQ('');
        }}
        items={[
          { value: 'students', label: 'Students', count: counts.students },
          { value: 'teaching', label: 'Teaching', count: counts.teaching },
          { value: 'non_teaching', label: 'Non-teaching', count: counts.non_teaching },
          { value: 'leadership', label: 'Admin & VP', count: counts.leadership },
        ]}
      />
      <SearchBar
        value={q}
        onChange={setQ}
        placeholder={mode === 'students' ? 'Name, admission no. or username' : 'Name or username'}
      />
      {mode === 'students' ? (
        <Select
          value={section}
          onChange={setSection}
          title="Section"
          options={[
            { value: 'all', label: 'All sections' },
            ...(sections.data ?? []).map((s) => ({
              value: s.id,
              label: `Class ${sectionLabel(s)}`,
              desc: `${s.studentCount} students`,
            })),
            { value: 'none', label: 'Not in a section yet' },
          ]}
        />
      ) : null}
      <View style={{ height: 12 }} />
      {error ? <Banner tone="bad" text={errorMessage(error)} /> : null}
      {loading ? (
        <Loading />
      ) : mode === 'students' ? (
        shownStudents.length ? (
          <Card>
            {shownStudents.slice(0, 300).map((s, i) => (
              <Row
                key={s.id}
                avatar={s.fullName}
                title={s.fullName}
                desc={`${studentSection(s)}${s.enrollment?.rollNumber ? `, roll ${s.enrollment.rollNumber}` : ''} · ${s.admissionNumber}`}
                end={s.status === 'active' ? undefined : <StatusBadge status={s.status} />}
                last={i === Math.min(shownStudents.length, 300) - 1}
                onPress={() => router.push(`/people/student/${s.id}`)}
              />
            ))}
          </Card>
        ) : (
          <Empty text={q ? 'No student matches.' : 'No students yet.'} icon="users" />
        )
      ) : shownStaff.length ? (
        <Card>
          {shownStaff.map((s, i) => (
            <Row
              key={s.id}
              avatar={s.fullName}
              title={s.fullName}
              desc={s.designation?.name ?? STAFF_TYPE_LABEL[s.staffType]}
              end={
                s.status === 'active' ? (
                  <T size={12} tone="mut">
                    {s.username}
                  </T>
                ) : (
                  <StatusBadge status={s.status} />
                )
              }
              last={i === shownStaff.length - 1}
              onPress={() => router.push(`/people/staff/${s.id}`)}
            />
          ))}
        </Card>
      ) : (
        <Empty text={q ? 'Nobody matches.' : 'Nobody here yet.'} icon="users" />
      )}
    </Screen>
  );
}

// Student -----------------------------------------------------------------------------------------

export function StudentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const student = useStudent(id);
  const canManage = usePermission('students.manage');
  const canReset = usePermission('credentials.reset');
  const [creds, setCreds] = useState<Credentials | null>(null);
  const reset = useSchoolMutation(
    (s, _: void) => studentsApi(s).resetPassword(id, 'Requested by the school'),
    ['students'],
  );
  const attendance = useDb((db) => db.attendance);
  const marks = useDb((db) => db.marks);
  const exams = useDb((db) => db.exams);
  const { subjectName } = useLookups();

  const stats = useMemo(() => {
    const st = student.data;
    if (!st?.enrollment || !attendance) return null;
    const sheets = Object.values(attendance[st.enrollment.sectionId] ?? {});
    const mine = sheets.map((sh) => sh.marks[st.id]).filter(Boolean);
    const present = mine.filter((m) => m === 'P' || m === 'L').length;
    return {
      days: mine.length,
      pct: mine.length ? Math.round((present * 100) / mine.length) : null,
      absent: mine.filter((m) => m === 'A').length,
    };
  }, [student.data, attendance]);

  const results = useMemo(() => {
    const st = student.data;
    if (!st?.enrollment || !marks || !exams) return [];
    return exams
      .filter((e) => e.status === 'published' || e.status === 'results_pending')
      .map((e) => {
        const bySubject = marks[e.id]?.[st.enrollment!.sectionId] ?? {};
        const rows = Object.entries(bySubject).map(([subId, sheet]) => ({
          subject: subjectName(subId),
          value: sheet.values[st.id] ?? null,
          max: e.papers.find((p) => p.subjectId === subId)?.maxMarks ?? 25,
        }));
        const got = rows.reduce((a, r) => a + (r.value ?? 0), 0);
        const max = rows.reduce((a, r) => a + r.max, 0);
        return { exam: e, rows, pct: max ? Math.round((got * 100) / max) : null };
      })
      .filter((r) => r.rows.length);
  }, [student.data, marks, exams, subjectName]);

  const latestResult = [...results].reverse().find((r) => r.exam.status === 'published');

  if (student.isLoading)
    return (
      <Screen title="Student">
        <Loading />
      </Screen>
    );
  if (!student.data)
    return (
      <Screen title="Student">
        <Banner tone="bad" text={errorMessage(student.error, 'Student not found.')} />
      </Screen>
    );
  const s = student.data;
  return (
    <Screen
      title={s.fullName}
      sub={studentSection(s)}
      dock={
        canManage ? (
          <Buttons>
            <Button
              label="Edit"
              variant="outline"
              icon="pen"
              onPress={() =>
                router.push({ pathname: '/people/student-form', params: { id: s.id } })
              }
            />
            <Button
              label="Change section"
              icon="swap"
              onPress={() => router.push({ pathname: '/people/enrol', params: { id: s.id } })}
            />
          </Buttons>
        ) : undefined
      }
    >
      <Card pad style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar name={s.fullName} size={56} />
        <View style={{ flex: 1 }}>
          <T serif size={20}>
            {s.fullName}
          </T>
          <T tone="mut">
            {studentSection(s)}
            {s.enrollment?.rollNumber ? ` · Roll ${s.enrollment.rollNumber}` : ''}
          </T>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
            <StatusBadge status={s.status} />
          </View>
        </View>
      </Card>
      {stats?.pct != null ? (
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
          <Card pad style={{ flex: 1, marginBottom: 0 }}>
            <T serif size={24}>
              {stats.pct}%
            </T>
            <T size={12} tone="mut">
              Attendance, last {stats.days} days
            </T>
          </Card>
          <Card pad style={{ flex: 1, marginBottom: 0 }}>
            <T serif size={24}>
              {latestResult?.pct != null ? `${latestResult.pct}%` : '—'}
            </T>
            <T size={12} tone="mut">
              {latestResult ? latestResult.exam.name : 'No results yet'}
            </T>
          </Card>
        </View>
      ) : null}
      <Sec title="Details" />
      <KeyValues
        items={[
          ['Admission number', s.admissionNumber],
          ['Username', s.username ?? '—'],
          ['Date of birth', fmtDate(s.dateOfBirth)],
          ['Gender', s.gender ? s.gender[0]!.toUpperCase() + s.gender.slice(1) : '—'],
          ['Guardian', s.guardianName ?? '—'],
          ['Guardian mobile', s.guardianPhone ?? '—'],
          ['Address', s.address ?? '—'],
          ['Admitted', fmtDate(s.admittedAt.slice(0, 10))],
        ]}
      />
      {results.length ? (
        <>
          <Sec title="Results" />
          {results.map((r) => (
            <Card key={r.exam.id} pad>
              <View
                style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}
              >
                <T weight="700">{r.exam.name}</T>
                <T weight="700" tone={r.pct != null && r.pct < 40 ? 'bad' : 'ok'}>
                  {r.pct}%
                </T>
              </View>
              {r.rows.map((row) => (
                <View
                  key={row.subject}
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    paddingVertical: 3,
                  }}
                >
                  <T tone="mut">{row.subject}</T>
                  <T weight="600">
                    {row.value ?? '—'} / {row.max}
                  </T>
                </View>
              ))}
              {r.exam.status !== 'published' ? (
                <T size={12} tone="warn" style={{ marginTop: 6 }}>
                  Not published to students yet
                </T>
              ) : null}
            </Card>
          ))}
        </>
      ) : null}
      {canReset ? (
        <>
          <Sec title="Sign-in" />
          <Card>
            <Row
              icon="key"
              title="Reset password"
              desc="Issue a new temporary password. The old one stops working."
              onPress={async () => {
                if (
                  !(await confirm({
                    title: 'Reset password?',
                    text: `${s.fullName} must use the new temporary password to sign in.`,
                    confirm: 'Reset',
                  }))
                )
                  return;
                try {
                  setCreds((await reset.mutateAsync()).credentials);
                } catch (e) {
                  toast(errorMessage(e), 'bad');
                }
              }}
            />
          </Card>
        </>
      ) : null}
      <CredentialsSheet
        credentials={creds}
        name={s.fullName}
        title="New temporary password"
        onClose={() => setCreds(null)}
      />
    </Screen>
  );
}

export function StudentFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editing = useStudent(id ?? '');
  const sections = useSections();
  const existing = id ? editing.data : undefined;
  const [f, setF] = useState<Partial<StudentInput> & { status?: Student['status'] }>({});
  const v = { ...existingToInput(existing), ...f };
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [created, setCreated] = useState<{ name: string; credentials: Credentials } | null>(null);
  const create = useSchoolMutation(
    (s, b: StudentInput) => studentsApi(s).create(b),
    ['students', 'sections'],
  );
  const save = useSchoolMutation(
    (s, b: Parameters<ReturnType<typeof studentsApi>['update']>[1]) =>
      studentsApi(s).update(id!, b),
    ['students', 'student'],
  );
  const set = (k: string, value: unknown) => setF((x) => ({ ...x, [k]: value }));

  if (id && editing.isLoading)
    return (
      <Screen title="Edit student">
        <Loading />
      </Screen>
    );

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!v.fullName?.trim()) e.fullName = 'Enter the student’s name.';
    if (!id && !v.admissionNumber?.trim()) e.admissionNumber = 'Enter the admission number.';
    if (v.guardianPhone && !/^[6-9]\d{9}$/.test(v.guardianPhone.replace(/\D/g, '').slice(-10)))
      e.guardianPhone = 'Enter a 10-digit mobile number.';
    setErrors(e);
    if (Object.keys(e).length) return;
    try {
      if (id) {
        await save.mutateAsync({
          fullName: v.fullName,
          dateOfBirth: v.dateOfBirth || undefined,
          gender: v.gender,
          guardianName: v.guardianName || undefined,
          guardianPhone: v.guardianPhone || undefined,
          address: v.address || undefined,
          status: v.status,
        });
        toast('Student updated');
        router.back();
      } else {
        const res = await create.mutateAsync({
          fullName: v.fullName!.trim(),
          admissionNumber: v.admissionNumber!.trim(),
          dateOfBirth: v.dateOfBirth || undefined,
          gender: v.gender,
          guardianName: v.guardianName?.trim() || undefined,
          guardianPhone: v.guardianPhone?.trim() || undefined,
          address: v.address?.trim() || undefined,
          sectionId: v.sectionId || undefined,
          rollNumber: v.rollNumber || undefined,
        });
        setCreated({ name: res.student.fullName, credentials: res.credentials });
      }
    } catch (err) {
      setErrors({ form: errorMessage(err) });
    }
  };

  return (
    <Screen
      title={id ? 'Edit student' : 'Add student'}
      sub={id ? existing?.fullName : 'Admission creates the student’s app account'}
      dock={
        <Button
          label={id ? 'Save changes' : 'Add student'}
          onPress={() => void submit()}
          loading={create.isPending || save.isPending}
          testID="student-save"
        />
      }
    >
      {errors.form ? <Banner tone="bad" text={errors.form} /> : null}
      <Field label="Full name" required error={errors.fullName}>
        <Input
          value={v.fullName ?? ''}
          onChange={(x) => set('fullName', x)}
          autoCapitalize="words"
          error={!!errors.fullName}
          testID="student-name"
        />
      </Field>
      {!id ? (
        <Field
          label="Admission number"
          required
          error={errors.admissionNumber}
          hint="Unique in your school. Parents use it to link their account."
        >
          <Input
            value={v.admissionNumber ?? ''}
            onChange={(x) => set('admissionNumber', x)}
            autoCapitalize="characters"
            error={!!errors.admissionNumber}
            testID="student-adm"
          />
        </Field>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="Date of birth" optional>
            <DateField
              value={v.dateOfBirth ?? null}
              onChange={(x) => set('dateOfBirth', x)}
              max={today()}
            />
          </Field>
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Gender" optional>
            <Select
              value={v.gender}
              onChange={(x) => set('gender', x)}
              title="Gender"
              options={[
                { value: 'female', label: 'Female' },
                { value: 'male', label: 'Male' },
                { value: 'other', label: 'Other' },
              ]}
            />
          </Field>
        </View>
      </View>
      {!id ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 2 }}>
            <Field label="Section" optional>
              <Select
                value={v.sectionId}
                onChange={(x) => set('sectionId', x)}
                title="Section"
                placeholder="Choose later"
                options={(sections.data ?? []).map((s) => ({
                  value: s.id,
                  label: `Class ${sectionLabel(s)}`,
                  desc: `${s.studentCount} students`,
                }))}
              />
            </Field>
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Roll no." optional>
              <Input
                value={v.rollNumber ? String(v.rollNumber) : ''}
                onChange={(x) => set('rollNumber', Number(x.replace(/\D/g, '')) || undefined)}
                keyboard="number-pad"
              />
            </Field>
          </View>
        </View>
      ) : null}
      <Sec title="Parent or guardian" />
      <Field label="Guardian name" optional>
        <Input
          value={v.guardianName ?? ''}
          onChange={(x) => set('guardianName', x)}
          autoCapitalize="words"
        />
      </Field>
      <Field label="Guardian mobile" optional error={errors.guardianPhone}>
        <Input
          value={v.guardianPhone ?? ''}
          onChange={(x) => set('guardianPhone', x)}
          keyboard="phone-pad"
          error={!!errors.guardianPhone}
        />
      </Field>
      <Field label="Address" optional>
        <Input value={v.address ?? ''} onChange={(x) => set('address', x)} multiline />
      </Field>
      {id ? (
        <Field label="Status" hint="Inactive or transferred students can no longer sign in.">
          <Select
            value={v.status}
            onChange={(x) => set('status', x)}
            title="Status"
            options={[
              { value: 'admitted', label: 'Admitted (no section yet)' },
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
              { value: 'transferred', label: 'Transferred out' },
            ]}
          />
        </Field>
      ) : null}
      <CredentialsSheet
        credentials={created?.credentials ?? null}
        name={created?.name ?? ''}
        title="Student added"
        onClose={() => {
          setCreated(null);
          router.back();
        }}
      />
    </Screen>
  );
}

function existingToInput(s?: Student): Partial<StudentInput> & { status?: Student['status'] } {
  if (!s) return {};
  return {
    fullName: s.fullName,
    dateOfBirth: s.dateOfBirth ?? undefined,
    gender: s.gender ?? undefined,
    guardianName: s.guardianName ?? undefined,
    guardianPhone: s.guardianPhone?.replace(/^\+91/, '') ?? undefined,
    address: s.address ?? undefined,
    status: s.status,
  };
}

/** Move a student to another section (same year) or enrol them in this year's section. */
export function EnrolScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const student = useStudent(id);
  const sections = useSections();
  const [sectionId, setSectionId] = useState<string | null>(null);
  const [roll, setRoll] = useState('');
  const [error, setError] = useState<string | null>(null);
  const enrol = useSchoolMutation(
    (s, b: { sectionId: string; rollNumber?: number }) => studentsApi(s).enroll(id, b),
    ['students', 'student', 'sections'],
  );
  return (
    <Screen
      title="Change section"
      sub={student.data?.fullName}
      dock={
        <Button
          label="Move student"
          loading={enrol.isPending}
          disabled={!sectionId}
          onPress={async () => {
            try {
              await enrol.mutateAsync({
                sectionId: sectionId!,
                rollNumber: Number(roll) || undefined,
              });
              toast('Section changed');
              router.back();
            } catch (e) {
              setError(errorMessage(e));
            }
          }}
        />
      }
    >
      {student.data ? (
        <Card pad>
          <T size={12.5} tone="mut">
            Now
          </T>
          <T weight="700">
            {studentSection(student.data)}
            {student.data.enrollment?.rollNumber
              ? `, roll ${student.data.enrollment.rollNumber}`
              : ''}
          </T>
        </Card>
      ) : null}
      {error ? <Banner tone="bad" text={error} /> : null}
      <Field label="New section" required>
        <Select
          value={sectionId}
          onChange={setSectionId}
          title="Section"
          options={(sections.data ?? [])
            .filter((s) => s.id !== student.data?.enrollment?.sectionId)
            .map((s) => ({
              value: s.id,
              label: `Class ${sectionLabel(s)}`,
              desc: `${s.studentCount} students`,
            }))}
        />
      </Field>
      <Field label="Roll number" optional hint="Leave empty and set it later.">
        <Input value={roll} onChange={(x) => setRoll(x.replace(/\D/g, ''))} keyboard="number-pad" />
      </Field>
      <Banner
        tone="info"
        text="Within the same academic year the student keeps one record; a new year starts a new enrollment and keeps the history."
      />
    </Screen>
  );
}

// Staff -------------------------------------------------------------------------------------------

export function StaffDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const sid = useSession((s) => s.active?.schoolId ?? '');
  const q = useQuery({ queryKey: [sid, 'staff', id], queryFn: () => staffApi(sid).get(id) });
  const canManage = usePermission('staff.manage');
  const canLeaders = usePermission('staff.leadership.manage');
  const canReset = usePermission('credentials.reset');
  const [creds, setCreds] = useState<Credentials | null>(null);
  const reset = useSchoolMutation(
    (s, _: void) => staffApi(s).resetPassword(id, 'Requested by the school'),
    ['staff'],
  );
  const update = useSchoolMutation(
    (s, b: { status: 'active' | 'inactive' }) => staffApi(s).update(id, b),
    ['staff', 'directory'],
  );
  const timetable = useDb((db) => db.timetable);
  const classTeachers = useDb((db) => db.classTeachers);
  const leaves = useDb((db) => db.leaves);
  const { sectionName, subjectName } = useLookups();

  if (q.isLoading)
    return (
      <Screen title="Staff member">
        <Loading />
      </Screen>
    );
  if (!q.data)
    return (
      <Screen title="Staff member">
        <Banner tone="bad" text={errorMessage(q.error, 'Not found.')} />
      </Screen>
    );
  const s: StaffMember = q.data;
  const leadership = s.staffType === 'admin' || s.staffType === 'vice_principal';
  const mayChange = leadership ? canLeaders : canManage;

  const teaches = new Map<string, Set<string>>();
  Object.entries(timetable ?? {}).forEach(([secId, days]) =>
    Object.values(days).forEach((periods) =>
      Object.values(periods).forEach((slot) => {
        if (slot.teacherId === s.id) {
          if (!teaches.has(secId)) teaches.set(secId, new Set());
          teaches.get(secId)!.add(slot.subjectId);
        }
      }),
    ),
  );
  const ctOf = Object.entries(classTeachers ?? {})
    .filter(([, t]) => t === s.id)
    .map(([sec]) => sectionName(sec));
  const periodsPerWeek = Object.values(timetable ?? {}).reduce(
    (n, days) =>
      n +
      Object.values(days).reduce(
        (m, ps) => m + Object.values(ps).filter((x) => x.teacherId === s.id).length,
        0,
      ),
    0,
  );
  const myLeaves = (leaves ?? []).filter((l) => l.staffId === s.id);

  return (
    <Screen
      title={s.fullName}
      sub={s.designation?.name ?? STAFF_TYPE_LABEL[s.staffType]}
      dock={
        mayChange ? (
          <Button
            label="Edit details"
            variant="outline"
            icon="pen"
            onPress={() =>
              router.push({
                pathname: '/people/staff-form',
                params: { id: s.id, type: s.staffType },
              })
            }
          />
        ) : undefined
      }
    >
      <Card pad style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar name={s.fullName} size={56} accent="c2" />
        <View style={{ flex: 1 }}>
          <T serif size={20}>
            {s.fullName}
          </T>
          <T tone="mut">{s.designation?.name ?? STAFF_TYPE_LABEL[s.staffType]}</T>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
            <StatusBadge status={s.status} />
            {ctOf.length ? <Badge label={`Class teacher ${ctOf.join(', ')}`} tone="info" /> : null}
          </View>
        </View>
      </Card>
      <KeyValues
        items={[
          ['Username', s.username ?? '—'],
          ['Mobile', s.mobile ?? '—'],
          ['Email', s.email ?? '—'],
          ['Joined', fmtDate(s.joiningDate)],
          ...(s.staffType === 'teaching'
            ? ([['Periods per week', String(periodsPerWeek)]] as [string, string][])
            : []),
        ]}
      />
      {teaches.size ? (
        <>
          <Sec title="Teaches" />
          <Card>
            {[...teaches.entries()].map(([sec, subs], i, arr) => (
              <Row
                key={sec}
                icon="book"
                title={`Class ${sectionName(sec)}`}
                desc={[...subs].map(subjectName).join(', ')}
                last={i === arr.length - 1}
              />
            ))}
          </Card>
        </>
      ) : null}
      {myLeaves.length ? (
        <>
          <Sec title="Leave" />
          <Card>
            {myLeaves.map((l, i) => (
              <Row
                key={l.id}
                icon="clock"
                title={l.type}
                desc={`${fmtDate(l.from, { year: false })}${l.to !== l.from ? ` – ${fmtDate(l.to, { year: false })}` : ''} · ${l.reason}`}
                end={<StatusBadge status={l.status} />}
                last={i === myLeaves.length - 1}
              />
            ))}
          </Card>
        </>
      ) : null}
      {mayChange || canReset ? <Sec title="Account" /> : null}
      <Card>
        {canReset && (!leadership || canLeaders) ? (
          <Row
            icon="key"
            title="Reset password"
            desc="Issue a new temporary password"
            onPress={async () => {
              if (
                !(await confirm({
                  title: 'Reset password?',
                  text: `${s.fullName} must sign in with the new temporary password.`,
                  confirm: 'Reset',
                }))
              )
                return;
              try {
                setCreds((await reset.mutateAsync()).credentials);
              } catch (e) {
                toast(errorMessage(e), 'bad');
              }
            }}
          />
        ) : null}
        {mayChange ? (
          <Row
            icon={s.status === 'active' ? 'no' : 'ok'}
            iconAccent={s.status === 'active' ? 'bad' : 'ok'}
            title={s.status === 'active' ? 'Deactivate' : 'Reactivate'}
            desc={
              s.status === 'active'
                ? 'Removes access to this school at once'
                : 'Restores access to this school'
            }
            last
            onPress={async () => {
              const off = s.status === 'active';
              if (
                !(await confirm({
                  title: off ? `Deactivate ${s.fullName}?` : `Reactivate ${s.fullName}?`,
                  text: off
                    ? 'They can no longer open this school in the app. Their records stay.'
                    : undefined,
                  confirm: off ? 'Deactivate' : 'Reactivate',
                  danger: off,
                }))
              )
                return;
              try {
                await update.mutateAsync({ status: off ? 'inactive' : 'active' });
                await q.refetch();
                toast(off ? 'Deactivated' : 'Reactivated');
              } catch (e) {
                toast(errorMessage(e), 'bad');
              }
            }}
          />
        ) : null}
      </Card>
      <CredentialsSheet
        credentials={creds}
        name={s.fullName}
        title="New temporary password"
        onClose={() => setCreds(null)}
      />
    </Screen>
  );
}

export function StaffFormScreen() {
  const router = useRouter();
  const { id, type } = useLocalSearchParams<{ id?: string; type?: string }>();
  const sid = useSession((s) => s.active?.schoolId ?? '');
  const existing = useQuery({
    queryKey: [sid, 'staff', id ?? ''],
    queryFn: () => staffApi(sid).get(id!),
    enabled: !!id,
  });
  const designations = useDesignations();
  const canLeaders = usePermission('staff.leadership.manage');
  const initialType = (
    ['admin', 'vice_principal', 'teaching', 'non_teaching'].includes(type ?? '') ? type : 'teaching'
  ) as StaffType;
  const [f, setF] = useState<Partial<StaffInput>>({});
  const base: Partial<StaffInput> = existing.data
    ? {
        fullName: existing.data.fullName,
        staffType: existing.data.staffType,
        designationId: existing.data.designation?.id,
        mobile: existing.data.mobile?.replace(/^\+91/, '') ?? undefined,
        email: existing.data.email ?? undefined,
        joiningDate: existing.data.joiningDate ?? undefined,
      }
    : { staffType: initialType };
  const v = { ...base, ...f };
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [created, setCreated] = useState<{ name: string; credentials: Credentials } | null>(null);
  const [newDesignation, setNewDesignation] = useState('');
  const create = useSchoolMutation(
    (s, b: StaffInput) => staffApi(s).create(b),
    ['staff', 'directory'],
  );
  const save = useSchoolMutation(
    (s, b: Partial<StaffInput>) => staffApi(s).update(id!, b),
    ['staff', 'directory'],
  );
  const addDesignation = useSchoolMutation(
    (s, name: string) => staffApi(s).createDesignation(name),
    ['designations'],
  );
  const set = (k: keyof StaffInput, value: unknown) => setF((x) => ({ ...x, [k]: value }));

  if (id && existing.isLoading)
    return (
      <Screen title="Edit staff">
        <Loading />
      </Screen>
    );

  const typeOptions = (
    canLeaders
      ? (['admin', 'vice_principal', 'teaching', 'non_teaching'] as StaffType[])
      : (['teaching', 'non_teaching'] as StaffType[])
  ).map((t) => ({ value: t, label: STAFF_TYPE_LABEL[t] }));

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!v.fullName?.trim()) e.fullName = 'Enter the full name.';
    if (v.staffType === 'non_teaching' && !v.designationId)
      e.designationId = 'Choose a designation.';
    if (v.mobile && !/^[6-9]\d{9}$/.test(v.mobile.replace(/\D/g, '').slice(-10)))
      e.mobile = 'Enter a 10-digit mobile number.';
    if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = 'Enter a valid email.';
    setErrors(e);
    if (Object.keys(e).length) return;
    const body = {
      fullName: v.fullName!.trim(),
      designationId: v.staffType === 'non_teaching' ? v.designationId : undefined,
      mobile: v.mobile?.trim() || undefined,
      email: v.email?.trim() || undefined,
      joiningDate: v.joiningDate || undefined,
    };
    try {
      if (id) {
        await save.mutateAsync(body);
        toast('Saved');
        router.back();
      } else {
        const res = await create.mutateAsync({ ...body, staffType: v.staffType! });
        setCreated({ name: res.staff.fullName, credentials: res.credentials });
      }
    } catch (err) {
      setErrors({ form: errorMessage(err) });
    }
  };

  const typeLabel = STAFF_TYPE_LABEL[v.staffType ?? 'teaching'];
  return (
    <Screen
      title={id ? 'Edit details' : `Add ${typeLabel.toLowerCase()}`}
      sub={id ? existing.data?.fullName : 'Creates a sign-in account with a temporary password'}
      dock={
        <Button
          label={id ? 'Save changes' : 'Create account'}
          onPress={() => void submit()}
          loading={create.isPending || save.isPending}
          testID="staff-save"
        />
      }
    >
      {errors.form ? <Banner tone="bad" text={errors.form} /> : null}
      {!id ? (
        <Field label="Role">
          <Segments
            value={v.staffType ?? 'teaching'}
            onChange={(x) => set('staffType', x)}
            items={typeOptions}
          />
        </Field>
      ) : null}
      <Field label="Full name" required error={errors.fullName}>
        <Input
          value={v.fullName ?? ''}
          onChange={(x) => set('fullName', x)}
          autoCapitalize="words"
          error={!!errors.fullName}
          testID="staff-name"
        />
      </Field>
      {v.staffType === 'non_teaching' ? (
        <Field
          label="Designation"
          required
          error={errors.designationId}
          hint="Job title only. It never changes what the person can do in the app."
        >
          <Select
            value={v.designationId}
            onChange={(x) => set('designationId', x)}
            title="Designation"
            error={!!errors.designationId}
            options={(designations.data ?? [])
              .filter((d) => d.status === 'active')
              .map((d) => ({ value: d.id, label: d.name }))}
          />
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            <View style={{ flex: 1 }}>
              <Input
                value={newDesignation}
                onChange={setNewDesignation}
                placeholder="New designation, e.g. Librarian"
                autoCapitalize="words"
              />
            </View>
            <Button
              small
              label="Add"
              variant="outline"
              disabled={!newDesignation.trim()}
              loading={addDesignation.isPending}
              onPress={async () => {
                try {
                  const d = await addDesignation.mutateAsync(newDesignation.trim());
                  set('designationId', d.id);
                  setNewDesignation('');
                } catch (err) {
                  toast(errorMessage(err), 'bad');
                }
              }}
            />
          </View>
        </Field>
      ) : null}
      <Field label="Mobile" optional error={errors.mobile}>
        <Input
          value={v.mobile ?? ''}
          onChange={(x) => set('mobile', x)}
          keyboard="phone-pad"
          error={!!errors.mobile}
        />
      </Field>
      <Field label="Email" optional error={errors.email}>
        <Input
          value={v.email ?? ''}
          onChange={(x) => set('email', x)}
          keyboard="email-address"
          autoCapitalize="none"
          error={!!errors.email}
        />
      </Field>
      <Field label="Joining date" optional>
        <DateField value={v.joiningDate ?? null} onChange={(x) => set('joiningDate', x)} />
      </Field>
      {!id ? (
        <Banner
          tone="info"
          text={`The username is created for you (for example SCH0001${v.staffType === 'admin' ? 'A' : v.staffType === 'vice_principal' ? 'VP' : v.staffType === 'teaching' ? 'TS' : 'NTS'}0001). You will see it once with a temporary password.`}
        />
      ) : null}
      <CredentialsSheet
        credentials={created?.credentials ?? null}
        name={created?.name ?? ''}
        title={`${typeLabel} added`}
        onClose={() => {
          setCreated(null);
          router.back();
        }}
      />
    </Screen>
  );
}

/** Principal: Admin and Vice Principal accounts. */
export function AdminAccountsScreen() {
  const router = useRouter();
  const staff = useStaff();
  const leaders = (staff.data ?? []).filter(
    (s) => s.staffType === 'admin' || s.staffType === 'vice_principal',
  );
  return (
    <Screen
      title="Admin accounts"
      sub="Admins and Vice Principals"
      dock={
        <Buttons>
          <Button
            label="Add Admin"
            icon="userplus"
            onPress={() =>
              router.push({ pathname: '/people/staff-form', params: { type: 'admin' } })
            }
          />
          <Button
            label="Add VP"
            variant="outline"
            icon="userplus"
            onPress={() =>
              router.push({ pathname: '/people/staff-form', params: { type: 'vice_principal' } })
            }
          />
        </Buttons>
      }
    >
      {staff.isLoading ? (
        <Loading />
      ) : leaders.length ? (
        <Card>
          {leaders.map((s, i) => (
            <Row
              key={s.id}
              avatar={s.fullName}
              title={s.fullName}
              desc={`${STAFF_TYPE_LABEL[s.staffType]} · ${s.username ?? ''}`}
              end={<StatusBadge status={s.status} />}
              last={i === leaders.length - 1}
              onPress={() => router.push(`/people/staff/${s.id}`)}
            />
          ))}
        </Card>
      ) : (
        <Empty
          text="No Admin or Vice Principal yet. Add your school office Admin first: they set up classes, staff and students."
          icon="key"
        />
      )}
      <Banner
        tone="info"
        text="Only you can add, change or reset Admin and Vice Principal accounts."
      />
    </Screen>
  );
}

/** Admin: move a whole section to another section (end of year) or a student between sections. */
export function PromotionScreen() {
  const router = useRouter();
  const students = useStudents();
  const sections = useSections();
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const sid = useSession((s) => s.active?.schoolId ?? '');
  const inFrom = (students.data ?? [])
    .filter((s) => s.enrollment?.sectionId === from)
    .sort((a, b) => (a.enrollment?.rollNumber ?? 999) - (b.enrollment?.rollNumber ?? 999));
  const toggle = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  return (
    <Screen
      title="Transfer and promotion"
      sub="Move students between sections"
      dock={
        <Button
          label={
            picked.size
              ? `Move ${picked.size} student${picked.size > 1 ? 's' : ''}`
              : 'Choose students'
          }
          disabled={!to || picked.size === 0}
          loading={busy}
          onPress={async () => {
            if (
              !(await confirm({
                title: `Move ${picked.size} students?`,
                text: `To Class ${sectionLabel(sections.data?.find((s) => s.id === to))}.`,
                confirm: 'Move',
              }))
            )
              return;
            setBusy(true);
            let ok = 0;
            for (const id of picked) {
              try {
                await studentsApi(sid).enroll(id, { sectionId: to! });
                ok++;
              } catch {
                // counted below
              }
            }
            setBusy(false);
            await students.refetch();
            await sections.refetch();
            toast(
              ok === picked.size ? `${ok} students moved` : `${ok} of ${picked.size} moved`,
              ok === picked.size ? 'ok' : 'bad',
            );
            setPicked(new Set());
            if (ok === picked.size) router.back();
          }}
        />
      }
    >
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="From">
            <Select
              value={from}
              onChange={(x) => {
                setFrom(x);
                setPicked(new Set());
              }}
              title="From section"
              options={(sections.data ?? [])
                .filter((s) => s.studentCount > 0)
                .map((s) => ({
                  value: s.id,
                  label: sectionLabel(s),
                  desc: `${s.studentCount} students`,
                }))}
            />
          </Field>
        </View>
        <View style={{ flex: 1 }}>
          <Field label="To">
            <Select
              value={to}
              onChange={setTo}
              title="To section"
              options={(sections.data ?? [])
                .filter((s) => s.id !== from)
                .map((s) => ({ value: s.id, label: sectionLabel(s) }))}
            />
          </Field>
        </View>
      </View>
      {from ? (
        <>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
            <T weight="600">{inFrom.length} students</T>
            <Button
              small
              variant="ghost"
              label={picked.size === inFrom.length ? 'Clear all' : 'Select all'}
              onPress={() =>
                setPicked(
                  picked.size === inFrom.length ? new Set() : new Set(inFrom.map((s) => s.id)),
                )
              }
            />
          </View>
          <Card>
            {inFrom.map((s, i) => (
              <Row
                key={s.id}
                icon={picked.has(s.id) ? 'ok' : 'user'}
                iconAccent={picked.has(s.id) ? 'ok' : 'c1'}
                title={s.fullName}
                desc={`Roll ${s.enrollment?.rollNumber ?? '—'}`}
                chevron={false}
                last={i === inFrom.length - 1}
                onPress={() => toggle(s.id)}
              />
            ))}
          </Card>
        </>
      ) : (
        <Empty text="Choose the section to move students from." icon="swap" />
      )}
    </Screen>
  );
}
