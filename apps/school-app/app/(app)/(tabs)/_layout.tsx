import React from 'react';
import { Tabs } from 'expo-router';
import { Icon, useT } from '@/ui';
import { useActive } from '@/state/session';
import { ALL_TABS, WORKSPACE_TABS, workspaceOf } from '@/core/navigation/workspace';
import { useDb } from '@/core/local/db';

/** Five tabs per workspace (prototype consoles); every other tab route is hidden. */
export default function TabsLayout() {
  const { c } = useT();
  const active = useActive();
  const tabs = WORKSPACE_TABS[workspaceOf(active.permissions)];
  const pending = useDb((db) => db.approvals.filter((a) => a.status === 'pending').length) ?? 0;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.c1,
        tabBarInactiveTintColor: c.mut,
        tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line, minHeight: 64 },
        tabBarItemStyle: { paddingVertical: 4 },
        tabBarLabelStyle: { fontSize: 11.5, fontWeight: '600', marginBottom: 2 },
        sceneStyle: { backgroundColor: c.bg },
      }}
    >
      {ALL_TABS.map((name) => {
        const def = tabs.find((t) => t.name === name);
        return (
          <Tabs.Screen
            key={name}
            name={name}
            options={
              def
                ? {
                    title: def.title,
                    tabBarButtonTestID: `tab-${name}`,
                    tabBarIcon: ({ color }) => (
                      <Icon name={def.icon} color={String(color)} size={22} />
                    ),
                    tabBarBadge: name === 'approvals' && pending > 0 ? pending : undefined,
                    tabBarBadgeStyle: { backgroundColor: c.bad, fontSize: 10 },
                  }
                : { href: null }
            }
          />
        );
      })}
    </Tabs>
  );
}
