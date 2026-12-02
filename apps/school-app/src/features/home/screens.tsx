import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { sectionLabel, useStaff, useStudents } from '@/core/api/queries';
import { useDb, when } from '@/core/local/db';
import {
  Badge,
  Banner,
  Bar,
  Card,
  Empty,
  Grid,
  QuickActions,
  Row,
  Section as Sec,
  StatTile,
  StatusBadge,
  T,
  fmtDate,
  today,
} from '@/ui';
import { Screen, greeting, todayLong } from '@/shell/Screen';
import { useLookups, useMe } from '@/shell/hooks';
import { attendancePct, dayOfWeek, useMySections } from '@/features/attendance/screens';
import { usePeriodTimes } from '@/features/academics/timetable';
import { useSetupStatus } from '@/features/setup/screens';
import { ApprovalRow } from '@/features/approvals/screens';

/** Today's school-wide attendance for students and staff. */
function useTodayNumbers() {
  const attendance = useDb((db) => db.attendance);
  const staffDays = useDb((db) => db.staffDays[today()]);
  const { sections, staff } = useLookups();
  return useMemo(() => {
    let total = 0;
    let present = 0;
    let unmarked = 0;
    sections.forEach((s) => {
      const sh = attendance?.[s.id]?.[today()];
      if (!sh) {
        if (s.studentCount > 0) unmarked++;
        return;
      }
      const v = Object.values(sh.marks);
      total += v.length;
      present += v.filter((m) => m !== 'A').length;
    });
    const staffPresent = staff.filter((s) => staffDays?.[s.id]?.status === 'present').length;
    const staffAway = staff.filter((s) => staffDays?.[s.id]?.status === 'leave').length;
    return {
      studentPct: total ? Math.round((present * 100) / total) : null,
      present,
      total,
      unmarked,
      staffPct: staff.length ? Math.round((staffPresent * 100) / staff.length) : null,
      staffPresent,
      staffAway,
      staffTotal: staff.length,
    };
  }, [attendance, staffDays, sections, staff]);
}

export function HomeTab() {
  const { workspace } = useMe();
  if (workspace === 'principal') return <PrincipalHome />;
  if (workspace === 'vp') return <VpHome />;
  if (workspace === 'admin') return <AdminHome />;
  if (workspace === 'teacher') return <TeacherHome />;
  return <StaffHome />;
}

