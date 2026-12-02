import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { sectionLabel, useCurrentYear, useTimings } from '@/core/api/queries';
import { requestApproval, update, useDb } from '@/core/local/db';
import type { Slot } from '@/core/local/types';
import { usePermission } from '@/core/permissions';
import {
  Badge,
  Banner,
  Button,
  Buttons,
  Card,
  Empty,
  Field,
  Input,
  Row,
  Segments,
  Select,
  Sheet,
  StatusBadge,
  T,
  WEEKDAYS,
  confirm,
  toast,
  today,
} from '@/ui';
import { Screen } from '@/shell/Screen';
import { useLookups, useMe } from '@/shell/hooks';
import { dayOfWeek } from '@/features/attendance/screens';

export function usePeriodTimes() {
  const { year } = useCurrentYear();
  const timings = useTimings(year?.id);
  return useMemo(() => {
    const t = timings.data;
    const days = t?.workingDays ?? [1, 2, 3, 4, 5, 6];
    const count = t?.periodCount ?? 7;
    const start = t ? Number(t.dayStart.slice(0, 2)) * 60 + Number(t.dayStart.slice(3)) : 8 * 60;
    const len = t?.periodMinutes ?? 45;
    const fmt = (m: number) => {
      const h = Math.floor(m / 60);
      return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')}`;
    };
    return { days, count, time: (p: number) => fmt(start + (p - 1) * len), configured: !!t };
  }, [timings.data]);
}

/** Admin tab: every section's timetable and its publication status. */
export function TimetableTab({ tab = true }: { tab?: boolean }) {
  const router = useRouter();
  const status = useDb((db) => db.ttStatus);
  const timetable = useDb((db) => db.timetable);
  const { sections } = useLookups();
  const pt = usePeriodTimes();
  const filled = (id: string) =>
    Object.values(timetable?.[id] ?? {}).reduce((n, d) => n + Object.keys(d).length, 0);
  const total = pt.days.length * pt.count;
  return (
    <Screen title="Timetable" sub="One timetable per section, from its class subjects" tab={tab}>
      {!pt.configured ? (
        <Banner
          tone="warn"
          text="Set working days and periods first."
          onPress={() => router.push('/setup/timings')}
        />
      ) : null}
      {sections.length ? (
        <Card>
          {sections.map((s, i) => {
            const st = status?.[s.id] ?? 'draft';
            const n = filled(s.id);
            return (
              <Row
                key={s.id}
                icon="cal"
                iconAccent={st === 'published' ? 'ok' : st === 'pending' ? 'warn' : 'c1'}
                title={`Class ${sectionLabel(s)}`}
                desc={`${n} of ${total} periods filled`}
                end={
                  <StatusBadge
                    status={st}
                    label={st === 'pending' ? 'Awaiting approval' : undefined}
                  />
                }
                last={i === sections.length - 1}
                onPress={() => router.push(`/timetable/${s.id}`)}
              />
            );
          })}
        </Card>
      ) : (
        <Empty text="Set up classes and sections first." icon="cal" />
      )}
    </Screen>
  );
}

