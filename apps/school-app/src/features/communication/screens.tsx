import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { notify, nowIso, uid, update, useDb, visibleNotifications, when } from '@/core/local/db';
import type { Audience } from '@/core/local/types';
import { usePermission } from '@/core/permissions';
import {
  Badge,
  Banner,
  Button,
  Card,
  Chips,
  Empty,
  Field,
  Input,
  Loading,
  Row,
  Segments,
  Select,
  T,
  Toggle,
  toast,
  useT,
  type IconName,
} from '@/ui';
import { Screen } from '@/shell/Screen';
import { useLookups, useMe } from '@/shell/hooks';

const AUDIENCE_LABEL: Record<Audience, string> = {
  all: 'Everyone',
  students: 'Students',
  parents: 'Parents',
  staff: 'All staff',
  teachers: 'Teachers',
};

export function NoticesTab({ tab = true }: { tab?: boolean }) {
  const router = useRouter();
  const notices = useDb((db) => db.notices);
  const canPublish = usePermission('notices.publish');
  const [f, setF] = useState<Audience | 'all_items'>('all_items');
  const list = (notices ?? []).filter((n) => f === 'all_items' || n.audience === f);
  return (
    <Screen
      title="Notices"
      sub="Circulars for students, parents and staff"
      tab={tab}
      dock={
        canPublish ? (
          <Button
            label="New notice"
            icon="mega"
            onPress={() => router.push('/notices/new')}
            testID="notice-new"
          />
        ) : undefined
      }
    >
      <Chips
        value={f}
        onChange={setF}
        items={[
          { value: 'all_items' as const, label: 'All' },
          ...(['all', 'students', 'parents', 'staff', 'teachers'] as Audience[]).map((a) => ({
            value: a,
            label: AUDIENCE_LABEL[a],
          })),
        ]}
      />
      {!notices ? (
        <Loading />
      ) : list.length ? (
        <Card>
          {list.map((n, i) => (
            <Row
              key={n.id}
              icon="mega"
              iconAccent={n.important ? 'bad' : 'c1'}
              title={n.title}
              desc={`${AUDIENCE_LABEL[n.audience]} · ${when(n.publishedAt)}`}
              end={n.important ? <Badge label="Important" tone="bad" /> : undefined}
              last={i === list.length - 1}
              onPress={() => router.push(`/notices/${n.id}`)}
            />
          ))}
        </Card>
      ) : (
        <Empty text="No notices yet." icon="mega" />
      )}
    </Screen>
  );
}

export function NoticeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const n = useDb((db) => db.notices.find((x) => x.id === id));
  if (!n)
    return (
      <Screen title="Notice">
        <Empty text="Notice not found." />
      </Screen>
    );
  return (
    <Screen title="Notice" sub={when(n.publishedAt)}>
      <Card pad accent={n.important ? 'bad' : 'c1'}>
        {n.important ? (
          <View style={{ alignSelf: 'flex-start', marginBottom: 8 }}>
            <Badge label="Important" tone="bad" />
          </View>
        ) : null}
        <T serif size={21}>
          {n.title}
        </T>
        <T tone="mut" size={13} style={{ marginTop: 4, marginBottom: 12 }}>
          To {AUDIENCE_LABEL[n.audience].toLowerCase()} · from {n.by.name}, {n.by.role}
        </T>
        <T style={{ lineHeight: 22 }}>{n.body}</T>
      </Card>
    </Screen>
  );
}

