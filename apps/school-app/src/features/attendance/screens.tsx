import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { sectionLabel, useCurrentYear, useStudents, useTimings } from '@/core/api/queries';
import { notify, update, useDb, when } from '@/core/local/db';
import type { Mark } from '@/core/local/types';
import { usePermission } from '@/core/permissions';
import {
  Avatar,
  Badge,
  Banner,
  Bar,
  Button,
  Card,
  DateField,
  Empty,
  Grid,
  Loading,
  Row,
  Section as Sec,
  Segments,
  StatTile,
  StatusBadge,
  T,
  fmtDate,
  today,
  toast,
  useT,
} from '@/ui';
import { Screen } from '@/shell/Screen';
import { useLookups, useMe } from '@/shell/hooks';

export const dayOfWeek = (isoDate: string) => {
  const d = new Date(`${isoDate}T00:00:00`).getDay();
  return d === 0 ? 7 : d;
};

/** Sections this staff member teaches or is class teacher of (class-teacher sections first). */
export function useMySections() {
  const me = useMe();
  const timetable = useDb((db) => db.timetable);
  const classTeachers = useDb((db) => db.classTeachers);
  const { sections } = useLookups();
  return useMemo(() => {
    const ct = new Set(
      Object.entries(classTeachers ?? {})
        .filter(([, t]) => t === me.staffId)
        .map(([s]) => s),
    );
    const teach = new Set<string>();
    Object.entries(timetable ?? {}).forEach(([sec, days]) =>
      Object.values(days).forEach((ps) =>
        Object.values(ps).forEach((x) => x.teacherId === me.staffId && teach.add(sec)),
      ),
    );
    return sections
      .filter((s) => ct.has(s.id) || teach.has(s.id))
      .map((s) => ({ section: s, classTeacher: ct.has(s.id) }))
      .sort(
        (a, b) =>
          Number(b.classTeacher) - Number(a.classTeacher) ||
          a.section.grade - b.section.grade ||
          a.section.name.localeCompare(b.section.name),
      );
  }, [timetable, classTeachers, sections, me.staffId]);
}

export function attendancePct(marks: Record<string, Mark> | undefined): number | null {
  const v = Object.values(marks ?? {});
  if (!v.length) return null;
  return Math.round((v.filter((m) => m !== 'A').length * 100) / v.length);
}

/** Teacher tab: today's sections to mark. */
export function AttendanceTab() {
  const router = useRouter();
  const mine = useMySections();
  const attendance = useDb((db) => db.attendance);
  const date = today();
  const { year } = useCurrentYear();
  const timings = useTimings(year?.id);
  const isSchoolDay = (timings.data?.workingDays ?? [1, 2, 3, 4, 5, 6]).includes(dayOfWeek(date));
  return (
    <Screen title="Attendance" sub={fmtDate(date, { weekday: true })} tab>
      {!isSchoolDay ? <Banner tone="info" text="Today is not a school day." /> : null}
      {mine.length ? (
        <Card>
          {mine.map(({ section, classTeacher }, i) => {
            const sheet = attendance?.[section.id]?.[date];
            return (
              <Row
                key={section.id}
                icon={sheet ? 'ok' : 'chk'}
                iconAccent={sheet ? 'ok' : 'c4'}
                title={`Class ${sectionLabel(section)}${classTeacher ? ' · Class teacher' : ''}`}
                desc={
                  sheet
                    ? `Marked ${when(sheet.at)} · ${attendancePct(sheet.marks)}% present`
                    : `${section.studentCount} students · not marked yet`
                }
                end={
                  sheet ? (
                    <StatusBadge status="done" label="Done" />
                  ) : (
                    <Badge label="To do" tone="warn" />
                  )
                }
                last={i === mine.length - 1}
                onPress={() =>
                  router.push({
                    pathname: '/attendance/mark',
                    params: { section: section.id, date },
                  })
                }
              />
            );
          })}
        </Card>
      ) : (
        <Empty
          text="You have no sections yet. Sections come from the timetable and class teacher list."
          icon="chk"
        />
      )}
      <Sec title="Me" />
      <Card>
        <Row
          icon="clock"
          title="My attendance"
          desc="Check in, check out and history"
          onPress={() => router.push('/attendance/me')}
          last
        />
      </Card>
    </Screen>
  );
}

