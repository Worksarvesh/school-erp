import React, { useEffect, useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { sectionLabel, useStudents } from '@/core/api/queries';
import { notify, requestApproval, uid, update, useDb, when } from '@/core/local/db';
import type { Exam } from '@/core/local/types';
import { usePermission } from '@/core/permissions';
import {
  Avatar,
  Badge,
  Banner,
  Bar,
  Button,
  Card,
  Chips,
  DateField,
  Empty,
  Field,
  Grid,
  Input,
  KeyValues,
  Loading,
  Row,
  Section as Sec,
  Segments,
  StatTile,
  StatusBadge,
  Stepper,
  T,
  confirm,
  fmtDate,
  fonts,
  toast,
  useT,
} from '@/ui';
import { Screen } from '@/shell/Screen';
import { useLookups, useMe } from '@/shell/hooks';
import { useMySections } from '@/features/attendance/screens';

export const EXAM_STATUS: Record<Exam['status'], string> = {
  draft: 'Draft',
  scheduled: 'Scheduled',
  marks_open: 'Marks entry open',
  results_pending: 'Awaiting approval',
  published: 'Published',
};
const STATUS_TONE: Record<Exam['status'], string> = {
  draft: 'draft',
  scheduled: 'planned',
  marks_open: 'pending',
  results_pending: 'pending',
  published: 'published',
};

/** Admin "Results" tab and VP "Exam coordination": all exams and their state. */
export function ExamsTab({ tab = true }: { tab?: boolean }) {
  const router = useRouter();
  const exams = useDb((db) => db.exams);
  const canManage = usePermission('exams.manage');
  const [f, setF] = useState<'all' | Exam['status']>('all');
  const list = (exams ?? []).filter((e) => f === 'all' || e.status === f);
  return (
    <Screen
      title="Examinations and results"
      sub={`${exams?.length ?? 0} exams this year`}
      tab={tab}
      dock={
        canManage ? (
          <Button label="New exam" icon="plus" onPress={() => router.push('/exams/new')} />
        ) : undefined
      }
    >
      <Chips
        value={f}
        onChange={setF}
        items={[
          { value: 'all' as const, label: 'All' },
          ...(Object.keys(EXAM_STATUS) as Exam['status'][]).map((s) => ({
            value: s,
            label: EXAM_STATUS[s],
          })),
        ]}
      />
      {list.length ? (
        <Card>
          {list.map((e, i) => (
            <Row
              key={e.id}
              icon={e.kind === 'term' ? 'doc' : 'pen'}
              title={e.name}
              desc={`${e.papers.length} papers · ${e.papers[0] ? `${fmtDate(e.papers[0].date, { year: false })} – ${fmtDate(e.papers.at(-1)!.date, { year: false })}` : 'No dates yet'}`}
              end={<StatusBadge status={STATUS_TONE[e.status]} label={EXAM_STATUS[e.status]} />}
              last={i === list.length - 1}
              onPress={() => router.push(`/exams/${e.id}`)}
            />
          ))}
        </Card>
      ) : (
        <Empty text="No exams here." icon="doc" />
      )}
    </Screen>
  );
}

export function ExamDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const me = useMe();
  const e = useDb((db) => db.exams.find((x) => x.id === id));
  const marks = useDb((db) => db.marks[id]);
  const timetable = useDb((db) => db.timetable);
  const { sections, subjectName, sectionName, staffName } = useLookups();
  const canManage = usePermission('exams.manage');
  const students = useStudents();

  const progress = useMemo(() => {
    if (!e)
      return {
        done: 0,
        total: 0,
        rows: [] as { sectionId: string; subjectId: string; done: boolean }[],
      };
    const rows: { sectionId: string; subjectId: string; done: boolean }[] = [];
    sections
      .filter((s) => e.grades.includes(s.grade) && s.studentCount > 0)
      .forEach((s) =>
        e.papers.forEach((p) =>
          rows.push({
            sectionId: s.id,
            subjectId: p.subjectId,
            done: !!marks?.[s.id]?.[p.subjectId]?.submittedAt,
          }),
        ),
      );
    return { done: rows.filter((r) => r.done).length, total: rows.length, rows };
  }, [e, sections, marks]);

  const summary = useMemo(() => {
    if (!e || !marks) return null;
    let got = 0;
    let max = 0;
    let pass = 0;
    let count = 0;
    Object.values(marks).forEach((bySub) =>
      Object.entries(bySub).forEach(([subId, sheet]) => {
        const m = e.papers.find((p) => p.subjectId === subId)?.maxMarks ?? 25;
        Object.values(sheet.values).forEach((v) => {
          if (v == null) return;
          got += v;
          max += m;
          count++;
          if (v >= m * 0.35) pass++;
        });
      }),
    );
    return count
      ? { avg: Math.round((got * 100) / max), pass: Math.round((pass * 100) / count) }
      : null;
  }, [e, marks]);

  if (!e)
    return (
      <Screen title="Exam">
        <Empty text="Exam not found." />
      </Screen>
    );

  const setStatus = (status: Exam['status'], message: string) => {
    update((db) => {
      const x = db.exams.find((y) => y.id === id);
      if (x) x.status = status;
      if (status === 'marks_open')
        notify(db, {
          roles: ['teacher'],
          title: `Marks entry open: ${e.name}`,
          desc: 'Enter marks for your sections and subjects',
          icon: 'pen',
          link: '/marks',
        });
      if (status === 'scheduled')
        notify(db, {
          roles: ['teacher', 'vice_principal', 'principal'],
          title: `${e.name} schedule published`,
          desc: `${e.papers.length} papers`,
          icon: 'cal',
        });
    });
    toast(message);
  };

  const action = !canManage ? null : e.status === 'draft' ? (
    <Button label="Publish schedule" onPress={() => setStatus('scheduled', 'Schedule published')} />
  ) : e.status === 'scheduled' ? (
    <Button
      label="Open marks entry"
      onPress={() => setStatus('marks_open', 'Teachers can now enter marks')}
    />
  ) : e.status === 'marks_open' ? (
    <Button
      label="Send results for approval"
      onPress={async () => {
        if (
          progress.done < progress.total &&
          !(await confirm({
            title: 'Some marks are missing',
            text: `${progress.total - progress.done} subject sheets are not submitted. Send anyway?`,
            confirm: 'Send',
          }))
        )
          return;
        update((db) => {
          const x = db.exams.find((y) => y.id === id)!;
          x.status = 'results_pending';
          x.approvalId = requestApproval(db, {
            type: 'results_publication',
            title: `Results, ${e.name}`,
            detail: `${progress.done} of ${progress.total} subject sheets submitted. Average ${summary?.avg ?? '—'}%, pass rate ${summary?.pass ?? '—'}%.`,
            scope: `${e.name}, classes ${e.grades[0]}–${e.grades.at(-1)}`,
            requestedBy: me.person,
            ref: { kind: 'exam', id },
          });
        });
        toast('Sent to the Principal and VP');
      }}
    />
  ) : null;

  return (
    <Screen title={e.name} sub={EXAM_STATUS[e.status]} dock={action ?? undefined}>
      <Grid>
        <StatTile
          value={`${progress.done}/${progress.total}`}
          label="Mark sheets submitted"
          accent="c2"
        />
        <StatTile
          value={summary ? `${summary.avg}%` : '—'}
          label={summary ? `Average · ${summary.pass}% passed` : 'No marks yet'}
          accent="c3"
        />
      </Grid>
      {e.status === 'results_pending' ? (
        <Banner
          tone="warn"
          text="Waiting for the Principal or Vice Principal to publish the results."
          onPress={e.approvalId ? () => router.push(`/approvals/${e.approvalId}`) : undefined}
        />
      ) : null}
      {e.status === 'published' ? (
        <Banner tone="ok" text="Results are published to students and parents." />
      ) : null}
      <Sec title="Schedule" />
      <Card>
        {e.papers.map((p, i) => (
          <Row
            key={p.subjectId}
            icon="cal"
            title={subjectName(p.subjectId)}
            desc={`${fmtDate(p.date, { weekday: true })} · ${p.maxMarks} marks`}
            last={i === e.papers.length - 1}
          />
        ))}
      </Card>
      {progress.total ? (
        <>
          <Sec title="Mark sheets" />
          <Card>
            {progress.rows.slice(0, 60).map((r, i) => (
              <Row
                key={`${r.sectionId}-${r.subjectId}`}
                icon={r.done ? 'ok' : 'pen'}
                iconAccent={r.done ? 'ok' : 'warn'}
                title={`${sectionName(r.sectionId)} · ${subjectName(r.subjectId)}`}
                desc={
                  r.done
                    ? `By ${marks?.[r.sectionId]?.[r.subjectId]?.submittedBy}`
                    : `Teacher: ${teacherFor(timetable, r.sectionId, r.subjectId, staffName)}`
                }
                end={r.done ? undefined : <Badge label="Missing" tone="warn" />}
                last={i === Math.min(progress.rows.length, 60) - 1}
                onPress={() =>
                  router.push({
                    pathname: '/marks/entry',
                    params: { exam: id, section: r.sectionId, subject: r.subjectId },
                  })
                }
              />
            ))}
          </Card>
        </>
      ) : students.isLoading ? (
        <Loading />
      ) : null}
    </Screen>
  );
}

