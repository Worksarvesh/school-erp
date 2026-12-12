import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SecureStore from 'expo-secure-store';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent, type WebViewNavigation } from 'react-native-webview';
import type { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
import { STAFF_WEB_URL } from '../src/config';
import {
  decideNavigation,
  isSameOrigin,
  originOf,
  restoreSessionScript,
  showsTryAgain,
} from '../src/navigation';

/**
 * The staff app on phones: the same page as the web (apps/staff-web, built from
 * design/school-app-v2.html), shown in a WebView. There is no separate mobile UI.
 *
 * Staying signed in: the page reports its session ({refresh token, role}) whenever it changes;
 * the app keeps it in the phone's secure storage and puts it back into the page before the page
 * loads, so the user is still signed in after the app is closed or reloaded. Signing out clears it.
 */
const SESSION_KEY = 'bc-session';
const DARK_HEADER = '#16202F';
// The only origin the WebView shows and the only one that ever receives the session.
const APP_ORIGIN = originOf(STAFF_WEB_URL)!;

// Runs in the page after it loads: report the header colour so the status bar area matches it.
const chromeScript = `(function () {
  function send() { try { var c = getComputedStyle(document.documentElement).getPropertyValue('--hdr').trim();
    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'chrome', header: c })); } catch (e) {} }
  new MutationObserver(send).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'style'] });
  send();
})(); true;`;

export default function StaffApp() {
  // The package's default type argument makes every prop `never` with current TypeScript; pass one.
  const web = useRef<WebView<object>>(null);
  const [saved, setSaved] = useState<string | null | undefined>(undefined);
  const [header, setHeader] = useState(DARK_HEADER);
  const [failed, setFailed] = useState(false);
  const canGoBack = useRef(false);

  useEffect(() => {
    if (Platform.OS === 'web') {
      // On the web the staff app is opened directly; there is nothing to wrap.
      window.location.replace(STAFF_WEB_URL);
      return;
    }
    SecureStore.getItemAsync(SESSION_KEY).then(setSaved, () => setSaved(null));
  }, []);

  // Android back button: go back in the page's history when it has one.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!canGoBack.current) return false;
      web.current?.goBack();
      return true;
    });
    return () => sub.remove();
  }, []);

  const onMessage = useCallback((e: WebViewMessageEvent) => {
    // Only the staff web app may save or clear the session (never another page or frame).
    if (!isSameOrigin(e.nativeEvent.url, APP_ORIGIN)) return;
    let m: { type?: string; value?: unknown; header?: string; title?: unknown; text?: unknown };
    try {
      m = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    if (m.type === 'session') {
      if (m.value) void SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(m.value));
      else void SecureStore.deleteItemAsync(SESSION_KEY);
    } else if (m.type === 'chrome') {
      if (m.header) setHeader(m.header);
    } else if (m.type === 'share' && typeof m.text === 'string') {
      // Login details from the page: the WebView can neither download blob: files nor share.
      const title = typeof m.title === 'string' ? m.title.slice(0, 100) : undefined;
      void Share.share({ message: m.text.slice(0, 5000), title }).catch(() => {});
    }
  }, []);

  if (Platform.OS === 'web' || saved === undefined)
    return <View style={[styles.fill, { backgroundColor: header }]} />;

  if (failed) {
    return (
      <SafeAreaView style={[styles.fill, styles.center, { backgroundColor: header }]}>
        <StatusBar style="light" />
        <Text style={styles.msg}>
          The school app can’t be reached. Check your connection and try again.
        </Text>
        <Pressable
          accessibilityRole="button"
          style={styles.btn}
          onPress={() => {
            setFailed(false);
            web.current?.reload();
          }}
        >
          <Text style={styles.btnText}>Try again</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.fill, { backgroundColor: header }]}>
      {/* The design's header is dark in both themes, so the status bar text is light. */}
      <StatusBar style="light" />
      <WebView<object>
        ref={web}
        source={{ uri: STAFF_WEB_URL }}
        style={styles.fill}
        // Every URL goes to onShouldStartLoadWithRequest (a narrower list would hand the rest to the
        // OS unchecked); that function is the only gate.
        originWhitelist={['*']}
        injectedJavaScriptBeforeContentLoaded={restoreSessionScript(saved, APP_ORIGIN, SESSION_KEY)}
        injectedJavaScriptBeforeContentLoadedForMainFrameOnly
        injectedJavaScriptForMainFrameOnly
        injectedJavaScript={chromeScript}
        onMessage={onMessage}
        onNavigationStateChange={(s: WebViewNavigation) => {
          canGoBack.current = s.canGoBack;
        }}
        onShouldStartLoadWithRequest={(req: ShouldStartLoadRequest) => {
          // The staff app loads inside; other http(s) sites open in the phone's browser; every other
          // scheme (data:, file:, intent:, tel:, mailto:, sms:, ...) is refused.
          const decision = decideNavigation(req.url, APP_ORIGIN);
          if (decision === 'external') void Linking.openURL(req.url).catch(() => {});
          return decision === 'load';
        }}
        onError={() => setFailed(true)}
        // A 5xx from the host (cold start or down) shows "Try again", not the host's error page.
        onHttpError={(e) => {
          if (showsTryAgain(e.nativeEvent, APP_ORIGIN)) setFailed(true);
        }}
        // Until the page draws: a spinner on the header colour (a cold start takes up to a minute).
        startInLoadingState
        renderLoading={() => (
          <View
            testID="loading"
            style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: header }]}
          >
            <ActivityIndicator size="large" color="#ECE8E1" />
            <Text style={styles.msg}>Connecting to your school… this can take a minute</Text>
          </View>
        )}
        domStorageEnabled
        javaScriptEnabled
        allowFileAccess={false}
        allowFileAccessFromFileURLs={false}
        allowUniversalAccessFromFileURLs={false}
        mixedContentMode="never"
        setSupportMultipleWindows={false}
        allowsBackForwardNavigationGestures
        overScrollMode="never"
        bounces={false}
        textZoom={100}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  msg: { color: '#ECE8E1', fontSize: 15, textAlign: 'center' },
  btn: { backgroundColor: '#ECE8E1', borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 },
  btnText: { color: '#12161C', fontWeight: '600' },
});