/** Mark or correct one section on one day. */
export function MarkAttendanceScreen() {
  const router = useRouter();
  const { c } = useT();
  const { section: sectionId, date: initialDate } = useLocalSearchParams<{
    section: string;
    date?: string;
  }>();
  const me = useMe();
  const students = useStudents();
  const { section } = useLookups();
  const sec = section(sectionId);
  const [date, setDate] = useState(initialDate ?? today());
  const saved = useDb((db) => db.attendance[sectionId]?.[date]);
  const canCorrect = usePermission('attendance.correct');
  const canMark = usePermission('attendance.mark');
  const list = useMemo(
    () =>
      (students.data ?? [])
        .filter((s) => s.enrollment?.sectionId === sectionId && s.status !== 'inactive')
        .sort(
          (a, b) =>
            (a.enrollment?.rollNumber ?? 999) - (b.enrollment?.rollNumber ?? 999) ||
            a.fullName.localeCompare(b.fullName),
        ),
    [students.data, sectionId],
  );
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  useEffect(() => {
    const base: Record<string, Mark> = {};
    list.forEach((s) => (base[s.id] = saved?.marks[s.id] ?? 'P'));
    setMarks(base);
  }, [list, saved]);
  const editable = (date === today() && canMark) || canCorrect;
  const counts = { P: 0, A: 0, L: 0 } as Record<Mark, number>;
  Object.values(marks).forEach((m) => counts[m]++);

  const submit = () => {
    update((db) => {
      db.attendance[sectionId] ??= {};
      db.attendance[sectionId]![date] = { marks, by: me.name, at: new Date().toISOString() };
      if (counts.A > 0) {
        notify(db, {
          roles: ['principal', 'vice_principal'],
          title: `Attendance ${sectionLabel(sec)}: ${counts.A} absent`,
          desc: `Marked by ${me.name}`,
          icon: 'chk',
        });
      }
    });
    toast(saved ? 'Attendance updated' : 'Attendance saved');
    router.back();
  };

  if (students.isLoading)
    return (
      <Screen title="Attendance">
        <Loading />
      </Screen>
    );
  return (
    <Screen
      title={`Class ${sectionLabel(sec)}`}
      sub={fmtDate(date, { weekday: true })}
      dock={
        editable && list.length ? (
          <Button
            label={
              saved ? 'Save changes' : `Submit · ${counts.P + counts.L} present, ${counts.A} absent`
            }
            onPress={submit}
            testID="att-submit"
          />
        ) : undefined
      }
    >
      {canCorrect ? (
        <View style={{ marginBottom: 12 }}>
          <DateField value={date} onChange={setDate} max={today()} />
        </View>
      ) : null}
      {saved ? (
        <Banner
          tone="ok"
          text={`Marked by ${saved.by}, ${when(saved.at)}.${canCorrect && date !== today() ? ' Changes are recorded as a correction.' : ''}`}
        />
      ) : null}
      {!editable ? (
        <Banner tone="info" text="Past attendance can be corrected by the Admin." />
      ) : null}
      <Grid>
        <StatTile value={counts.P} label="Present" accent="c3" />
        <StatTile value={counts.A} label="Absent" accent="c4" />
        <StatTile value={counts.L} label="Late" accent="c2" />
      </Grid>
      {editable && list.length ? (
        <Button
          small
          variant="ghost"
          label="Mark everyone present"
          onPress={() => setMarks(Object.fromEntries(list.map((s) => [s.id, 'P'])))}
        />
      ) : null}
      {list.length ? (
        <Card>
          {list.map((s, i) => (
            <View
              key={s.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                padding: 12,
                borderBottomWidth: i === list.length - 1 ? 0 : 1,
                borderBottomColor: c.line,
              }}
            >
              <T size={13} tone="mut" style={{ width: 24 }}>
                {s.enrollment?.rollNumber ?? '–'}
              </T>
              <Avatar name={s.fullName} size={32} />
              <T weight="500" style={{ flex: 1 }} numberOfLines={1}>
                {s.fullName}
              </T>
              {(['P', 'A', 'L'] as Mark[]).map((m) => {
                const on = marks[s.id] === m;
                const col = m === 'P' ? c.ok : m === 'A' ? c.bad : c.warn;
                return (
                  <Pressable
                    key={m}
                    disabled={!editable}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${s.fullName} ${m === 'P' ? 'present' : m === 'A' ? 'absent' : 'late'}`}
                    onPress={() => setMarks((x) => ({ ...x, [s.id]: m }))}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 9,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 1.5,
                      borderColor: on ? col : c.line,
                      backgroundColor: on ? col : c.card,
                    }}
                  >
                    <T weight="700" size={13} style={{ color: on ? c.on : c.mut }}>
                      {m}
                    </T>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </Card>
      ) : (
        <Empty text="No students in this section yet." icon="users" />
      )}
    </Screen>
  );
}

/** Admin, Principal, VP: every section on a date, plus staff. */
export function AttendanceOverviewScreen() {
  const router = useRouter();
  const [date, setDate] = useState(today());
  const [tab, setTab] = useState<'students' | 'staff'>('students');
  const attendance = useDb((db) => db.attendance);
  const staffDays = useDb((db) => db.staffDays[date]);
  const { sections, staff, staffName } = useLookups();
  const marked = sections.filter((s) => attendance?.[s.id]?.[date]);
  const totals = marked.reduce(
    (acc, s) => {
      const v = Object.values(attendance![s.id]![date]!.marks);
      acc.total += v.length;
      acc.present += v.filter((m) => m !== 'A').length;
      return acc;
    },
    { total: 0, present: 0 },
  );
  const staffList = staff.map((s) => ({ s, day: staffDays?.[s.id] }));
  const staffPresent = staffList.filter((x) => x.day?.status === 'present').length;
  return (
    <Screen title="Attendance" sub={fmtDate(date, { weekday: true })}>
      <View style={{ marginBottom: 12 }}>
        <DateField value={date} onChange={setDate} max={today()} />
      </View>
      <Grid>
        <StatTile
          value={totals.total ? `${Math.round((totals.present * 100) / totals.total)}%` : '—'}
          label={`Students, ${totals.present} of ${totals.total}`}
          accent="c3"
        />
        <StatTile
          value={staff.length ? `${Math.round((staffPresent * 100) / staff.length)}%` : '—'}
          label={`Staff, ${staffPresent} of ${staff.length}`}
          accent="c1"
        />
      </Grid>
      <Segments
        value={tab}
        onChange={setTab}
        items={[
          { value: 'students', label: `Sections (${marked.length}/${sections.length})` },
          { value: 'staff', label: 'Staff' },
        ]}
      />
      {tab === 'students' ? (
        sections.length ? (
          <Card>
            {sections.map((s, i) => {
              const sheet = attendance?.[s.id]?.[date];
              const pct = attendancePct(sheet?.marks);
              return (
                <Row
                  key={s.id}
                  icon={sheet ? 'ok' : 'alert'}
                  iconAccent={sheet ? 'ok' : s.studentCount ? 'warn' : 'c1'}
                  title={`Class ${sectionLabel(s)}`}
                  desc={
                    sheet
                      ? `${Object.values(sheet.marks).filter((m) => m === 'A').length} absent · by ${sheet.by}`
                      : s.studentCount
                        ? 'Not marked'
                        : 'No students'
                  }
                  end={pct != null ? `${pct}%` : undefined}
                  last={i === sections.length - 1}
                  onPress={
                    s.studentCount
                      ? () =>
                          router.push({
                            pathname: '/attendance/mark',
                            params: { section: s.id, date },
                          })
                      : undefined
                  }
                />
              );
            })}
          </Card>
        ) : (
          <Empty text="No sections this year." />
        )
      ) : (
        <Card>
          {staffList.map(({ s, day }, i) => (
            <Row
              key={s.id}
              avatar={s.fullName}
              title={staffName(s.id)}
              desc={
                day?.status === 'present'
                  ? `In ${day.in ?? '—'}${day.out ? ` · Out ${day.out}` : ''}`
                  : day?.status === 'leave'
                    ? 'On leave'
                    : 'Not checked in'
              }
              end={
                <StatusBadge
                  status={
                    day?.status === 'present'
                      ? 'active'
                      : day?.status === 'leave'
                        ? 'pending'
                        : 'inactive'
                  }
                  label={
                    day?.status === 'present'
                      ? 'Present'
                      : day?.status === 'leave'
                        ? 'Leave'
                        : 'Absent'
                  }
                />
              }
              last={i === staffList.length - 1}
            />
          ))}
        </Card>
      )}
    </Screen>
  );
}

export function UnmarkedScreen() {
  const router = useRouter();
  const attendance = useDb((db) => db.attendance);
  const classTeachers = useDb((db) => db.classTeachers);
  const { sections, staffName } = useLookups();
  const date = today();
  const missing = sections.filter((s) => s.studentCount > 0 && !attendance?.[s.id]?.[date]);
  return (
    <Screen
      title="Sections without attendance"
      sub={fmtDate(date, { weekday: true })}
      dock={
        missing.length ? (
          <Button
            label="Send reminder"
            icon="bell"
            onPress={() => {
              update((db) =>
                notify(db, {
                  roles: ['teacher'],
                  title: 'Please mark attendance',
                  desc: `${missing.map((s) => sectionLabel(s)).join(', ')} not marked yet`,
                  icon: 'alert',
                }),
              );
              toast(
                `Reminder sent to ${missing.length} class teacher${missing.length > 1 ? 's' : ''}`,
              );
            }}
          />
        ) : undefined
      }
    >
      {missing.length ? (
        <Card>
          {missing.map((s, i) => (
            <Row
              key={s.id}
              icon="alert"
              iconAccent="warn"
              title={`Class ${sectionLabel(s)}`}
              desc={`Class teacher: ${staffName(classTeachers?.[s.id])}`}
              end={<Badge label="Overdue" tone="warn" />}
              last={i === missing.length - 1}
              onPress={() =>
                router.push({ pathname: '/attendance/mark', params: { section: s.id, date } })
              }
            />
          ))}
        </Card>
      ) : (
        <Empty text="Every section has marked attendance today." icon="ok" />
      )}
    </Screen>
  );
}

/** My attendance: check in, check out, history (teachers and staff). */
export function MyAttendanceScreen({ tab }: { tab?: boolean }) {
  const me = useMe();
  const staffDays = useDb((db) => db.staffDays);
  const date = today();
  const todayRec = staffDays?.[date]?.[me.staffId];
  const now = () => new Date().toTimeString().slice(0, 5);
  const history = Object.entries(staffDays ?? {})
    .filter(([d]) => d !== date)
    .map(([d, m]) => ({ d, r: m[me.staffId] }))
    .filter((x) => x.r)
    .sort((a, b) => b.d.localeCompare(a.d))
    .slice(0, 20);
  const presentDays = history.filter((h) => h.r?.status === 'present').length;
  const set = (patch: { in?: string; out?: string }) =>
    update((db) => {
      db.staffDays[date] ??= {};
      const cur = db.staffDays[date]![me.staffId] ?? { status: 'present' as const };
      db.staffDays[date]![me.staffId] = { ...cur, status: 'present', ...patch };
    });
  if (!me.staffId)
    return (
      <Screen title="My attendance" tab={tab}>
        <Empty text="Your staff record is not set up yet." />
      </Screen>
    );
  return (
    <Screen
      title="My attendance"
      sub={fmtDate(date, { weekday: true })}
      tab={tab}
      dock={
        !todayRec?.in ? (
          <Button
            label={`Check in now (${now()})`}
            icon="clock"
            onPress={() => {
              set({ in: now() });
              toast('Checked in');
            }}
            testID="checkin"
          />
        ) : !todayRec.out ? (
          <Button
            label={`Check out now (${now()})`}
            variant="outline"
            icon="logout"
            onPress={() => {
              set({ out: now() });
              toast('Checked out');
            }}
            testID="checkout"
          />
        ) : undefined
      }
    >
      <Card pad accent={todayRec?.in ? 'ok' : 'c4'}>
        <T size={12.5} tone="mut">
          Today
        </T>
        <T serif size={20}>
          {todayRec?.status === 'leave'
            ? 'On leave'
            : todayRec?.in
              ? `Checked in at ${todayRec.in}`
              : 'Not checked in'}
        </T>
        {todayRec?.out ? <T tone="mut">Checked out at {todayRec.out}</T> : null}
      </Card>
      {history.length ? (
        <>
          <Bar
            label={`Present, last ${history.length} days`}
            value={Math.round((presentDays * 100) / history.length)}
            accent="c3"
          />
          <Sec title="History" />
          <Card>
            {history.map(({ d, r }, i) => (
              <Row
                key={d}
                icon="cal"
                title={fmtDate(d, { weekday: true })}
                desc={r!.status === 'present' ? `${r!.in ?? '—'} – ${r!.out ?? '—'}` : 'On leave'}
                end={
                  <StatusBadge
                    status={r!.status === 'present' ? 'active' : 'pending'}
                    label={r!.status === 'present' ? 'Present' : 'Leave'}
                  />
                }
                last={i === history.length - 1}
              />
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

// Classes (VP tab) and section detail --------------------------------------------------------------

export function ClassesTab({ tab = true }: { tab?: boolean }) {
  const router = useRouter();
  const attendance = useDb((db) => db.attendance);
  const classTeachers = useDb((db) => db.classTeachers);
  const { sections, staffName, loading } = useLookups();
  const date = today();
  const [f, setF] = useState<'all' | 'unmarked'>('all');
  const list = sections.filter(
    (s) => f === 'all' || (s.studentCount > 0 && !attendance?.[s.id]?.[date]),
  );
  const students = sections.reduce((n, s) => n + s.studentCount, 0);
  return (
    <Screen
      title="Classrooms"
      sub={`${sections.length} sections · ${students.toLocaleString('en-IN')} students`}
      tab={tab}
    >
      <Segments
        value={f}
        onChange={setF}
        items={[
          { value: 'all', label: 'All sections' },
          { value: 'unmarked', label: 'Attendance pending' },
        ]}
      />
      {loading ? (
        <Loading />
      ) : list.length ? (
        <Card>
          {list.map((s, i) => {
            const pct = attendancePct(attendance?.[s.id]?.[date]?.marks);
            return (
              <Row
                key={s.id}
                icon="layers"
                title={`Class ${sectionLabel(s)}`}
                desc={`${s.studentCount} students · ${staffName(classTeachers?.[s.id])}`}
                end={
                  pct != null ? (
                    `${pct}%`
                  ) : s.studentCount ? (
                    <Badge label="Not marked" tone="warn" />
                  ) : undefined
                }
                last={i === list.length - 1}
                onPress={() => router.push(`/classes/${s.id}`)}
              />
            );
          })}
        </Card>
      ) : (
        <Empty
          text={
            f === 'unmarked' ? 'All sections have marked attendance.' : 'No sections this year.'
          }
          icon="layers"
        />
      )}
    </Screen>
  );
}

export function SectionDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { section, staffName, subjectName } = useLookups();
  const s = section(id);
  const students = useStudents();
  const attendance = useDb((db) => db.attendance[id]);
  const timetable = useDb((db) => db.timetable[id]);
  const ct = useDb((db) => db.classTeachers[id]);
  const kids = (students.data ?? [])
    .filter((x) => x.enrollment?.sectionId === id)
    .sort((a, b) => (a.enrollment?.rollNumber ?? 999) - (b.enrollment?.rollNumber ?? 999));
  const sheets = Object.entries(attendance ?? {}).sort(([a], [b]) => b.localeCompare(a));
  const avg = sheets.length
    ? Math.round(
        sheets.reduce((n, [, sh]) => n + (attendancePct(sh.marks) ?? 0), 0) / sheets.length,
      )
    : null;
  const todayPeriods = Object.entries(timetable?.[String(dayOfWeek(today()))] ?? {}).sort(
    ([a], [b]) => Number(a) - Number(b),
  );
  if (!s)
    return (
      <Screen title="Section">
        <Loading />
      </Screen>
    );
  return (
    <Screen title={`Class ${sectionLabel(s)}`} sub={`${s.studentCount} students`}>
      <Grid>
        <StatTile
          value={avg != null ? `${avg}%` : '—'}
          label={`Attendance, last ${sheets.length} days`}
          accent="c3"
        />
        <StatTile
          value={attendance?.[today()] ? `${attendancePct(attendance[today()]!.marks)}%` : '—'}
          label="Today"
          accent="c2"
          onPress={() => router.push({ pathname: '/attendance/mark', params: { section: id } })}
        />
      </Grid>
      <Card>
        <Row icon="user" title="Class teacher" desc={staffName(ct)} chevron={false} />
        <Row
          icon="cal"
          title="Timetable"
          desc="Week view"
          onPress={() => router.push(`/timetable/${id}`)}
          last
        />
      </Card>
      {todayPeriods.length ? (
        <>
          <Sec title="Today" />
          <Card>
            {todayPeriods.map(([p, slot], i) => (
              <Row
                key={p}
                icon="book"
                title={`Period ${p} · ${subjectName(slot.subjectId)}`}
                desc={`${staffName(slot.teacherId)} · ${slot.room}`}
                last={i === todayPeriods.length - 1}
              />
            ))}
          </Card>
        </>
      ) : null}
      <Sec title={`Students (${kids.length})`} />
      {kids.length ? (
        <Card>
          {kids.map((k, i) => (
            <Row
              key={k.id}
              avatar={k.fullName}
              title={k.fullName}
              desc={`Roll ${k.enrollment?.rollNumber ?? '—'}`}
              last={i === kids.length - 1}
              onPress={() => router.push(`/people/student/${k.id}`)}
            />
          ))}
        </Card>
      ) : (
        <Empty
          text={students.isLoading ? 'Loading…' : 'No students in this section.'}
          icon="users"
        />
      )}
    </Screen>
  );
}