/** The teacher who teaches this subject to this section, from the timetable. */
function teacherFor(
  timetable:
    | Record<string, Record<string, Record<string, { subjectId: string; teacherId: string }>>>
    | undefined,
  sectionId: string,
  subjectId: string,
  name: (id: string) => string,
): string {
  for (const day of Object.values(timetable?.[sectionId] ?? {})) {
    for (const slot of Object.values(day))
      if (slot.subjectId === subjectId) return name(slot.teacherId);
  }
  return 'not assigned';
}

export function NewExamScreen() {
  const router = useRouter();
  const { sections, subjects, subjectName } = useLookups();
  const grades = [...new Set(sections.map((s) => s.grade))].sort((a, b) => a - b);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<Exam['kind']>('unit_test');
  const [from, setFrom] = useState<string | null>(null);
  const [max, setMax] = useState(25);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const active = subjects.filter((s) => s.status === 'active');
  useEffect(() => setMax(kind === 'term' ? 80 : 25), [kind]);
  useEffect(() => setPicked(new Set(active.slice(0, 6).map((s) => s.id))), [subjects.length]);
  const create = () => {
    if (name.trim().length < 3) return setError('Name the exam, e.g. Unit Test 4.');
    if (!from) return setError('Choose the first exam date.');
    if (!picked.size) return setError('Choose at least one subject.');
    const ids = active.filter((s) => picked.has(s.id)).map((s) => s.id);
    const start = new Date(`${from}T00:00:00`);
    let d = new Date(start);
    const papers = ids.map((subjectId) => {
      while (d.getDay() === 0) d = new Date(d.getTime() + 86_400_000);
      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      d = new Date(d.getTime() + 86_400_000);
      return { subjectId, date, maxMarks: max };
    });
    const id = uid('EX');
    update((db) => db.exams.push({ id, name: name.trim(), kind, grades, papers, status: 'draft' }));
    toast('Exam created as a draft');
    router.replace(`/exams/${id}`);
  };
  return (
    <Screen title="New exam" dock={<Button label="Create exam" onPress={create} />}>
      {error ? <Banner tone="bad" text={error} /> : null}
      <Field label="Name" required>
        <Input value={name} onChange={setName} placeholder="e.g. Unit Test 4" />
      </Field>
      <Field label="Type">
        <Segments
          value={kind}
          onChange={setKind}
          items={[
            { value: 'unit_test', label: 'Unit test' },
            { value: 'term', label: 'Term exam' },
          ]}
        />
      </Field>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Field label="First paper on">
            <DateField value={from} onChange={setFrom} />
          </Field>
        </View>
        <View>
          <Field label="Marks per paper">
            <Stepper value={max} onChange={setMax} min={5} max={100} />
          </Field>
        </View>
      </View>
      <Field
        label="Subjects"
        hint="One paper a day in this order, Sundays skipped. You can change dates later."
      >
        <Card>
          {active.map((s, i) => (
            <Row
              key={s.id}
              icon={picked.has(s.id) ? 'ok' : 'book'}
              iconAccent={picked.has(s.id) ? 'ok' : 'c1'}
              title={subjectName(s.id)}
              chevron={false}
              last={i === active.length - 1}
              onPress={() =>
                setPicked((p) => {
                  const n = new Set(p);
                  if (n.has(s.id)) n.delete(s.id);
                  else n.add(s.id);
                  return n;
                })
              }
            />
          ))}
        </Card>
      </Field>
      <T size={12.5} tone="mut">
        For classes {grades[0]} to {grades.at(-1)}.
      </T>
    </Screen>
  );
}

