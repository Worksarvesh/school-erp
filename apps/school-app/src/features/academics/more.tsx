import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { sectionLabel } from '@/core/api/queries';
import { nowIso, requestApproval, uid, update, useDb, when } from '@/core/local/db';
import type { FeeStructure, LessonPlan } from '@/core/local/types';
import { usePermission } from '@/core/permissions';
import {
  Badge,
  Banner,
  Bar,
  Button,
  Card,
  Chips,
  DateField,
  Empty,
  Field,
  Icon,
  Input,
  KeyValues,
  Row,
  Section as Sec,
  Segments,
  Select,
  StatusBadge,
  T,
  confirm,
  fmtDate,
  toast,
  today,
  useT,
} from '@/ui';
import { Screen } from '@/shell/Screen';
import { useLookups, useMe } from '@/shell/hooks';
import { useMySections } from '@/features/attendance/screens';

// Homework ----------------------------------------------------------------------------------------

export function HomeworkTab({ tab = true }: { tab?: boolean }) {
  const router = useRouter();
  const me = useMe();
  const homework = useDb((db) => db.homework);
  const { sectionName, subjectName } = useLookups();
  const [f, setF] = useState<'current' | 'past'>('current');
  const mine = (homework ?? [])
    .filter((h) => h.by.staffId === me.staffId || h.by.name === me.name)
    .filter((h) => (f === 'current' ? h.dueOn >= today() : h.dueOn < today()))
    .sort((a, b) =>
      f === 'current' ? a.dueOn.localeCompare(b.dueOn) : b.dueOn.localeCompare(a.dueOn),
    );
  return (
    <Screen
      title="Homework"
      sub="Assigned to your sections"
      tab={tab}
      dock={
        <Button
          label="Assign homework"
          icon="plus"
          onPress={() => router.push('/homework/new')}
          testID="hw-new"
        />
      }
    >
      <Segments
        value={f}
        onChange={setF}
        items={[
          { value: 'current', label: 'Due' },
          { value: 'past', label: 'Past' },
        ]}
      />
      {mine.length ? (
        <Card>
          {mine.map((h, i) => (
            <Row
              key={h.id}
              icon="book"
              iconAccent={h.dueOn === today() ? 'bad' : 'c2'}
              title={h.title}
              desc={`${sectionName(h.sectionId)} · ${subjectName(h.subjectId)}`}
              end={
                <T size={12.5} tone={h.dueOn === today() ? 'bad' : 'mut'} weight="600">
                  {h.dueOn === today() ? 'Due today' : `Due ${fmtDate(h.dueOn, { year: false })}`}
                </T>
              }
              last={i === mine.length - 1}
              onPress={() => router.push(`/homework/${h.id}`)}
            />
          ))}
        </Card>
      ) : (
        <Empty
          text={
            f === 'current'
              ? 'No homework due. Assign some for your sections.'
              : 'No past homework.'
          }
          icon="book"
        />
      )}
    </Screen>
  );
}

export function NewHomeworkScreen() {
  const router = useRouter();
  const me = useMe();
  const mine = useMySections();
  const timetable = useDb((db) => db.timetable);
  const { subjects } = useLookups();
  const [sectionId, setSection] = useState<string | null>(mine[0]?.section.id ?? null);
  const taught = useMemo(() => {
    const ids = new Set<string>();
    Object.values(timetable?.[sectionId ?? ''] ?? {}).forEach((ps) =>
      Object.values(ps).forEach((x) => x.teacherId === me.staffId && ids.add(x.subjectId)),
    );
    const list = subjects.filter((s) => ids.has(s.id));
    return list.length ? list : subjects.filter((s) => s.status === 'active');
  }, [timetable, sectionId, me.staffId, subjects]);
  const [subjectId, setSubject] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [due, setDue] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const subject = subjectId ?? taught[0]?.id ?? null;
  const save = () => {
    if (!sectionId || !subject) return setError('Choose the section and subject.');
    if (title.trim().length < 3) return setError('Write what the homework is.');
    if (!due) return setError('Choose the due date.');
    update((db) =>
      db.homework.unshift({
        id: uid('HW'),
        sectionId,
        subjectId: subject,
        title: title.trim(),
        details: details.trim(),
        assignedOn: today(),
        dueOn: due,
        by: { ...me.person, staffId: me.staffId },
      }),
    );
    toast('Homework assigned. Students see it in their app.');
    router.back();
  };
  return (
    <Screen
      title="Assign homework"
      dock={<Button label="Assign" onPress={save} testID="hw-save" />}
    >
      {error ? <Banner tone="bad" text={error} /> : null}
      <Field label="Section">
        <Select
          value={sectionId}
          onChange={(v) => {
            setSection(v);
            setSubject(null);
          }}
          title="Section"
          options={mine.map(({ section }) => ({
            value: section.id,
            label: `Class ${sectionLabel(section)}`,
          }))}
        />
      </Field>
      <Field label="Subject">
        <Select
          value={subject}
          onChange={setSubject}
          title="Subject"
          options={taught.map((s) => ({ value: s.id, label: s.name }))}
        />
      </Field>
      <Field label="Homework" required>
        <Input
          value={title}
          onChange={setTitle}
          placeholder="e.g. Exercise 7.2, questions 1 to 10"
          testID="hw-title"
        />
      </Field>
      <Field label="Details" optional>
        <Input
          value={details}
          onChange={setDetails}
          multiline
          placeholder="Instructions for students"
        />
      </Field>
      <Field label="Due on" required>
        <DateField value={due} onChange={setDue} min={today()} />
      </Field>
    </Screen>
  );
}

