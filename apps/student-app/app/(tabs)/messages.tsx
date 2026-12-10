import React from 'react';
import { Redirect } from 'expo-router';
import { FEATURES } from '@/config/features';
import { MessagesScreen } from '../../src/features/messages/screens/MessagesScreen';

export default function MessagesTabRoute() {
  // Out of V1: a deep link lands on Home instead.
  if (!FEATURES.community) return <Redirect href="/(tabs)" />;
  return <MessagesScreen />;
}
