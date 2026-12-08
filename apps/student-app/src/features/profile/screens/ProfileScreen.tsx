/* eslint-disable @typescript-eslint/no-require-imports -- React Native image assets are loaded with require() */
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  Check,
  ChevronRight,
  GraduationCap,
  IdCard,
  Languages,
  MapPin,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react-native';
import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { LANGUAGE_NAMES, SUPPORTED_LANGUAGES } from '@school-erp/i18n';
import { StateView, StyleSheet, Text, scaled } from '@school-erp/ui';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAccount } from '@/api/account';
import { studentApi } from '@/api/studentApi';
import { useFormat, useLanguage } from '@/i18n';
import { ProfileTopBar } from '../components/ProfileTopBar';
import { profileSections, profileSummary, type SectionId } from '../profileData';

const BLUE = '#1D4ED8';

/** One icon per Profile section. */
const SECTION_ICON: Record<SectionId, typeof User> = {
  personal: User,
  parent: Users,
  contact: MapPin,
  academic: GraduationCap,
  safety: ShieldCheck,
};

/**
 * Profile tab: header card (photo, name, academic year, class and roll chips) and the five
 * sections. Each row opens the section screen. Data from GET /v1/me/student.
 */
export function ProfileScreen() {
  const router = useRouter();
  const account = useAccount();
  const { t } = useTranslation('profile');
  const { t: tc } = useTranslation('common');
  const language = useLanguage((s) => s.language);
  const setLanguage = useLanguage((s) => s.setLanguage);
  const [languageOpen, setLanguageOpen] = useState(false);
  const f = useFormat();
  const card = account.student;
  const summary = card ? profileSummary(card, t) : null;
  const sections = card ? profileSections(card, t, f.monthsShort) : [];

  const open = (id: SectionId) =>
    router.push({ pathname: '/profile-section/[section]', params: { section: id } });

  const onLogout = async () => {
    // Ends the session on the server, then on the device (tokens, API cache, typed fields).
    await studentApi.signOut();
    router.replace('/(auth)/splash');
  };

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <StatusBar style="dark" />
      <ProfileTopBar title={t('title')} onBack={() => router.replace('/(tabs)')} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {!summary ? (
          <StateView
            testID="profile-state"
            state={account.isLoading ? 'loading' : 'error'}
            title={account.isLoading ? undefined : t('error.title')}
            description={account.isLoading ? undefined : t('error.body')}
            actionLabel={account.isError ? tc('actions.retry') : undefined}
            onAction={account.isError ? account.refetch : undefined}
          />
        ) : (
          <View style={styles.card}>
            <View style={styles.band} />
            <View style={styles.photoRing}>
              <Image
                source={require('../../../../assets/images/profile/photo.png')}
                accessibilityLabel={t('photo')}
                style={styles.photo}
              />
            </View>
            <Text style={styles.name}>{summary.fullName}</Text>
            <Text style={styles.year}>{summary.academicYear}</Text>
            <View style={styles.chips}>
              {summary.classLabel ? <Chip label={summary.classLabel} /> : null}
              {summary.rollLabel ? <Chip label={summary.rollLabel} /> : null}
            </View>
          </View>
        )}

        <View style={styles.menu}>
          {sections.map((section) => (
            <Pressable
              key={section.id}
              testID={`profile-${section.id}`}
              accessibilityRole="button"
              accessibilityLabel={section.title}
              onPress={() => open(section.id)}
              style={[styles.row, styles.rowDivider]}
            >
              <View style={styles.iconCircle}>
                {(() => {
                  const Icon = SECTION_ICON[section.id];
                  return <Icon size={scaled(24)} color={BLUE} />;
                })()}
              </View>
              <Text style={styles.rowLabel}>{section.title}</Text>
              <ChevronRight size={scaled(22)} color="#374151" />
            </Pressable>
          ))}
          <Pressable
            testID="profile-language"
            accessibilityRole="button"
            accessibilityLabel={`${tc('language.title')}, ${LANGUAGE_NAMES[language]}`}
            onPress={() => setLanguageOpen(true)}
            style={styles.row}
          >
            <View style={styles.iconCircle}>
              <Languages size={scaled(24)} color={BLUE} />
            </View>
            <Text style={styles.rowLabel}>{tc('language.title')}</Text>
            <Text style={styles.rowValue}>{LANGUAGE_NAMES[language]}</Text>
            <ChevronRight size={scaled(22)} color="#374151" />
          </Pressable>
        </View>

        <Pressable
          testID="log-out"
          accessibilityRole="button"
          accessibilityLabel={t('logoutA11y')}
          onPress={() => void onLogout()}
          style={styles.logout}
        >
          <Text style={styles.logoutText}>{t('logout')}</Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={languageOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setLanguageOpen(false)}
      >
        <Pressable
          style={styles.backdrop}
          accessibilityRole="button"
          accessibilityLabel={tc('actions.close')}
          onPress={() => setLanguageOpen(false)}
        />
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <Text style={styles.sheetTitle}>{tc('language.choose')}</Text>
          <View accessibilityRole="radiogroup">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const active = lang === language;
              return (
                <Pressable
                  key={lang}
                  testID={`language-option-${lang}`}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  onPress={() => {
                    setLanguageOpen(false);
                    void setLanguage(lang);
                  }}
                  style={styles.sheetOption}
                >
                  <Text style={[styles.sheetOptionText, active && styles.sheetOptionActive]}>
                    {LANGUAGE_NAMES[lang]}
                  </Text>
                  {active ? <Check size={scaled(20)} color={BLUE} /> : null}
                </Pressable>
              );
            })}
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function Chip({ label }: { label: string }) {
  return (
    <View style={styles.chip}>
      <IdCard size={scaled(18)} color={BLUE} />
      <Text style={styles.chipText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 130 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    alignItems: 'center',
    paddingBottom: 22,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  band: { alignSelf: 'stretch', height: 96, backgroundColor: '#9B80D0' },
  photoRing: {
    marginTop: -62,
    width: 126,
    height: 126,
    borderRadius: 63,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  photo: { width: 112, height: 112, borderRadius: 56 },
  name: { color: '#111827', fontSize: 24, fontWeight: '600', marginTop: 14 },
  year: { color: '#4B5563', fontSize: 17, marginTop: 4 },
  chips: { flexDirection: 'row', gap: 14, marginTop: 18 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E3EEFF',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipText: { color: BLUE, fontSize: 15, fontWeight: '700' },
  menu: {
    marginTop: 24,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  row: {
    minHeight: 65,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 16,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: '#F1F2F6' },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#ECEEFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { flex: 1, color: '#111827', fontSize: 18 },
  rowValue: { color: '#6B7280', fontSize: 15 },
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.4)' },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 8,
  },
  sheetTitle: { color: '#111827', fontSize: 18, fontWeight: '600', marginBottom: 8 },
  sheetOption: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F2F6',
  },
  sheetOptionText: { color: '#111827', fontSize: 17 },
  sheetOptionActive: { color: BLUE, fontWeight: '700' },
  logout: { alignSelf: 'center', marginTop: 22, paddingVertical: 12, paddingHorizontal: 20 },
  logoutText: { color: '#DC2626', fontSize: 15, fontWeight: '600' },
});
