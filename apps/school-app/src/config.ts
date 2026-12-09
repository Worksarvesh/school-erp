import { Platform } from 'react-native';

/**
 * Address of the staff web app (apps/staff-web). Set EXPO_PUBLIC_STAFF_WEB_URL, for example
 * http://192.168.1.20:5180 for a phone on the same Wi-Fi as the development PC, or the
 * deployed https address. Development builds without it use the Android emulator's address for
 * the PC, else localhost. Release builds need an https address: app.config.js refuses the build
 * without one, and this refuses to start (security hardening L4).
 */
export const STAFF_WEB_URL = staffWebUrl(process.env.EXPO_PUBLIC_STAFF_WEB_URL);

function staffWebUrl(configured: string | undefined): string {
  if (__DEV__) {
    return (
      configured ?? (Platform.OS === 'android' ? 'http://10.0.2.2:5180' : 'http://localhost:5180')
    );
  }
  if (!configured?.startsWith('https://')) {
    throw new Error('EXPO_PUBLIC_STAFF_WEB_URL must be an https:// address in a release build');
  }
  return configured;
}
