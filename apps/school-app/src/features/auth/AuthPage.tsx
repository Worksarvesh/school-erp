import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Icon, T, useT } from '@/ui';

export const BRAND = { name: 'School ERP', mono: 'SE' };

/** Sign-in pages: brand strip, optional back button and progress, a title, then the form. */
export function AuthPage({
  title,
  sub,
  back = true,
  step,
  children,
  footer,
}: {
  title: string;
  sub?: string;
  back?: boolean;
  step?: { n: number; of: number; label: string };
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const { c } = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />
      <View
        style={{
          backgroundColor: c.hdr,
          paddingTop: insets.top + 10,
          paddingBottom: 12,
          paddingHorizontal: 16,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}
      >
        {back ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/welcome'))}
            style={{
              width: 38,
              height: 38,
              borderRadius: 9,
              backgroundColor: 'rgba(255,255,255,0.1)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="back" color="#fff" />
          </Pressable>
        ) : (
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 8,
              borderWidth: 1.5,
              borderColor: c.brass,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <T serif size={14} style={{ color: '#F1D9A5' }}>
              {BRAND.mono}
            </T>
          </View>
        )}
        <T weight="600" size={15} style={{ color: '#fff', flex: 1 }}>
          {BRAND.name}
        </T>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ width: '100%', maxWidth: 520, alignSelf: 'center', padding: 20, flex: 1 }}>
          {step ? (
            <View style={{ marginBottom: 18 }}>
              <View style={{ flexDirection: 'row', gap: 6, marginBottom: 6 }}>
                {Array.from({ length: step.of }, (_, i) => (
                  <View
                    key={i}
                    style={{
                      flex: 1,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: i < step.n ? c.c2 : c.line,
                    }}
                  />
                ))}
              </View>
              <T size={12} tone="mut">
                Step {step.n} of {step.of} · {step.label}
              </T>
            </View>
          ) : null}
          <T serif size={26} style={{ lineHeight: 32 }}>
            {title}
          </T>
          {sub ? (
            <T tone="mut" style={{ marginTop: 6, marginBottom: 20 }}>
              {sub}
            </T>
          ) : (
            <View style={{ height: 20 }} />
          )}
          {children}
        </View>
      </ScrollView>
      {footer ? (
        <View
          style={{
            padding: 16,
            paddingBottom: 16 + insets.bottom,
            borderTopWidth: 1,
            borderTopColor: c.line,
          }}
        >
          <View style={{ width: '100%', maxWidth: 520, alignSelf: 'center' }}>{footer}</View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
