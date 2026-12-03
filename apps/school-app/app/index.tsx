import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SecureStore from 'expo-secure-store';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent, type WebViewNavigation } from 'react-native-webview';
import type { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
import { STAFF_WEB_URL } from '../src/config';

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

// Runs in the page before its own scripts: restore the saved session into this tab.
const restoreScript = (saved: string | null) => `(function () {
  try { var s = ${JSON.stringify(saved)}; if (s && !sessionStorage.getItem('${SESSION_KEY}')) sessionStorage.setItem('${SESSION_KEY}', s); } catch (e) {}
})(); true;`;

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
    let m: { type?: string; value?: unknown; header?: string };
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
        originWhitelist={[
          new URL(STAFF_WEB_URL).origin,
          'about:blank',
          'about:srcdoc',
          'blob:*',
          'data:*',
        ]}
        injectedJavaScriptBeforeContentLoaded={restoreScript(saved)}
        injectedJavaScript={chromeScript}
        onMessage={onMessage}
        onNavigationStateChange={(s: WebViewNavigation) => {
          canGoBack.current = s.canGoBack;
        }}
        onShouldStartLoadWithRequest={(req: ShouldStartLoadRequest) => {
          // Links outside the app (WhatsApp, SMS, mail, other sites) open in the phone's own apps.
          if (
            req.url.startsWith(new URL(STAFF_WEB_URL).origin) ||
            /^(about|blob|data):/.test(req.url)
          )
            return true;
          void Linking.openURL(req.url).catch(() => {});
          return false;
        }}
        onError={() => setFailed(true)}
        domStorageEnabled
        javaScriptEnabled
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
