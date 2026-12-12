/* eslint-disable @typescript-eslint/no-require-imports -- React Native image assets are loaded with require() */
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, Bell, School } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Image, type ImageSourcePropType, Pressable, ScrollView, View } from 'react-native';
import { StateView, StyleSheet, Text, scaled } from '@school-erp/ui';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  classParts,
  firstName,
  useAccount,
  useSchoolLogo,
  useTemporaryPasswordUntil,
} from '@/api/account';
import { DefaultAvatar } from '@/components/DefaultAvatar';
import { mockStudent } from '@/mock/student';
import { greetingFor, QUICK_ACTIONS } from '../quickActions';
import { useFormat } from '@/i18n';
import { FEATURES } from '@/config/features';
import { isLive } from '@/core/api/live';
import { HeroCarousel } from '../components/HeroCarousel';
import { useProfilePhoto } from '../../profile/profilePhoto';

/** Fixed light palette for Home (approved design: white page, deep-violet cards). */
const HOME = {
  deep: '#4B18AA',
  text: '#111827',
  muted: '#6B7280',
  tileBg: '#F7F3FF',
  hero: '#F1EBFF',
  red: '#DC2626',
} as const;

const SOFT_SHADOW = {
  shadowColor: '#4B18AA',
  shadowOpacity: 0.14,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 4,
} as const;

/**
 * Student App Home: school header, greeting with bell, the "Ready to Learn" hero card, quick tiles,
 * School Notices and the Career Guidance / Events cards (layout of commit 6e5e646). School, name and
 * class come from the API (useAccount; the sample student without an API URL); the bell's unread
 * count and the cards are still mock.
 * The floating tab bar (app/(tabs)/_layout.tsx) overlays the bottom, so the scroll area leaves
 * room for it.
 */
