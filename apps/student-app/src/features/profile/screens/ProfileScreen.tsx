import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  FileText,
  GraduationCap,
  IdCard,
  ImageIcon,
  Languages,
  MapPin,
  ShieldCheck,
  Trash2,
  UserX,
  User,
  Users,
  X,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { LANGUAGE_NAMES, SUPPORTED_LANGUAGES, type Language } from '@school-erp/i18n';
import { StateView, StyleSheet, Text, scaled } from '@school-erp/ui';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAccount } from '@/api/account';
import { DefaultAvatar } from '@/components/DefaultAvatar';
import { studentApi } from '@/api/studentApi';
import { LEGAL_URLS } from '@/config/legal';
import { useFormat, useLanguage } from '@/i18n';
import { ProfileTopBar } from '../components/ProfileTopBar';
import { profileSections, profileSummary, type SectionId } from '../profileData';
import { useProfilePhoto } from '../profilePhoto';

const BLUE = '#1D4ED8';

/** Shown straight in the language sheet; every other language is under "Other". */
const MAIN_LANGUAGES: readonly Language[] = ['en', 'hi'];
/** The languages under "Other", Marathi first (it is the default choice there). */
const OTHER_LANGUAGES: readonly Language[] = [
  'mr',
  ...SUPPORTED_LANGUAGES.filter((l) => l !== 'mr' && !MAIN_LANGUAGES.includes(l)),
];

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
const LEGAL_LINKS = [
  ['privacy', ShieldCheck],
  ['terms', FileText],
  ['deleteAccount', UserX],
] as const;