/** Teacher: mark sheets for exams open for entry, for the sections and subjects they teach. */
export function MarksListScreen() {
  const router = useRouter();
  const me = useMe();
  const exams = useDb((db) => db.exams.filter((e) => e.status === 'marks_open'));
  const marks = useDb((db) => db.marks);
  const timetable = useDb((db) => db.timetable);
  const mine = useMySections();
  const { subjectName, sectionName } = useLookups();
  const sheets = useMemo(() => {
    const out: {
      examId: string;
      exam: string;
      sectionId: string;
      subjectId: string;
      done: boolean;
      due?: string;
    }[] = [];
    (exams ?? []).forEach((e) =>
      mine.forEach(({ section }) => {
        if (!e.grades.includes(section.grade)) return;
        const subs = new Set<string>();
        Object.values(timetable?.[section.id] ?? {}).forEach((ps) =>
          Object.values(ps).forEach((x) => x.teacherId === me.staffId && subs.add(x.subjectId)),
        );
        subs.forEach(
          (subjectId) =>
            e.papers.some((p) => p.subjectId === subjectId) &&
            out.push({
              examId: e.id,
              exam: e.name,
              sectionId: section.id,
              subjectId,
              done: !!marks?.[e.id]?.[section.id]?.[subjectId]?.submittedAt,
              due: e.marksDueOn,
            }),
        );
      }),
    );
    return out;
  }, [exams, mine, timetable, marks, me.staffId]);
  return (
    <Screen
      title="Marks entry"
      sub={
        exams?.length
          ? `${exams.map((e) => e.name).join(', ')}${exams[0]?.marksDueOn ? `, until ${fmtDate(exams[0].marksDueOn, { year: false })}` : ''}`
          : 'No exam open for marks'
      }
    >
      {sheets.length ? (
        <Card>
          {sheets.map((s, i) => (
            <Row
              key={`${s.examId}${s.sectionId}${s.subjectId}`}
              icon={s.done ? 'ok' : 'pen'}
              iconAccent={s.done ? 'ok' : 'c4'}
              title={`${sectionName(s.sectionId)} · ${subjectName(s.subjectId)}`}
              desc={s.exam}
              end={
                s.done ? (
                  <StatusBadge status="done" label="Submitted" />
                ) : (
                  <Badge label="To do" tone="warn" />
                )
              }
              last={i === sheets.length - 1}
              onPress={() =>
                router.push({
                  pathname: '/marks/entry',
                  params: { exam: s.examId, section: s.sectionId, subject: s.subjectId },
                })
              }
            />
          ))}
        </Card>
      ) : (
        <Empty
          text="Nothing to enter right now. You are notified when marks entry opens."
          icon="pen"
        />
      )}
    </Screen>
  );
}

