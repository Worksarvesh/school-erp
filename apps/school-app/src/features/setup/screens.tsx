import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  sectionLabel,
  useClassSubjects,
  useClasses,
  useCurrentYear,
  useDesignations,
  useSchoolMutation,
  useSections,
  useStaff,
  useStudents,
  useSubjects,
  useTimings,
  useYears,
} from '@/core/api/queries';
import { academicsApi, staffApi } from '@/core/api/services';
import { errorMessage } from '@/core/api/http';
import type { Timings } from '@/core/api/types';
import { usePermission } from '@/core/permissions';
import {
  Banner,
  Button,
  Buttons,
  Card,
  DateField,
  Empty,
  Field,
  Icon,
  Input,
  Loading,
  Row,
  Section as Sec,
  Select,
  StatusBadge,
  Stepper,
  T,
  WEEKDAYS,
  fmtDate,
  toast,
  useT,
} from '@/ui';
import { Screen } from '@/shell/Screen';

/** Which setup steps are done, from the API. Used by the hub and the Admin home banner. */
export function useSetupStatus() {
  const years = useYears();
  const { year } = useCurrentYear();
  const timings = useTimings(year?.id);
  const classes = useClasses();
  const sections = useSections();
  const subjects = useSubjects();
  const staff = useStaff();
  const students = useStudents();
  const steps = {
    year: !!year,
    timings: !!timings.data,
    classes: (classes.data?.length ?? 0) > 0 && (sections.data?.length ?? 0) > 0,
    subjects: (subjects.data?.length ?? 0) > 0,
    classSubjects:
      (classes.data ?? []).length > 0 &&
      (classes.data ?? []).every((c) => (c.subjectCount ?? 0) > 0),
  };
  const done = Object.values(steps).filter(Boolean).length;
  return {
    steps,
    done,
    total: 5,
    complete: done === 5,
    hasPeople:
      (staff.data?.some((s) => s.staffType === 'teaching') ?? false) &&
      (students.data?.length ?? 0) > 0,
    loading: years.isLoading || classes.isLoading || subjects.isLoading,
    year,
  };
}

export function SetupHubScreen() {
  const router = useRouter();
  const st = useSetupStatus();
  const { c } = useT();
  const items: { key: keyof typeof st.steps; title: string; desc: string; route: string }[] = [
    {
      key: 'year',
      title: 'Academic year',
      desc: st.year
        ? `${st.year.name}, ${fmtDate(st.year.startsOn, { year: false })} – ${fmtDate(st.year.endsOn)}`
        : 'Name, start and end dates',
      route: '/setup/year',
    },
    {
      key: 'timings',
      title: 'Working days and timings',
      desc: 'School days, start time, periods',
      route: '/setup/timings',
    },
    {
      key: 'classes',
      title: 'Classes and sections',
      desc: 'For example classes 1 to 10, sections A and B',
      route: '/setup/classes',
    },
    {
      key: 'subjects',
      title: 'Subjects',
      desc: 'The subjects your school teaches',
      route: '/setup/subjects',
    },
    {
      key: 'classSubjects',
      title: 'Subjects for each class',
      desc: 'Which class studies which subject',
      route: '/setup/class-subjects',
    },
  ];
  return (
    <Screen title="Academic setup" sub={`${st.done} of ${st.total} steps done`}>
      <View
        style={{
          height: 8,
          borderRadius: 4,
          backgroundColor: c.hov,
          overflow: 'hidden',
          marginBottom: 16,
        }}
      >
        <View
          style={{ width: `${(st.done * 100) / st.total}%`, height: '100%', backgroundColor: c.ok }}
        />
      </View>
      {st.loading ? (
        <Loading />
      ) : (
        <Card>
          {items.map((it, i) => (
            <Row
              key={it.key}
              icon={st.steps[it.key] ? 'ok' : 'layers'}
              iconAccent={st.steps[it.key] ? 'ok' : 'c4'}
              title={`${i + 1}. ${it.title}`}
              desc={it.desc}
              end={
                st.steps[it.key] ? undefined : (
                  <T size={12} tone="warn" weight="600">
                    To do
                  </T>
                )
              }
              last={i === items.length - 1}
              onPress={() => router.push(it.route)}
            />
          ))}
        </Card>
      )}
      <Sec title="Optional" />
      <Card>
        <Row
          icon="badge"
          title="Staff designations"
          desc="Job titles for non-teaching staff"
          onPress={() => router.push('/setup/designations')}
          last
        />
      </Card>
      {st.complete ? (
        <Banner
          tone="ok"
          title="Setup is complete"
          text={
            st.hasPeople
              ? 'Your school is ready.'
              : 'Next: add teachers and students from the People tab.'
          }
          onPress={st.hasPeople ? undefined : () => router.push('/(app)/(tabs)/people')}
        />
      ) : (
        <Banner
          tone="warn"
          text="Finish these steps before adding students to sections and marking attendance."
        />
      )}
    </Screen>
  );
}

