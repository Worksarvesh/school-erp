import React from 'react';
import { Redirect } from 'expo-router';
import { FEATURES } from '@/config/features';
import { PuzzleScreen } from '../src/features/puzzle/screens/PuzzleScreen';

export default function PuzzleRoute() {
  // Out of V1: a deep link lands on Home instead.
  if (!FEATURES.puzzle) return <Redirect href="/(tabs)" />;
  return <PuzzleScreen />;
}
