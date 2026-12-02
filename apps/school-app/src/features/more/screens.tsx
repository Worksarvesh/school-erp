import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { STAFF_TYPE_LABEL } from '@/core/api/queries';
import { update, useDb, useDbStore } from '@/core/local/db';
import type { Workspace } from '@/core/navigation/workspace';
import { signOut, useSession } from '@/state/session';
import {
  Avatar,
  Badge,
  Banner,
  Button,
  Card,
  Code,
  Field,
  Input,
  KeyValues,
  Row,
  SCHEMES,
  Section as Sec,
  Segments,
  T,
  confirm,
  fmtDate,
  toast,
  useT,
  type IconName,
  type SchemeKey,
} from '@/ui';
import { Screen } from '@/shell/Screen';
import { useMe } from '@/shell/hooks';

type Item = [route: string, title: string, icon: IconName, desc: string];

const MENUS: Record<Workspace, [string, Item[]][]> = {
  principal: [
    [
      'School',
      [
        ['/performance', 'Academic performance', 'chart', 'Class and subject results'],
        ['/staff-performance', 'Staff performance', 'users', 'Attendance, punctuality, workload'],
        ['/sections', 'Classes and sections', 'layers', 'Students, class teachers, today'],
        ['/attendance-overview', 'Attendance', 'chk', 'Students and staff, any day'],
        ['/calendar', 'School calendar', 'cal', 'Events, holidays and exams'],
        ['/staff-leave', 'Staff leave', 'clock', 'Who is away and when'],
        ['/student-messages', 'Messages to students', 'msg', 'One-way, school or section'],
      ],
    ],
    [
      'Administration',
      [
        ['/admins', 'Admin accounts', 'key', 'Admins and Vice Principals'],
        ['/branding', 'School branding', 'brush', 'Name, motto, colours'],
        ['/reports', 'Reports', 'doc', 'Attendance, exams, staff, approvals'],
      ],
    ],
  ],
  vp: [
    [
      'Academics',
      [
        ['/exams', 'Exam coordination', 'doc', 'Schedules, marks, results'],
        ['/performance', 'Academic performance', 'chart', 'Class and subject results'],
        ['/attendance-overview', 'Attendance', 'chk', 'Students and staff'],
        ['/timetables', 'Timetables', 'cal', 'Every section'],
      ],
    ],
    [
      'People',
      [
        ['/coordination', 'Staff coordination', 'list', 'Assigned work and status'],
        ['/staff-leave', 'Staff leave', 'clock', 'Who is away and when'],
        ['/notice-board', 'Notices', 'mega', 'Circulars'],
        ['/student-messages', 'Messages to students', 'msg', 'One-way'],
        ['/calendar', 'School calendar', 'cal', 'Events and holidays'],
      ],
    ],
  ],
  admin: [
    [
      'Academic',
      [
        ['/setup', 'Academic setup', 'layers', 'Year, timings, classes, subjects'],
        ['/syllabus', 'Syllabus', 'book', 'Chapters by class and subject'],
        ['/promotion', 'Transfer and promotion', 'swap', 'Move students between sections'],
        ['/substitutes', 'Substitute teachers', 'swap', 'Cover for absent teachers'],
      ],
    ],
    [
      'Daily',
      [
        ['/attendance-overview', 'Attendance', 'chk', 'Students and staff, corrections'],
        ['/communication', 'Notices and messages', 'mega', 'Publish to classes or staff'],
        ['/holidays', 'Holidays', 'cal', 'Need Principal or VP approval'],
        ['/calendar', 'School calendar', 'cal', 'Events, holidays, exams'],
      ],
    ],
    [
      'Records',
      [
        ['/fees', 'Fee structure', 'bill', 'By class and term'],
        ['/reports', 'Reports', 'doc', 'Summaries to share'],
        ['/my-requests', 'My approval requests', 'chk', 'Waiting on Principal or VP'],
        ['/setup/designations', 'Staff designations', 'badge', 'Job titles'],
      ],
    ],
  ],
  teacher: [
    [
      'Teaching',
      [
        ['/marks', 'Marks entry', 'pen', 'Open exams for your subjects'],
        ['/lesson-plans', 'Lesson plans', 'book', 'Plan and track chapters'],
        ['/timetable/me', 'My timetable', 'cal', 'Week view, room swaps'],
        ['/syllabus', 'Syllabus', 'book', 'Chapter progress'],
      ],
    ],
    ['My class', [['/class-performance', 'Student performance', 'chart', 'Marks and attendance']]],
    [
      'Me',
      [
        ['/attendance/me', 'My attendance', 'clock', 'Check in, check out'],
        ['/my-leave', 'Leave', 'clock', 'Balance and requests'],
        ['/sub-request', 'Substitution requests', 'swap', 'Ask for cover'],
        ['/notice-board', 'Notices', 'mega', 'From the school'],
        ['/calendar', 'School calendar', 'cal', 'Events and holidays'],
      ],
    ],
  ],
  staff: [
    [
      'Me',
      [
        ['/attendance/me', 'My attendance', 'chk', 'Check in, check out, history'],
        ['/notice-board', 'Notices', 'mega', 'From the school'],
        ['/calendar', 'School calendar', 'cal', 'Events and holidays'],
      ],
    ],
  ],
};

