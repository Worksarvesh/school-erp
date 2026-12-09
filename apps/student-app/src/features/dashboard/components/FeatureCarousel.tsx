/* eslint-disable @typescript-eslint/no-require-imports -- React Native image assets are loaded with require() */
import type { Href } from 'expo-router';
import { useRouter } from 'expo-router';
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Megaphone,
  NotebookPen,
  Puzzle,
  type LucideIcon,
} from 'lucide-react-native';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Image,
  type ImageSourcePropType,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  View,
} from 'react-native';
import { StyleSheet, Text, scaled } from '@school-erp/ui';
import { isRouteEnabled } from '@/config/features';

const C = {
  deep: '#4B18AA',
  text: '#111827',
  body: '#374151',
  dot: '#C4B5FD',
  arrowBg: '#F1EBFF',
} as const;

interface Slide {
  /** Text comes from dashboard:carousel.<key>.title / .description. */
  key: 'attendance' | 'notices' | 'timetable' | 'homework' | 'puzzle';
  icon: LucideIcon;
  image: ImageSourcePropType;
  /** Each feature has its own colour: accent (icon box), soft (card), art (picture tile). */
  theme: { accent: string; soft: string; art: string };
  href: Href;
}

/** App features highlighted on Home, one per slide. */
const ALL_SLIDES: readonly Slide[] = [
  {
    key: 'attendance',
    icon: ClipboardCheck,
    theme: { accent: '#16A34A', soft: '#ECFDF3', art: '#C8F5DA' },
    image: require('../../../../assets/images/home/attendance.png'),
    href: '/attendance',
  },
  {
    key: 'notices',
    icon: Megaphone,
    theme: { accent: '#EA580C', soft: '#FFF4EC', art: '#FFDCC2' },
    image: require('../../../../assets/images/home/notices.png'),
    href: '/notices',
  },
  {
    key: 'timetable',
    icon: CalendarClock,
    theme: { accent: '#7C3AED', soft: '#F3EEFF', art: '#DCCCFF' },
    image: require('../../../../assets/images/home/timetable.png'),
    href: '/timetable',
  },
  {
    key: 'homework',
    icon: NotebookPen,
    theme: { accent: '#2563EB', soft: '#EEF4FF', art: '#CFE0FF' },
    image: require('../../../../assets/images/home/homework.png'),
    href: '/homework',
  },
  {
    key: 'puzzle',
    icon: Puzzle,
    theme: { accent: '#DB2777', soft: '#FFF0F6', art: '#FFD1E4' },
    image: require('../../../../assets/images/home/puzzle.png'),
    href: '/puzzle',
  },
];

/** Slides of modules switched off in FEATURES (e.g. puzzle) are left out. */
const SLIDES = ALL_SLIDES.filter((s) => isRouteEnabled(String(s.href)));

const SHADOW = {
  shadowColor: '#4B18AA',
  shadowOpacity: 0.14,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 4,
} as const;

/**
 * Home feature carousel: one feature card per page. Swipe, tap the arrows or tap a dot to move;
 * tap the card to open that feature.
 */
export function FeatureCarousel() {
  const { t } = useTranslation('dashboard');
  const router = useRouter();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const last = SLIDES.length - 1;

  const goTo = (i: number) => {
    const next = Math.max(0, Math.min(last, i));
    setIndex(next);
    scrollRef.current?.scrollTo({ x: next * width, animated: true });
  };

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width > 0) setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  return (
    <View style={styles.wrap}>
      <View onLayout={onLayout}>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          onScrollEndDrag={onScrollEnd}
          scrollEventThrottle={16}
        >
          {SLIDES.map((s) => {
            const Icon = s.icon;
            return (
              <View key={s.key} style={[styles.page, { width: width || 1 }]}>
                <Pressable
                  testID={`carousel-${s.key}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${t(`carousel.${s.key}.title`)}. ${t(`carousel.${s.key}.description`)}`}
                  onPress={() => router.push(s.href)}
                  style={[styles.card, SHADOW, { backgroundColor: s.theme.soft }]}
                >
                  <View style={styles.titleRow}>
                    <View style={[styles.iconBox, { backgroundColor: s.theme.accent }]}>
                      <Icon size={scaled(24)} color="#FFFFFF" strokeWidth={2.2} />
                    </View>
                    <Text style={styles.title} numberOfLines={1}>
                      {t(`carousel.${s.key}.title`)}
                    </Text>
                  </View>
                  <View style={styles.bodyRow}>
                    <Text style={styles.description} numberOfLines={3}>
                      {t(`carousel.${s.key}.description`)}
                    </Text>
                    <View style={[styles.artTile, { backgroundColor: s.theme.art }]}>
                      <Image
                        source={s.image}
                        resizeMode="contain"
                        accessibilityElementsHidden
                        style={styles.art}
                      />
                    </View>
                  </View>
                </Pressable>
              </View>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.controls}>
        <View style={styles.dots}>
          {SLIDES.map((s, i) => (
            <Pressable
              key={s.key}
              accessibilityRole="button"
              accessibilityLabel={t('carousel.show', { name: t(`carousel.${s.key}.title`) })}
              accessibilityState={{ selected: i === index }}
              hitSlop={6}
              onPress={() => goTo(i)}
              style={[
                styles.dot,
                i === index && [styles.dotActive, { backgroundColor: s.theme.accent }],
              ]}
            />
          ))}
        </View>
        <View style={styles.arrows}>
          <Pressable
            testID="carousel-prev"
            accessibilityRole="button"
            accessibilityLabel={t('carousel.previous')}
            accessibilityState={{ disabled: index === 0 }}
            disabled={index === 0}
            onPress={() => goTo(index - 1)}
            style={[styles.arrow, index === 0 && styles.arrowDisabled]}
          >
            <ChevronLeft size={scaled(18)} color={C.deep} />
          </Pressable>
          <Pressable
            testID="carousel-next"
            accessibilityRole="button"
            accessibilityLabel={t('carousel.next')}
            accessibilityState={{ disabled: index === last }}
            disabled={index === last}
            onPress={() => goTo(index + 1)}
            style={[styles.arrow, index === last && styles.arrowDisabled]}
          >
            <ChevronRight size={scaled(18)} color={C.deep} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 14 },
  page: { paddingVertical: 8, paddingHorizontal: 2 },
  card: {
    minHeight: 150,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flexShrink: 1, color: C.text, fontSize: 17, fontWeight: '700' },
  bodyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  description: { flex: 1, color: C.body, fontSize: 13, lineHeight: 19 },
  artTile: {
    width: 92,
    height: 92,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-4deg' }],
  },
  art: { width: 68, height: 68, transform: [{ rotate: '4deg' }] },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.dot },
  dotActive: { width: 26 },
  arrows: { flexDirection: 'row', gap: 10 },
  arrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.arrowBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowDisabled: { opacity: 0.4 },
});
