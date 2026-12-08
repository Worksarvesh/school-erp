import React from 'react';
import { Redirect } from 'expo-router';
import { FEATURES } from '@/config/features';
import { FeesScreen } from '../../src/features/fees/screens/FeesScreen.js';

export default function FeesTabRoute() {
  // Out of V1: a deep link lands on Home instead.
  if (!FEATURES.fees) return <Redirect href="/(tabs)" />;
  return <FeesScreen />;
}