export function MoreTab() {
  const router = useRouter();
  const me = useMe();
  const memberships = useSession((s) => s.memberships);
  const { c } = useT();
  return (
    <Screen title="More" tab hideTitle>
      <Pressable onPress={() => router.push('/profile')}>
        <Card pad style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Avatar name={me.name} size={54} />
          <View style={{ flex: 1 }}>
            <T serif size={20}>
              {me.name}
            </T>
            <T tone="mut">
              {me.staff?.designation?.name ?? me.active.roleLabel} · {me.active.schoolName}
            </T>
            {me.me?.username ? (
              <T size={12.5} tone="c1" weight="600">
                {me.me.username}
              </T>
            ) : null}
          </View>
          <T tone="mut" size={18} style={{ color: c.mut }}>
            ›
          </T>
        </Card>
      </Pressable>
      {memberships.length > 1 ? (
        <Card>
          <Row
            icon="swap"
            title="Switch school or role"
            desc={`${memberships.length} memberships`}
            onPress={() => router.push('/switch')}
            last
          />
        </Card>
      ) : null}
      {MENUS[me.workspace].map(([title, items]) => (
        <View key={title}>
          <Sec title={title} />
          <Card>
            {items.map(([route, t, icon, desc], i) => (
              <Row
                key={route + t}
                icon={icon}
                title={t}
                desc={desc}
                last={i === items.length - 1}
                testID={`more-${route}`}
                onPress={() => router.push(route as never)}
              />
            ))}
          </Card>
        </View>
      ))}
      <Sec title="App" />
      <Card>
        <Row
          icon="brush"
          title="Appearance"
          desc="Light or dark, colour scheme"
          onPress={() => router.push('/appearance')}
        />
        <Row icon="bell" title="Notifications" onPress={() => router.push('/notifications')} />
        <Row
          icon="logout"
          iconAccent="bad"
          title="Sign out"
          last
          onPress={async () => {
            if (
              await confirm({
                title: 'Sign out?',
                text: 'You will need your password (or OTP) to sign in again.',
                confirm: 'Sign out',
                danger: true,
              })
            )
              await signOut();
          }}
        />
      </Card>
      <T size={12} tone="mut" center style={{ marginTop: 6 }}>
        School ERP · staff app
      </T>
    </Screen>
  );
}

export function ProfileScreen() {
  const me = useMe();
  const s = me.staff;
  return (
    <Screen title="My profile" sub={me.active.schoolName}>
      <Card pad style={{ alignItems: 'center', paddingVertical: 22 }}>
        <Avatar name={me.name} size={72} />
        <T serif size={22} style={{ marginTop: 10 }}>
          {me.name}
        </T>
        <T tone="mut">{s?.designation?.name ?? me.active.roleLabel}</T>
        {me.me?.username ? (
          <View style={{ marginTop: 8 }}>
            <Code>{me.me.username}</Code>
          </View>
        ) : null}
      </Card>
      <KeyValues
        items={[
          ['School', `${me.active.schoolName} (${me.active.schoolCode})`],
          ['Role', s ? STAFF_TYPE_LABEL[s.staffType] : me.active.roleLabel],
          ['Mobile', s?.mobile ?? me.me?.phone ?? '—'],
          ['Email', s?.email ?? me.me?.email ?? '—'],
          ['Joined', fmtDate(s?.joiningDate)],
        ]}
      />
      <Banner
        tone="info"
        text="To change your details, ask the school office. Password changes with OTP come later."
      />
    </Screen>
  );
}