export function HomeScreen() {
  const eventsCard = {
    image: require('../../../../assets/home/events.png'),
    onPress: () => router.push('/events'),
  };
  const photoUri = useProfilePhoto((p) => p.uri);
  const loadPhoto = useProfilePhoto((p) => p.load);
  useEffect(() => {
    void loadPhoto();
  }, [loadPhoto]);
  const f = useFormat();
  const { t } = useTranslation('dashboard');
  const { t: tc } = useTranslation();
  const router = useRouter();
  const account = useAccount();
  const logo = useSchoolLogo(account.student?.school.logoUrl);
  // "Skip for now" at first sign-in: a reminder until the password is set; dismissed until reopened.
  const tempUntil = useTemporaryPasswordUntil();
  const [pwNoteOff, setPwNoteOff] = useState(false);

  const s = account.student;
  if (!s) {
    return (
      <SafeAreaView edges={['top']} style={styles.root}>
        <StateView
          testID="home-state"
          state={account.isLoading ? 'loading' : 'error'}
          title={account.isLoading ? undefined : t('error.title')}
          description={account.isLoading ? undefined : t('error.body')}
          actionLabel={account.isLoading ? undefined : tc('actions.retry')}
          onAction={account.isLoading ? undefined : account.refetch}
        />
      </SafeAreaView>
    );
  }
  // Sample count only without the API; the real app has no unread count yet, so no dot.
  const unreadNotices = isLive ? 0 : mockStudent.unreadNotices;
  const name = firstName(s.fullName);
  const c = classParts(s);
  const classLabel = c.className
    ? t(c.pre ? 'classLabelPre' : 'classLabel', { className: c.className, section: c.section })
    : '';
  const now = new Date();

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.schoolHeader} accessibilityRole="header">
          {logo ? (
            <Image
              testID="school-logo"
              source={{ uri: logo }}
              accessibilityElementsHidden
              style={styles.schoolLogo}
            />
          ) : (
            <School size={scaled(28)} color="#FFFFFF" />
          )}
          <Text style={styles.schoolName} numberOfLines={1}>
            {s.school.name}
          </Text>
        </View>

        <View style={styles.greetingRow}>
          {photoUri ? (
            <Image source={{ uri: photoUri }} accessibilityElementsHidden style={styles.avatar} />
          ) : (
            <View style={styles.avatar}>
              <DefaultAvatar gender={s.gender} size={46} />
            </View>
          )}
          <View style={styles.flex}>
            <Text
              style={styles.greeting}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {t('greetingLine', { greeting: t(greetingFor(now)), name })}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {[f.longDate(now), classLabel].filter(Boolean).join(' • ')}
            </Text>
          </View>
          <Pressable
            testID="notifications"
            accessibilityRole="button"
            accessibilityLabel={
              unreadNotices > 0
                ? t('notificationsUnread', { count: unreadNotices })
                : t('notifications')
            }
            onPress={() => router.push('/notifications')}
            style={styles.bell}
          >
            <Bell size={scaled(28)} color={HOME.deep} />
            {unreadNotices > 0 ? <View style={styles.dot} /> : null}
          </Pressable>
        </View>

        {tempUntil && !pwNoteOff ? (
          <View testID="temp-password-note" style={styles.pwNote} accessibilityRole="alert">
            <Text style={styles.pwNoteTitle}>{t('tempPassword.title')}</Text>
            <Text style={styles.pwNoteBody}>
              {t('tempPassword.body', {
                date: f.date(tempUntil, { day: 'numeric', month: 'long', year: 'numeric' }),
              })}
            </Text>
            <Pressable
              testID="temp-password-dismiss"
              accessibilityRole="button"
              onPress={() => setPwNoteOff(true)}
              style={styles.pwNoteDismiss}
            >
              <Text style={styles.pwNoteDismissText}>{t('tempPassword.dismiss')}</Text>
            </Pressable>
          </View>
        ) : null}

        <HeroCarousel />

        <View style={styles.grid}>
          {QUICK_ACTIONS.map((a) => (
            <Pressable
              key={a.key}
              testID={`quick-${a.key}`}
              accessibilityRole="button"
              accessibilityLabel={t(`quick.${a.key}`)}
              onPress={() => a.href && router.push(a.href)}
              style={styles.tile}
            >
              <View style={[styles.iconBox, SOFT_SHADOW]}>
                <Image source={a.image} resizeMode="contain" style={styles.iconImage} />
              </View>
              <Text style={styles.tileLabel} numberOfLines={1}>
                {t(`quick.${a.key}`)}
              </Text>
            </Pressable>
          ))}
        </View>

        <FeatureCard
          testID="school-notices"
          title={t('cards.notices')}
          image={require('../../../../assets/images/home/notices.png')}
          onPress={() => router.push('/notices')}
          wide
        />
        {FEATURES.career ? (
          <View style={styles.cardRow}>
            <FeatureCard
              testID="career-guidance"
              title={t('cards.career')}
              image={require('../../../../assets/images/home/career.png')}
            />
            <FeatureCard testID="events" title={t('cards.events')} {...eventsCard} />
          </View>
        ) : isLive ? null : (
          // Career guidance is out of V1: Events takes the whole row. The Events screen shows sample
          // events only, so the real app (EXPO_PUBLIC_API_URL) leaves the empty card out; sample mode keeps it.
          <FeatureCard testID="events" title={t('cards.events')} {...eventsCard} wide />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function FeatureCard({
  title,
  image,
  onPress,
  wide,
  testID,
}: {
  title: string;
  image?: ImageSourcePropType;
  onPress?: () => void;
  wide?: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={[styles.card, wide ? styles.cardWide : styles.cardHalf, SOFT_SHADOW]}
    >
      {image ? (
        <Image source={image} resizeMode="contain" style={styles.cardImage} />
      ) : (
        <View style={styles.cardPlaceholder} />
      )}
      <View style={styles.cardBottom}>
        <Text style={styles.cardTitle}>{title}</Text>
        <View style={styles.arrow}>
          <ArrowRight size={scaled(22)} color={HOME.deep} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 130 },
  schoolHeader: {
    height: 56,
    borderRadius: 28,
    backgroundColor: HOME.deep,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 20,
  },
  schoolName: { flexShrink: 1, color: '#FFFFFF', fontSize: 20, fontWeight: '600' },
  greetingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18 },
  avatar: { width: 46, height: 46, borderRadius: 23, overflow: 'hidden' },
  schoolLogo: {
    width: scaled(32),
    height: scaled(32),
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    resizeMode: 'contain',
  },
  greeting: { color: HOME.text, fontSize: 17, fontWeight: '700' },
  meta: { color: HOME.muted, fontSize: 11, marginTop: 2 },
  bell: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dot: {
    position: 'absolute',
    top: 6,
    right: 8,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: HOME.red,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 22, rowGap: 18 },
  pwNote: {
    backgroundColor: HOME.hero,
    borderRadius: 16,
    padding: 14,
    marginTop: 12,
    marginBottom: 14,
  },
  pwNoteTitle: { color: HOME.deep, fontSize: 14, fontWeight: '700' },
  pwNoteBody: { color: HOME.text, fontSize: 13, lineHeight: 19, marginTop: 4 },
  pwNoteDismiss: { alignSelf: 'flex-start', paddingVertical: 6, marginTop: 2 },
  pwNoteDismissText: { color: HOME.deep, fontSize: 13, fontWeight: '600' },
  tile: { width: '25%', alignItems: 'center' },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: HOME.tileBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconImage: { width: 38, height: 38 },
  tileLabel: { color: HOME.text, fontSize: 11, marginTop: 8 },
  card: {
    backgroundColor: HOME.deep,
    borderRadius: 20,
    padding: 16,
    justifyContent: 'space-between',
  },
  cardWide: { marginTop: 14, minHeight: 92 },
  cardHalf: { flex: 1, minHeight: 130 },
  cardRow: { flexDirection: 'row', gap: 14, marginTop: 14 },
  cardImage: { width: 40, height: 40 },
  cardPlaceholder: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  cardBottom: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  cardTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '500', flexShrink: 1, paddingRight: 8 },
  arrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
