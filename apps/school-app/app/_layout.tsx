import { Slot } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

/** The app is one screen: the staff web app (design/school-app-v2.html) in a WebView. */
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <Slot />
    </SafeAreaProvider>
  );
}