export function AppearanceScreen() {
  const { mode, setMode, scheme, setScheme, c } = useT();
  return (
    <Screen title="Appearance" sub="Saved on this device">
      <Field label="Theme">
        <Segments
          value={mode}
          onChange={setMode}
          items={[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
            { value: 'system', label: 'System' },
          ]}
        />
      </Field>
      <Sec title="Colour scheme" />
      <Card>
        {(Object.keys(SCHEMES) as SchemeKey[]).map((k, i, arr) => (
          <Pressable
            key={k}
            accessibilityRole="radio"
            accessibilityState={{ checked: scheme === k }}
            onPress={() => setScheme(k)}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              padding: 14,
              borderBottomWidth: i === arr.length - 1 ? 0 : 1,
              borderBottomColor: c.line,
              backgroundColor: pressed ? c.hov : 'transparent',
            })}
          >
            <View style={{ flexDirection: 'row' }}>
              {SCHEMES[k].swatch.map((col, j) => (
                <View
                  key={col}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    backgroundColor: col,
                    marginLeft: j ? -6 : 0,
                    borderWidth: 2,
                    borderColor: c.card,
                  }}
                />
              ))}
            </View>
            <T weight={scheme === k ? '700' : '500'} style={{ flex: 1 }}>
              {SCHEMES[k].name}
            </T>
            {scheme === k ? <Badge label="In use" tone="ok" /> : null}
          </Pressable>
        ))}
      </Card>
    </Screen>
  );
}

export function BrandingScreen() {
  const branding = useDb((db) => db.branding);
  const reset = useDbStore((s) => s.reset);
  const [name, setName] = useState(branding?.displayName ?? '');
  const [motto, setMotto] = useState(branding?.motto ?? '');
  const [mono, setMono] = useState(branding?.mono ?? '');
  return (
    <Screen
      title="School branding"
      sub="How the school appears in the app"
      dock={
        <Button
          label="Save"
          onPress={() => {
            if (!name.trim() || !mono.trim()) return toast('Enter the name and initials', 'bad');
            update(
              (db) =>
                (db.branding = {
                  displayName: name.trim(),
                  motto: motto.trim(),
                  mono: mono.trim().toUpperCase().slice(0, 3),
                }),
            );
            toast('Branding saved');
          }}
        />
      }
    >
      <Field label="School name shown in the app">
        <Input value={name} onChange={setName} autoCapitalize="words" />
      </Field>
      <Field label="Initials (badge)" hint="Up to 3 letters">
        <Input
          value={mono}
          onChange={(v) => setMono(v.toUpperCase().slice(0, 3))}
          autoCapitalize="characters"
        />
      </Field>
      <Field label="Motto" optional>
        <Input value={motto} onChange={setMotto} />
      </Field>
      <Banner
        tone="info"
        text="Colours: choose a scheme under More › Appearance. A logo upload comes with file storage."
      />
      <Sec title="Demo data" />
      <Card>
        <Row
          icon="refresh"
          iconAccent="bad"
          title="Reset on-device data"
          desc="Approvals, notices, attendance, timetable and other modules that do not use the API yet"
          last
          onPress={async () => {
            if (
              !(await confirm({
                title: 'Reset on-device data?',
                text: 'Students, staff, classes and accounts are on the server and stay. Everything else on this device starts again from the demo data.',
                confirm: 'Reset',
                danger: true,
              }))
            )
              return;
            await reset();
            toast('On-device data reset');
          }}
        />
      </Card>
    </Screen>
  );
}

export function SwitchScreen() {
  const router = useRouter();
  const { memberships, active, switchTo } = useSession();
  return (
    <Screen title="Switch school or role">
      <Card>
        {memberships.map((m, i) => {
          const on = active?.schoolId === m.schoolId && active.role === m.role;
          return (
            <Row
              key={`${m.schoolId}${m.role}`}
              icon={on ? 'ok' : 'school'}
              iconAccent={on ? 'ok' : 'c1'}
              title={m.schoolName}
              desc={`${m.roleLabel} · ${m.schoolCode}`}
              end={on ? <Badge label="Current" tone="ok" /> : undefined}
              chevron={!on}
              last={i === memberships.length - 1}
              onPress={
                on
                  ? undefined
                  : async () => {
                      await switchTo(m.schoolId, m.role);
                      router.replace('/(app)/(tabs)/home');
                    }
              }
            />
          );
        })}
      </Card>
    </Screen>
  );
}

/** Admin: notices and student messages in one place. */
export function CommunicationScreen() {
  const router = useRouter();
  const notices = useDb((db) => db.notices.length);
  const messages = useDb((db) => db.messages.length);
  return (
    <Screen title="Communication" sub="Notices, circulars and student messages">
      <Card>
        <Row
          icon="mega"
          title="Notices and circulars"
          desc={`${notices ?? 0} published`}
          onPress={() => router.push('/notice-board')}
        />
        <Row
          icon="msg"
          title="Messages to students"
          desc={`${messages ?? 0} sent · one-way`}
          onPress={() => router.push('/student-messages')}
          last
        />
      </Card>
      <Banner tone="info" text="SMS, WhatsApp and email notices are not part of this version." />
    </Screen>
  );
}