export function HomeworkDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const h = useDb((db) => db.homework.find((x) => x.id === id));
  const { sectionName, subjectName } = useLookups();
  if (!h)
    return (
      <Screen title="Homework">
        <Empty text="Not found." />
      </Screen>
    );
  return (
    <Screen
      title="Homework"
      sub={`${sectionName(h.sectionId)} · ${subjectName(h.subjectId)}`}
      dock={
        <Button
          label="Delete"
          variant="danger"
          onPress={async () => {
            if (
              !(await confirm({
                title: 'Delete this homework?',
                text: 'Students will no longer see it.',
                confirm: 'Delete',
                danger: true,
              }))
            )
              return;
            update((db) => (db.homework = db.homework.filter((x) => x.id !== id)));
            router.back();
          }}
        />
      }
    >
      <Card pad accent="c2">
        <T serif size={20}>
          {h.title}
        </T>
        {h.details ? <T style={{ marginTop: 8 }}>{h.details}</T> : null}
      </Card>
      <KeyValues
        items={[
          ['Assigned', fmtDate(h.assignedOn, { weekday: true })],
          ['Due', fmtDate(h.dueOn, { weekday: true })],
          ['By', h.by.name],
        ]}
      />
      <Banner
        tone="info"
        text="Students mark homework as done in their app. Completion tracking comes with the homework module of the API."
      />
    </Screen>
  );
}

// Syllabus ----------------------------------------------------------------------------------------

export function SyllabusScreen() {
  const router = useRouter();
  const docs = useDb((db) => db.syllabus);
  const canManage = usePermission('syllabus.manage');
  const { subjectName, sections } = useLookups();
  const grades = [...new Set(sections.map((s) => s.grade))].sort((a, b) => a - b);
  const [grade, setGrade] = useState<number>(grades.at(-3) ?? grades[0] ?? 1);
  const list = (docs ?? []).filter((d) => d.grade === grade);
  return (
    <Screen
      title="Syllabus"
      sub="Chapters and progress by class"
      dock={
        canManage ? (
          <Button
            label="Add syllabus"
            icon="plus"
            onPress={() =>
              router.push({ pathname: '/syllabus/edit', params: { grade: String(grade) } })
            }
          />
        ) : undefined
      }
    >
      <Chips
        value={grade}
        onChange={setGrade}
        items={grades.map((g) => ({ value: g, label: `Class ${g}` }))}
      />
      {list.length ? (
        list.map((d) => {
          const done = d.chapters.filter((c) => c.done).length;
          return (
            <Pressable key={d.id} onPress={() => router.push(`/syllabus/${d.id}`)}>
              <Card pad>
                <T weight="700">{subjectName(d.subjectId)}</T>
                <T size={12.5} tone="mut" style={{ marginBottom: 8 }}>
                  {d.chapters.length} chapters · updated {when(d.updatedAt)}
                </T>
                <Bar
                  label="Covered"
                  value={Math.round((done * 100) / Math.max(1, d.chapters.length))}
                />
              </Card>
            </Pressable>
          );
        })
      ) : (
        <Empty text={`No syllabus for class ${grade} yet.`} icon="book" />
      )}
    </Screen>
  );
}

