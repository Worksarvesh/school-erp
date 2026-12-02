import React from 'react';
import { Stack } from 'expo-router';
import { View } from 'react-native';
import { Loading, useT } from '@/ui';
import { useBootSchool } from '@/shell/hooks';

/** Signed-in area: loads the active school's data, then shows tabs and detail screens. */
export default function AppLayout() {
  const { c } = useT();
  const { ready } = useBootSchool();
  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center' }}>
        <Loading text="Opening your school…" />
      </View>
    );
  }
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }} />;
}
