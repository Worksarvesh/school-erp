import React from 'react';
import { Redirect } from 'expo-router';
import { FEATURES } from '@/config/features';
import { MathQuizScreen } from '../src/features/puzzle/screens/MathQuizScreen';

export default function MathQuizRoute() {
  if (!FEATURES.puzzle) return <Redirect href="/(tabs)" />;
  return <MathQuizScreen />;
}