// Year ---------------------------------------------------------------------------------------------

export function YearScreen() {
  const router = useRouter();
  const years = useYears();
  const { year } = useCurrentYear();
  const canManage = usePermission('academics.manage');
  const now = new Date();
  const startY = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  const [name, setName] = useState('');
  const [startsOn, setStart] = useState<string | null>(null);
  const [endsOn, setEnd] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const create = useSchoolMutation(
    (s, b: { name: string; startsOn: string; endsOn: string; status: 'active' | 'planned' }) =>
      academicsApi(s).createYear(b),
    ['years'],
  );
  const activate = useSchoolMutation(
    (s, id: string) => academicsApi(s).updateYear(id, { status: 'active' }),
    ['years', 'sections'],
  );

  useEffect(() => {
    if (!years.data) return;
    const next = years.data.length ? startY + 1 : startY;
    setName(`${next}–${String(next + 1).slice(2)}`);
    setStart(`${next}-04-01`);
    setEnd(`${next + 1}-03-31`);
  }, [years.data, startY]);

  return (
    <Screen title="Academic year" sub={year ? `Current: ${year.name}` : 'Start your first year'}>
      {years.isLoading ? <Loading /> : null}
      {years.data?.length ? (
        <>
          <Sec title="Years" />
          <Card>
            {years.data.map((y, i) => (
              <Row
                key={y.id}
                icon="cal"
                title={y.name}
                desc={`${fmtDate(y.startsOn)} – ${fmtDate(y.endsOn)}`}
                end={<StatusBadge status={y.status} />}
                last={i === years.data.length - 1}
                onPress={
                  canManage && y.status !== 'active'
                    ? async () => {
                        try {
                          await activate.mutateAsync(y.id);
                          toast(`${y.name} is now the current year`);
                        } catch (e) {
                          toast(errorMessage(e), 'bad');
                        }
                      }
                    : undefined
                }
              />
            ))}
          </Card>
          {canManage ? (
            <T size={12.5} tone="mut" style={{ marginBottom: 14 }}>
              Tap a planned year to make it the current one. The current year closes.
            </T>
          ) : null}
        </>
      ) : null}
      {canManage ? (
        <>
          <Sec title={years.data?.length ? 'Add the next year' : 'Your first academic year'} />
          {error ? <Banner tone="bad" text={error} /> : null}
          <Field label="Name" required>
            <Input value={name} onChange={setName} placeholder="2026–27" />
          </Field>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Field label="Starts">
                <DateField value={startsOn} onChange={setStart} />
              </Field>
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Ends">
                <DateField value={endsOn} onChange={setEnd} min={startsOn ?? undefined} />
              </Field>
            </View>
          </View>
          <Button
            label={years.data?.length ? 'Add as planned year' : 'Create and make current'}
            loading={create.isPending}
            onPress={async () => {
              if (!name.trim() || !startsOn || !endsOn)
                return setError('Enter the name and both dates.');
              setError(null);
              try {
                await create.mutateAsync({
                  name: name.trim(),
                  startsOn,
                  endsOn,
                  status: years.data?.length ? 'planned' : 'active',
                });
                toast('Academic year saved');
                if (!years.data?.length) router.back();
              } catch (e) {
                setError(errorMessage(e));
              }
            }}
          />
        </>
      ) : null}
    </Screen>
  );
}

// Timings ------------------------------------------------------------------------------------------

