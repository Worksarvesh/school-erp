import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native';
import { StyleSheet, Text } from '@school-erp/ui';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useValidationText } from '@/i18n';
import { localMobile, useAccount } from '@/api/account';
import type { StudentCard } from '@/api/types';
import { useSession, type OptionalProfile } from '@/state/session';
import { PROFILE, TextField } from '../components/ProfileKit';
import { ProfileTopBar } from '../components/ProfileTopBar';
import { validateParentGuardian, type ParentGuardianKey } from '../progress';

/** Each key is also its label: profile:pg.<key>. */
const GROUPS: readonly { name: ParentGuardianKey; mobile: ParentGuardianKey }[] = [
  { name: 'parentName', mobile: 'parentMobile' },
  { name: 'motherName', mobile: 'motherMobile' },
  { name: 'guardianName', mobile: 'guardianMobile' },
];
const MOBILE_KEYS: ParentGuardianKey[] = ['parentMobile', 'motherMobile', 'guardianMobile'];

function initialValues(
  saved: OptionalProfile,
  card: StudentCard | undefined,
): Record<ParentGuardianKey, string> {
  return {
    parentName: saved.parentName ?? card?.guardianName ?? '',
    parentMobile: saved.parentMobile ?? localMobile(card?.guardianPhone),
    motherName: saved.motherName ?? '',
    motherMobile: saved.motherMobile ?? '',
    guardianName: saved.guardianName ?? '',
    guardianMobile: saved.guardianMobile ?? '',
  };
}

/**
 * Parent & Guardian Information: parent, mother and guardian, each with a name and a mobile
 * number. At least one name + mobile pair is mandatory. MOCK: saved on the device only.
 */
export function ParentGuardianScreen() {
  const router = useRouter();
  const { t } = useTranslation('profile');
  const vt = useValidationText();
  const saved = useSession((s) => s.optionalProfile);
  const { student } = useAccount();
  const [values, setValues] = useState(() => initialValues(saved, student));
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [done, setDone] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'));

  const setValue = (key: ParentGuardianKey, text: string) => {
    setValues((v) => ({ ...v, [key]: MOBILE_KEYS.includes(key) ? text.replace(/\D/g, '') : text }));
    setErrors({});
    setDone(false);
  };

  const onSave = () => {
    const next = validateParentGuardian(values);
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    const patch: OptionalProfile = { ...useSession.getState().optionalProfile };
    for (const g of GROUPS) {
      patch[g.name] = values[g.name].trim() || undefined;
      patch[g.mobile] = values[g.mobile] || undefined;
    }
    useSession.getState().saveProfile(patch);
    setDone(true);
  };

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <StatusBar style="dark" />
      <ProfileTopBar title={t('sections.parent.title')} onBack={back} />
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.note}>{t('pg.note')}</Text>
          {GROUPS.map((g) => (
            <View key={g.name}>
              <TextField
                label={t(`pg.${g.name}`)}
                placeholder={t('pg.enterName')}
                value={values[g.name]}
                onChangeText={(t) => setValue(g.name, t)}
                error={vt(errors[g.name])}
              />
              <TextField
                label={t(`pg.${g.mobile}`)}
                placeholder={t('pg.mobilePlaceholder')}
                prefix="+91"
                keyboardType="number-pad"
                maxLength={10}
                value={values[g.mobile]}
                onChangeText={(t) => setValue(g.mobile, t)}
                error={vt(errors[g.mobile])}
              />
            </View>
          ))}
          {errors.form ? <Text style={styles.formError}>{vt(errors.form)}</Text> : null}
          <Pressable
            testID="save-section"
            accessibilityRole="button"
            accessibilityLabel={t('saveChanges')}
            onPress={onSave}
            style={styles.save}
          >
            <Text style={styles.saveText}>{t('saveChanges')}</Text>
          </Pressable>
          {done ? (
            <Text accessibilityLiveRegion="polite" style={styles.saved}>
              {t('saved')}
            </Text>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 40 },
  note: { color: PROFILE.muted, fontSize: 12.5, lineHeight: 18, marginBottom: 16 },
  formError: { color: PROFILE.error, fontSize: 13, marginBottom: 8, marginLeft: 4 },
  save: {
    height: 48,
    borderRadius: 12,
    backgroundColor: PROFILE.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  saveText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  saved: {
    color: PROFILE.success,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 12,
  },
});
