import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  Image,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  View,
} from 'react-native';
import { StyleSheet, Text } from '@school-erp/ui';
import { AUTO_ADVANCE_MS, HERO_SLIDES, RESUME_AFTER_MS } from '../carouselSlides';

const DEEP = '#4B18AA';
const COUNT = HERO_SLIDES.length;
/** The first slide again after the last, so the last slide slides on to the first instead of rewinding. */
const LOOP_SLIDES = [...HERO_SLIDES, ...HERO_SLIDES.slice(0, 1)];
const ART_W = 118;
const ICON_W = 92;
const HERO_BG = '#F1EBFF';

/**
 * Home carousel: ten slides that move on by themselves every few seconds and loop, and that the
 * student can also swipe by hand (touching it pauses the auto-advance for a while). Tapping a
 * slide opens its screen. With "reduce motion" on, it does not move by itself.
 */
export function HeroCarousel() {
  const router = useRouter();
  const { t } = useTranslation('dashboard');
  const scroller = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const pausedUntil = useRef(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  const goTo = useCallback(
    (i: number, animated = true) => {
      indexRef.current = i;
      setIndex(i % COUNT);
      scroller.current?.scrollTo({ x: i * width, animated });
    },
    [width],
  );

  // Once the copy of the first slide is on screen, jump back to the real first slide (unseen).
  const wrapIfAtEnd = useCallback(() => {
    if (indexRef.current >= COUNT) goTo(0, false);
  }, [goTo]);

  useEffect(() => {
    if (!width || reduceMotion) return;
    const timer = setInterval(() => {
      if (Date.now() < pausedUntil.current) return;
      goTo(indexRef.current + 1);
      if (indexRef.current >= COUNT) setTimeout(wrapIfAtEnd, 600);
    }, AUTO_ADVANCE_MS);
    return () => clearInterval(timer);
  }, [width, reduceMotion, goTo, wrapIfAtEnd]);

  const pause = () => {
    pausedUntil.current = Date.now() + RESUME_AFTER_MS;
  };

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  // Follows the scroll position, so the dots move as the student swipes (and on auto-advance).
  const onSettle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    const i = Math.min(COUNT, Math.max(0, Math.round(e.nativeEvent.contentOffset.x / width)));
    indexRef.current = i;
    setIndex(i % COUNT);
  };

  // A swipe that ends on the copy of the first slide wraps round too.
  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    onSettle(e);
    wrapIfAtEnd();
  };

  return (
    <View>
      <View style={styles.card} onLayout={onLayout} testID="hero-carousel">
        <ScrollView
          ref={scroller}
          horizontal
          pagingEnabled
          snapToInterval={width || undefined}
          decelerationRate="fast"
          disableIntervalMomentum
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScrollBeginDrag={pause}
          onTouchStart={pause}
          onScroll={onSettle}
          onMomentumScrollEnd={onMomentumEnd}
          onScrollEndDrag={onSettle}
        >
          {LOOP_SLIDES.map((slide, n) => {
            const isCopy = n === COUNT;
            const title =
              slide.key === 'welcome' ? t('hero.title') : t(`hero.slides.${slide.key}.title`);
            const subtitle =
              slide.key === 'welcome' ? t('hero.subtitle') : t(`hero.slides.${slide.key}.subtitle`);
            return (
              <Pressable
                key={isCopy ? `${slide.key}-again` : slide.key}
                testID={isCopy ? 'hero-slide-again' : `hero-slide-${slide.key}`}
                importantForAccessibility={isCopy ? 'no-hide-descendants' : 'auto'}
                accessibilityElementsHidden={isCopy}
                accessibilityRole={slide.href ? 'button' : 'text'}
                accessibilityLabel={`${title}. ${subtitle}`}
                disabled={!slide.href}
                onPress={() => slide.href && router.push(slide.href)}
                style={[styles.slide, { width: width || undefined }]}
              >
                <View
                  style={[
                    styles.text,
                    { marginRight: slide.key === 'welcome' ? ART_W + 8 : ICON_W + 12 },
                  ]}
                >
                  <Text style={styles.title} numberOfLines={2}>
                    {title}
                  </Text>
                  <Text style={styles.subtitle} numberOfLines={3}>
                    {subtitle}
                  </Text>
                </View>
                <Image
                  source={slide.image}
                  accessibilityElementsHidden
                  resizeMode={slide.key === 'welcome' ? 'cover' : 'contain'}
                  style={slide.key === 'welcome' ? styles.art : styles.icon}
                />
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <View style={styles.dots} accessibilityElementsHidden>
        {HERO_SLIDES.map((slide, i) => (
          <Pressable
            key={slide.key}
            hitSlop={6}
            onPress={() => {
              pause();
              goTo(i);
            }}
            style={[styles.dot, i === index && styles.dotActive]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 14,
    borderRadius: 24,
    backgroundColor: HERO_BG,
    overflow: 'hidden',
    shadowColor: DEEP,
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  // The picture is placed absolutely at the right and the text keeps clear of it with a margin,
  // so the layout does not depend on how a phone shares the row between them.
  slide: {
    minHeight: 140,
    paddingHorizontal: 22,
    paddingVertical: 24,
    justifyContent: 'center',
  },
  text: {},
  title: { color: '#111827', fontSize: 17, fontWeight: '600' },
  subtitle: { color: '#4B5563', fontSize: 12, lineHeight: 18, marginTop: 10 },
  art: { position: 'absolute', right: 22, top: 21, width: ART_W, height: 98, borderRadius: 16 },
  icon: { position: 'absolute', right: 22, top: 24, width: ICON_W, height: ICON_W },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#D9CCF7' },
  dotActive: { width: 18, backgroundColor: DEEP },
});