function PrincipalHome() {
  const router = useRouter();
  const me = useMe();
  const students = useStudents();
  const staff = useStaff();
  const approvals = useDb((db) => db.approvals.filter((a) => a.status === 'pending'));
  const notices = useDb((db) => db.notices.slice(0, 2));
  const leavesToday = useDb(
    (db) =>
      db.leaves.filter((l) => l.status === 'approved' && l.from <= today() && l.to >= today())
        .length,
  );
  const exams = useDb((db) => db.exams);
  const n = useTodayNumbers();
  const { sections } = useLookups();
  const latest = exams?.filter((e) => e.status === 'published').at(-1);
  const teaching = staff.data?.filter((s) => s.staffType === 'teaching').length ?? 0;
  return (
    <Screen
      title={`${greeting()}, ${me.firstName}`}
      sub={todayLong()}
      tab
      greet
      onRefresh={() => void Promise.all([students.refetch(), staff.refetch()])}
      refreshing={students.isRefetching}
    >
      <Grid>
        <StatTile
          value={(students.data?.length ?? 0).toLocaleString('en-IN')}
          label="Students"
          accent="c1"
          onPress={() => router.push('/(app)/(tabs)/people')}
        />
        <StatTile
          value={teaching}
          label="Teaching staff"
          accent="c2"
          onPress={() =>
            router.push({ pathname: '/(app)/(tabs)/people', params: { mode: 'teaching' } })
          }
        />
        <StatTile
          value={(staff.data?.length ?? 0) - teaching}
          label="Other staff"
          accent="c3"
          onPress={() =>
            router.push({ pathname: '/(app)/(tabs)/people', params: { mode: 'non_teaching' } })
          }
        />
        <StatTile
          value={sections.length}
          label="Classes and sections"
          accent="c4"
          onPress={() => router.push('/sections')}
        />
      </Grid>
      {(staff.data?.filter((s) => s.staffType === 'admin').length ?? 1) === 0 ? (
        <Banner
          tone="warn"
          title="Add your school Admin"
          text="The Admin sets up classes, staff and students. Tap to create their account."
          onPress={() => router.push('/admins')}
        />
      ) : null}
      <Sec title="Needs your attention" />
      <Card>
        <Row
          icon="chk"
          iconAccent="c4"
          title="Pending approvals"
          end={<T weight="700">{approvals?.length ?? 0}</T>}
          onPress={() => router.push('/(app)/(tabs)/approvals')}
        />
        <Row
          icon="alert"
          iconAccent="bad"
          title="Sections without attendance"
          end={<T weight="700">{n.unmarked}</T>}
          onPress={() => router.push('/attendance/unmarked')}
        />
        <Row
          icon="clock"
          title="Staff away today"
          end={<T weight="700">{leavesToday}</T>}
          onPress={() => router.push('/staff-leave')}
          last
        />
      </Card>
      <QuickActions
        items={[
          { label: 'Notice', icon: 'mega', onPress: () => router.push('/notices/new') },
          { label: 'Calendar', icon: 'cal', accent: 'c2', onPress: () => router.push('/calendar') },
          {
            label: 'Performance',
            icon: 'chart',
            accent: 'c3',
            onPress: () => router.push('/performance'),
          },
          {
            label: 'Attendance',
            icon: 'chk',
            accent: 'c4',
            onPress: () => router.push('/attendance-overview'),
          },
          { label: 'Staff leave', icon: 'clock', onPress: () => router.push('/staff-leave') },
          { label: 'Admins', icon: 'key', accent: 'c2', onPress: () => router.push('/admins') },
        ]}
      />
      <Sec title="Attendance today" />
      <Card pad>
        <Bar
          label={`Students${n.total ? ` (${n.present} of ${n.total})` : ''}`}
          value={n.studentPct ?? 0}
        />
        <Bar
          label={`Staff (${n.staffPresent} of ${n.staffTotal})`}
          value={n.staffPct ?? 0}
          accent="c1"
        />
      </Card>
      {latest ? (
        <Banner
          tone="ok"
          title={`${latest.name} results are published`}
          text="See class and subject performance."
          onPress={() => router.push('/performance')}
        />
      ) : null}
      {approvals?.length ? (
        <>
          <Sec
            title="Waiting for you"
            action="View all"
            onAction={() => router.push('/(app)/(tabs)/approvals')}
          />
          <Card>
            {approvals.slice(0, 3).map((a, i, arr) => (
              <ApprovalRow
                key={a.id}
                a={a}
                last={i === arr.length - 1}
                onPress={() => router.push(`/approvals/${a.id}`)}
              />
            ))}
          </Card>
        </>
      ) : null}
      <Sec
        title="Notices"
        action="View all"
        onAction={() => router.push('/(app)/(tabs)/notices')}
      />
      <Card>
        {(notices ?? []).map((x, i, arr) => (
          <Row
            key={x.id}
            icon="mega"
            iconAccent={x.important ? 'bad' : 'c1'}
            title={x.title}
            desc={when(x.publishedAt)}
            last={i === arr.length - 1}
            onPress={() => router.push(`/notices/${x.id}`)}
          />
        ))}
      </Card>
    </Screen>
  );
}

