import React from 'react';
import { Redirect } from 'expo-router';
import { FEATURES } from '@/config/features';
import { CommunityChatScreen } from '../../src/features/community/screens/CommunityChatScreen';

export default function CommunityChatRoute() {
  // Out of V1: a deep link lands on Home instead.
  if (!FEATURES.community) return <Redirect href="/(tabs)" />;
  return <CommunityChatScreen />;
}
