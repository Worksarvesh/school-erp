import { Stack } from 'expo-router';
import { useT } from '@/ui';

export default function AuthLayout() {
  const { c } = useT();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }} />;
}