function VpHome() {
  const router = useRouter();
  const me = useMe();
  const n = useTodayNumbers();
  const subs = useDb((db) => db.substitutions.filter((s) => s.date === today()));
  const approvals = useDb((db) => db.approvals.filter((a) => a.status === 'pending'));
  const exams = useDb((db) =>
    db.exams.filter((e) => e.status !== 'published' && e.status !== 'draft'),
  );
  const open = subs?.filter((s) => s.status === 'open').length ?? 0;
  return (
    <Screen title={`${greeting()}, ${me.firstName}`} sub={todayLong()} tab greet>
      <Grid>
        <StatTile
          value={n.studentPct != null ? `${n.studentPct}%` : '—'}
          label="Students present"
          accent="c3"
          onPress={() => router.push('/attendance-overview')}
        />
        <StatTile
          value={n.unmarked}
          label="Sections not marked"
          accent="c4"
          onPress={() => router.push('/attendance/unmarked')}
        />
        <StatTile
          value={open}
          label="Periods need cover"
          accent="c1"
          onPress={() => router.push('/(app)/(tabs)/cover')}
        />
        <StatTile
          value={approvals?.length ?? 0}
          label="Approvals waiting"
          accent="c2"
          onPress={() => router.push('/(app)/(tabs)/approvals')}
        />
      </Grid>
      {open ? (
        <Banner
          tone="warn"
          title={`${open} periods need a substitute today`}
          text="Assign free teachers from the Cover tab."
          onPress={() => router.push('/(app)/(tabs)/cover')}
        />
      ) : null}
      <QuickActions
        items={[
          { label: 'Exams', icon: 'doc', onPress: () => router.push('/exams') },
          {
            label: 'Staff tasks',
            icon: 'list',
            accent: 'c2',
            onPress: () => router.push('/coordination'),
          },
          {
            label: 'Staff leave',
            icon: 'clock',
            accent: 'c3',
            onPress: () => router.push('/staff-leave'),
          },
          {
            label: 'Notice',
            icon: 'mega',
            accent: 'c4',
            onPress: () => router.push('/notices/new'),
          },
          { label: 'Calendar', icon: 'cal', onPress: () => router.push('/calendar') },
          {
            label: 'Performance',
            icon: 'chart',
            accent: 'c2',
            onPress: () => router.push('/performance'),
          },
        ]}
      />
      {exams?.length ? (
        <>
          <Sec title="Exams in progress" />
          <Card>
            {exams.map((e, i) => (
              <Row
                key={e.id}
                icon="doc"
                title={e.name}
                desc={e.papers[0] ? `From ${fmtDate(e.papers[0].date, { year: false })}` : ''}
                end={
                  <StatusBadge
                    status="pending"
                    label={
                      e.status === 'marks_open'
                        ? 'Marks entry'
                        : e.status === 'scheduled'
                          ? 'Scheduled'
                          : 'Approval'
                    }
                  />
                }
                last={i === exams.length - 1}
                onPress={() => router.push(`/exams/${e.id}`)}
              />
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

function AdminHome() {
  const router = useRouter();
  const me = useMe();
  const setup = useSetupStatus();
  const students = useStudents();
  const staff = useStaff();
  const n = useTodayNumbers();
  const myPending = useDb(
    (db) =>
      db.approvals.filter((a) => a.status === 'pending' && a.requestedBy.role === 'Admin').length,
  );
  const fees = useDb((db) => db.fees.filter((f) => f.status === 'pending').length);
  const teaching = staff.data?.filter((s) => s.staffType === 'teaching').length ?? 0;
  return (
    <Screen
      title={`${greeting()}, ${me.firstName}`}
      sub={`${todayLong()} · Admin`}
      tab
      greet
      onRefresh={() => void Promise.all([students.refetch(), staff.refetch()])}
      refreshing={students.isRefetching}
    >
      {!setup.loading && !setup.complete ? (
        <Banner
          tone="warn"
          title="Academic setup is incomplete"
          text={`${setup.done} of ${setup.total} steps done. Finish it before adding students and attendance.`}
          onPress={() => router.push('/setup')}
        />
      ) : !setup.loading && !setup.hasPeople ? (
        <Banner
          tone="info"
          title="Next: add teachers and students"
          text="Setup is complete. Tap to add people."
          onPress={() => router.push('/(app)/(tabs)/people')}
        />
      ) : null}
      <Grid>
        <StatTile
          icon="cap"
          value={(students.data?.length ?? 0).toLocaleString('en-IN')}
          label="Students"
          accent="c1"
          onPress={() => router.push('/(app)/(tabs)/people')}
        />
        <StatTile
          icon="users"
          value={teaching}
          label="Teaching staff"
          accent="c2"
          onPress={() =>
            router.push({ pathname: '/(app)/(tabs)/people', params: { mode: 'teaching' } })
          }
        />
        <StatTile
          icon="badge"
          value={staff.data?.filter((s) => s.staffType === 'non_teaching').length ?? 0}
          label="Non-teaching"
          accent="c3"
          onPress={() =>
            router.push({ pathname: '/(app)/(tabs)/people', params: { mode: 'non_teaching' } })
          }
        />
        <StatTile
          icon="chk"
          value={myPending ?? 0}
          label="My requests pending"
          accent="c4"
          onPress={() => router.push('/my-requests')}
        />
      </Grid>
      <QuickActions
        items={[
          {
            label: 'Academic setup',
            icon: 'layers',
            accent: 'c2',
            onPress: () => router.push('/setup'),
          },
          {
            label: 'Add student',
            icon: 'userplus',
            onPress: () => router.push('/people/student-form'),
          },
          { label: 'Holidays', icon: 'cal', accent: 'c3', onPress: () => router.push('/holidays') },
          {
            label: 'Notice',
            icon: 'mega',
            accent: 'bad',
            onPress: () => router.push('/notices/new'),
          },
          {
            label: 'Attendance',
            icon: 'chk',
            accent: 'c3',
            onPress: () => router.push('/attendance-overview'),
          },
          {
            label: 'Exams',
            icon: 'doc',
            accent: 'c4',
            onPress: () => router.push('/(app)/(tabs)/results'),
          },
        ]}
      />
      <Card>
        <Row
          icon="msg"
          title="Communication"
          desc="Notices and messages to students"
          onPress={() => router.push('/communication')}
        />
        <Row
          icon="bill"
          title="Fee structure"
          desc={fees ? `${fees} waiting for the Principal` : 'By class and term'}
          onPress={() => router.push('/fees')}
          last
        />
      </Card>
      <Sec title="Today’s overview" />
      <Grid>
        <StatTile
          value={n.studentPct != null ? `${n.studentPct}%` : '—'}
          label={`Students, ${n.present} of ${n.total} present`}
          accent="c3"
          onPress={() => router.push('/attendance-overview')}
        />
        <StatTile
          value={n.staffPct != null ? `${n.staffPct}%` : '—'}
          label={`Staff, ${n.staffPresent} of ${n.staffTotal}`}
          accent="c1"
          onPress={() => router.push('/attendance-overview')}
        />
      </Grid>
    </Screen>
  );
}

function TeacherHome() {
  const router = useRouter();
  const me = useMe();
  const timetable = useDb((db) => db.timetable);
  const attendance = useDb((db) => db.attendance);
  const exams = useDb((db) => db.exams.filter((e) => e.status === 'marks_open'));
  const subs = useDb((db) =>
    db.substitutions.filter((s) => s.date === today() && s.substituteId === me.staffId),
  );
  const notices = useDb((db) =>
    db.notices.filter((n) => n.audience !== 'students' && n.audience !== 'parents').slice(0, 2),
  );
  const mine = useMySections();
  const { sectionName, subjectName } = useLookups();
  const pt = usePeriodTimes();
  const day = String(dayOfWeek(today()));
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const periods = useMemo(() => {
    const out: { p: number; label: string; room: string; cover?: boolean }[] = [];
    Object.entries(timetable ?? {}).forEach(([sid, g]) =>
      Object.entries(g[day] ?? {}).forEach(
        ([p, slot]) =>
          slot.teacherId === me.staffId &&
          out.push({
            p: Number(p),
            label: `${subjectName(slot.subjectId)} · ${sectionName(sid)}`,
            room: slot.room,
          }),
      ),
    );
    (subs ?? []).forEach((s) =>
      out.push({
        p: s.period,
        label: `Cover: ${subjectName(s.subjectId)} · ${sectionName(s.sectionId)}`,
        room: '',
        cover: true,
      }),
    );
    return out.sort((a, b) => a.p - b.p);
  }, [timetable, subs, day, me.staffId, sectionName, subjectName]);
  const ct = mine.find((m) => m.classTeacher)?.section;
  const ctMarked = ct ? attendance?.[ct.id]?.[today()] : undefined;
  const toMin = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return (h! < 7 ? h! + 12 : h!) * 60 + m!;
  };
  return (
    <Screen
      title={`${greeting()}, ${me.firstName}`}
      sub={`${todayLong()}${ct ? ` · Class teacher ${sectionLabel(ct)}` : ''}`}
      tab
      greet
    >
      {ct && !ctMarked ? (
        <Banner
          tone="warn"
          title={`Mark attendance for ${sectionLabel(ct)}`}
          text={`${ct.studentCount} students`}
          onPress={() => router.push({ pathname: '/attendance/mark', params: { section: ct.id } })}
        />
      ) : null}
      {ct && ctMarked ? (
        <Banner
          tone="ok"
          text={`Attendance for ${sectionLabel(ct)} is done: ${attendancePct(ctMarked.marks)}% present.`}
        />
      ) : null}
      <Sec
        title={`Today’s periods (${periods.length})`}
        action="Week"
        onAction={() => router.push('/timetable/me')}
      />
      {periods.length ? (
        <Card>
          {periods.map((x, i) => {
            const start = toMin(pt.time(x.p));
            const now = nowMin >= start && nowMin < start + 45;
            return (
              <Row
                key={`${x.p}${x.label}`}
                icon={x.cover ? 'swap' : 'book'}
                iconAccent={now ? 'ok' : x.cover ? 'c4' : 'c2'}
                title={x.label}
                desc={`P${x.p} · ${pt.time(x.p)}${x.room ? ` · ${x.room}` : ''}`}
                end={now ? <Badge label="Now" tone="ok" /> : undefined}
                last={i === periods.length - 1}
              />
            );
          })}
        </Card>
      ) : (
        <Empty text="No periods today." icon="cal" />
      )}
      <QuickActions
        items={[
          {
            label: 'Attendance',
            icon: 'chk',
            onPress: () => router.push('/(app)/(tabs)/attendance'),
          },
          {
            label: 'Homework',
            icon: 'book',
            accent: 'c2',
            onPress: () => router.push('/homework/new'),
          },
          { label: 'Marks', icon: 'pen', accent: 'c4', onPress: () => router.push('/marks') },
          {
            label: 'Message',
            icon: 'msg',
            accent: 'c3',
            onPress: () => router.push('/messages/new'),
          },
          { label: 'Leave', icon: 'clock', onPress: () => router.push('/my-leave') },
          {
            label: 'Cover',
            icon: 'swap',
            accent: 'c2',
            onPress: () => router.push('/sub-request'),
          },
        ]}
      />
      {exams?.length ? (
        <Banner
          tone="info"
          title={`Marks entry open: ${exams.map((e) => e.name).join(', ')}`}
          text={
            exams[0]?.marksDueOn
              ? `Until ${fmtDate(exams[0].marksDueOn, { weekday: true })}`
              : 'Enter marks for your subjects'
          }
          onPress={() => router.push('/marks')}
        />
      ) : null}
      {notices?.length ? (
        <>
          <Sec title="Notices" action="View all" onAction={() => router.push('/notice-board')} />
          <Card>
            {notices.map((x, i, arr) => (
              <Row
                key={x.id}
                icon="mega"
                title={x.title}
                desc={when(x.publishedAt)}
                last={i === arr.length - 1}
                onPress={() => router.push(`/notices/${x.id}`)}
              />
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

function StaffHome() {
  const router = useRouter();
  const me = useMe();
  const tasks = useDb((db) =>
    db.tasks.filter((t) => t.assigneeId === me.staffId && t.status !== 'done'),
  );
  const day = useDb((db) => db.staffDays[today()]?.[me.staffId]);
  const assets = useDb((db) => db.assets.filter((a) => a.custodianId === me.staffId));
  const damage = useDb((db) => db.damage.filter((d) => d.status === 'open').length);
  const notices = useDb((db) =>
    db.notices.filter((n) => n.audience === 'all' || n.audience === 'staff').slice(0, 2),
  );
  return (
    <Screen
      title={`${greeting()}, ${me.firstName}`}
      sub={`${todayLong()}${me.staff?.designation ? ` · ${me.staff.designation.name}` : ''}`}
      tab
      greet
    >
      <Card pad accent={day?.in ? 'ok' : 'c4'}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <T size={12.5} tone="mut">
              Today
            </T>
            <T serif size={19}>
              {day?.in ? `Checked in at ${day.in}` : 'Not checked in yet'}
            </T>
            {day?.out ? <T tone="mut">Checked out at {day.out}</T> : null}
          </View>
          <Badge label={day?.in ? 'Present' : 'Check in'} tone={day?.in ? 'ok' : 'warn'} />
        </View>
        <Row
          icon="clock"
          title={day?.in ? (day.out ? 'See my attendance' : 'Check out') : 'Check in now'}
          onPress={() => router.push('/attendance/me')}
          last
        />
      </Card>
      <Grid>
        <StatTile
          value={tasks?.length ?? 0}
          label="Open tasks"
          accent="c1"
          onPress={() => router.push('/(app)/(tabs)/tasks')}
        />
        <StatTile
          value={assets?.length ?? 0}
          label="Assets in my care"
          accent="c2"
          onPress={() => router.push('/(app)/(tabs)/assets')}
        />
        <StatTile
          value={damage ?? 0}
          label="Open damage reports"
          accent="c4"
          onPress={() => router.push('/(app)/(tabs)/assets')}
        />
      </Grid>
      <Sec
        title="Due soon"
        action="All tasks"
        onAction={() => router.push('/(app)/(tabs)/tasks')}
      />
      {tasks?.length ? (
        <Card>
          {[...tasks]
            .sort((a, b) => a.due.localeCompare(b.due))
            .slice(0, 4)
            .map((t, i, arr) => (
              <Row
                key={t.id}
                icon="list"
                iconAccent={t.due <= today() ? 'bad' : 'c1'}
                title={t.title}
                desc={
                  t.due === today()
                    ? 'Due today'
                    : `Due ${fmtDate(t.due, { weekday: true, year: false })}`
                }
                end={t.priority === 'high' ? <Badge label="High" tone="bad" /> : undefined}
                last={i === arr.length - 1}
                onPress={() => router.push(`/tasks/${t.id}`)}
              />
            ))}
        </Card>
      ) : (
        <Empty text="No open tasks." icon="ok" />
      )}
      {notices?.length ? (
        <>
          <Sec title="Notices" />
          <Card>
            {notices.map((x, i, arr) => (
              <Row
                key={x.id}
                icon="mega"
                title={x.title}
                desc={when(x.publishedAt)}
                last={i === arr.length - 1}
                onPress={() => router.push(`/notices/${x.id}`)}
              />
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