export function ComposeNoticeScreen() {
  const router = useRouter();
  const me = useMe();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<Audience>('all');
  const [important, setImportant] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const publish = () => {
    if (title.trim().length < 4) return setError('Write a short title.');
    if (body.trim().length < 10) return setError('Write the notice text.');
    update((db) => {
      db.notices.unshift({
        id: uid('NT'),
        title: title.trim(),
        body: body.trim(),
        audience,
        important,
        publishedAt: nowIso(),
        by: me.person,
      });
      notify(db, {
        roles:
          audience === 'teachers'
            ? ['teacher']
            : ['principal', 'vice_principal', 'school_admin', 'teacher', 'non_teaching_staff'],
        title: important ? `Important: ${title.trim()}` : title.trim(),
        desc: `Notice from ${me.name}`,
        icon: 'mega',
      });
    });
    toast('Notice published');
    router.back();
  };
  return (
    <Screen
      title="New notice"
      dock={<Button label="Publish notice" icon="send" onPress={publish} testID="notice-publish" />}
    >
      {error ? <Banner tone="bad" text={error} /> : null}
      <Field label="Send to">
        <Select
          value={audience}
          onChange={setAudience}
          title="Send to"
          options={(Object.keys(AUDIENCE_LABEL) as Audience[]).map((a) => ({
            value: a,
            label: AUDIENCE_LABEL[a],
          }))}
        />
      </Field>
      <Field label="Title" required>
        <Input
          value={title}
          onChange={setTitle}
          placeholder="e.g. School closed on Friday"
          maxLength={120}
          testID="notice-title"
        />
      </Field>
      <Field label="Notice" required>
        <Input
          value={body}
          onChange={setBody}
          multiline
          placeholder="What everyone needs to know"
        />
      </Field>
      <Card pad>
        <Toggle
          label="Mark as important"
          desc="Shown first and highlighted in red"
          value={important}
          onChange={setImportant}
        />
      </Card>
    </Screen>
  );
}

// One-way messages to students --------------------------------------------------------------------

/**
 * Messages to student groups (V1.2): one-way, students can only read. The school-wide group is
 * for leadership and Admin; teachers write to the sections they teach.
 */
export function MessagesTab({ tab = true }: { tab?: boolean }) {
  const router = useRouter();
  const messages = useDb((db) => db.messages);
  const groups = useMessageGroups();
  const [g, setG] = useState<string>('all');
  const list = (messages ?? [])
    .filter((m) =>
      g === 'all' ? groups.some((x) => x.key === groupKey(m.audience)) : groupKey(m.audience) === g,
    )
    .sort((a, b) => b.at.localeCompare(a.at));
  return (
    <Screen
      title="Messages"
      sub="One-way messages to students"
      tab={tab}
      dock={
        groups.length ? (
          <Button
            label="New message"
            icon="send"
            onPress={() => router.push('/messages/new')}
            testID="msg-new"
          />
        ) : undefined
      }
    >
      <Banner tone="info" text="Students read these in the student app. They cannot reply." />
      <Chips
        value={g}
        onChange={setG}
        items={[
          { value: 'all', label: 'All groups' },
          ...groups.map((x) => ({ value: x.key, label: x.label })),
        ]}
      />
      {list.length ? (
        list.map((m) => (
          <Card key={m.id} pad>
            <View
              style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}
            >
              <Badge
                label={groups.find((x) => x.key === groupKey(m.audience))?.label ?? 'Group'}
                tone="info"
              />
              <T size={12} tone="mut">
                {when(m.at)}
              </T>
            </View>
            <T>{m.text}</T>
            <T size={12} tone="mut" style={{ marginTop: 6 }}>
              {m.by.name}, {m.by.role}
            </T>
          </Card>
        ))
      ) : (
        <Empty text="No messages yet." icon="msg" />
      )}
    </Screen>
  );
}

const groupKey = (a: { kind: 'school' } | { kind: 'section'; sectionId: string }) =>
  a.kind === 'school' ? 'school' : a.sectionId;

/** Groups this member may write to: the whole school (leadership, Admin) or their sections. */
export function useMessageGroups() {
  const me = useMe();
  const { sections, sectionName } = useLookups();
  const timetable = useDb((db) => db.timetable);
  const classTeachers = useDb((db) => db.classTeachers);
  const schoolWide = ['principal', 'vice_principal', 'school_admin'].includes(me.active.role);
  return useMemo(() => {
    const out: { key: string; label: string }[] = [];
    if (schoolWide) {
      out.push({ key: 'school', label: 'Whole school' });
      sections.forEach((s) => out.push({ key: s.id, label: `Class ${sectionName(s.id)}` }));
      return out;
    }
    const mine = new Set<string>();
    Object.entries(timetable ?? {}).forEach(([sec, days]) =>
      Object.values(days).forEach((ps) =>
        Object.values(ps).forEach((slot) => slot.teacherId === me.staffId && mine.add(sec)),
      ),
    );
    Object.entries(classTeachers ?? {}).forEach(([sec, t]) => t === me.staffId && mine.add(sec));
    [...mine]
      .sort((a, b) => sectionName(a).localeCompare(sectionName(b), undefined, { numeric: true }))
      .forEach((sec) => out.push({ key: sec, label: `Class ${sectionName(sec)}` }));
    return out;
  }, [schoolWide, sections, sectionName, timetable, classTeachers, me.staffId]);
}

