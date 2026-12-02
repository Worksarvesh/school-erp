import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { fonts, useT, type Accent } from './theme';
import { Icon, type IconName } from './icons';

/** Body text in the app's sans font. `tone` picks ink, muted or a status colour. */
export function T({
  children,
  size = 14,
  weight = '400',
  tone = 'ink',
  serif,
  style,
  numberOfLines,
  center,
}: {
  children: React.ReactNode;
  size?: number;
  weight?: '400' | '500' | '600' | '700';
  tone?: 'ink' | 'mut' | 'ok' | 'bad' | 'warn' | 'info' | 'on' | Accent;
  serif?: boolean;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  center?: boolean;
}) {
  const { c } = useT();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        {
          color: c[tone],
          fontSize: size,
          fontWeight: serif ? '600' : weight,
          fontFamily: serif ? fonts.serif : fonts.sans,
          lineHeight: Math.round(size * 1.38),
          textAlign: center ? 'center' : undefined,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Card({
  children,
  pad,
  style,
  accent,
}: {
  children: React.ReactNode;
  pad?: boolean;
  style?: StyleProp<ViewStyle>;
  accent?: Accent | 'bad' | 'ok' | 'warn';
}) {
  const { c } = useT();
  return (
    <View
      style={[
        {
          backgroundColor: c.card,
          borderColor: c.line,
          borderWidth: 1,
          borderRadius: 12,
          overflow: 'hidden',
          marginBottom: 12,
        },
        accent && { borderLeftWidth: 3, borderLeftColor: c[accent] },
        pad && { padding: 14 },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function initials(name: string): string {
  const words = name
    .replace(/^(Mr|Mrs|Ms|Dr)\.?\s+/i, '')
    .trim()
    .split(/\s+/);
  return ((words[0]?.[0] ?? '') + (words[1]?.[0] ?? '')).toUpperCase() || '?';
}

export function Avatar({
  name,
  size = 36,
  accent = 'c1',
}: {
  name: string;
  size?: number;
  accent?: Accent;
}) {
  const { c } = useT();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: c.hov,
        borderWidth: 1,
        borderColor: c.line,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <T size={size * 0.36} weight="700" tone={accent}>
        {initials(name)}
      </T>
    </View>
  );
}

export function IconBox({
  name,
  accent = 'c1',
  size = 36,
}: {
  name: IconName;
  accent?: Accent | 'ok' | 'bad' | 'warn';
  size?: number;
}) {
  const { c } = useT();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 9,
        backgroundColor: c.hov,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={name} size={size * 0.5} color={c[accent]} />
    </View>
  );
}

/** A list row: leading avatar/icon, title and description, trailing content, optional chevron. */
export function Row({
  title,
  desc,
  avatar,
  icon,
  iconAccent,
  end,
  onPress,
  chevron = true,
  last,
  testID,
  done,
}: {
  title: React.ReactNode;
  desc?: React.ReactNode;
  avatar?: string;
  icon?: IconName;
  iconAccent?: Accent | 'ok' | 'bad' | 'warn';
  end?: React.ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  last?: boolean;
  testID?: string;
  done?: boolean;
}) {
  const { c } = useT();
  const body = (
    <>
      {avatar ? <Avatar name={avatar} /> : null}
      {icon ? <IconBox name={done ? 'tick' : icon} accent={done ? 'ok' : iconAccent} /> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        {typeof title === 'string' ? (
          <T weight="600" numberOfLines={2}>
            {title}
          </T>
        ) : (
          title
        )}
        {desc ? (
          typeof desc === 'string' ? (
            <T size={12.5} tone="mut" style={{ marginTop: 2 }}>
              {desc}
            </T>
          ) : (
            desc
          )
        ) : null}
      </View>
      {end != null && end !== '' ? (
        typeof end === 'string' || typeof end === 'number' ? (
          <T size={13} tone="mut">
            {end}
          </T>
        ) : (
          end
        )
      ) : null}
      {onPress && chevron ? <Icon name="ch" size={17} color={c.mut} /> : null}
    </>
  );
  const style = ({ pressed }: { pressed: boolean }): ViewStyle => ({
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
    borderBottomColor: c.line,
    backgroundColor: pressed ? c.hov : 'transparent',
  });
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress} style={style} testID={testID}>
      {body}
    </Pressable>
  ) : (
    <View style={style({ pressed: false })} testID={testID}>
      {body}
    </View>
  );
}

/** Rows in one card; the last row has no divider. */
export function List({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <Card style={style}>
      {items.map((child, i) =>
        React.isValidElement(child) && child.type === Row
          ? React.cloneElement(child as React.ReactElement<{ last?: boolean }>, {
              last: i === items.length - 1,
            })
          : child,
      )}
    </Card>
  );
}

export type Tone = 'ok' | 'bad' | 'warn' | 'info' | 'mut';

export function Badge({ label, tone = 'mut' }: { label: string; tone?: Tone }) {
  const { c } = useT();
  const bg = tone === 'mut' ? c.hov : c[`${tone}Bg` as 'okBg'];
  const fg = c[tone];
  return (
    <View
      style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 }}
    >
      <Text style={{ color: fg, fontSize: 11.5, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

export const STATUS_TONE: Record<string, Tone> = {
  pending: 'warn',
  approved: 'ok',
  rejected: 'bad',
  active: 'ok',
  inactive: 'mut',
  admitted: 'info',
  transferred: 'mut',
  open: 'warn',
  in_progress: 'info',
  done: 'ok',
  draft: 'mut',
  published: 'ok',
  planned: 'info',
  closed: 'mut',
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const text = label ?? status.replace(/_/g, ' ').replace(/^./, (x) => x.toUpperCase());
  return <Badge label={text} tone={STATUS_TONE[status] ?? 'mut'} />;
}

/** Big number tile (prototype `.tile`). */
export function StatTile({
  value,
  label,
  accent = 'c1',
  onPress,
  icon,
  testID,
}: {
  value: string | number;
  label: string;
  accent?: Accent;
  onPress?: () => void;
  icon?: IconName;
  testID?: string;
}) {
  const { c } = useT();
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => ({
        flex: 1,
        minWidth: 140,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        padding: 14,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: c.line,
        borderLeftWidth: 3,
        borderLeftColor: c[accent],
        backgroundColor: pressed ? c.hov : c.card,
      })}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        {icon ? (
          <View style={{ marginBottom: 6 }}>
            <Icon name={icon} size={18} color={c[accent]} />
          </View>
        ) : null}
        <T serif size={26} style={{ lineHeight: 30 }}>
          {value}
        </T>
        <T size={12} tone="mut" style={{ marginTop: 2 }}>
          {label}
        </T>
      </View>
      {onPress ? <Icon name="ch" size={18} color={c[accent]} /> : null}
    </Pressable>
  );
}

export function Grid({ children, gap = 10 }: { children: React.ReactNode; gap?: number }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap, marginBottom: 12 }}>
      {children}
    </View>
  );
}