export function MarksEntryScreen() {
  const router = useRouter();
  const { c } = useT();
  const me = useMe();
  const {
    exam: examId,
    section: sectionId,
    subject: subjectId,
  } = useLocalSearchParams<{ exam: string; section: string; subject: string }>();
  const e = useDb((db) => db.exams.find((x) => x.id === examId));
  const sheet = useDb((db) => db.marks[examId]?.[sectionId]?.[subjectId]);
  const students = useStudents();
  const { sectionName, subjectName } = useLookups();
  const max = e?.papers.find((p) => p.subjectId === subjectId)?.maxMarks ?? 25;
  const list = (students.data ?? [])
    .filter((s) => s.enrollment?.sectionId === sectionId)
    .sort((a, b) => (a.enrollment?.rollNumber ?? 999) - (b.enrollment?.rollNumber ?? 999));
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    const v: Record<string, string> = {};
    list.forEach((s) => (v[s.id] = sheet?.values[s.id] != null ? String(sheet.values[s.id]) : ''));
    setValues(v);
  }, [students.data, sheet]);
  const editable = e?.status === 'marks_open';
  const invalid = Object.entries(values).filter(
    ([, v]) => v !== '' && (Number.isNaN(Number(v)) || Number(v) < 0 || Number(v) > max),
  );
  const filled = Object.values(values).filter((v) => v !== '').length;

  const save = (submit: boolean) => {
    if (invalid.length) return toast(`Marks must be between 0 and ${max}`, 'bad');
    update((db) => {
      db.marks[examId] ??= {};
      db.marks[examId]![sectionId] ??= {};
      db.marks[examId]![sectionId]![subjectId] = {
        values: Object.fromEntries(
          Object.entries(values).map(([k, v]) => [k, v === '' ? null : Number(v)]),
        ),
        ...(submit ? { submittedBy: me.name, submittedAt: new Date().toISOString() } : {}),
      };
    });
    toast(submit ? 'Marks submitted' : 'Saved as draft');
    if (submit) router.back();
  };

  if (!e)
    return (
      <Screen title="Marks">
        <Empty text="Exam not found." />
      </Screen>
    );
  return (
    <Screen
      title={`${sectionName(sectionId)} · ${subjectName(subjectId)}`}
      sub={`${e.name} · out of ${max}`}
      dock={
        editable ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button
              label="Save draft"
              variant="outline"
              onPress={() => save(false)}
              style={{ flex: 1 }}
            />
            <Button
              label={`Submit (${filled}/${list.length})`}
              onPress={() => save(true)}
              style={{ flex: 2 }}
              testID="marks-submit"
            />
          </View>
        ) : undefined
      }
    >
      {!editable ? (
        <Banner
          tone="info"
          text={
            e.status === 'published'
              ? 'Results are published. Marks are locked.'
              : 'Marks entry is not open for this exam.'
          }
        />
      ) : null}
      {sheet?.submittedAt ? (
        <Banner
          tone="ok"
          text={`Submitted by ${sheet.submittedBy}, ${when(sheet.submittedAt)}. You can still correct it until results are sent.`}
        />
      ) : null}
      {students.isLoading ? (
        <Loading />
      ) : list.length ? (
        <Card>
          {list.map((s, i) => {
            const bad = invalid.some(([k]) => k === s.id);
            return (
              <View
                key={s.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  padding: 10,
                  borderBottomWidth: i === list.length - 1 ? 0 : 1,
                  borderBottomColor: c.line,
                }}
              >
                <T size={13} tone="mut" style={{ width: 24 }}>
                  {s.enrollment?.rollNumber ?? '–'}
                </T>
                <Avatar name={s.fullName} size={30} />
                <T style={{ flex: 1 }} numberOfLines={1}>
                  {s.fullName}
                </T>
                <TextInput
                  value={values[s.id] ?? ''}
                  editable={editable}
                  onChangeText={(v) =>
                    setValues((x) => ({ ...x, [s.id]: v.replace(/[^\d.]/g, '').slice(0, 5) }))
                  }
                  keyboardType="decimal-pad"
                  placeholder="—"
                  placeholderTextColor={c.mut}
                  accessibilityLabel={`Marks for ${s.fullName}`}
                  style={{
                    width: 64,
                    height: 40,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: bad ? c.bad : c.line,
                    textAlign: 'center',
                    color: c.ink,
                    backgroundColor: c.card,
                    fontSize: 15,
                    fontFamily: fonts.sans,
                  }}
                />
                <T size={12} tone="mut" style={{ width: 28 }}>
                  /{max}
                </T>
              </View>
            );
          })}
        </Card>
      ) : (
        <Empty text="No students in this section." />
      )}
    </Screen>
  );
}

