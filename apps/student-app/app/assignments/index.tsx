import React from 'react';
import { Redirect } from 'expo-router';
import { FEATURES } from '@/config/features';
import { AssignmentListScreen } from '../../src/features/assignments/screens/AssignmentListScreen';

export default function AssignmentsRoute() {
  // Out of V1: a deep link lands on Home instead.
  if (!FEATURES.assignments) return <Redirect href="/(tabs)" />;
  return <AssignmentListScreen />;
}
