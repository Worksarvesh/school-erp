import { Redirect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CheckCircle2, Check, GraduationCap, IdCard, Lock } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { StateView, StyleSheet, Text, scaled } from '@school-erp/ui';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BloodGroup, Gender } from '@/mock/student';
import { BLOOD_GROUPS } from '@/mock/student';
import { classParts, localMobile, useAccount } from '@/api/account';
import type { StudentCard } from '@/api/types';
import { useSession } from '@/state/session';
import { useValidationText } from '@/i18n';
import { formatMobile } from '@/features/auth/validation';
import { DateField, PROFILE, SelectField, TextField } from '../components/ProfileKit';
import {
  PROFILE_LIMITS,
  dobRange,
  optionalProfileSchema,
  validateRequiredProfile,
} from '../progress';

const GENDERS = ['Male', 'Female'] as const;
/** Sample number: digits only, the same in every language. */
const MOBILE_EXAMPLE = '98765 43210';

/**
 * Profile completion (students only). Shown once after a student's first login; Save and
 * Android Back both go Home. Required fields (parents' name, mobile, gender, date of birth) are
 * marked with a red asterisk and validated here; school details are locked; height and blood
 * group are optional.
 */
export function ProfileCompleteScreen() {
  const { student, isError } = useAccount();
  // Home shows the load error and its Retry; this prompt comes back at the next sign-in.
  if (isError) return <Redirect href="/(tabs)" />;
  if (!student) {
    return (
      <SafeAreaView style={styles.root}>
        <StateView state="loading" />
      </SafeAreaView>
    );
  }
  return <ProfileCompleteForm card={student} />;
}

