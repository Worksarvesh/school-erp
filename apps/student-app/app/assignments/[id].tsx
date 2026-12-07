import React from 'react';
import { Redirect } from 'expo-router';
import { FEATURES } from '@/config/features';
import { AssignmentSubmitScreen } from '../../src/features/assignments/screens/AssignmentSubmitScreen';

export default function AssignmentSubmitRoute() {
  // Out of V1: a deep link lands on Home instead.
  if (!FEATURES.assignments) return <Redirect href="/(tabs)" />;
  return <AssignmentSubmitScreen />;
}
