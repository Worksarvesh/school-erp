import React, { useEffect, useRef } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { useT } from './theme';
import { T } from './display';
import { Icon } from './icons';

/** Bottom sheet (prototype `.sh`). Closes on backdrop tap or the close button. */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const { c } = useT();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, justifyContent: 'flex-end' }}
      >
        <Pressable
          accessibilityLabel="Close"
          onPress={onClose}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.45)',
          }}
        />
        <View
          style={{
            backgroundColor: c.bg,
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            maxHeight: '88%',
            width: '100%',
            maxWidth: 560,
            alignSelf: 'center',
            paddingBottom: insets.bottom + 12,
          }}
        >
          <View style={{ alignItems: 'center', paddingTop: 8 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: c.line }} />
          </View>
          {title ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 16,
                paddingTop: 10,
                paddingBottom: 6,
              }}
            >
              <T serif size={19} style={{ flex: 1 }}>
                {title}
              </T>
              <Pressable accessibilityLabel="Close" onPress={onClose} hitSlop={10}>
                <Icon name="x" color={c.mut} />
              </Pressable>
            </View>
          ) : null}
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 16, paddingTop: 8 }}
          >
            {children}
          </ScrollView>
          {footer ? <View style={{ paddingHorizontal: 16 }}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// Toasts ------------------------------------------------------------------------------------------

interface ToastState {
  text: string | null;
  tone: 'ok' | 'bad' | 'info';
  seq: number;
  show: (text: string, tone?: 'ok' | 'bad' | 'info') => void;
  hide: () => void;
}

export const useToast = create<ToastState>((set) => ({
  text: null,
  tone: 'ok',
  seq: 0,
  show: (text, tone = 'ok') => set((s) => ({ text, tone, seq: s.seq + 1 })),
  hide: () => set({ text: null }),
}));

/** Shows a short message at the bottom of the screen. */
export const toast = (text: string, tone: 'ok' | 'bad' | 'info' = 'ok') =>
  useToast.getState().show(text, tone);

export function ToastHost() {
  const { c } = useT();
  const insets = useSafeAreaInsets();
  const { text, tone, seq, hide } = useToast();
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!text) return;
    Animated.timing(opacity, {
      toValue: 1,
      duration: 160,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
    const t = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: Platform.OS !== 'web',
      }).start(() => hide());
    }, 2600);
    return () => clearTimeout(t);
  }, [seq, text, opacity, hide]);

  if (!text) return null;
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: insets.bottom + 84,
        alignItems: 'center',
        opacity,
      }}
    >
      <View
        style={{
          maxWidth: 480,
          backgroundColor: c.ink,
          borderRadius: 10,
          paddingVertical: 11,
          paddingHorizontal: 16,
          flexDirection: 'row',
          gap: 8,
          alignItems: 'center',
        }}
      >
        <Icon
          name={tone === 'bad' ? 'alert' : tone === 'info' ? 'info' : 'ok'}
          size={17}
          color={c.bg}
        />
        <T tone="on" size={13.5} weight="500" style={{ color: c.bg }}>
          {text}
        </T>
      </View>
    </Animated.View>
  );
}

// Confirm dialog ----------------------------------------------------------------------------------

interface ConfirmRequest {
  title: string;
  text?: string;
  confirm?: string;
  danger?: boolean;
  resolve: (ok: boolean) => void;
}

const useConfirmStore = create<{
  req: ConfirmRequest | null;
  set: (r: ConfirmRequest | null) => void;
}>((set) => ({
  req: null,
  set: (req) => set({ req }),
}));

/** Asks a yes/no question; resolves true when confirmed. */
export function confirm(opts: Omit<ConfirmRequest, 'resolve'>): Promise<boolean> {
  return new Promise((resolve) => useConfirmStore.getState().set({ ...opts, resolve }));
}

export function ConfirmHost() {
  const { c } = useT();
  const { req, set } = useConfirmStore();
  const done = (ok: boolean) => {
    req?.resolve(ok);
    set(null);
  };
  return (
    <Modal visible={!!req} transparent animationType="fade" onRequestClose={() => done(false)}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.45)',
          justifyContent: 'center',
          padding: 28,
        }}
      >
        <View
          style={{
            backgroundColor: c.card,
            borderRadius: 16,
            padding: 20,
            maxWidth: 420,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          <T serif size={19}>
            {req?.title}
          </T>
          {req?.text ? (
            <T tone="mut" style={{ marginTop: 8 }}>
              {req.text}
            </T>
          ) : null}
          <View
            style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}
          >
            <Pressable
              onPress={() => done(false)}
              style={{ paddingVertical: 10, paddingHorizontal: 16 }}
            >
              <T weight="600" tone="mut">
                Cancel
              </T>
            </Pressable>
            <Pressable
              onPress={() => done(true)}
              style={{
                paddingVertical: 10,
                paddingHorizontal: 18,
                borderRadius: 10,
                backgroundColor: req?.danger ? c.bad : c.c1,
              }}
            >
              <T weight="600" style={{ color: c.on }}>
                {req?.confirm ?? 'Confirm'}
              </T>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