export function ComposeMessageScreen() {
  const router = useRouter();
  const me = useMe();
  const groups = useMessageGroups();
  const [group, setGroup] = useState<string | null>(groups[0]?.key ?? null);
  const [text, setText] = useState('');
  const send = () => {
    if (!group || text.trim().length < 3) return;
    update((db) =>
      db.messages.unshift({
        id: uid('MS'),
        audience: group === 'school' ? { kind: 'school' } : { kind: 'section', sectionId: group },
        text: text.trim(),
        by: me.person,
        at: nowIso(),
      }),
    );
    toast('Message sent to students');
    router.back();
  };
  return (
    <Screen
      title="Message students"
      dock={
        <Button
          label="Send"
          icon="send"
          disabled={!group || text.trim().length < 3}
          onPress={send}
          testID="msg-send"
        />
      }
    >
      {groups.length === 0 ? (
        <Banner
          tone="warn"
          text="You have no student groups yet. Groups follow the sections you teach."
        />
      ) : null}
      <Field label="To">
        <Select
          value={group}
          onChange={setGroup}
          title="Student group"
          options={groups.map((g) => ({ value: g.key, label: g.label }))}
        />
      </Field>
      <Field label="Message" hint={`${text.length}/1000 · Students cannot reply`}>
        <Input
          value={text}
          onChange={(v) => setText(v.slice(0, 1000))}
          multiline
          placeholder="e.g. Bring your geometry box tomorrow."
          testID="msg-text"
        />
      </Field>
    </Screen>
  );
}

// Notifications ------------------------------------------------------------------------------------

export function NotificationsScreen() {
  const router = useRouter();
  const { c } = useT();
  const me = useMe();
  const all = useDb((db) => visibleNotifications(db, me.active.role, me.userId));
  const [tab, setTab] = useState<'new' | 'read'>('new');
  const isRead = (n: { readBy: string[] }) => n.readBy.includes(me.userId);
  const unread = (all ?? []).filter((n) => !isRead(n));
  const list = (all ?? []).filter((n) => (tab === 'new' ? !isRead(n) : isRead(n)));
  const markRead = (ids: string[]) =>
    update((db) =>
      db.notifications.forEach(
        (n) => ids.includes(n.id) && !n.readBy.includes(me.userId) && n.readBy.push(me.userId),
      ),
    );
  return (
    <Screen
      title="Notifications"
      sub={unread.length ? `${unread.length} new` : 'You’re all caught up'}
      dock={
        tab === 'new' && unread.length ? (
          <Button
            label="Mark all as read"
            variant="outline"
            onPress={() => markRead(unread.map((n) => n.id))}
          />
        ) : undefined
      }
    >
      <Segments
        value={tab}
        onChange={setTab}
        items={[
          { value: 'new', label: `New (${unread.length})` },
          { value: 'read', label: `Read (${(all?.length ?? 0) - unread.length})` },
        ]}
      />
      {list.length ? (
        <Card>
          {list.map((n, i) => (
            <Row
              key={n.id}
              icon={(n.icon as IconName) ?? 'bell'}
              iconAccent={
                n.icon === 'no' || n.icon === 'alert' ? 'bad' : n.icon === 'ok' ? 'ok' : 'c1'
              }
              title={n.title}
              desc={`${n.desc} · ${when(n.at)}`}
              end={
                isRead(n) ? undefined : (
                  <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.bad }} />
                )
              }
              last={i === list.length - 1}
              onPress={() => {
                markRead([n.id]);
                if (n.link) router.push(n.link as never);
              }}
            />
          ))}
        </Card>
      ) : (
        <Empty text={tab === 'new' ? 'No new notifications.' : 'Nothing read yet.'} icon="bell" />
      )}
    </Screen>
  );
}