/** Principal: academic performance across sections for the latest exam with marks. */
export function PerformanceScreen({ tab }: { tab?: boolean }) {
  const router = useRouter();
  const exams = useDb((db) =>
    db.exams.filter((e) => e.status === 'published' || e.status === 'results_pending'),
  );
  const allMarks = useDb((db) => db.marks);
  const { sections, subjectName, sectionName } = useLookups();
  const [examId, setExamId] = useState<string | null>(null);
  const exam = exams?.find((e) => e.id === examId) ?? exams?.at(-1);
  const data = useMemo(() => {
    if (!exam || !allMarks?.[exam.id]) return null;
    const bySection: { id: string; pct: number; pass: number }[] = [];
    const bySubject = new Map<string, { got: number; max: number }>();
    Object.entries(allMarks[exam.id]!).forEach(([secId, subs]) => {
      let got = 0;
      let max = 0;
      let pass = 0;
      let n = 0;
      Object.entries(subs).forEach(([subId, sheet]) => {
        const m = exam.papers.find((p) => p.subjectId === subId)?.maxMarks ?? 25;
        Object.values(sheet.values).forEach((v) => {
          if (v == null) return;
          got += v;
          max += m;
          n++;
          if (v >= m * 0.35) pass++;
          const b = bySubject.get(subId) ?? { got: 0, max: 0 };
          b.got += v;
          b.max += m;
          bySubject.set(subId, b);
        });
      });
      if (max)
        bySection.push({
          id: secId,
          pct: Math.round((got * 100) / max),
          pass: Math.round((pass * 100) / n),
        });
    });
    const total = bySection.length
      ? Math.round(bySection.reduce((a, s) => a + s.pct, 0) / bySection.length)
      : 0;
    const pass = bySection.length
      ? Math.round(bySection.reduce((a, s) => a + s.pass, 0) / bySection.length)
      : 0;
    return {
      bySection: bySection.sort((a, b) => b.pct - a.pct),
      bySubject: [...bySubject.entries()]
        .map(([id, v]) => ({ id, pct: Math.round((v.got * 100) / v.max) }))
        .sort((a, b) => b.pct - a.pct),
      total,
      pass,
    };
  }, [exam, allMarks]);
  return (
    <Screen title="Academic performance" sub={exam ? exam.name : 'No results yet'} tab={tab}>
      {exams && exams.length > 1 ? (
        <Chips
          value={exam?.id ?? ''}
          onChange={setExamId}
          items={exams.map((e) => ({ value: e.id, label: e.name }))}
        />
      ) : null}
      {data ? (
        <>
          <Grid>
            <StatTile value={`${data.total}%`} label="Average score" accent="c1" />
            <StatTile value={`${data.pass}%`} label="Pass rate" accent="c3" />
          </Grid>
          <Sec title="By subject" />
          <Card pad>
            {data.bySubject.map((s) => (
              <Bar key={s.id} label={subjectName(s.id)} value={s.pct} low={s.pct < 50} />
            ))}
          </Card>
          <Sec title="By section" />
          <Card>
            {data.bySection.map((s, i) => (
              <Row
                key={s.id}
                icon="layers"
                title={`Class ${sectionName(s.id)}`}
                desc={`Pass rate ${s.pass}%`}
                end={`${s.pct}%`}
                last={i === data.bySection.length - 1}
                onPress={() => router.push(`/classes/${s.id}`)}
              />
            ))}
          </Card>
        </>
      ) : (
        <Empty
          text={
            sections.length ? 'Results appear here once marks are entered.' : 'No sections yet.'
          }
          icon="chart"
        />
      )}
    </Screen>
  );
}