function ProfileCompleteForm({ card }: { card: StudentCard }) {
  const router = useRouter();
  const { t } = useTranslation('profile');
  const { t: tc } = useTranslation('common');
  const vt = useValidationText();
  const saved = useSession((s) => s.optionalProfile);
  const c = classParts(card);
  const s = {
    parent: { name: card.guardianName ?? '', mobile: localMobile(card.guardianPhone) },
    gender: card.gender === 'female' ? 'Female' : 'Male',
    dateOfBirth: card.dateOfBirth?.slice(0, 10) ?? '',
    className: c.className,
    section: c.section,
    rollNumber: c.rollNumber ?? '',
    schoolName: card.school.name,
    academicYear: c.academicYear,
  };

  const [parentName, setParentName] = useState(saved.parentName ?? s.parent.name);
  const [parentMobile, setParentMobile] = useState(saved.parentMobile ?? s.parent.mobile);
  const [gender, setGender] = useState<(typeof GENDERS)[number] | undefined>(
    saved.gender === 'Female'
      ? 'Female'
      : saved.gender === 'Male'
        ? 'Male'
        : s.gender === 'Female'
          ? 'Female'
          : 'Male',
  );
  const [dateOfBirth, setDateOfBirth] = useState(saved.dateOfBirth ?? s.dateOfBirth);
  const [height, setHeight] = useState(saved.heightCm ? String(saved.heightCm) : '');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup | undefined>(saved.bloodGroup);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  const goHome = useCallback(() => router.replace('/(tabs)'), [router]);

  useEffect(() => {
    void useSession.getState().markProfilePromptSeen();
  }, []);

  useEffect(() => {
    // BackHandler is Android-only; calling it on web throws and blanks the screen.
    if (Platform.OS === 'web') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      goHome();
      return true;
    });
    return () => sub.remove();
  }, [goHome]);

  const requiredErrors = validateRequiredProfile({ parentName, parentMobile, gender, dateOfBirth });
  const mobileValid = !requiredErrors.parentMobile;

  // Live completion: 4 editable required fields + locked school details + 2 optional fields.
  const filled = [
    !requiredErrors.parentName,
    !requiredErrors.parentMobile,
    !requiredErrors.gender,
    !requiredErrors.dateOfBirth,
    true,
    height.trim() !== '',
    bloodGroup !== undefined,
  ].filter(Boolean).length;
  const percent = Math.round((filled / 7) * 100);

  const setError = (key: string, message?: string) =>
    setErrors((prev) => ({ ...prev, [key]: message }));

  const onSave = () => {
    const next: Record<string, string | undefined> = { ...requiredErrors };
    const parsed = optionalProfileSchema.shape.height.safeParse(height);
    if (!parsed.success) next.height = parsed.error.issues[0]?.message;
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    useSession.getState().saveProfile({
      ...useSession.getState().optionalProfile,
      parentName: parentName.trim(),
      parentMobile,
      gender: gender as Gender,
      dateOfBirth,
      heightCm: height.trim() ? Number(height) : undefined,
      bloodGroup,
    });
    goHome();
  };

  const { min, max } = dobRange();

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SafeAreaView edges={['top']} style={styles.top}>
        <Text accessibilityRole="header" style={styles.headerTitle}>
          {t('complete.title')}
        </Text>
        <View style={styles.progressCard}>
          <Text style={styles.progressTitle}>{t('complete.progress', { percent })}</Text>
          <View
            accessibilityRole="progressbar"
            accessibilityLabel={t('complete.progressA11y', { percent })}
            accessibilityValue={{ min: 0, max: 100, now: percent }}
            style={styles.track}
          >
            <View style={[styles.fill, { width: `${percent}%` }]} />
          </View>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView style={styles.sheet} behavior="padding">
        <ScrollView contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled">
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>{t('complete.required')}</Text>
            <View style={styles.amberTag}>
              <Text style={styles.amberTagText}>{t('complete.mandatory')}</Text>
            </View>
          </View>

          <TextField
            testID="parent-name"
            label={t('complete.parentName')}
            required
            placeholder={t('complete.parentNamePlaceholder')}
            autoCapitalize="words"
            value={parentName}
            onChangeText={(t) => {
              setParentName(t.replace(/[^A-Za-z .'-]/g, ''));
              setError('parentName');
            }}
            onBlur={() => setError('parentName', requiredErrors.parentName)}
            error={vt(errors.parentName)}
            suffix={<IdCard size={scaled(22)} color="#94A3B8" />}
          />
          <TextField
            testID="parent-mobile"
            label={t('complete.parentMobile')}
            required
            prefix="+91"
            placeholder={MOBILE_EXAMPLE}
            keyboardType="number-pad"
            maxLength={11}
            value={formatMobile(parentMobile)}
            onChangeText={(t) => {
              setParentMobile(t.replace(/\D/g, '').slice(0, 10));
              setError('parentMobile');
            }}
            onBlur={() => setError('parentMobile', requiredErrors.parentMobile)}
            error={vt(errors.parentMobile)}
            suffix={
              mobileValid ? <CheckCircle2 size={scaled(22)} color={PROFILE.success} /> : undefined
            }
          />

          <View style={styles.twoCol}>
            <View style={styles.col}>
              <SelectField<(typeof GENDERS)[number]>
                testID="gender"
                label={t('fields.gender')}
                required
                options={GENDERS}
                optionLabel={(g) => t(`gender.${g}`)}
                value={gender}
                onChange={(v) => {
                  setGender(v);
                  setError('gender');
                }}
                placeholder={tc('select.placeholder')}
                error={vt(errors.gender)}
              />
            </View>
            <View style={styles.col}>
              <DateField
                testID="dob"
                label={t('fields.dateOfBirth')}
                required
                value={dateOfBirth}
                onChange={(iso) => {
                  setDateOfBirth(iso);
                  setError('dateOfBirth');
                }}
                minDate={min}
                maxDate={max}
                error={vt(errors.dateOfBirth)}
              />
            </View>
          </View>

          <View style={styles.lockedHeader}>
            <Text style={styles.lockedTitle}>{t('complete.locked')}</Text>
            <View style={styles.verified}>
              <Lock size={scaled(13)} color={PROFILE.muted} />
              <Text style={styles.verifiedText}>{t('complete.verified')}</Text>
            </View>
          </View>
          <View
            accessible
            accessibilityLabel={t('complete.lockedA11y', {
              className: s.className,
              section: s.section,
              roll: s.rollNumber,
              school: s.schoolName,
              year: s.academicYear,
            })}
            style={styles.locked}
          >
            <View style={styles.capCircle}>
              <GraduationCap size={scaled(22)} color="#64748B" />
            </View>
            <View style={styles.flex}>
              <Text style={styles.lockedMain}>
                {t('complete.classLine', {
                  className: s.className,
                  section: s.section,
                  roll: s.rollNumber,
                })}
              </Text>
              <Text style={styles.lockedSub}>{s.schoolName}</Text>
              <Text style={styles.lockedSub}>
                {t('complete.yearLine', { year: s.academicYear })}
              </Text>
            </View>
            <Lock size={scaled(20)} color="#94A3B8" />
          </View>

          <View style={[styles.sectionRow, { marginTop: 28 }]}>
            <Text style={styles.optionalTitle}>{t('complete.optionalTitle')}</Text>
            <Text style={styles.canFill}>{t('complete.canFillLater')}</Text>
          </View>
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <TextField
                testID="height"
                label={t('complete.height')}
                placeholder={t('complete.heightPlaceholder')}
                keyboardType="number-pad"
                maxLength={3}
                value={height}
                onChangeText={(t) => {
                  setHeight(t.replace(/\D/g, ''));
                  setError('height');
                }}
                error={vt(errors.height, PROFILE_LIMITS)}
              />
            </View>
            <View style={styles.col}>
              <SelectField<BloodGroup>
                testID="blood-group"
                label={t('fields.bloodGroup')}
                options={BLOOD_GROUPS}
                value={bloodGroup}
                onChange={setBloodGroup}
                placeholder={t('optional')}
                clearable
              />
            </View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            testID="save-profile"
            accessibilityRole="button"
            accessibilityLabel={t('complete.save')}
            onPress={onSave}
            style={styles.saveButton}
          >
            <Text style={styles.saveLabel}>{t('complete.save')}</Text>
            <Check size={scaled(20)} color="#FFFFFF" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: PROFILE.accent },
  flex: { flex: 1 },
  top: { paddingHorizontal: 16, paddingBottom: 16, backgroundColor: PROFILE.accent },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 18,
  },
  progressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  progressTitle: { color: PROFILE.text, fontSize: 15, fontWeight: '700', marginBottom: 12 },
  track: { height: 8, borderRadius: 4, backgroundColor: PROFILE.track, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: PROFILE.progress },
  sheet: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: 'hidden',
  },
  sheetContent: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 24 },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitle: { color: PROFILE.text, fontSize: 22, fontWeight: '800' },
  amberTag: {
    backgroundColor: PROFILE.amberBg,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  amberTagText: { color: PROFILE.amber, fontSize: 12, fontWeight: '600' },
  twoCol: { flexDirection: 'row', gap: 14 },
  col: { flex: 1 },
  lockedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 8,
    marginLeft: 4,
  },
  lockedTitle: { color: PROFILE.label, fontSize: 13 },
  verified: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  verifiedText: { color: PROFILE.muted, fontSize: 12 },
  locked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 20,
    backgroundColor: PROFILE.lockedBg,
    borderWidth: 1,
    borderColor: PROFILE.lockedBorder,
  },
  capCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockedMain: { color: PROFILE.text, fontSize: 15, fontWeight: '700' },
  lockedSub: { color: PROFILE.muted, fontSize: 13, marginTop: 2 },
  optionalTitle: { color: PROFILE.text, fontSize: 16, fontWeight: '700' },
  canFill: { color: PROFILE.muted, fontSize: 13 },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    backgroundColor: '#F8F9FB',
  },
  saveButton: {
    height: 56,
    borderRadius: 28,
    backgroundColor: PROFILE.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: PROFILE.accent,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  saveLabel: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
});