export function SyllabusDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const d = useDb((db) => db.syllabus.find((x) => x.id === id));
  const { subjectName } = useLookups();
  const teaches = usePermission('lesson_plans.manage');
  const manages = usePermission('syllabus.manage');
  const canTick = teaches || manages;
  if (!d)
    return (
      <Screen title="Syllabus">
        <Empty text="Not found." />
      </Screen>
    );
  const done = d.chapters.filter((c) => c.done).length;
  return (
    <Screen
      title={subjectName(d.subjectId)}
      sub={`Class ${d.grade} · ${done} of ${d.chapters.length} covered`}
    >
      <Bar label="Covered" value={Math.round((done * 100) / Math.max(1, d.chapters.length))} />
      <Card>
        {d.chapters.map((c, i) => (
          <Row
            key={c.name + i}
            icon={c.done ? 'ok' : 'book'}
            iconAccent={c.done ? 'ok' : 'c1'}
            title={c.name}
            chevron={false}
            last={i === d.chapters.length - 1}
            onPress={
              canTick
                ? () =>
                    update((db) => {
                      const x = db.syllabus.find((y) => y.id === id);
                      if (x) {
                        x.chapters[i]!.done = !x.chapters[i]!.done;
                        x.updatedAt = nowIso();
                      }
                    })
                : undefined
            }
          />
        ))}
      </Card>
      {canTick ? (
        <T size={12.5} tone="mut">
          Tap a chapter to mark it covered.
        </T>
      ) : null}
    </Screen>
  );
}

export function SyllabusEditScreen() {
  const router = useRouter();
  const { grade: g } = useLocalSearchParams<{ grade?: string }>();
  const { subjects, sections } = useLookups();
  const grades = [...new Set(sections.map((s) => s.grade))].sort((a, b) => a - b);
  const [grade, setGrade] = useState(Number(g) || grades[0] || 1);
  const [subjectId, setSubject] = useState<string | null>(null);
  const [chapters, setChapters] = useState('');
  const save = () => {
    const list = chapters
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean);
    if (!subjectId || !list.length) return toast('Choose a subject and list the chapters', 'bad');
    update((db) => {
      db.syllabus = db.syllabus.filter((x) => !(x.grade === grade && x.subjectId === subjectId));
      db.syllabus.push({
        id: uid('SY'),
        grade,
        subjectId,
        title: '',
        chapters: list.map((name) => ({ name, done: false })),
        updatedAt: nowIso(),
      });
    });
    toast('Syllabus saved');
    router.back();
  };
  return (
    <Screen title="Add syllabus" dock={<Button label="Save syllabus" onPress={save} />}>
      <Field label="Class">
        <Select
          value={String(grade)}
          onChange={(v) => setGrade(Number(v))}
          title="Class"
          options={grades.map((x) => ({ value: String(x), label: `Class ${x}` }))}
        />
      </Field>
      <Field label="Subject">
        <Select
          value={subjectId}
          onChange={setSubject}
          title="Subject"
          options={subjects
            .filter((s) => s.status === 'active')
            .map((s) => ({ value: s.id, label: s.name }))}
        />
      </Field>
      <Field
        label="Chapters"
        hint="One chapter per line, in teaching order. Replaces any existing syllabus for this class and subject."
      >
        <Input
          value={chapters}
          onChange={setChapters}
          multiline
          placeholder={'Rational numbers\nLinear equations\nQuadrilaterals'}
        />
      </Field>
    </Screen>
  );
}

// Lesson plans ------------------------------------------------------------------------------------

export function LessonPlansScreen() {
  const router = useRouter();
  const me = useMe();
  const plans = useDb((db) => db.lessonPlans.filter((p) => p.staffId === me.staffId));
  const { sectionName, subjectName } = useLookups();
  const next: Record<LessonPlan['status'], LessonPlan['status']> = {
    planned: 'in_progress',
    in_progress: 'done',
    done: 'planned',
  };
  return (
    <Screen
      title="Lesson plans"
      sub="Tap a plan to move it forward"
      dock={
        <Button
          label="New lesson plan"
          icon="plus"
          onPress={() => router.push('/lesson-plans/new')}
        />
      }
    >
      {plans?.length ? (
        <Card>
          {plans.map((p, i) => (
            <Row
              key={p.id}
              icon={p.status === 'done' ? 'ok' : 'book'}
              iconAccent={p.status === 'done' ? 'ok' : p.status === 'in_progress' ? 'c2' : 'c1'}
              title={p.chapter}
              desc={`${sectionName(p.sectionId)} · ${subjectName(p.subjectId)} · week of ${fmtDate(p.week, { year: false })}`}
              end={<StatusBadge status={p.status} />}
              last={i === plans.length - 1}
              chevron={false}
              onPress={() =>
                update((db) => {
                  const x = db.lessonPlans.find((y) => y.id === p.id);
                  if (x) x.status = next[x.status];
                })
              }
            />
          ))}
        </Card>
      ) : (
        <Empty text="No lesson plans yet." icon="book" />
      )}
    </Screen>
  );
}