/** Teacher: their class's students ranked by the latest exam. */
export function ClassPerformanceScreen() {
  const router = useRouter();
  const mine = useMySections();
  const ct = mine.find((m) => m.classTeacher)?.section ?? mine[0]?.section;
  const exams = useDb((db) => db.exams.filter((e) => db.marks[e.id]?.[ct?.id ?? '']));
  const marks = useDb((db) => db.marks);
  const attendance = useDb((db) => db.attendance[ct?.id ?? '']);
  const students = useStudents();
  const exam = exams?.at(-1);
  const rows = useMemo(() => {
    if (!ct) return [];
    const kids = (students.data ?? []).filter((s) => s.enrollment?.sectionId === ct.id);
    const sheets = Object.values(attendance ?? {});
    return kids
      .map((k) => {
        let got = 0;
        let max = 0;
        Object.entries(exam ? (marks?.[exam.id]?.[ct.id] ?? {}) : {}).forEach(([subId, sh]) => {
          const v = sh.values[k.id];
          if (v != null) {
            got += v;
            max += exam!.papers.find((p) => p.subjectId === subId)?.maxMarks ?? 25;
          }
        });
        const att = sheets.map((s) => s.marks[k.id]).filter(Boolean);
        return {
          k,
          pct: max ? Math.round((got * 100) / max) : null,
          att: att.length
            ? Math.round((att.filter((m) => m !== 'A').length * 100) / att.length)
            : null,
        };
      })
      .sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1));
  }, [ct, students.data, exam, marks, attendance]);
  if (!ct)
    return (
      <Screen title="Student performance">
        <Empty text="You are not class teacher of a section yet." />
      </Screen>
    );
  return (
    <Screen
      title="Student performance"
      sub={`Class ${sectionLabel(ct)}${exam ? ` · ${exam.name}` : ''}`}
    >
      {rows.length ? (
        <Card>
          {rows.map(({ k, pct, att }, i) => (
            <Row
              key={k.id}
              avatar={k.fullName}
              title={k.fullName}
              desc={`Attendance ${att ?? '—'}%`}
              end={
                <T weight="700" tone={pct != null && pct < 40 ? 'bad' : 'ink'}>
                  {pct != null ? `${pct}%` : '—'}
                </T>
              }
              last={i === rows.length - 1}
              onPress={() => router.push(`/people/student/${k.id}`)}
            />
          ))}
        </Card>
      ) : (
        <Empty text="No students yet." />
      )}
      <KeyValues
        items={[
          ['Students below 40%', String(rows.filter((r) => r.pct != null && r.pct < 40).length)],
          ['Attendance below 75%', String(rows.filter((r) => r.att != null && r.att < 75).length)],
        ]}
      />
    </Screen>
  );
}
