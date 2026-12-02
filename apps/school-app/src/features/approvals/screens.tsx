import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { APPROVAL_LABELS, DECIDERS, decideApproval, update, useDb, when } from '@/core/local/db';
import type { Approval, ApprovalType } from '@/core/local/types';
import { usePermission } from '@/core/permissions';
import {
  Badge,
  Banner,
  Button,
  Buttons,
  Card,
  Chips,
  Empty,
  Field,
  Input,
  KeyValues,
  Loading,
  Row,
  StatusBadge,
  T,
  toast,
  type IconName,
} from '@/ui';
import { Screen } from '@/shell/Screen';
import { useMe } from '@/shell/hooks';

export const APPROVAL_ICON: Record<ApprovalType, IconName> = {
  teacher_addition: 'userplus',
  teacher_update: 'pen',
  teacher_assignment_change: 'users',
  timetable_publication: 'cal',
  results_publication: 'chart',
  staff_leave: 'clock',
  academic_year_change: 'cal',
  holiday: 'cal',
  fee_structure: 'bill',
  room_swap: 'swap',
  period_change: 'swap',
};

type Filter = 'pending' | 'approved' | 'rejected' | 'all';

/** Approval center (Principal, Vice Principal). */
export function ApprovalsTab() {
  const router = useRouter();
  const approvals = useDb((db) => db.approvals);
  const [filter, setFilter] = useState<Filter>('pending');
  const [type, setType] = useState<ApprovalType | 'all'>('all');
  const list = useMemo(
    () =>
      (approvals ?? []).filter(
        (a) => (filter === 'all' || a.status === filter) && (type === 'all' || a.type === type),
      ),
    [approvals, filter, type],
  );
  const count = (f: Filter) =>
    (approvals ?? []).filter((a) => f === 'all' || a.status === f).length;
  const types = [...new Set((approvals ?? []).map((a) => a.type))];
  if (!approvals)
    return (
      <Screen title="Approvals" tab>
        <Loading />
      </Screen>
    );
  return (
    <Screen title="Approval center" sub={`${count('pending')} waiting for a decision`} tab>
      <Chips
        value={filter}
        onChange={setFilter}
        items={[
          { value: 'pending', label: 'Pending', count: count('pending') },
          { value: 'approved', label: 'Approved' },
          { value: 'rejected', label: 'Rejected' },
          { value: 'all', label: 'All' },
        ]}
      />
      {types.length > 1 ? (
        <Chips
          value={type}
          onChange={setType}
          items={[
            { value: 'all' as const, label: 'All types' },
            ...types.map((t) => ({ value: t, label: APPROVAL_LABELS[t] })),
          ]}
        />
      ) : null}
      {list.length ? (
        <Card>
          {list.map((a, i) => (
            <ApprovalRow
              key={a.id}
              a={a}
              last={i === list.length - 1}
              onPress={() => router.push(`/approvals/${a.id}`)}
            />
          ))}
        </Card>
      ) : (
        <Empty
          text={filter === 'pending' ? 'Nothing is waiting for you. 🎉' : 'No requests here.'}
          icon="chk"
        />
      )}
    </Screen>
  );
}

export function ApprovalRow({
  a,
  last,
  onPress,
}: {
  a: Approval;
  last?: boolean;
  onPress: () => void;
}) {
  return (
    <Row
      icon={APPROVAL_ICON[a.type]}
      iconAccent={a.status === 'pending' ? 'c4' : a.status === 'approved' ? 'ok' : 'bad'}
      title={a.title}
      desc={`${a.requestedBy.name}, ${a.requestedBy.role} · ${when(a.requestedAt)}`}
      end={<StatusBadge status={a.status} />}
      last={last}
      onPress={onPress}
    />
  );
}