export function NewLessonPlanScreen() {
  const router = useRouter();
  const me = useMe();
  const mine = useMySections();
  const { subjects } = useLookups();
  const [sectionId, setSection] = useState<string | null>(mine[0]?.section.id ?? null);
  const [subjectId, setSubject] = useState<string | null>(null);
  const [chapter, setChapter] = useState('');
  const [objectives, setObjectives] = useState('');
  const [week, setWeek] = useState<string | null>(today());
  const save = () => {
    if (!sectionId || !subjectId || chapter.trim().length < 2 || !week)
      return toast('Fill in section, subject, chapter and week', 'bad');
    update((db) =>
      db.lessonPlans.unshift({
        id: uid('LP'),
        staffId: me.staffId,
        sectionId,
        subjectId,
        chapter: chapter.trim(),
        objectives: objectives.trim(),
        week,
        status: 'planned',
      }),
    );
    toast('Lesson plan saved');
    router.back();
  };
  return (
    <Screen title="New lesson plan" dock={<Button label="Save" onPress={save} />}>
      <Field label="Section">
        <Select
          value={sectionId}
          onChange={setSection}
          title="Section"
          options={mine.map(({ section }) => ({
            value: section.id,
            label: `Class ${sectionLabel(section)}`,
          }))}
        />
      </Field>
      <Field label="Subject">
        <Select
          value={subjectId}
          onChange={setSubject}
          title="Subject"
          options={subjects
            .filter((s) => s.status === 'active')
            .map((s) => ({ value: s.id, label: s.name }))}
        />
      </Field>
      <Field label="Chapter or topic" required>
        <Input value={chapter} onChange={setChapter} />
      </Field>
      <Field label="Objectives and activities" optional>
        <Input value={objectives} onChange={setObjectives} multiline />
      </Field>
      <Field label="Week of">
        <DateField value={week} onChange={setWeek} />
      </Field>
    </Screen>
  );
}

// Fee structures (definition and approval only; no payments in V1) -------------------------------