/** Round icon shortcuts (prototype `.qa`). */
export function QuickActions({
  items,
}: {
  items: { label: string; icon: IconName; accent?: Accent | 'bad'; onPress: () => void }[];
}) {
  const { c } = useT();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8, marginHorizontal: -4 }}>
      {items.map((it) => (
        <Pressable
          key={it.label}
          onPress={it.onPress}
          accessibilityRole="button"
          style={({ pressed }) => ({
            width: '33.33%',
            alignItems: 'center',
            paddingVertical: 10,
            paddingHorizontal: 4,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 14,
              backgroundColor: c.card,
              borderWidth: 1,
              borderColor: c.line,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 6,
            }}
          >
            <Icon name={it.icon} size={22} color={c[it.accent ?? 'c1']} />
          </View>
          <T size={12} weight="500" center numberOfLines={2}>
            {it.label}
          </T>
        </Pressable>
      ))}
    </View>
  );
}

export function Bar({
  label,
  value,
  low,
  accent = 'c2',
}: {
  label: string;
  value: number;
  low?: boolean;
  accent?: Accent;
}) {
  const { c } = useT();
  const v = Math.max(0, Math.min(100, value));
  return (
    <View style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 }}>
        <T weight="600" size={13}>
          {label}
        </T>
        <T size={13} tone={low ? 'bad' : 'ink'} weight="600">
          {v}%
        </T>
      </View>
      <View style={{ height: 7, borderRadius: 4, backgroundColor: c.hov, overflow: 'hidden' }}>
        <View
          style={{
            width: `${v}%`,
            height: '100%',
            backgroundColor: low ? c.bad : c[accent],
            borderRadius: 4,
          }}
        />
      </View>
    </View>
  );
}

