import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Header, Screen, StateView, StyleSheet, Text } from '@school-erp/ui';
import { studentApi } from '@/api/studentApi';
import { LEGAL_URLS } from '@/config/legal';
import { isLive } from '@/core/api/live';
import { fonts } from '@/theme/fonts';

type Step = 'confirm' | 'sending' | 'sent' | 'failed';

/**
 * Profile → Delete account (Google Play account deletion, AUDIT.md finding 8). The student or a
 * guardian confirms, and the app files POST /v1/me/deletion-request; our team replies within 7 days
 * and completes the deletion within 30. Sample mode has no account to delete, so it only explains.
 */
export function DeleteAccountScreen() {
  const { t } = useTranslation('profile');
  const router = useRouter();
  const [step, setStep] = useState<Step>('confirm');
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'));

  const send = async () => {
    setStep('sending');
    try {
      await studentApi.requestDeletion();
      setStep('sent');
    } catch {
      setStep('failed');
    }
  };

  if (step === 'sent') {
    return (
      <Screen header={<Header title={t('deletion.title')} showBack onBack={back} />}>
        <StateView
          state="success"
          title={t('deletion.sentTitle')}
          description={t('deletion.sentBody')}
          testID="deletion-sent"
        />
      </Screen>
    );
  }

  return (
    <Screen scrollable header={<Header title={t('deletion.title')} showBack onBack={back} />}>
      <View style={styles.body}>
        <Text style={styles.lead}>{t('deletion.lead')}</Text>
        <Text style={styles.point}>{t('deletion.what')}</Text>
        <Text style={styles.point}>{t('deletion.school')}</Text>
        <Text style={styles.point}>{t('deletion.when')}</Text>
        {step === 'failed' ? (
          <Text style={styles.error} testID="deletion-failed">
            {t('deletion.failed')}
          </Text>
        ) : null}
        {isLive ? (
          <Button
            label={t('deletion.confirm')}
            variant="destructive"
            loading={step === 'sending'}
            onPress={() => void send()}
            testID="deletion-confirm"
          />
        ) : (
          <Text style={styles.point} testID="deletion-sample">
            {t('deletion.sample')}
          </Text>
        )}
        <Button
          label={t('deletion.readMore')}
          variant="ghost"
          onPress={() => void Linking.openURL(LEGAL_URLS.deleteAccount)}
          testID="deletion-read-more"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 14 },
  lead: { fontSize: 17, fontFamily: fonts.bold, color: '#111827' },
  point: { fontSize: 15, lineHeight: 22, fontFamily: fonts.regular, color: '#374151' },
  error: { fontSize: 14, fontFamily: fonts.regular, color: '#DC2626' },
});
