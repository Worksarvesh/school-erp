import { Platform } from 'react-native';

/**
 * Address of the staff web app (apps/staff-web). Set EXPO_PUBLIC_STAFF_WEB_URL, for example
 * http://192.168.1.20:5180 for a phone on the same Wi-Fi as the development PC, or the
 * deployed https address. Without it: the Android emulator's address for the PC, else localhost.
 */
export const STAFF_WEB_URL =
  process.env.EXPO_PUBLIC_STAFF_WEB_URL ??
  (Platform.OS === 'android' ? 'http://10.0.2.2:5180' : 'http://localhost:5180');
