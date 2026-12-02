import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { sectionLabel, useStaff } from '@/core/api/queries';
import {
  daysBetween,
  notify,
  nowIso,
  requestApproval,
  uid,
  update,
  useDb,
  when,
} from '@/core/local/db';
import type { Holiday, HolidayType, LeaveType, Task } from '@/core/local/types';
import { usePermission } from '@/core/permissions';
import {
  Badge,
  Banner,
  Bar,
  Button,
  Buttons,
  Card,
  Chips,
  DateField,
  Empty,
  Field,
  Grid,
  Input,
  KeyValues,
  MONTHS,
  Row,
  Section as Sec,
  Segments,
  Select,
  Sheet,
  StatTile,
  StatusBadge,
  T,
  WEEKDAYS,
  fmtDate,
  toast,
  today,
  useT,
} from '@/ui';
import { Screen } from '@/shell/Screen';
import { useLookups, useMe } from '@/shell/hooks';
import { dayOfWeek } from '@/features/attendance/screens';
import { usePeriodTimes } from '@/features/academics/timetable';
import { copyOrShare } from '@/shell/shared';

// Cover (substitutions) -----------------------------------------------------------------------------

export function CoverTab({ tab = true }: { tab?: boolean }) {
  const subs = useDb((db) => db.substitutions);
  const timetable = useDb((db) => db.timetable);
  const { staff, sectionName, subjectName, staffName } = useLookups();
  const pt = usePeriodTimes();
  const [date, setDate] = useState(today());
  const [assign, setAssign] = useState<string | null>(null);
  const day = String(dayOfWeek(date));
  const list = (subs ?? []).filter((s) => s.date === date).sort((a, b) => a.period - b.period);
  const open = list.filter((s) => s.status === 'open').length;
  const current = list.find((s) => s.id === assign);
  const free = useMemo(() => {
    if (!current) return [];
    const busy = new Set<string>();
    Object.values(timetable ?? {}).forEach((g) => {
      const slot = g[day]?.[String(current.period)];
      if (slot) busy.add(slot.teacherId);
    });
    (subs ?? []).forEach(
      (s) =>
        s.date === date &&
        s.period === current.period &&
        s.substituteId &&
        busy.add(s.substituteId),
    );
    const load = (id: string) =>
      Object.values(timetable ?? {}).reduce(
        (n, g) => n + Object.keys(g[day] ?? {}).filter((p) => g[day]![p]!.teacherId === id).length,
        0,
      );
    return staff
      .filter(
        (t) => t.staffType === 'teaching' && t.id !== current.absentTeacherId && !busy.has(t.id),
      )
      .map((t) => ({ t, load: load(t.id) }))
      .sort((a, b) => a.load - b.load);
  }, [current, timetable, subs, staff, day, date]);
  return (
    <Screen
      title="Substitute teachers"
      sub={open ? `${open} period${open > 1 ? 's' : ''} need cover` : 'All periods covered'}
      tab={tab}
    >
      <View style={{ marginBottom: 12 }}>
        <DateField value={date} onChange={setDate} min={today()} />
      </View>
      {list.length ? (
        <Card>
          {list.map((s, i) => (
            <Row
              key={s.id}
              icon={s.status === 'assigned' ? 'ok' : 'swap'}
              iconAccent={s.status === 'assigned' ? 'ok' : 'c4'}
              title={`P${s.period} · ${pt.time(s.period)} · Class ${sectionName(s.sectionId)}`}
              desc={`${subjectName(s.subjectId)} · ${staffName(s.absentTeacherId)} (${s.reason})${s.substituteId ? ` → ${staffName(s.substituteId)}` : ''}`}
              end={
                s.status === 'assigned' ? (
                  <StatusBadge status="done" label="Covered" />
                ) : (
                  <Badge label="Needs cover" tone="warn" />
                )
              }
              last={i === list.length - 1}
              onPress={() => setAssign(s.id)}
            />
          ))}
        </Card>
      ) : (
        <Empty text="No absences needing cover on this day." icon="ok" />
      )}
      <Sheet
        open={!!current}
        onClose={() => setAssign(null)}
        title={current ? `Cover P${current.period}, Class ${sectionName(current.sectionId)}` : ''}
      >
        <T tone="mut" style={{ marginBottom: 10 }}>
          Teachers free in this period, least busy first:
        </T>
        {free.length ? (
          <Card>
            {free.map(({ t, load }, i) => (
              <Row
                key={t.id}
                avatar={t.fullName}
                title={t.fullName}
                desc={`${load} periods that day`}
                last={i === free.length - 1}
                onPress={() => {
                  update((db) => {
                    const x = db.substitutions.find((y) => y.id === current!.id);
                    if (x) {
                      x.substituteId = t.id;
                      x.status = 'assigned';
                    }
                    notify(db, {
                      roles: ['teacher'],
                      title: `Substitution: P${current!.period}, Class ${sectionName(current!.sectionId)}`,
                      desc: `${fmtDate(date, { weekday: true })} · for ${t.fullName}`,
                      icon: 'swap',
                    });
                  });
                  setAssign(null);
                  toast(`${t.fullName} assigned`);
                }}
              />
            ))}
          </Card>
        ) : (
          <Empty text="No teacher is free in this period." />
        )}
        {current?.substituteId ? (
          <Button
            label="Remove substitute"
            variant="ghost"
            onPress={() => {
              update((db) => {
                const x = db.substitutions.find((y) => y.id === current.id);
                if (x) {
                  x.substituteId = undefined;
                  x.status = 'open';
                }
              });
              setAssign(null);
            }}
          />
        ) : null}
      </Sheet>
    </Screen>
  );
}

