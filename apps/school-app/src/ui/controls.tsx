import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Switch as RNSwitch,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { fonts, useT, type Accent } from './theme';
import { T } from './display';
import { Icon, type IconName } from './icons';
import { Sheet } from './overlay';

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  style,
  accent = 'c1',
  testID,
  small,
}: {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'outline' | 'danger' | 'ghost';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accent?: Accent;
  testID?: string;
  small?: boolean;
}) {
  const { c } = useT();
  const off = disabled || loading;
  const bg = variant === 'primary' ? c[accent] : variant === 'danger' ? c.bad : 'transparent';
  const fg =
    variant === 'primary' || variant === 'danger'
      ? c.on
      : variant === 'outline'
        ? c[accent]
        : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy: loading }}
      disabled={off}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          minHeight: small ? 38 : 48,
          paddingHorizontal: small ? 14 : 18,
          borderRadius: 11,
          backgroundColor: bg,
          borderWidth: variant === 'outline' ? 1.5 : 0,
          borderColor: c[accent],
          opacity: off ? 0.55 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : icon ? (
        <Icon name={icon} size={18} color={fg} />
      ) : null}
      <T weight="600" size={small ? 13.5 : 15} style={{ color: fg }}>
        {label}
      </T>
    </Pressable>
  );
}

/** Buttons side by side (prototype `.btns`). */
export function Buttons({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {React.Children.toArray(children)
        .filter(Boolean)
        .map((child, i) => (
          <View key={i} style={{ flex: 1 }}>
            {child}
          </View>
        ))}
    </View>
  );
}

export function Field({
  label,
  optional,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  optional?: boolean;
  required?: boolean;
  error?: string | null;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={{ marginBottom: 14 }}>
      <T size={13} weight="600" style={{ marginBottom: 6 }}>
        {label}
        {required ? <T tone="bad"> *</T> : null}
        {optional ? (
          <T size={12} tone="mut">
            {' '}
            (optional)
          </T>
        ) : null}
      </T>
      {children}
      {error ? (
        <T size={12.5} tone="bad" style={{ marginTop: 5 }}>
          {error}
        </T>
      ) : hint ? (
        <T size={12} tone="mut" style={{ marginTop: 5 }}>
          {hint}
        </T>
      ) : null}
    </View>
  );
}

export function inputStyle(
  c: ReturnType<typeof useT>['c'],
  error?: boolean,
  multiline?: boolean,
): object {
  return {
    minHeight: multiline ? 96 : 48,
    borderWidth: 1,
    borderColor: error ? c.bad : c.line,
    borderRadius: 10,
    backgroundColor: c.card,
    paddingHorizontal: 13,
    paddingVertical: multiline ? 11 : 0,
    color: c.ink,
    fontSize: 15,
    fontFamily: fonts.sans,
    textAlignVertical: multiline ? 'top' : 'center',
  };
}

export function Input({
  value,
  onChange,
  placeholder,
  error,
  secure,
  multiline,
  keyboard,
  autoCapitalize = 'sentences',
  maxLength,
  testID,
  onSubmit,
  autoFocus,
  editable = true,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: boolean;
  secure?: boolean;
  multiline?: boolean;
  keyboard?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  maxLength?: number;
  testID?: string;
  onSubmit?: () => void;
  autoFocus?: boolean;
  editable?: boolean;
}) {
  const { c } = useT();
  const [show, setShow] = useState(false);
  return (
    <View style={{ justifyContent: 'center' }}>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={c.mut}
        secureTextEntry={secure && !show}
        multiline={multiline}
        keyboardType={keyboard}
        autoCapitalize={autoCapitalize}
        autoCorrect={!secure && autoCapitalize !== 'none'}
        maxLength={maxLength}
        testID={testID}
        onSubmitEditing={onSubmit}
        autoFocus={autoFocus}
        editable={editable}
        accessibilityState={{ disabled: !editable }}
        style={[
          inputStyle(c, error, multiline),
          secure ? { paddingRight: 46 } : null,
          !editable ? { opacity: 0.6 } : null,
        ]}
      />
      {secure ? (
        <Pressable
          accessibilityLabel={show ? 'Hide password' : 'Show password'}
          onPress={() => setShow((s) => !s)}
          hitSlop={8}
          style={{ position: 'absolute', right: 13 }}
        >
          <Icon name={show ? 'eyeoff' : 'eye'} size={19} color={c.mut} />
        </Pressable>
      ) : null}
    </View>
  );
}

export interface Option<V extends string = string> {
  value: V;
  label: string;
  desc?: string;
}