export const rupees = (paise: number) =>
  `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export function FeesScreen() {
  const router = useRouter();
  const fees = useDb((db) => db.fees);
  return (
    <Screen
      title="Fee structure"
      sub="By class and term"
      dock={
        <Button label="New fee structure" icon="plus" onPress={() => router.push('/fees/edit')} />
      }
    >
      <Banner
        tone="info"
        text="Fee structures need the Principal’s approval. Fee collection and receipts are not part of this version."
      />
      {fees?.length ? (
        fees.map((f) => {
          const total = f.items.reduce((a, x) => a + x.paise, 0);
          return (
            <Pressable
              key={f.id}
              onPress={() => router.push({ pathname: '/fees/edit', params: { id: f.id } })}
            >
              <Card
                pad
                accent={f.status === 'approved' ? 'ok' : f.status === 'pending' ? 'warn' : 'bad'}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <T weight="700">
                    Classes {f.grades[0]}–{f.grades.at(-1)} · {f.term}
                  </T>
                  <StatusBadge status={f.status} />
                </View>
                <T serif size={22} style={{ marginTop: 4 }}>
                  {rupees(total)}
                </T>
                <T size={12.5} tone="mut">
                  {f.items.map((i) => `${i.name} ${rupees(i.paise)}`).join(' · ')}
                </T>
              </Card>
            </Pressable>
          );
        })
      ) : (
        <Empty text="No fee structures yet." icon="bill" />
      )}
    </Screen>
  );
}

export function FeeEditScreen() {
  const router = useRouter();
  const me = useMe();
  const { c } = useT();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useDb((db) => db.fees.find((f) => f.id === id));
  const [from, setFrom] = useState(existing?.grades[0] ?? 1);
  const [to, setTo] = useState(existing?.grades.at(-1) ?? 4);
  const [term, setTerm] = useState(existing?.term ?? 'Term 1');
  const [items, setItems] = useState<{ name: string; amount: string }[]>(
    existing?.items.map((i) => ({ name: i.name, amount: String(i.paise / 100) })) ?? [
      { name: 'Tuition', amount: '' },
    ],
  );
  const [error, setError] = useState<string | null>(null);
  const total = items.reduce((a, i) => a + (Number(i.amount) || 0), 0);
  const save = () => {
    const clean = items.filter((i) => i.name.trim() && Number(i.amount) > 0);
    if (!clean.length) return setError('Add at least one fee with an amount.');
    if (to < from) return setError('“To class” must not be before “From class”.');
    // Whole rupees only, stored as integer paise.
    const fs: Omit<FeeStructure, 'id' | 'status' | 'approvalId'> = {
      grades: Array.from({ length: to - from + 1 }, (_, i) => from + i),
      term,
      items: clean.map((i) => ({ name: i.name.trim(), paise: Math.round(Number(i.amount)) * 100 })),
      updatedAt: nowIso(),
    };
    update((db) => {
      const fid = existing?.id ?? uid('FS');
      const approvalId = requestApproval(db, {
        type: 'fee_structure',
        title: `Fee structure, classes ${from}–${to}, ${term}`,
        detail:
          fs.items.map((i) => `${i.name} ${rupees(i.paise)}`).join(', ') +
          `. Total ${rupees(fs.items.reduce((a, x) => a + x.paise, 0))}.`,
        scope: `Classes ${from} to ${to}`,
        requestedBy: me.person,
        ref: { kind: 'fees', id: fid },
      });
      const rec: FeeStructure = { ...fs, id: fid, status: 'pending', approvalId };
      db.fees = [rec, ...db.fees.filter((f) => f.id !== fid)];
    });
    toast('Sent to the Principal for approval');
    router.back();
  };
  return (
    <Screen
      title={existing ? 'Edit fee structure' : 'New fee structure'}
      dock={
        <Button label={`Send for approval · ₹${total.toLocaleString('en-IN')}`} onPress={save} />
      }
    >
      {error ? <Banner tone="bad" text={error} /> : null}
      {existing?.status === 'approved' ? (
        <Banner
          tone="warn"
          text="This structure is approved. Saving changes sends it for approval again."
        />
      ) : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="From class">
            <Select
              value={String(from)}
              onChange={(v) => setFrom(Number(v))}
              title="From class"
              options={Array.from({ length: 12 }, (_, i) => ({
                value: String(i + 1),
                label: `Class ${i + 1}`,
              }))}
            />
          </Field>
        </View>
        <View style={{ flex: 1 }}>
          <Field label="To class">
            <Select
              value={String(to)}
              onChange={(v) => setTo(Number(v))}
              title="To class"
              options={Array.from({ length: 12 }, (_, i) => ({
                value: String(i + 1),
                label: `Class ${i + 1}`,
              }))}
            />
          </Field>
        </View>
      </View>
      <Field label="Term">
        <Segments
          value={term}
          onChange={setTerm}
          items={['Term 1', 'Term 2', 'Annual'].map((t) => ({ value: t, label: t }))}
        />
      </Field>
      <Sec title="Fees" />
      {items.map((it, i) => (
        <View
          key={i}
          style={{ flexDirection: 'row', gap: 8, marginBottom: 8, alignItems: 'center' }}
        >
          <View style={{ flex: 2 }}>
            <Input
              value={it.name}
              onChange={(v) => setItems(items.map((x, j) => (j === i ? { ...x, name: v } : x)))}
              placeholder="Fee name"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Input
              value={it.amount}
              onChange={(v) =>
                setItems(
                  items.map((x, j) => (j === i ? { ...x, amount: v.replace(/\D/g, '') } : x)),
                )
              }
              placeholder="₹"
              keyboard="number-pad"
            />
          </View>
          <Pressable
            accessibilityLabel="Remove fee"
            onPress={() => setItems(items.filter((_, j) => j !== i))}
            hitSlop={8}
          >
            <Icon name="trash" color={c.bad} size={18} />
          </Pressable>
        </View>
      ))}
      <Button
        small
        variant="ghost"
        icon="plus"
        label="Add a fee"
        onPress={() => setItems([...items, { name: '', amount: '' }])}
      />
      <Badge label="Principal approval needed" tone="warn" />
    </Screen>
  );
}