/** Label / value pairs (prototype `kv`). */
export function KeyValues({ items }: { items: [string, React.ReactNode][] }) {
  const { c } = useT();
  return (
    <Card pad>
      {items.map(([k, v], i) => (
        <View
          key={k}
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: 16,
            paddingVertical: 8,
            borderBottomWidth: i === items.length - 1 ? 0 : StyleSheet.hairlineWidth,
            borderBottomColor: c.line,
          }}
        >
          <T size={13} tone="mut">
            {k}
          </T>
          <View style={{ flexShrink: 1, alignItems: 'flex-end' }}>
            {typeof v === 'string' || typeof v === 'number' ? (
              <T size={13.5} weight="600" style={{ textAlign: 'right' }}>
                {v === '' ? '—' : v}
              </T>
            ) : (
              (v ?? <T>—</T>)
            )}
          </View>
        </View>
      ))}
    </Card>
  );
}

/** Coloured notice strip (prototype `.flag`). */
export function Banner({
  tone = 'info',
  title,
  text,
  onPress,
  icon,
}: {
  tone?: 'info' | 'warn' | 'bad' | 'ok';
  title?: string;
  text: string;
  onPress?: () => void;
  icon?: IconName;
}) {
  const { c } = useT();
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        gap: 10,
        padding: 12,
        borderRadius: 10,
        backgroundColor: c[`${tone}Bg` as 'okBg'],
        borderLeftWidth: 3,
        borderLeftColor: c[tone],
        marginBottom: 14,
      }}
    >
      <Icon
        name={icon ?? (tone === 'info' ? 'info' : tone === 'ok' ? 'ok' : 'alert')}
        size={18}
        color={c[tone]}
      />
      <View style={{ flex: 1 }}>
        {title ? (
          <T weight="700" size={13.5}>
            {title}
          </T>
        ) : null}
        <T size={13}>{text}</T>
      </View>
      {onPress ? <Icon name="ch" size={17} color={c[tone]} /> : null}
    </Pressable>
  );
}

export function Empty({
  text,
  icon = 'info',
  action,
}: {
  text: string;
  icon?: IconName;
  action?: React.ReactNode;
}) {
  const { c } = useT();
  return (
    <Card pad style={{ alignItems: 'center', paddingVertical: 28 }}>
      <Icon name={icon} size={26} color={c.mut} />
      <T tone="mut" center style={{ marginTop: 8 }}>
        {text}
      </T>
      {action ? <View style={{ marginTop: 12, alignSelf: 'stretch' }}>{action}</View> : null}
    </Card>
  );
}

export function Loading({ text = 'Loading…' }: { text?: string }) {
  const { c } = useT();
  return (
    <View style={{ paddingVertical: 40, alignItems: 'center', gap: 10 }}>
      <ActivityIndicator color={c.c1} />
      <T tone="mut" size={13}>
        {text}
      </T>
    </View>
  );
}

export function Note({ children }: { children: React.ReactNode }) {
  return (
    <T size={12.5} tone="mut" style={{ marginTop: 4, marginBottom: 14 }}>
      {children}
    </T>
  );
}

/** Small mono-style text for usernames and codes. */
export function Code({ children, size = 15 }: { children: React.ReactNode; size?: number }) {
  const { c } = useT();
  return (
    <Text
      selectable
      style={{
        fontFamily: fonts.mono,
        fontSize: size,
        fontWeight: '700',
        color: c.ink,
        letterSpacing: 0.5,
      }}
    >
      {children}
    </Text>
  );
}