export function ApprovalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const a = useDb((db) => db.approvals.find((x) => x.id === id));
  const me = useMe();
  const canDecide =
    usePermission('approvals.decide') && !!a && DECIDERS[a.type].includes(me.active.role);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!a)
    return (
      <Screen title="Request">
        <Empty text="This request no longer exists." />
      </Screen>
    );

  const decide = (status: 'approved' | 'rejected') => {
    if (status === 'rejected' && comment.trim().length < 3) {
      setError('Say briefly why, so the requester can fix it.');
      return;
    }
    update((db) =>
      decideApproval(
        db,
        a.id,
        status,
        { name: me.name, role: me.active.roleLabel, userId: me.userId },
        comment,
      ),
    );
    toast(status === 'approved' ? 'Approved' : 'Rejected', status === 'approved' ? 'ok' : 'info');
    router.back();
  };

  return (
    <Screen
      title={APPROVAL_LABELS[a.type]}
      sub={a.id}
      dock={
        a.status === 'pending' && canDecide ? (
          <Buttons>
            <Button
              label="Reject"
              variant="danger"
              onPress={() => decide('rejected')}
              testID="appr-reject"
            />
            <Button
              label="Approve"
              accent="c2"
              onPress={() => decide('approved')}
              testID="appr-approve"
            />
          </Buttons>
        ) : undefined
      }
    >
      <Card pad accent={a.status === 'pending' ? 'c4' : a.status === 'approved' ? 'ok' : 'bad'}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 10,
          }}
        >
          <T serif size={19} style={{ flex: 1 }}>
            {a.title}
          </T>
          <StatusBadge status={a.status} />
        </View>
        <T style={{ marginTop: 8 }}>{a.detail}</T>
      </Card>
      <KeyValues
        items={[
          ['Type', APPROVAL_LABELS[a.type]],
          ['Applies to', a.scope],
          ['Requested by', `${a.requestedBy.name}, ${a.requestedBy.role}`],
          ['Requested', when(a.requestedAt)],
          ...(a.decidedBy
            ? ([
                ['Decided by', `${a.decidedBy.name}, ${a.decidedBy.role}`],
                ['Decided', when(a.decidedAt!)],
              ] as [string, string][])
            : []),
        ]}
      />
      {a.comment ? (
        <Card pad>
          <T size={12.5} tone="mut">
            Comment
          </T>
          <T>“{a.comment}”</T>
        </Card>
      ) : null}
      {a.status === 'pending' && canDecide ? (
        <Field
          label="Comment"
          optional
          error={error}
          hint="Required when rejecting. The requester sees it."
        >
          <Input
            value={comment}
            onChange={(v) => {
              setComment(v);
              setError(null);
            }}
            multiline
            placeholder="e.g. Approved. Please share the substitute plan."
          />
        </Field>
      ) : null}
      {a.status === 'pending' && !canDecide ? (
        <Banner
          tone="info"
          text={
            a.type === 'academic_year_change' || a.type === 'fee_structure'
              ? 'Waiting for the Principal.'
              : 'Waiting for the Principal or Vice Principal.'
          }
        />
      ) : null}
      {a.type === 'academic_year_change' ? <Badge label="Principal only" tone="warn" /> : null}
    </Screen>
  );
}

/** Admin and staff: the requests they sent and what happened to them. */
export function MyRequestsScreen() {
  const router = useRouter();
  const me = useMe();
  const approvals = useDb((db) => db.approvals);
  const mine = (approvals ?? []).filter(
    (a) =>
      a.requestedBy.userId === me.userId ||
      a.requestedBy.role === me.active.roleLabel ||
      (me.active.role === 'school_admin' && a.requestedBy.role === 'Admin'),
  );
  const pending = mine.filter((a) => a.status === 'pending').length;
  return (
    <Screen title="My approval requests" sub={`${pending} waiting on the Principal or VP`}>
      {mine.length ? (
        <Card>
          {mine.map((a, i) => (
            <ApprovalRow
              key={a.id}
              a={a}
              last={i === mine.length - 1}
              onPress={() => router.push(`/approvals/${a.id}`)}
            />
          ))}
        </Card>
      ) : (
        <Empty text="You have not sent any requests." icon="chk" />
      )}
    </Screen>
  );
}