export function ProfileScreen() {
  const router = useRouter();
  const account = useAccount();
  const { t } = useTranslation('profile');
  const { t: tc } = useTranslation('common');
  const language = useLanguage((s) => s.language);
  const setLanguage = useLanguage((s) => s.setLanguage);
  const [languageOpen, setLanguageOpen] = useState(false);
  const photoUri = useProfilePhoto((p) => p.uri);
  const loadPhoto = useProfilePhoto((p) => p.load);
  const pickPhoto = useProfilePhoto((p) => p.pick);
  const removePhoto = useProfilePhoto((p) => p.remove);
  const { width: screenWidth } = useWindowDimensions();
  const viewerSize = Math.min(screenWidth * 0.84, 360);
  const [photoMenu, setPhotoMenu] = useState(false);
  const [photoView, setPhotoView] = useState(false);
  const [photoError, setPhotoError] = useState<'denied' | 'failed' | null>(null);
  useEffect(() => {
    void loadPhoto();
  }, [loadPhoto]);
  const choosePhoto = async (source: 'gallery' | 'camera') => {
    setPhotoMenu(false);
    const result = await pickPhoto(source);
    setPhotoError(result === 'denied' || result === 'failed' ? result : null);
  };
  const [otherOpen, setOtherOpen] = useState(false);
  const [otherPick, setOtherPick] = useState<Language>('mr');
  const otherActive = OTHER_LANGUAGES.includes(language);
  const openLanguageSheet = () => {
    setOtherOpen(false);
    setOtherPick(otherActive ? language : 'mr');
    setLanguageOpen(true);
  };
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
              <Pressable
                testID="profile-photo"
                accessibilityRole="button"
                accessibilityLabel={t('photoMenu.view')}
                onPress={() => setPhotoView(true)}
              >
                {photoUri ? (
                  <Image
                    source={{ uri: photoUri }}
                    accessibilityLabel={t('photo')}
                    style={styles.photo}
                  />
                ) : (
                  <View style={styles.photo} accessible accessibilityLabel={t('photo')}>
                    <DefaultAvatar gender={card?.gender} size={112} />
                  </View>
                )}
              </Pressable>
              <Pressable
                testID="profile-photo-edit"
                accessibilityRole="button"
                accessibilityLabel={t('photoMenu.open')}
                hitSlop={8}
                onPress={() => {
                  setPhotoError(null);
                  setPhotoMenu(true);
                }}
                style={styles.photoEdit}
              >
                <Camera size={scaled(16)} color="#FFFFFF" />
              </Pressable>
            </View>
            {photoError ? (
              <Text accessibilityLiveRegion="polite" style={styles.photoError}>
                {t(photoError === 'denied' ? 'photoMenu.denied' : 'photoMenu.failed')}
              </Text>
            ) : null}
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
            onPress={openLanguageSheet}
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

        <Text testID="password-reset-note" style={styles.resetNote}>
          {t('passwordResetNote')}
        </Text>
        <View style={[styles.menu, styles.legalMenu]}>
          {LEGAL_LINKS.map(([key, Icon], i) => (
            <Pressable
              key={key}
              testID={`profile-legal-${key}`}
              accessibilityRole="link"
              accessibilityLabel={t(`legal.${key}`)}
              onPress={() =>
                key === 'deleteAccount'
                  ? router.push('/delete-account')
                  : void Linking.openURL(LEGAL_URLS[key])
              }
              style={i < 2 ? [styles.row, styles.rowDivider] : styles.row}
            >
              <View style={styles.iconCircle}>
                <Icon size={scaled(24)} color={key === 'deleteAccount' ? '#DC2626' : BLUE} />
              </View>
              <Text style={styles.rowLabel}>{t(`legal.${key}`)}</Text>
              <ChevronRight size={scaled(22)} color="#374151" />
            </Pressable>
          ))}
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
        visible={photoMenu}
        transparent
        animationType="slide"
        onRequestClose={() => setPhotoMenu(false)}
      >
        <Pressable
          style={styles.backdrop}
          accessibilityRole="button"
          accessibilityLabel={tc('actions.close')}
          onPress={() => setPhotoMenu(false)}
        />
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <Text style={styles.sheetTitle}>{t('photoMenu.title')}</Text>
          <Pressable
            testID="photo-gallery"
            accessibilityRole="button"
            onPress={() => void choosePhoto('gallery')}
            style={styles.sheetOption}
          >
            <Text style={styles.sheetOptionText}>{t('photoMenu.gallery')}</Text>
            <ImageIcon size={scaled(20)} color={BLUE} />
          </Pressable>
          <Pressable
            testID="photo-camera"
            accessibilityRole="button"
            onPress={() => void choosePhoto('camera')}
            style={styles.sheetOption}
          >
            <Text style={styles.sheetOptionText}>{t('photoMenu.camera')}</Text>
            <Camera size={scaled(20)} color={BLUE} />
          </Pressable>
          {photoUri ? (
            <Pressable
              testID="photo-remove"
              accessibilityRole="button"
              onPress={() => {
                setPhotoMenu(false);
                void removePhoto();
              }}
              style={styles.sheetOption}
            >
              <Text style={[styles.sheetOptionText, styles.removeText]}>
                {t('photoMenu.remove')}
              </Text>
              <Trash2 size={scaled(20)} color="#DC2626" />
            </Pressable>
          ) : null}
          <Text style={styles.photoNote}>{t('photoMenu.note')}</Text>
        </SafeAreaView>
      </Modal>

      <Modal
        visible={photoView}
        transparent
        animationType="fade"
        onRequestClose={() => setPhotoView(false)}
      >
        <Pressable
          testID="photo-viewer"
          accessibilityRole="button"
          accessibilityLabel={tc('actions.close')}
          onPress={() => setPhotoView(false)}
          style={styles.viewer}
        >
          <View style={[styles.viewerFrame, { width: viewerSize, height: viewerSize }]}>
            {photoUri ? (
              <Image source={{ uri: photoUri }} resizeMode="cover" style={styles.viewerImage} />
            ) : (
              <DefaultAvatar gender={card?.gender} size={viewerSize} />
            )}
          </View>
          <View style={styles.viewerClose}>
            <X size={scaled(22)} color="#FFFFFF" />
          </View>
        </Pressable>
      </Modal>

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
            {MAIN_LANGUAGES.map((lang) => {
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
            <Pressable
              testID="language-option-other"
              accessibilityRole="button"
              accessibilityState={{ expanded: otherOpen }}
              onPress={() => setOtherOpen((o) => !o)}
              style={styles.sheetOption}
            >
              <Text style={[styles.sheetOptionText, otherActive && styles.sheetOptionActive]}>
                {otherActive
                  ? `${tc('language.other')} (${LANGUAGE_NAMES[language]})`
                  : tc('language.other')}
              </Text>
              {otherOpen ? (
                <ChevronUp size={scaled(20)} color="#6B7280" />
              ) : (
                <ChevronDown size={scaled(20)} color="#6B7280" />
              )}
            </Pressable>
            {otherOpen ? (
              <View style={styles.otherBox}>
                {OTHER_LANGUAGES.map((lang) => {
                  const picked = lang === otherPick;
                  return (
                    <Pressable
                      key={lang}
                      testID={`language-other-${lang}`}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: picked }}
                      onPress={() => setOtherPick(lang)}
                      style={styles.otherOption}
                    >
                      <Text style={[styles.sheetOptionText, picked && styles.sheetOptionActive]}>
                        {LANGUAGE_NAMES[lang]}
                      </Text>
                      {picked ? <Check size={scaled(20)} color={BLUE} /> : null}
                    </Pressable>
                  );
                })}
                <Pressable
                  testID="language-other-apply"
                  accessibilityRole="button"
                  onPress={() => {
                    setLanguageOpen(false);
                    void setLanguage(otherPick);
                  }}
                  style={styles.apply}
                >
                  <Text style={styles.applyText}>{tc('language.apply')}</Text>
                </Pressable>
              </View>
            ) : null}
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
  legalMenu: { marginTop: 16 },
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
  photo: { width: 112, height: 112, borderRadius: 56, overflow: 'hidden' },
  photoEdit: {
    position: 'absolute',
    right: 4,
    bottom: 6,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: BLUE,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoError: { color: '#DC2626', fontSize: 13, marginTop: 10, textAlign: 'center' },
  photoNote: { color: '#6B7280', fontSize: 12, lineHeight: 17, marginTop: 10, marginBottom: 6 },
  removeText: { color: '#DC2626' },
  viewer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewerFrame: { borderRadius: 999, overflow: 'hidden', backgroundColor: '#FFFFFF' },
  viewerImage: { width: '100%', height: '100%' },
  viewerClose: {
    position: 'absolute',
    top: 48,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  otherBox: { paddingLeft: 14, paddingBottom: 10 },
  otherOption: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  apply: {
    height: 44,
    borderRadius: 12,
    backgroundColor: BLUE,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  applyText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  resetNote: { color: '#6B7280', fontSize: 13, lineHeight: 19, marginTop: 18, textAlign: 'center' },
  logout: { alignSelf: 'center', marginTop: 22, paddingVertical: 12, paddingHorizontal: 20 },
  logoutText: { color: '#DC2626', fontSize: 15, fontWeight: '600' },
});
