import React from 'react';
import { Redirect } from 'expo-router';
import { FEATURES } from '@/config/features';
import { SportsScreen } from '../src/features/sports/screens/SportsScreen';

export default function SportsRoute() {
  // Out of V1: a deep link lands on Home instead.
  if (!FEATURES.sports) return <Redirect href="/(tabs)" />;
  return <SportsScreen />;
}