/** Teacher: ask for cover for my periods on a day. */
export function SubRequestScreen() {
  const router = useRouter();
  const me = useMe();
  const timetable = useDb((db) => db.timetable);
  const mineSubs = useDb((db) => db.substitutions.filter((s) => s.absentTeacherId === me.staffId));
  const { sectionName, subjectName, staffName } = useLookups();
  const [date, setDate] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const periods = useMemo(() => {
    if (!date) return [];
    const d = String(dayOfWeek(date));
    const out: { sectionId: string; period: number; subjectId: string }[] = [];
    Object.entries(timetable ?? {}).forEach(([sid, g]) =>
      Object.entries(g[d] ?? {}).forEach(
        ([p, slot]) =>
          slot.teacherId === me.staffId &&
          out.push({ sectionId: sid, period: Number(p), subjectId: slot.subjectId }),
      ),
    );
    return out.sort((a, b) => a.period - b.period);
  }, [date, timetable, me.staffId]);
  const send = () => {
    if (!date || !periods.length || reason.trim().length < 3)
      return toast('Choose a day with periods and give a reason', 'bad');
    update((db) => {
      periods.forEach((p) => {
        if (
          !db.substitutions.some(
            (s) => s.date === date && s.sectionId === p.sectionId && s.period === p.period,
          )
        )
          db.substitutions.push({
            id: uid('SB'),
            date,
            sectionId: p.sectionId,
            period: p.period,
            subjectId: p.subjectId,
            absentTeacherId: me.staffId,
            reason: reason.trim(),
            requestedBy: me.name,
            status: 'open',
          });
      });
      notify(db, {
        roles: ['vice_principal', 'school_admin'],
        title: `Cover needed: ${me.name}`,
        desc: `${periods.length} periods on ${fmtDate(date, { weekday: true })}`,
        icon: 'swap',
      });
    });
    toast('Cover requested');
    router.back();
  };
  return (
    <Screen
      title="Substitution request"
      sub="Ask for cover for your periods"
      dock={
        <Button
          label={`Request cover${periods.length ? ` for ${periods.length} periods` : ''}`}
          onPress={send}
        />
      }
    >
      <Field label="Day">
        <DateField value={date} onChange={setDate} min={today()} />
      </Field>
      {date ? (
        periods.length ? (
          <Card>
            {periods.map((p, i) => (
              <Row
                key={`${p.sectionId}${p.period}`}
                icon="book"
                title={`P${p.period} · Class ${sectionName(p.sectionId)}`}
                desc={subjectName(p.subjectId)}
                last={i === periods.length - 1}
              />
            ))}
          </Card>
        ) : (
          <Empty text="You have no periods that day." />
        )
      ) : null}
      <Field label="Reason">
        <Input
          value={reason}
          onChange={setReason}
          placeholder="e.g. Exam duty at the board office"
        />
      </Field>
      {mineSubs?.length ? (
        <>
          <Sec title="My requests" />
          <Card>
            {mineSubs.slice(0, 10).map((s, i) => (
              <Row
                key={s.id}
                icon="swap"
                title={`${fmtDate(s.date, { weekday: true, year: false })} · P${s.period} · ${sectionName(s.sectionId)}`}
                desc={
                  s.substituteId ? `Covered by ${staffName(s.substituteId)}` : 'Waiting for cover'
                }
                end={
                  <StatusBadge
                    status={s.status === 'assigned' ? 'done' : 'pending'}
                    label={s.status === 'assigned' ? 'Covered' : 'Open'}
                  />
                }
                last={i === Math.min(mineSubs.length, 10) - 1}
              />
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

// Leave ---------------------------------------------------------------------------------------------

const LEAVE_TYPES: LeaveType[] = ['Casual leave', 'Sick leave', 'Earned leave', 'Half day'];

export function LeaveScreen({ tab }: { tab?: boolean }) {
  const router = useRouter();
  const me = useMe();
  const leaves = useDb((db) =>
    db.leaves
      .filter((l) => l.staffId === me.staffId)
      .sort((a, b) => b.appliedAt.localeCompare(a.appliedAt)),
  );
  const balance = useDb((db) => db.leaveBalance[me.staffId]);
  return (
    <Screen
      title="Leave"
      sub="Your balance and requests"
      tab={tab}
      dock={
        <Button
          label="Apply for leave"
          icon="plus"
          onPress={() => router.push('/leave/apply')}
          testID="leave-apply"
        />
      }
    >
      <Grid>
        {LEAVE_TYPES.slice(0, 3).map((t, i) => (
          <StatTile
            key={t}
            value={balance?.[t] ?? 0}
            label={`${t} left`}
            accent={(['c1', 'c2', 'c3'] as const)[i]}
          />
        ))}
      </Grid>
      <Sec title="Requests" />
      {leaves?.length ? (
        <Card>
          {leaves.map((l, i) => (
            <Row
              key={l.id}
              icon="clock"
              title={`${l.type}, ${daysBetween(l.from, l.to)} day${daysBetween(l.from, l.to) > 1 ? 's' : ''}`}
              desc={`${fmtDate(l.from, { year: false })}${l.to !== l.from ? ` – ${fmtDate(l.to, { year: false })}` : ''} · ${l.reason}`}
              end={<StatusBadge status={l.status} />}
              last={i === leaves.length - 1}
              onPress={l.approvalId ? () => router.push(`/approvals/${l.approvalId}`) : undefined}
            />
          ))}
        </Card>
      ) : (
        <Empty text="No leave requests yet." icon="clock" />
      )}
    </Screen>
  );
}

export function ApplyLeaveScreen() {
  const router = useRouter();
  const me = useMe();
  const balance = useDb((db) => db.leaveBalance[me.staffId]);
  const [type, setType] = useState<LeaveType>('Casual leave');
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const days = from ? daysBetween(from, type === 'Half day' ? from : (to ?? from)) : 0;
  const submit = () => {
    if (!from) return setError('Choose the first day.');
    if (reason.trim().length < 3) return setError('Give a short reason.');
    const end = type === 'Half day' ? from : (to ?? from);
    if (end < from) return setError('The last day cannot be before the first day.');
    if (balance && type !== 'Half day' && (balance[type] ?? 0) < days)
      return setError(`You have ${balance[type] ?? 0} days of ${type.toLowerCase()} left.`);
    update((db) => {
      const id = uid('LV');
      const approvalId = requestApproval(db, {
        type: 'staff_leave',
        title: `${type}, ${me.name}`,
        detail: `${type} from ${fmtDate(from, { weekday: true })}${end !== from ? ` to ${fmtDate(end, { weekday: true })}` : ''}. ${reason.trim()}`,
        scope: `${me.name}, ${days} day${days > 1 ? 's' : ''}`,
        requestedBy: me.person,
        ref: { kind: 'leave', id },
      });
      db.leaves.unshift({
        id,
        staffId: me.staffId,
        name: me.name,
        role: me.active.roleLabel,
        type,
        from,
        to: end,
        reason: reason.trim(),
        status: 'pending',
        approvalId,
        appliedAt: nowIso(),
      });
    });
    toast('Leave request sent');
    router.back();
  };
  return (
    <Screen
      title="Apply for leave"
      dock={
        <Button
          label={days ? `Send request · ${days} day${days > 1 ? 's' : ''}` : 'Send request'}
          onPress={submit}
          testID="leave-send"
        />
      }
    >
      {error ? <Banner tone="bad" text={error} /> : null}
      <Field label="Type">
        <Select
          value={type}
          onChange={setType}
          title="Leave type"
          options={LEAVE_TYPES.map((t) => ({
            value: t,
            label: t,
            desc: t === 'Half day' ? undefined : `${balance?.[t] ?? 0} days left`,
          }))}
        />
      </Field>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label={type === 'Half day' ? 'Day' : 'From'}>
            <DateField value={from} onChange={setFrom} min={today()} />
          </Field>
        </View>
        {type !== 'Half day' ? (
          <View style={{ flex: 1 }}>
            <Field label="To" optional>
              <DateField value={to} onChange={setTo} min={from ?? today()} placeholder="Same day" />
            </Field>
          </View>
        ) : null}
      </View>
      <Field label="Reason">
        <Input
          value={reason}
          onChange={setReason}
          multiline
          placeholder="e.g. Family function"
          testID="leave-reason"
        />
      </Field>
      <Banner
        tone="info"
        text="The Principal or Vice Principal approves leave. Teachers: ask for cover for your periods too."
      />
    </Screen>
  );
}

/** Leaders: who is away, today and coming up. */
export function StaffLeaveScreen() {
  const router = useRouter();
  const leaves = useDb((db) => db.leaves);
  const [f, setF] = useState<'today' | 'upcoming' | 'pending'>('today');
  const t = today();
  const list = (leaves ?? []).filter((l) =>
    f === 'today'
      ? l.status === 'approved' && l.from <= t && l.to >= t
      : f === 'upcoming'
        ? l.status === 'approved' && l.from > t
        : l.status === 'pending',
  );
  return (
    <Screen title="Staff leave" sub="Who is away and when">
      <Segments
        value={f}
        onChange={setF}
        items={[
          { value: 'today', label: 'Today' },
          { value: 'upcoming', label: 'Upcoming' },
          { value: 'pending', label: 'Pending' },
        ]}
      />
      {list.length ? (
        <Card>
          {list.map((l, i) => (
            <Row
              key={l.id}
              avatar={l.name}
              title={l.name}
              desc={`${l.type} · ${fmtDate(l.from, { year: false })}${l.to !== l.from ? ` – ${fmtDate(l.to, { year: false })}` : ''} · ${l.reason}`}
              end={<StatusBadge status={l.status} />}
              last={i === list.length - 1}
              onPress={l.approvalId ? () => router.push(`/approvals/${l.approvalId}`) : undefined}
            />
          ))}
        </Card>
      ) : (
        <Empty text={f === 'today' ? 'Nobody is on leave today.' : 'Nothing here.'} icon="clock" />
      )}
    </Screen>
  );
}

// Tasks ---------------------------------------------------------------------------------------------

const PRIORITY_TONE = { high: 'bad', normal: 'info', low: 'mut' } as const;

export function TasksTab({ tab = true, all }: { tab?: boolean; all?: boolean }) {
  const router = useRouter();
  const me = useMe();
  const tasks = useDb((db) => db.tasks);
  const coordinates = usePermission('staff.coordinate');
  const manages = usePermission('staff.manage');
  const canAssign = coordinates || manages;
  const [f, setF] = useState<'open' | 'done'>('open');
  const list = (tasks ?? [])
    .filter((t) => all || t.assigneeId === me.staffId)
    .filter((t) => (f === 'open' ? t.status !== 'done' : t.status === 'done'))
    .sort((a, b) => a.due.localeCompare(b.due));
  return (
    <Screen
      title={all ? 'Staff coordination' : 'Tasks'}
      sub={all ? 'Work assigned to staff and its status' : 'Assigned to you'}
      tab={tab}
      dock={
        all && canAssign ? (
          <Button label="Assign a task" icon="plus" onPress={() => router.push('/tasks/new')} />
        ) : undefined
      }
    >
      <Segments
        value={f}
        onChange={setF}
        items={[
          { value: 'open', label: 'Open' },
          { value: 'done', label: 'Done' },
        ]}
      />
      {list.length ? (
        <Card>
          {list.map((t, i) => (
            <Row
              key={t.id}
              icon={t.status === 'done' ? 'ok' : 'list'}
              iconAccent={t.status === 'done' ? 'ok' : t.due < today() ? 'bad' : 'c1'}
              title={t.title}
              desc={`${all ? `${t.assigneeName} · ` : ''}Due ${t.due === today() ? 'today' : fmtDate(t.due, { weekday: true, year: false })}`}
              end={
                t.status === 'done' ? undefined : (
                  <Badge
                    label={
                      t.priority === 'high'
                        ? 'High'
                        : t.status === 'in_progress'
                          ? 'In progress'
                          : 'Open'
                    }
                    tone={
                      t.priority === 'high' ? 'bad' : t.status === 'in_progress' ? 'info' : 'mut'
                    }
                  />
                )
              }
              last={i === list.length - 1}
              testID={`task-${t.id}`}
              onPress={() => router.push(`/tasks/${t.id}`)}
            />
          ))}
        </Card>
      ) : (
        <Empty text={f === 'open' ? 'No open tasks. 🎉' : 'Nothing finished yet.'} icon="list" />
      )}
    </Screen>
  );
}

export function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const t = useDb((db) => db.tasks.find((x) => x.id === id));
  const [note, setNote] = useState('');
  if (!t)
    return (
      <Screen title="Task">
        <Empty text="Not found." />
      </Screen>
    );
  const setStatus = (status: Task['status'], text: string) =>
    update((db) => {
      const x = db.tasks.find((y) => y.id === id);
      if (!x) return;
      x.status = status;
      x.updates.push({ at: nowIso(), text, by: me.name });
      if (status === 'done')
        notify(db, {
          roles: ['vice_principal', 'school_admin'],
          title: `Task done: ${x.title}`,
          desc: `By ${me.name}`,
          icon: 'ok',
        });
    });
  return (
    <Screen
      title={t.title}
      sub={t.id}
      dock={
        t.status === 'done' ? (
          <Button label="Reopen" variant="outline" onPress={() => setStatus('open', 'Reopened')} />
        ) : (
          <Buttons>
            {t.status === 'open' ? (
              <Button
                label="Start"
                variant="outline"
                onPress={() => setStatus('in_progress', 'Started')}
              />
            ) : null}
            <Button
              label="Mark done"
              accent="c2"
              onPress={() => {
                setStatus('done', note.trim() || 'Done');
                setNote('');
                toast('Task done');
              }}
              testID="task-done"
            />
          </Buttons>
        )
      }
    >
      <Card pad accent={t.priority === 'high' ? 'bad' : 'c1'}>
        <T>{t.detail}</T>
      </Card>
      <KeyValues
        items={[
          ['Status', <StatusBadge key="s" status={t.status} />],
          [
            'Priority',
            <Badge
              key="p"
              label={t.priority[0]!.toUpperCase() + t.priority.slice(1)}
              tone={PRIORITY_TONE[t.priority]}
            />,
          ],
          ['Due', fmtDate(t.due, { weekday: true })],
          ['Assigned to', t.assigneeName],
          ['Assigned by', t.createdBy],
        ]}
      />
      <Field label="Add a note" optional>
        <Input value={note} onChange={setNote} placeholder="e.g. Waiting for the new stock" />
      </Field>
      {note.trim() ? (
        <Button
          small
          variant="outline"
          label="Add note"
          onPress={() => {
            update((db) =>
              db.tasks
                .find((x) => x.id === id)
                ?.updates.push({ at: nowIso(), text: note.trim(), by: me.name }),
            );
            setNote('');
          }}
        />
      ) : null}
      {t.updates.length ? (
        <>
          <Sec title="Updates" />
          <Card>
            {[...t.updates].reverse().map((u, i) => (
              <Row
                key={u.at + i}
                icon="pen"
                title={u.text}
                desc={`${u.by} · ${when(u.at)}`}
                last={i === t.updates.length - 1}
              />
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

export function NewTaskScreen() {
  const router = useRouter();
  const me = useMe();
  const { staff } = useLookups();
  const [assignee, setAssignee] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [due, setDue] = useState<string | null>(today());
  const [priority, setPriority] = useState<Task['priority']>('normal');
  const save = () => {
    const who = staff.find((s) => s.id === assignee);
    if (!who || title.trim().length < 3 || !due) return toast('Choose who, what and when', 'bad');
    update((db) => {
      db.tasks.unshift({
        id: uid('TK'),
        title: title.trim(),
        detail: detail.trim(),
        assigneeId: who.id,
        assigneeName: who.fullName,
        due,
        priority,
        status: 'open',
        updates: [],
        createdBy: me.name,
      });
      notify(db, {
        roles: [who.staffType === 'teaching' ? 'teacher' : 'non_teaching_staff'],
        title: `New task: ${title.trim()}`,
        desc: `Due ${fmtDate(due, { weekday: true, year: false })} · from ${me.name}`,
        icon: 'list',
      });
    });
    toast(`Task assigned to ${who.fullName}`);
    router.back();
  };
  return (
    <Screen title="Assign a task" dock={<Button label="Assign" onPress={save} />}>
      <Field label="Assign to">
        <Select
          value={assignee}
          onChange={setAssignee}
          title="Staff member"
          options={staff
            .filter((s) => s.staffType !== 'admin')
            .map((s) => ({
              value: s.id,
              label: s.fullName,
              desc: s.designation ?? (s.staffType === 'teaching' ? 'Teacher' : 'Staff'),
            }))}
        />
      </Field>
      <Field label="Task" required>
        <Input value={title} onChange={setTitle} placeholder="e.g. Set up the hall for the PTM" />
      </Field>
      <Field label="Details" optional>
        <Input value={detail} onChange={setDetail} multiline />
      </Field>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="Due">
            <DateField value={due} onChange={setDue} min={today()} />
          </Field>
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Priority">
            <Select
              value={priority}
              onChange={setPriority}
              title="Priority"
              options={[
                { value: 'high', label: 'High' },
                { value: 'normal', label: 'Normal' },
                { value: 'low', label: 'Low' },
              ]}
            />
          </Field>
        </View>
      </View>
    </Screen>
  );
}

// Assets --------------------------------------------------------------------------------------------

const CONDITION = {
  good: ['ok', 'Good'],
  needs_repair: ['warn', 'Needs repair'],
  damaged: ['bad', 'Damaged'],
} as const;

export function AssetsTab({ tab = true }: { tab?: boolean }) {
  const router = useRouter();
  const assets = useDb((db) => db.assets);
  const damage = useDb((db) => db.damage.filter((d) => d.status === 'open'));
  const [cat, setCat] = useState('All');
  const cats = ['All', ...new Set((assets ?? []).map((a) => a.category))];
  const list = (assets ?? []).filter((a) => cat === 'All' || a.category === cat);
  return (
    <Screen
      title="Assets"
      sub={`${assets?.length ?? 0} items · ${damage?.length ?? 0} open damage reports`}
      tab={tab}
      dock={
        <Button
          label="Report damage"
          icon="alert"
          variant="outline"
          onPress={() => router.push('/assets/damage')}
        />
      }
    >
      <Chips value={cat} onChange={setCat} items={cats.map((c) => ({ value: c, label: c }))} />
      {list.length ? (
        <Card>
          {list.map((a, i) => (
            <Row
              key={a.id}
              icon="box"
              iconAccent={CONDITION[a.condition][0]}
              title={a.name}
              desc={`${a.tag} · ${a.location} · qty ${a.quantity}`}
              end={
                a.condition === 'good' ? undefined : (
                  <Badge label={CONDITION[a.condition][1]} tone={CONDITION[a.condition][0]} />
                )
              }
              last={i === list.length - 1}
              onPress={() => router.push(`/assets/${a.id}`)}
            />
          ))}
        </Card>
      ) : (
        <Empty text="No assets in this category." icon="box" />
      )}
    </Screen>
  );
}

export function AssetDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const a = useDb((db) => db.assets.find((x) => x.id === id));
  const reports = useDb((db) => db.damage.filter((d) => d.assetId === id));
  const { staffName } = useLookups();
  if (!a)
    return (
      <Screen title="Asset">
        <Empty text="Not found." />
      </Screen>
    );
  const setCondition = (condition: typeof a.condition) =>
    update((db) => {
      const x = db.assets.find((y) => y.id === id);
      if (x) {
        x.condition = condition;
        x.lastChecked = today();
      }
      if (condition === 'good')
        db.damage.forEach((d) => d.assetId === id && (d.status = 'resolved'));
    });
  return (
    <Screen
      title={a.name}
      sub={a.tag}
      dock={
        <Buttons>
          <Button
            label="Checked today"
            variant="outline"
            icon="tick"
            onPress={() => {
              setCondition(a.condition);
              toast('Marked as checked');
            }}
          />
          <Button
            label="Report damage"
            icon="alert"
            onPress={() => router.push({ pathname: '/assets/damage', params: { asset: a.id } })}
          />
        </Buttons>
      }
    >
      <KeyValues
        items={[
          ['Category', a.category],
          ['Location', a.location],
          ['Quantity', String(a.quantity)],
          [
            'Condition',
            <Badge key="c" label={CONDITION[a.condition][1]} tone={CONDITION[a.condition][0]} />,
          ],
          ['Custodian', staffName(a.custodianId)],
          ['Last checked', fmtDate(a.lastChecked)],
        ]}
      />
      <Field label="Update condition">
        <Segments
          value={a.condition}
          onChange={(v) => {
            setCondition(v);
            toast('Condition updated');
          }}
          items={[
            { value: 'good', label: 'Good' },
            { value: 'needs_repair', label: 'Repair' },
            { value: 'damaged', label: 'Damaged' },
          ]}
        />
      </Field>
      {reports?.length ? (
        <>
          <Sec title="Damage reports" />
          <Card>
            {reports.map((d, i) => (
              <Row
                key={d.id}
                icon="alert"
                iconAccent={d.status === 'open' ? 'bad' : 'ok'}
                title={d.text}
                desc={`${d.by} · ${when(d.at)} · ${d.severity}`}
                end={
                  <StatusBadge
                    status={d.status === 'open' ? 'open' : 'done'}
                    label={d.status === 'open' ? 'Open' : 'Resolved'}
                  />
                }
                last={i === reports.length - 1}
              />
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

export function DamageReportScreen() {
  const router = useRouter();
  const me = useMe();
  const { asset } = useLocalSearchParams<{ asset?: string }>();
  const assets = useDb((db) => db.assets);
  const [assetId, setAsset] = useState<string | null>(asset ?? null);
  const [text, setText] = useState('');
  const [severity, setSeverity] = useState<'minor' | 'major'>('minor');
  const send = () => {
    if (!assetId || text.trim().length < 5)
      return toast('Choose the item and describe the damage', 'bad');
    update((db) => {
      db.damage.unshift({
        id: uid('DM'),
        assetId,
        text: text.trim(),
        severity,
        at: nowIso(),
        by: me.name,
        status: 'open',
      });
      const x = db.assets.find((y) => y.id === assetId);
      if (x) x.condition = severity === 'major' ? 'damaged' : 'needs_repair';
      notify(db, {
        roles: ['school_admin', 'vice_principal'],
        title: `Damage reported: ${x?.name ?? 'asset'}`,
        desc: `${text.trim().slice(0, 60)} · ${me.name}`,
        icon: 'alert',
      });
    });
    toast('Damage reported to the office');
    router.back();
  };
  return (
    <Screen title="Report damage" dock={<Button label="Send report" onPress={send} />}>
      <Field label="Item">
        <Select
          value={assetId}
          onChange={setAsset}
          title="Item"
          options={(assets ?? []).map((a) => ({
            value: a.id,
            label: a.name,
            desc: `${a.tag} · ${a.location}`,
          }))}
        />
      </Field>
      <Field label="What happened">
        <Input
          value={text}
          onChange={setText}
          multiline
          placeholder="e.g. 6 beakers cracked during the practical"
        />
      </Field>
      <Field label="How bad">
        <Segments
          value={severity}
          onChange={setSeverity}
          items={[
            { value: 'minor', label: 'Minor, still usable' },
            { value: 'major', label: 'Major, unusable' },
          ]}
        />
      </Field>
    </Screen>
  );
}

// Holidays and calendar -----------------------------------------------------------------------------

const HOL_TYPES: HolidayType[] = ['Public holiday', 'School holiday', 'Vacation', 'Exam break'];
const MULTI: HolidayType[] = ['Vacation', 'Exam break'];
const holWhen = (h: Holiday) =>
  h.to && h.to !== h.from
    ? `${fmtDate(h.from, { year: false })} – ${fmtDate(h.to)}`
    : fmtDate(h.from, { weekday: true });

export function HolidaysScreen() {
  const router = useRouter();
  const holidays = useDb((db) => [...db.holidays].sort((a, b) => a.from.localeCompare(b.from)));
  const canManage = usePermission('calendar.manage');
  return (
    <Screen
      title="Holidays"
      sub="This academic year"
      dock={
        canManage ? (
          <Button label="Add holiday" icon="plus" onPress={() => router.push('/holidays/new')} />
        ) : undefined
      }
    >
      {canManage ? (
        <Banner
          tone="info"
          text="New and changed holidays need the Principal’s or Vice Principal’s approval before they show in the calendar."
        />
      ) : null}
      {holidays?.length ? (
        <Card>
          {holidays.map((h, i) => (
            <Row
              key={h.id}
              icon="cal"
              iconAccent={h.status === 'approved' ? 'c2' : h.status === 'pending' ? 'warn' : 'bad'}
              title={h.name}
              desc={`${holWhen(h)} · ${h.type} · ${h.appliesTo}`}
              end={h.status === 'approved' ? undefined : <StatusBadge status={h.status} />}
              last={i === holidays.length - 1}
              onPress={h.approvalId ? () => router.push(`/approvals/${h.approvalId}`) : undefined}
            />
          ))}
        </Card>
      ) : (
        <Empty text="No holidays added yet." icon="cal" />
      )}
    </Screen>
  );
}

export function NewHolidayScreen() {
  const router = useRouter();
  const me = useMe();
  const [name, setName] = useState('');
  const [type, setType] = useState<HolidayType>('Public holiday');
  const [appliesTo, setApplies] = useState<Holiday['appliesTo']>('Whole school');
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [desc, setDesc] = useState('');
  const [error, setError] = useState<string | null>(null);
  const multi = MULTI.includes(type);
  const save = () => {
    if (name.trim().length < 2) return setError('Name the holiday.');
    if (!from) return setError('Choose the date.');
    if (multi && to && to < from) return setError('The end date is before the start date.');
    update((db) => {
      const id = uid('HL');
      const h: Holiday = {
        id,
        name: name.trim(),
        type,
        appliesTo,
        from,
        to: multi ? (to ?? undefined) : undefined,
        description: desc.trim() || undefined,
        status: 'pending',
      };
      h.approvalId = requestApproval(db, {
        type: 'holiday',
        title: h.name,
        detail: `${type} for ${appliesTo.toLowerCase()}. ${desc.trim()}`,
        scope: `${appliesTo}, ${holWhen(h)}`,
        requestedBy: me.person,
        ref: { kind: 'holiday', id },
      });
      db.holidays.push(h);
    });
    toast('Sent for approval');
    router.back();
  };
  return (
    <Screen title="Add holiday" dock={<Button label="Save and send for approval" onPress={save} />}>
      {error ? <Banner tone="bad" text={error} /> : null}
      <Field label="Holiday name" required>
        <Input
          value={name}
          onChange={setName}
          placeholder={multi ? 'e.g. Winter vacation' : 'e.g. Christmas'}
        />
      </Field>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="Type">
            <Select
              value={type}
              onChange={setType}
              title="Holiday type"
              options={HOL_TYPES.map((t) => ({ value: t, label: t }))}
            />
          </Field>
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Applies to">
            <Select
              value={appliesTo}
              onChange={setApplies}
              title="Applies to"
              options={(['Whole school', 'Students only', 'Staff only'] as const).map((t) => ({
                value: t,
                label: t,
              }))}
            />
          </Field>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label={multi ? 'From' : 'Date'}>
            <DateField value={from} onChange={setFrom} min={today()} />
          </Field>
        </View>
        {multi ? (
          <View style={{ flex: 1 }}>
            <Field label="To">
              <DateField value={to} onChange={setTo} min={from ?? today()} />
            </Field>
          </View>
        ) : null}
      </View>
      <Field label="Description" optional>
        <Input value={desc} onChange={setDesc} multiline placeholder="Shown in the calendar" />
      </Field>
    </Screen>
  );
}

/** Month calendar: holidays, events and exam papers. */
export function CalendarScreen() {
  const { c } = useT();
  const router = useRouter();
  const holidays = useDb((db) => db.holidays.filter((h) => h.status === 'approved'));
  const events = useDb((db) => db.events);
  const exams = useDb((db) => db.exams.filter((e) => e.status !== 'draft'));
  const { subjectName } = useLookups();
  const canManage = usePermission('calendar.manage');
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [picked, setPicked] = useState(today());
  const ym = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
  const items = useMemo(() => {
    const m = new Map<string, { text: string; kind: 'holiday' | 'event' | 'exam' }[]>();
    const add = (d: string, text: string, kind: 'holiday' | 'event' | 'exam') =>
      m.set(d, [...(m.get(d) ?? []), { text, kind }]);
    (holidays ?? []).forEach((h) => {
      const end = h.to ?? h.from;
      for (
        let d = new Date(`${h.from}T00:00:00`);
        d <= new Date(`${end}T00:00:00`);
        d = new Date(d.getTime() + 86_400_000)
      ) {
        add(
          `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
          h.name,
          'holiday',
        );
      }
    });
    (events ?? []).forEach((e) => add(e.date, e.title, 'event'));
    (exams ?? []).forEach((e) =>
      e.papers.forEach((p) => add(p.date, `${e.name}: ${subjectName(p.subjectId)}`, 'exam')),
    );
    return m;
  }, [holidays, events, exams, subjectName]);
  const days = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const cells = [
    ...Array(cursor.getDay()).fill(null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];
  const colour = { holiday: c.c2, event: c.c4, exam: c.c1 };
  const monthItems = [...items.entries()]
    .filter(([d]) => d.startsWith(ym))
    .sort(([a], [b]) => a.localeCompare(b));
  return (
    <Screen
      title="School calendar"
      sub={`${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}`}
      dock={
        canManage ? (
          <Button
            label="Holidays"
            variant="outline"
            icon="cal"
            onPress={() => router.push('/holidays')}
          />
        ) : undefined
      }
    >
      <Card pad>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <Pressable
            onPress={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            hitSlop={10}
            style={{ padding: 6 }}
          >
            <T size={18}>‹</T>
          </Pressable>
          <T weight="700" center style={{ flex: 1 }}>
            {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
          </T>
          <Pressable
            onPress={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            hitSlop={10}
            style={{ padding: 6 }}
          >
            <T size={18}>›</T>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {WEEKDAYS.map((w) => (
            <View key={w} style={{ width: '14.28%', alignItems: 'center', paddingBottom: 4 }}>
              <T size={11} tone="mut" weight="600">
                {w.slice(0, 2)}
              </T>
            </View>
          ))}
          {cells.map((d, i) => {
            if (!d) return <View key={`x${i}`} style={{ width: '14.28%', height: 44 }} />;
            const iso = `${ym}-${String(d).padStart(2, '0')}`;
            const it = items.get(iso) ?? [];
            const on = iso === picked;
            return (
              <Pressable
                key={iso}
                onPress={() => setPicked(iso)}
                style={{
                  width: '14.28%',
                  height: 44,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: on ? c.c1 : iso === today() ? c.hov : 'transparent',
                  }}
                >
                  <T
                    weight={on ? '700' : '500'}
                    style={{
                      color: on ? c.on : new Date(`${iso}T00:00:00`).getDay() === 0 ? c.bad : c.ink,
                    }}
                  >
                    {d}
                  </T>
                </View>
                <View style={{ flexDirection: 'row', gap: 2, position: 'absolute', bottom: 2 }}>
                  {[...new Set(it.map((x) => x.kind))].map((k) => (
                    <View
                      key={k}
                      style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: colour[k] }}
                    />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', gap: 14, marginTop: 8, justifyContent: 'center' }}>
          {(['holiday', 'event', 'exam'] as const).map((k) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colour[k] }} />
              <T size={12} tone="mut">
                {k[0]!.toUpperCase() + k.slice(1)}
              </T>
            </View>
          ))}
        </View>
      </Card>
      <Sec title={fmtDate(picked, { weekday: true })} />
      {items.get(picked)?.length ? (
        <Card>
          {items.get(picked)!.map((x, i, arr) => (
            <Row
              key={i}
              icon={x.kind === 'exam' ? 'doc' : 'cal'}
              title={x.text}
              desc={x.kind[0]!.toUpperCase() + x.kind.slice(1)}
              last={i === arr.length - 1}
            />
          ))}
        </Card>
      ) : (
        <T tone="mut" style={{ marginBottom: 12 }}>
          Nothing on this day.
        </T>
      )}
      <Sec title="This month" />
      {monthItems.length ? (
        <Card>
          {monthItems.map(([d, list], i) => (
            <Row
              key={d}
              icon="cal"
              title={list.map((x) => x.text).join(' · ')}
              desc={fmtDate(d, { weekday: true, year: false })}
              last={i === monthItems.length - 1}
              onPress={() => setPicked(d)}
              chevron={false}
            />
          ))}
        </Card>
      ) : (
        <T tone="mut">Nothing this month.</T>
      )}
    </Screen>
  );
}

// Staff performance and reports ---------------------------------------------------------------------

export function StaffPerformanceScreen() {
  const router = useRouter();
  const staffDays = useDb((db) => db.staffDays);
  const leaves = useDb((db) => db.leaves);
  const timetable = useDb((db) => db.timetable);
  const marks = useDb((db) => db.marks);
  const { staff } = useLookups();
  const rows = staff
    .filter((s) => s.staffType === 'teaching' || s.staffType === 'non_teaching')
    .map((s) => {
      const days = Object.values(staffDays ?? {})
        .map((d) => d[s.id])
        .filter(Boolean);
      const present = days.filter((d) => d!.status === 'present').length;
      const late = days.filter((d) => d!.in && d!.in > '08:15').length;
      const periods = Object.values(timetable ?? {}).reduce(
        (n, g) =>
          n +
          Object.values(g).reduce(
            (m, ps) => m + Object.values(ps).filter((x) => x.teacherId === s.id).length,
            0,
          ),
        0,
      );
      const sheets = Object.values(marks ?? {}).reduce(
        (n, secs) =>
          n +
          Object.values(secs).reduce(
            (m, subs) =>
              m + Object.values(subs).filter((sh) => sh.submittedBy === s.fullName).length,
            0,
          ),
        0,
      );
      return {
        s,
        att: days.length ? Math.round((present * 100) / days.length) : null,
        late,
        leave: (leaves ?? []).filter((l) => l.staffId === s.id && l.status === 'approved').length,
        periods,
        sheets,
      };
    })
    .sort((a, b) => (b.att ?? 0) - (a.att ?? 0));
  return (
    <Screen title="Staff performance" sub="Attendance, punctuality, workload">
      <Card>
        {rows.map(({ s, att, late, leave, periods, sheets }, i) => (
          <Row
            key={s.id}
            avatar={s.fullName}
            title={s.fullName}
            desc={`${s.staffType === 'teaching' ? `${periods} periods/week · ${sheets} mark sheets · ` : ''}${late} late · ${leave} leave`}
            end={
              <T weight="700" tone={att != null && att < 85 ? 'bad' : 'ink'}>
                {att != null ? `${att}%` : '—'}
              </T>
            }
            last={i === rows.length - 1}
            onPress={() => router.push(`/people/staff/${s.id}`)}
          />
        ))}
      </Card>
    </Screen>
  );
}

export function ReportsScreen() {
  const attendance = useDb((db) => db.attendance);
  const exams = useDb((db) => db.exams);
  const leaves = useDb((db) => db.leaves);
  const approvals = useDb((db) => db.approvals);
  const { sections, sectionName } = useLookups();
  const staff = useStaff();
  const [kind, setKind] = useState<'attendance' | 'results' | 'staff' | 'approvals'>('attendance');
  const att = sections
    .filter((s) => attendance?.[s.id])
    .map((s) => {
      const sheets = Object.values(attendance![s.id]!);
      const all = sheets.flatMap((sh) => Object.values(sh.marks));
      return {
        s,
        days: sheets.length,
        pct: all.length ? Math.round((all.filter((m) => m !== 'A').length * 100) / all.length) : 0,
      };
    });
  const text = () => {
    if (kind === 'attendance')
      return `Attendance report\n${att.map((a) => `Class ${sectionLabel(a.s)}: ${a.pct}% over ${a.days} days`).join('\n')}`;
    if (kind === 'results')
      return `Exams\n${(exams ?? []).map((e) => `${e.name}: ${e.status.replace('_', ' ')}`).join('\n')}`;
    if (kind === 'staff')
      return `Staff: ${staff.data?.length ?? 0}\nOn leave (approved): ${(leaves ?? []).filter((l) => l.status === 'approved').length}`;
    return `Approvals\n${(approvals ?? []).map((a) => `${a.id} ${a.title}: ${a.status}`).join('\n')}`;
  };
  return (
    <Screen
      title="Reports"
      sub="Summaries you can share"
      dock={
        <Button
          label="Share this report"
          icon="share"
          onPress={() => void copyOrShare(text(), 'Report copied')}
        />
      }
    >
      <Chips
        value={kind}
        onChange={setKind}
        items={[
          { value: 'attendance', label: 'Attendance' },
          { value: 'results', label: 'Exams' },
          { value: 'staff', label: 'Staff' },
          { value: 'approvals', label: 'Approvals' },
        ]}
      />
      {kind === 'attendance' ? (
        att.length ? (
          <Card pad>
            {att.map((a) => (
              <Bar
                key={a.s.id}
                label={`Class ${sectionName(a.s.id)} · ${a.days} days`}
                value={a.pct}
                low={a.pct < 85}
              />
            ))}
          </Card>
        ) : (
          <Empty text="No attendance yet." />
        )
      ) : kind === 'results' ? (
        <Card>
          {(exams ?? []).map((e, i, arr) => (
            <Row
              key={e.id}
              icon="doc"
              title={e.name}
              desc={`${e.papers.length} papers`}
              end={
                <StatusBadge
                  status={
                    e.status === 'published'
                      ? 'published'
                      : e.status === 'draft'
                        ? 'draft'
                        : 'pending'
                  }
                  label={e.status.replace('_', ' ')}
                />
              }
              last={i === arr.length - 1}
            />
          ))}
        </Card>
      ) : kind === 'staff' ? (
        <KeyValues
          items={[
            ['Staff', String(staff.data?.length ?? '—')],
            [
              'Teaching',
              String(staff.data?.filter((s) => s.staffType === 'teaching').length ?? '—'),
            ],
            [
              'Non-teaching',
              String(staff.data?.filter((s) => s.staffType === 'non_teaching').length ?? '—'),
            ],
            [
              'Leave approved',
              String((leaves ?? []).filter((l) => l.status === 'approved').length),
            ],
            ['Leave pending', String((leaves ?? []).filter((l) => l.status === 'pending').length)],
          ]}
        />
      ) : (
        <KeyValues
          items={[
            ['Pending', String((approvals ?? []).filter((a) => a.status === 'pending').length)],
            ['Approved', String((approvals ?? []).filter((a) => a.status === 'approved').length)],
            ['Rejected', String((approvals ?? []).filter((a) => a.status === 'rejected').length)],
          ]}
        />
      )}
      <Banner
        tone="info"
        text="PDF and Excel exports run on the server in a later slice (async export jobs). For now, share the summary."
      />
    </Screen>
  );
}