/** A field that opens a bottom-sheet list of options (with search when the list is long). */
export function Select<V extends string>({
  value,
  options,
  onChange,
  placeholder = 'Choose',
  title,
  error,
  testID,
}: {
  value: V | null | undefined;
  options: Option<V>[];
  onChange: (v: V) => void;
  placeholder?: string;
  title?: string;
  error?: boolean;
  testID?: string;
}) {
  const { c } = useT();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const current = options.find((o) => o.value === value);
  const shown = useMemo(
    () => (q ? options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())) : options),
    [q, options],
  );
  return (
    <>
      <Pressable
        accessibilityRole="button"
        testID={testID}
        onPress={() => setOpen(true)}
        style={[inputStyle(c, error), { flexDirection: 'row', alignItems: 'center', gap: 8 }]}
      >
        <T tone={current ? 'ink' : 'mut'} style={{ flex: 1 }} numberOfLines={1}>
          {current?.label ?? placeholder}
        </T>
        <Icon name="down" size={18} color={c.mut} />
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title={title ?? placeholder}>
        {options.length > 8 ? (
          <View style={{ marginBottom: 10 }}>
            <SearchBar value={q} onChange={setQ} placeholder="Search" />
          </View>
        ) : null}
        <View
          style={{
            backgroundColor: c.card,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: c.line,
            overflow: 'hidden',
          }}
        >
          {shown.map((o, i) => (
            <Pressable
              key={o.value}
              onPress={() => {
                onChange(o.value);
                setOpen(false);
                setQ('');
              }}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                padding: 14,
                gap: 10,
                backgroundColor: pressed ? c.hov : 'transparent',
                borderBottomWidth: i === shown.length - 1 ? 0 : 1,
                borderBottomColor: c.line,
              })}
            >
              <View style={{ flex: 1 }}>
                <T weight={o.value === value ? '700' : '500'}>{o.label}</T>
                {o.desc ? (
                  <T size={12.5} tone="mut">
                    {o.desc}
                  </T>
                ) : null}
              </View>
              {o.value === value ? <Icon name="tick" size={18} color={c.c1} /> : null}
            </Pressable>
          ))}
          {shown.length === 0 ? (
            <T tone="mut" style={{ padding: 16 }}>
              Nothing matches.
            </T>
          ) : null}
        </View>
      </Sheet>
    </>
  );
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'Search',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const { c } = useT();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        borderWidth: 1,
        borderColor: c.line,
        borderRadius: 10,
        backgroundColor: c.card,
        paddingHorizontal: 12,
        minHeight: 44,
        marginBottom: 12,
      }}
    >
      <Icon name="search" size={18} color={c.mut} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={c.mut}
        autoCorrect={false}
        style={{ flex: 1, color: c.ink, fontSize: 15, minHeight: 42, fontFamily: fonts.sans }}
      />
      {value ? (
        <Pressable accessibilityLabel="Clear search" onPress={() => onChange('')} hitSlop={8}>
          <Icon name="x" size={17} color={c.mut} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Horizontal filter chips (prototype `.chips`). */
export function Chips<V extends string | number>({
  items,
  value,
  onChange,
}: {
  items: { value: V; label: string; count?: number }[];
  value: V;
  onChange: (v: V) => void;
}) {
  const { c } = useT();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginBottom: 12, flexGrow: 0 }}
      contentContainerStyle={{ gap: 8 }}
    >
      {items.map((it) => {
        const on = it.value === value;
        return (
          <Pressable
            key={String(it.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(it.value)}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: on ? c.c1 : c.line,
              backgroundColor: on ? c.c1 : c.card,
            }}
          >
            <T size={13} weight="600" style={{ color: on ? c.on : c.ink }}>
              {it.label}
              {it.count != null ? ` (${it.count})` : ''}
            </T>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Segmented tabs (prototype `.tabs`). */
export function Segments<V extends string>({
  items,
  value,
  onChange,
}: {
  items: { value: V; label: string }[];
  value: V;
  onChange: (v: V) => void;
}) {
  const { c } = useT();
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: c.hov,
        borderRadius: 10,
        padding: 3,
        marginBottom: 14,
      }}
    >
      {items.map((it) => {
        const on = it.value === value;
        return (
          <Pressable
            key={it.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(it.value)}
            style={{
              flex: 1,
              paddingVertical: 8,
              borderRadius: 8,
              alignItems: 'center',
              backgroundColor: on ? c.card : 'transparent',
            }}
          >
            <T size={13} weight="600" tone={on ? 'ink' : 'mut'} numberOfLines={1}>
              {it.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Toggle({
  label,
  desc,
  value,
  onChange,
}: {
  label: string;
  desc?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const { c } = useT();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
      <View style={{ flex: 1 }}>
        <T weight="600">{label}</T>
        {desc ? (
          <T size={12.5} tone="mut">
            {desc}
          </T>
        ) : null}
      </View>
      <RNSwitch value={value} onValueChange={onChange} trackColor={{ true: c.c2, false: c.line }} />
    </View>
  );
}

// Dates -------------------------------------------------------------------------------------------

export const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseIso = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1);
};
export const today = () => iso(new Date());
/** '2026-12-03' -> 'Thu 3 Dec 2026' */
export function fmtDate(
  s: string | null | undefined,
  opts: { weekday?: boolean; year?: boolean } = {},
) {
  if (!s) return '—';
  const d = parseIso(s);
  return `${opts.weekday ? `${WEEKDAYS[d.getDay()]} ` : ''}${d.getDate()} ${MONTHS[d.getMonth()]}${opts.year === false ? '' : ` ${d.getFullYear()}`}`;
}

/** Month calendar in a sheet. Tap a date to pick it. `min` greys out earlier dates. */
export function DateField({
  value,
  onChange,
  placeholder = 'Choose a date',
  min,
  max,
  error,
}: {
  value: string | null;
  onChange: (v: string) => void;
  placeholder?: string;
  min?: string;
  max?: string;
  error?: boolean;
}) {
  const { c } = useT();
  const [open, setOpen] = useState(false);
  const start = value ? parseIso(value) : min ? parseIso(min) : new Date();
  const [cursor, setCursor] = useState(new Date(start.getFullYear(), start.getMonth(), 1));
  const days = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const lead = cursor.getDay();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const move = (n: number) => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + n, 1));
  const yearMove = (n: number) =>
    setCursor(new Date(cursor.getFullYear() + n, cursor.getMonth(), 1));
  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={[inputStyle(c, error), { flexDirection: 'row', alignItems: 'center', gap: 10 }]}
      >
        <Icon name="cal" size={18} color={c.mut} />
        <T tone={value ? 'ink' : 'mut'} style={{ flex: 1 }}>
          {value ? fmtDate(value, { weekday: true }) : placeholder}
        </T>
        <Icon name="down" size={18} color={c.mut} />
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title="Choose a date">
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 6 }}>
          <Pressable onPress={() => yearMove(-1)} hitSlop={8} style={{ padding: 6 }}>
            <T tone="mut">«</T>
          </Pressable>
          <Pressable onPress={() => move(-1)} hitSlop={8} style={{ padding: 6 }}>
            <T tone="mut">‹</T>
          </Pressable>
          <T weight="700" center style={{ flex: 1 }}>
            {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
          </T>
          <Pressable onPress={() => move(1)} hitSlop={8} style={{ padding: 6 }}>
            <T tone="mut">›</T>
          </Pressable>
          <Pressable onPress={() => yearMove(1)} hitSlop={8} style={{ padding: 6 }}>
            <T tone="mut">»</T>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {WEEKDAYS.map((w) => (
            <View key={w} style={{ width: '14.28%', alignItems: 'center', paddingVertical: 4 }}>
              <T size={11.5} tone="mut" weight="600">
                {w.slice(0, 2)}
              </T>
            </View>
          ))}
          {cells.map((d, i) => {
            if (!d) return <View key={`e${i}`} style={{ width: '14.28%', height: 42 }} />;
            const s = iso(new Date(cursor.getFullYear(), cursor.getMonth(), d));
            const off = (min && s < min) || (max && s > max);
            const on = s === value;
            return (
              <Pressable
                key={s}
                disabled={!!off}
                onPress={() => {
                  onChange(s);
                  setOpen(false);
                }}
                style={{
                  width: '14.28%',
                  height: 42,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: on ? c.c1 : s === today() ? c.hov : 'transparent',
                  }}
                >
                  <T
                    weight={on ? '700' : '500'}
                    style={{ color: on ? c.on : off ? c.line : c.ink }}
                  >
                    {d}
                  </T>
                </View>
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </>
  );
}

/** Whole-number field with − / + buttons. */
export function Stepper({
  value,
  onChange,
  min = 0,
  max = 999,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  const { c } = useT();
  const btn = (label: string, next: number) => (
    <Pressable
      accessibilityLabel={label === '−' ? 'Decrease' : 'Increase'}
      disabled={next < min || next > max}
      onPress={() => onChange(next)}
      style={{
        width: 44,
        height: 44,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: c.line,
        backgroundColor: c.card,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <T size={20} weight="600" tone={next < min || next > max ? 'mut' : 'ink'}>
        {label}
      </T>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {btn('−', value - 1)}
      <T size={18} weight="700" style={{ minWidth: 40, textAlign: 'center' }}>
        {value}
      </T>
      {btn('+', value + 1)}
    </View>
  );
}