export function TimingsScreen() {
  const router = useRouter();
  const { c } = useT();
  const { year } = useCurrentYear();
  const timings = useTimings(year?.id);
  const [t, setT] = useState<Omit<Timings, 'id' | 'academicYearId'>>({
    workingDays: [1, 2, 3, 4, 5, 6],
    dayStart: '08:00',
    dayEnd: '14:00',
    periodMinutes: 45,
    periodCount: 7,
  });
  const [error, setError] = useState<string | null>(null);
  const save = useSchoolMutation(
    (s, b: typeof t) => academicsApi(s).saveTimings(year!.id, b),
    ['timings'],
  );

  useEffect(() => {
    if (timings.data)
      setT({
        workingDays: timings.data.workingDays,
        dayStart: timings.data.dayStart,
        dayEnd: timings.data.dayEnd,
        periodMinutes: timings.data.periodMinutes,
        periodCount: timings.data.periodCount,
      });
  }, [timings.data]);

  if (!year)
    return (
      <Screen title="Working days and timings">
        <Empty text="Create the academic year first." icon="cal" />
      </Screen>
    );
  const toMin = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  const toTime = (m: number) =>
    `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const end = toMin(t.dayStart) + t.periodMinutes * t.periodCount;
  const fits = end <= toMin(t.dayEnd);
  const times = Array.from({ length: 30 }, (_, i) => toTime(6 * 60 + 30 + i * 15)).filter(
    (x) => x <= '20:00',
  );

  return (
    <Screen
      title="Working days and timings"
      sub={year.name}
      dock={
        <Button
          label="Save timings"
          loading={save.isPending}
          disabled={!fits || t.workingDays.length === 0}
          onPress={async () => {
            try {
              await save.mutateAsync(t);
              toast('Timings saved');
              router.back();
            } catch (e) {
              setError(errorMessage(e));
            }
          }}
        />
      }
    >
      {error ? <Banner tone="bad" text={error} /> : null}
      <Field label="School days">
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {[1, 2, 3, 4, 5, 6, 7].map((d) => {
            const on = t.workingDays.includes(d);
            return (
              <Pressable
                key={d}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() =>
                  setT({
                    ...t,
                    workingDays: on
                      ? t.workingDays.filter((x) => x !== d)
                      : [...t.workingDays, d].sort(),
                  })
                }
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: 9,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: on ? c.c1 : c.line,
                  backgroundColor: on ? c.c1 : c.card,
                }}
              >
                <T size={12.5} weight="600" style={{ color: on ? c.on : c.ink }}>
                  {WEEKDAYS[d % 7]}
                </T>
              </Pressable>
            );
          })}
        </View>
      </Field>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="Day starts">
            <Select
              value={t.dayStart}
              onChange={(x) => setT({ ...t, dayStart: x })}
              title="Day starts"
              options={times.map((x) => ({ value: x, label: x }))}
            />
          </Field>
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Day ends">
            <Select
              value={t.dayEnd}
              onChange={(x) => setT({ ...t, dayEnd: x })}
              title="Day ends"
              options={times.map((x) => ({ value: x, label: x }))}
            />
          </Field>
        </View>
      </View>
      <Field label="Periods each day">
        <Stepper
          value={t.periodCount}
          onChange={(x) => setT({ ...t, periodCount: x })}
          min={1}
          max={15}
        />
      </Field>
      <Field label="Minutes per period">
        <Stepper
          value={t.periodMinutes}
          onChange={(x) => setT({ ...t, periodMinutes: x })}
          min={10}
          max={120}
        />
      </Field>
      {fits ? (
        <Card pad>
          <T weight="600" style={{ marginBottom: 6 }}>
            Period grid
          </T>
          {Array.from({ length: t.periodCount }, (_, i) => {
            const s = toMin(t.dayStart) + i * t.periodMinutes;
            return (
              <View
                key={i}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  paddingVertical: 3,
                }}
              >
                <T tone="mut">Period {i + 1}</T>
                <T weight="600">
                  {toTime(s)} – {toTime(s + t.periodMinutes)}
                </T>
              </View>
            );
          })}
        </Card>
      ) : (
        <Banner
          tone="bad"
          text={`The periods end at ${toTime(end)}, after the day ends. Use fewer or shorter periods, or end the day later.`}
        />
      )}
    </Screen>
  );
}

// Classes and sections -----------------------------------------------------------------------------

export function ClassesSetupScreen() {
  const router = useRouter();
  const { c } = useT();
  const { year } = useCurrentYear();
  const classes = useClasses();
  const sections = useSections();
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(10);
  const [names, setNames] = useState('A, B');
  const [extra, setExtra] = useState<{ classId: string | null; name: string }>({
    classId: null,
    name: '',
  });
  const bulk = useSchoolMutation(
    (s, b: Parameters<ReturnType<typeof academicsApi>['bulkClasses']>[0]) =>
      academicsApi(s).bulkClasses(b),
    ['classes', 'sections'],
  );
  const addSection = useSchoolMutation(
    (s, b: { classId: string; name: string }) =>
      academicsApi(s).createSection({ ...b, academicYearId: year!.id }),
    ['sections'],
  );
  const grouped = useMemo(() => {
    const m = new Map<string, string[]>();
    (sections.data ?? []).forEach((s) => m.set(s.classId, [...(m.get(s.classId) ?? []), s.name]));
    return m;
  }, [sections.data]);

  if (!year)
    return (
      <Screen title="Classes and sections">
        <Empty
          text="Create the academic year first."
          icon="cal"
          action={<Button label="Academic year" onPress={() => router.push('/setup/year')} />}
        />
      </Screen>
    );
  const sectionNames = names
    .split(/[,\s]+/)
    .map((x) => x.trim().toUpperCase())
    .filter(Boolean);

  return (
    <Screen title="Classes and sections" sub={year.name}>
      <Sec title="Add classes in one go" />
      <Card pad>
        <View style={{ flexDirection: 'row', gap: 16, marginBottom: 12 }}>
          <View style={{ flex: 1 }}>
            <T size={13} weight="600" style={{ marginBottom: 6 }}>
              From class
            </T>
            <Stepper
              value={from}
              onChange={(x) => {
                setFrom(x);
                if (x > to) setTo(x);
              }}
              min={1}
              max={12}
            />
          </View>
          <View style={{ flex: 1 }}>
            <T size={13} weight="600" style={{ marginBottom: 6 }}>
              To class
            </T>
            <Stepper
              value={to}
              onChange={(x) => {
                setTo(x);
                if (x < from) setFrom(x);
              }}
              min={1}
              max={12}
            />
          </View>
        </View>
        <Field label="Sections in each class" hint="Separate with commas, e.g. A, B, C">
          <Input value={names} onChange={setNames} autoCapitalize="characters" />
        </Field>
        <Button
          label={`Create classes ${from}–${to}${sectionNames.length ? ` with ${sectionNames.join(', ')}` : ''}`}
          loading={bulk.isPending}
          onPress={async () => {
            try {
              const r = await bulk.mutateAsync({
                academicYearId: year.id,
                classes: Array.from({ length: to - from + 1 }, (_, i) => ({
                  name: `Class ${from + i}`,
                  grade: from + i,
                })),
                sectionNames,
              });
              toast(
                r.classesCreated + r.sectionsCreated === 0
                  ? 'Everything already existed'
                  : `${r.classesCreated} classes and ${r.sectionsCreated} sections added`,
              );
            } catch (e) {
              toast(errorMessage(e), 'bad');
            }
          }}
        />
      </Card>
      <Sec title={`Classes (${classes.data?.length ?? 0})`} />
      {classes.isLoading ? (
        <Loading />
      ) : classes.data?.length ? (
        <Card>
          {classes.data.map((cl, i) => (
            <Row
              key={cl.id}
              icon="layers"
              title={cl.name}
              desc={
                grouped.get(cl.id)?.length
                  ? `Sections ${grouped.get(cl.id)!.sort().join(', ')}`
                  : 'No sections this year'
              }
              end={cl.subjectCount ? `${cl.subjectCount} subjects` : undefined}
              last={i === classes.data.length - 1}
            />
          ))}
        </Card>
      ) : (
        <Empty text="No classes yet." icon="layers" />
      )}
      {classes.data?.length ? (
        <>
          <Sec title="Add one section" />
          <Card pad>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 2 }}>
                <Select
                  value={extra.classId}
                  onChange={(x) => setExtra({ ...extra, classId: x })}
                  title="Class"
                  options={(classes.data ?? []).map((cl) => ({ value: cl.id, label: cl.name }))}
                  placeholder="Class"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Input
                  value={extra.name}
                  onChange={(x) => setExtra({ ...extra, name: x.toUpperCase() })}
                  placeholder="D"
                  autoCapitalize="characters"
                />
              </View>
            </View>
            <View style={{ height: 10 }} />
            <Button
              small
              label="Add section"
              variant="outline"
              disabled={!extra.classId || !extra.name.trim()}
              loading={addSection.isPending}
              onPress={async () => {
                try {
                  await addSection.mutateAsync({
                    classId: extra.classId!,
                    name: extra.name.trim(),
                  });
                  toast('Section added');
                  setExtra({ classId: extra.classId, name: '' });
                } catch (e) {
                  toast(errorMessage(e), 'bad');
                }
              }}
            />
          </Card>
        </>
      ) : null}
      <T size={12.5} tone="mut" style={{ color: c.mut }}>
        Sections belong to one academic year; next year you set them up again (classes stay).
      </T>
    </Screen>
  );
}

// Subjects -----------------------------------------------------------------------------------------

const COMMON_SUBJECTS: [string, string][] = [
  ['Mathematics', 'MATH'],
  ['Science', 'SCI'],
  ['English', 'ENG'],
  ['Hindi', 'HIN'],
  ['Marathi', 'MAR'],
  ['Social Science', 'SST'],
  ['Computer', 'COMP'],
  ['Physical education', 'PE'],
  ['Art', 'ART'],
  ['Sanskrit', 'SANS'],
  ['Environmental studies', 'EVS'],
];

export function SubjectsScreen() {
  const subjects = useSubjects();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const create = useSchoolMutation(
    (s, b: { name: string; code: string }) => academicsApi(s).createSubject(b),
    ['subjects'],
  );
  const update = useSchoolMutation(
    (s, b: { id: string; status: 'active' | 'inactive' }) =>
      academicsApi(s).updateSubject(b.id, { status: b.status }),
    ['subjects'],
  );
  const have = new Set((subjects.data ?? []).map((s) => s.code));
  const add = async (n: string, cd: string) => {
    try {
      await create.mutateAsync({ name: n, code: cd });
      toast(`${n} added`);
    } catch (e) {
      toast(errorMessage(e), 'bad');
    }
  };
  return (
    <Screen title="Subjects" sub={`${subjects.data?.length ?? 0} subjects`}>
      <Sec title="Quick add" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        {COMMON_SUBJECTS.filter(([, cd]) => !have.has(cd)).map(([n, cd]) => (
          <Button
            key={cd}
            small
            variant="outline"
            icon="plus"
            label={n}
            onPress={() => void add(n, cd)}
          />
        ))}
      </View>
      <Sec title="Add another subject" />
      <Card pad>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 2 }}>
            <Field label="Name">
              <Input
                value={name}
                onChange={setName}
                autoCapitalize="words"
                placeholder="e.g. Biology"
              />
            </Field>
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Code">
              <Input
                value={code}
                onChange={(x) =>
                  setCode(
                    x
                      .toUpperCase()
                      .replace(/[^A-Z0-9-]/g, '')
                      .slice(0, 12),
                  )
                }
                autoCapitalize="characters"
                placeholder="BIO"
              />
            </Field>
          </View>
        </View>
        <Button
          small
          label="Add subject"
          disabled={!name.trim() || !code}
          loading={create.isPending}
          onPress={async () => {
            await add(name.trim(), code);
            setName('');
            setCode('');
          }}
        />
      </Card>
      <Sec title="Your subjects" />
      {subjects.isLoading ? (
        <Loading />
      ) : subjects.data?.length ? (
        <Card>
          {subjects.data.map((s, i) => (
            <Row
              key={s.id}
              icon="book"
              iconAccent={s.status === 'active' ? 'c2' : 'bad'}
              title={s.name}
              desc={s.code}
              end={<StatusBadge status={s.status} />}
              last={i === subjects.data.length - 1}
              onPress={async () => {
                try {
                  await update.mutateAsync({
                    id: s.id,
                    status: s.status === 'active' ? 'inactive' : 'active',
                  });
                  toast(s.status === 'active' ? `${s.name} deactivated` : `${s.name} active again`);
                } catch (e) {
                  toast(errorMessage(e), 'bad');
                }
              }}
            />
          ))}
        </Card>
      ) : (
        <Empty text="No subjects yet. Use quick add above." icon="book" />
      )}
    </Screen>
  );
}

export function ClassSubjectsScreen() {
  const { classId: initial } = useLocalSearchParams<{ classId?: string }>();
  const classes = useClasses();
  const subjects = useSubjects();
  const [classId, setClassId] = useState<string | null>(initial ?? null);
  const current = useClassSubjects(classId);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const saveSubjects = useSchoolMutation(
    (s, b: { classId: string; ids: string[] }) =>
      academicsApi(s).setClassSubjects(b.classId, b.ids),
    ['classSubjects', 'classes'],
  );
  useEffect(() => {
    if (!classId && classes.data?.[0]) setClassId(classes.data[0].id);
  }, [classes.data, classId]);
  useEffect(() => {
    if (current.data) setPicked(new Set(current.data.map((s) => s.id)));
  }, [current.data]);
  const active = (subjects.data ?? []).filter((s) => s.status === 'active');
  const idx = (classes.data ?? []).findIndex((c) => c.id === classId);
  const next = classes.data?.[idx + 1];

  return (
    <Screen
      title="Subjects for each class"
      dock={
        <Buttons>
          <Button
            label="Save"
            disabled={!classId}
            loading={saveSubjects.isPending}
            onPress={async () => {
              try {
                await saveSubjects.mutateAsync({ classId: classId!, ids: [...picked] });
                toast('Saved');
                if (next) setClassId(next.id);
              } catch (e) {
                toast(errorMessage(e), 'bad');
              }
            }}
          />
          {next ? (
            <Button
              label={`Copy to ${next.name}`}
              variant="outline"
              onPress={async () => {
                try {
                  await saveSubjects.mutateAsync({ classId: next.id, ids: [...picked] });
                  toast(`Copied to ${next.name}`);
                  setClassId(next.id);
                } catch (e) {
                  toast(errorMessage(e), 'bad');
                }
              }}
            />
          ) : null}
        </Buttons>
      }
    >
      <Field label="Class">
        <Select
          value={classId}
          onChange={setClassId}
          title="Class"
          options={(classes.data ?? []).map((c) => ({
            value: c.id,
            label: c.name,
            desc: c.subjectCount ? `${c.subjectCount} subjects` : 'No subjects yet',
          }))}
        />
      </Field>
      {current.isLoading ? (
        <Loading />
      ) : active.length ? (
        <Card>
          {active.map((s, i) => {
            const on = picked.has(s.id);
            return (
              <Row
                key={s.id}
                icon={on ? 'ok' : 'book'}
                iconAccent={on ? 'ok' : 'c1'}
                title={s.name}
                desc={s.code}
                chevron={false}
                last={i === active.length - 1}
                onPress={() =>
                  setPicked((p) => {
                    const n = new Set(p);
                    if (on) n.delete(s.id);
                    else n.add(s.id);
                    return n;
                  })
                }
              />
            );
          })}
        </Card>
      ) : (
        <Empty text="Add subjects first." icon="book" />
      )}
      <T size={12.5} tone="mut">
        {picked.size} selected. Save moves to the next class.
      </T>
    </Screen>
  );
}

export function DesignationsScreen() {
  const designations = useDesignations();
  const [name, setName] = useState('');
  const create = useSchoolMutation(
    (s, n: string) => staffApi(s).createDesignation(n),
    ['designations'],
  );
  const update = useSchoolMutation(
    (s, b: { id: string; status: 'active' | 'inactive' }) =>
      staffApi(s).updateDesignation(b.id, { status: b.status }),
    ['designations'],
  );
  const { c } = useT();
  return (
    <Screen title="Staff designations" sub="Job titles for non-teaching staff">
      <Banner
        tone="info"
        text="A designation is a job title only. It never changes what a person can do in the app."
      />
      <Card pad>
        <Field label="New designation">
          <Input
            value={name}
            onChange={setName}
            autoCapitalize="words"
            placeholder="e.g. Lab assistant"
          />
        </Field>
        <Button
          small
          label="Add"
          disabled={!name.trim()}
          loading={create.isPending}
          onPress={async () => {
            try {
              await create.mutateAsync(name.trim());
              setName('');
              toast('Designation added');
            } catch (e) {
              toast(errorMessage(e), 'bad');
            }
          }}
        />
      </Card>
      {designations.isLoading ? (
        <Loading />
      ) : designations.data?.length ? (
        <Card>
          {designations.data.map((d, i) => (
            <Row
              key={d.id}
              icon="badge"
              title={d.name}
              desc={`${d.staffCount ?? 0} staff`}
              end={<StatusBadge status={d.status} />}
              last={i === designations.data.length - 1}
              onPress={async () => {
                try {
                  await update.mutateAsync({
                    id: d.id,
                    status: d.status === 'active' ? 'inactive' : 'active',
                  });
                } catch (e) {
                  toast(errorMessage(e), 'bad');
                }
              }}
            />
          ))}
        </Card>
      ) : (
        <Empty text="No designations yet." icon="badge" />
      )}
      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
        <Icon name="info" size={15} color={c.mut} />
        <T size={12.5} tone="mut">
          Tap one to deactivate it. Designations are never deleted, so history stays.
        </T>
      </View>
    </Screen>
  );
}

export { sectionLabel };