/** One section's week: view, edit periods, send for publication. */
export function SectionTimetableScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const { section, subjects, staff, subjectName, staffName } = useLookups();
  const sec = section(id);
  const all = useDb((db) => db.timetable);
  const grid = all?.[id];
  const status = useDb((db) => db.ttStatus[id] ?? 'draft');
  const rooms = useDb((db) => db.rooms[id]);
  const canEdit = usePermission('timetable.manage');
  const pt = usePeriodTimes();
  const [day, setDay] = useState(
    String(pt.days.includes(dayOfWeek(today())) ? dayOfWeek(today()) : (pt.days[0] ?? 1)),
  );
  const [edit, setEdit] = useState<{ period: number; slot: Slot } | null>(null);
  const teachers = staff.filter((s) => s.staffType === 'teaching');

  const clash = (period: number, teacherId: string) =>
    Object.entries(all ?? {}).some(
      ([sid, g]) => sid !== id && g?.[day]?.[String(period)]?.teacherId === teacherId,
    );

  const save = () => {
    if (!edit) return;
    update((db) => {
      db.timetable[id] ??= {};
      db.timetable[id]![day] ??= {};
      db.timetable[id]![day]![String(edit.period)] = edit.slot;
      db.ttStatus[id] = 'draft';
    });
    setEdit(null);
    toast('Period saved. Send the timetable for approval when done.');
  };

  return (
    <Screen
      title={`Timetable, ${sectionLabel(sec)}`}
      sub={
        status === 'published' ? 'Published' : status === 'pending' ? 'Awaiting approval' : 'Draft'
      }
      dock={
        canEdit && status === 'draft' ? (
          <Button
            label="Send for approval"
            icon="send"
            onPress={() => {
              update((db) => {
                db.ttStatus[id] = 'pending';
                requestApproval(db, {
                  type: 'timetable_publication',
                  title: `Timetable, ${sectionLabel(sec)}`,
                  detail: 'Updated weekly timetable. Publishing shows it to teachers and students.',
                  scope: `${sectionLabel(sec)}, this academic year`,
                  requestedBy: me.person,
                  ref: { kind: 'timetable', id },
                });
              });
              toast('Sent to the Principal and VP');
            }}
          />
        ) : undefined
      }
    >
      <Segments
        value={day}
        onChange={setDay}
        items={pt.days.map((d) => ({ value: String(d), label: WEEKDAYS[d % 7]! }))}
      />
      {status === 'pending' ? (
        <Banner
          tone="warn"
          text="Waiting for the Principal or Vice Principal. Teachers still see the last published version."
        />
      ) : null}
      <Card>
        {Array.from({ length: pt.count }, (_, i) => i + 1).map((p) => {
          const slot = grid?.[day]?.[String(p)];
          return (
            <Row
              key={p}
              icon={slot ? 'book' : 'plus'}
              iconAccent={slot ? 'c2' : 'c1'}
              title={slot ? subjectName(slot.subjectId) : 'Free period'}
              desc={`P${p} · ${pt.time(p)}${slot ? ` · ${staffName(slot.teacherId)} · ${slot.room}` : ''}`}
              last={p === pt.count}
              onPress={
                canEdit
                  ? () =>
                      setEdit({
                        period: p,
                        slot: slot ?? {
                          subjectId: subjects[0]?.id ?? '',
                          teacherId: teachers[0]?.id ?? '',
                          room: rooms ?? '',
                        },
                      })
                  : undefined
              }
            />
          );
        })}
      </Card>
      <Sheet
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit ? `${WEEKDAYS[Number(day) % 7]}, period ${edit.period}` : ''}
        footer={
          <Buttons>
            <Button
              label="Make free"
              variant="outline"
              onPress={async () => {
                if (
                  !edit ||
                  !(await confirm({ title: 'Make this a free period?', confirm: 'Make free' }))
                )
                  return;
                update((db) => {
                  delete db.timetable[id]?.[day]?.[String(edit.period)];
                  db.ttStatus[id] = 'draft';
                });
                setEdit(null);
              }}
            />
            <Button label="Save" onPress={save} />
          </Buttons>
        }
      >
        {edit ? (
          <>
            <Field label="Subject">
              <Select
                value={edit.slot.subjectId}
                onChange={(v) => setEdit({ ...edit, slot: { ...edit.slot, subjectId: v } })}
                title="Subject"
                options={subjects
                  .filter((s) => s.status === 'active')
                  .map((s) => ({ value: s.id, label: s.name }))}
              />
            </Field>
            <Field
              label="Teacher"
              error={
                clash(edit.period, edit.slot.teacherId)
                  ? 'This teacher already has another class in this period.'
                  : null
              }
            >
              <Select
                value={edit.slot.teacherId}
                onChange={(v) => setEdit({ ...edit, slot: { ...edit.slot, teacherId: v } })}
                title="Teacher"
                options={teachers.map((t) => ({ value: t.id, label: t.fullName }))}
              />
            </Field>
            <Field label="Room">
              <Input
                value={edit.slot.room}
                onChange={(v) => setEdit({ ...edit, slot: { ...edit.slot, room: v } })}
                placeholder="e.g. R-204 or Lab 1"
              />
            </Field>
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

/** Teacher: my week, and a room swap request for any of my periods. */
export function MyTimetableScreen() {
  const me = useMe();
  const timetable = useDb((db) => db.timetable);
  const { sectionName, subjectName, section } = useLookups();
  const pt = usePeriodTimes();
  const [day, setDay] = useState(
    String(pt.days.includes(dayOfWeek(today())) ? dayOfWeek(today()) : (pt.days[0] ?? 1)),
  );
  const [swap, setSwap] = useState<{ sectionId: string; period: number; room: string } | null>(
    null,
  );
  const [room, setRoom] = useState('');
  const periods = useMemo(() => {
    const out: { period: number; sectionId: string; slot: Slot }[] = [];
    Object.entries(timetable ?? {}).forEach(([sid, g]) =>
      Object.entries(g[day] ?? {}).forEach(
        ([p, slot]) =>
          slot.teacherId === me.staffId && out.push({ period: Number(p), sectionId: sid, slot }),
      ),
    );
    return out.sort((a, b) => a.period - b.period);
  }, [timetable, day, me.staffId]);
  const perWeek = Object.values(timetable ?? {}).reduce(
    (n, g) =>
      n +
      Object.values(g).reduce(
        (m, ps) => m + Object.values(ps).filter((x) => x.teacherId === me.staffId).length,
        0,
      ),
    0,
  );
  return (
    <Screen title="My timetable" sub={`${perWeek} periods a week`}>
      <Segments
        value={day}
        onChange={setDay}
        items={pt.days.map((d) => ({ value: String(d), label: WEEKDAYS[d % 7]! }))}
      />
      <Card>
        {Array.from({ length: pt.count }, (_, i) => i + 1).map((p) => {
          const it = periods.find((x) => x.period === p);
          return (
            <Row
              key={p}
              icon={it ? 'book' : 'clock'}
              iconAccent={it ? 'c2' : 'c1'}
              title={
                it
                  ? `${subjectName(it.slot.subjectId)} · Class ${sectionName(it.sectionId)}`
                  : 'Free'
              }
              desc={`P${p} · ${pt.time(p)}${it ? ` · ${it.slot.room}` : ''}`}
              last={p === pt.count}
              onPress={
                it
                  ? () => {
                      setSwap({ sectionId: it.sectionId, period: p, room: it.slot.room });
                      setRoom('');
                    }
                  : undefined
              }
            />
          );
        })}
      </Card>
      <T size={12.5} tone="mut">
        Tap one of your periods to ask for another room.
      </T>
      <Sheet
        open={!!swap}
        onClose={() => setSwap(null)}
        title="Request a room swap"
        footer={
          <Button
            label="Send request"
            disabled={!room.trim()}
            onPress={() => {
              if (!swap) return;
              const s = section(swap.sectionId);
              update((db) =>
                requestApproval(db, {
                  type: 'room_swap',
                  title: 'Room swap request',
                  detail: `Use ${room.trim()} instead of ${swap.room} for ${sectionLabel(s)} on ${WEEKDAYS[Number(day) % 7]}, period ${swap.period}.`,
                  scope: `${sectionLabel(s)}, ${WEEKDAYS[Number(day) % 7]} period ${swap.period}`,
                  requestedBy: me.person,
                  ref: {
                    kind: 'room_swap',
                    id: `${swap.sectionId}|${day}|${swap.period}|${room.trim()}`,
                  },
                }),
              );
              setSwap(null);
              toast('Request sent');
            }}
          />
        }
      >
        <Card pad>
          <T tone="mut" size={12.5}>
            Now
          </T>
          <T weight="600">{swap?.room}</T>
        </Card>
        <Field label="New room">
          <Input value={room} onChange={setRoom} placeholder="e.g. Lab 1" />
        </Field>
        <Badge label="Needs Principal or VP approval" tone="warn" />
        <View style={{ height: 8 }} />
      </Sheet>
    </Screen>
  );
}
