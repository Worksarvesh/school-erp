import React from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { fonts, useT, type Accent } from './theme';
import { T } from './display';
import { Icon, type IconName } from './icons';

/** The coloured top bar (prototype `.hd`). */
export function HeaderBar({
  title,
  sub,
  onBack,
  mono,
  actions,
}: {
  title: string;
  sub?: string;
  onBack?: () => void;
  mono?: string;
  actions?: { icon?: IconName; label: string; text?: string; dot?: boolean; onPress: () => void }[];
}) {
  const { c } = useT();
  const insets = useSafeAreaInsets();
  const boxStyle = {
    width: 38,
    height: 38,
    borderRadius: 9,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: 'rgba(255,255,255,0.1)',
  };
  return (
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
      <StatusBar style="light" />
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={onBack}
          style={boxStyle}
          hitSlop={6}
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
            {mono ?? 'SE'}
          </T>
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <T weight="600" size={15} numberOfLines={1} style={{ color: '#fff' }}>
          {title}
        </T>
        {sub ? (
          <T size={12} numberOfLines={1} style={{ color: 'rgba(255,255,255,0.72)' }}>
            {sub}
          </T>
        ) : null}
      </View>
      {actions?.map((a) => (
        <Pressable
          key={a.label}
          accessibilityRole="button"
          accessibilityLabel={a.label}
          onPress={a.onPress}
          style={boxStyle}
          hitSlop={4}
        >
          {a.icon ? (
            <Icon name={a.icon} color="#fff" />
          ) : (
            <T weight="600" size={12.5} style={{ color: '#fff' }}>
              {a.text}
            </T>
          )}
          {a.dot ? (
            <View
              style={{
                position: 'absolute',
                top: 8,
                right: 9,
                width: 7,
                height: 7,
                borderRadius: 4,
                backgroundColor: '#E58A80',
              }}
            />
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}

/** Large serif page title with an accent bar (prototype `.pt`), or a greeting (`.gt`). */
export function PageTitle({
  title,
  sub,
  greet,
  accent = 'c1',
}: {
  title: string;
  sub?: string;
  greet?: boolean;
  accent?: Accent;
}) {
  const { c } = useT();
  return (
    <View style={{ marginBottom: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {greet ? null : (
          <View style={{ width: 4, height: 22, borderRadius: 2, backgroundColor: c[accent] }} />
        )}
        <T serif size={24} style={{ flex: 1, lineHeight: 30 }}>
          {title}
        </T>
      </View>
      {sub ? (
        <T size={13} tone="mut" style={{ marginTop: 3 }}>
          {sub}
        </T>
      ) : null}
    </View>
  );
}

/** Section heading with an optional action on the right (prototype `.sec`). */
export function Section({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 8, marginBottom: 8 }}>
      <T
        size={12}
        weight="700"
        tone="mut"
        style={{ flex: 1, letterSpacing: 0.6, textTransform: 'uppercase' }}
      >
        {title}
      </T>
      {action && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <T size={13} weight="600" tone="c1">
            {action}
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * A full screen: header bar, scrollable body (max width 760 on tablets and web), and an optional
 * dock of buttons pinned to the bottom.
 */
export function Page({
  header,
  children,
  dock,
  refreshing,
  onRefresh,
  scroll = true,
}: {
  header: React.ReactNode;
  children: React.ReactNode;
  dock?: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  scroll?: boolean;
}) {
  const { c } = useT();
  const insets = useSafeAreaInsets();
  const body = (
    <View
      style={{ width: '100%', maxWidth: 760, alignSelf: 'center', padding: 16, paddingBottom: 28 }}
    >
      {children}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {header}
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={{ flex: 1 }}
          refreshControl={
            onRefresh ? (
              <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.c1} />
            ) : undefined
          }
        >
          {body}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{body}</View>
      )}
      {dock ? (
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: c.line,
            backgroundColor: c.bg,
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: 12 + (insets.bottom > 0 ? insets.bottom - 8 : 0),
          }}
        >
          <View style={{ width: '100%', maxWidth: 760, alignSelf: 'center' }}>{dock}</View>
        </View>
      ) : null}
    </View>
  );
}

export { fonts };
