import { Redirect } from 'expo-router';

/** The guard in _layout sends signed-in users on; everyone starts at the welcome screen. */
export default function Index() {
  return <Redirect href="/(auth)/welcome" />;
}
