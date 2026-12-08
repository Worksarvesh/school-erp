import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronLeft } from 'lucide-react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Screen, Card, Badge, StateView, useTheme, StyleSheet, Text, scaled } from '@school-erp/ui';
import { fonts } from '@/theme/fonts';
import type { NoticeDto } from '@school-erp/api-client';
import { MockStudentServices } from '../../../core/mocks/mock-services.js';
import { useFormat } from '@/i18n';

const DATE_TIME = { dateStyle: 'medium', timeStyle: 'short' } as const;

export function NoticeDetailScreen() {
  const { colors, spacing, typography } = useTheme();
  const router = useRouter();
  const { t } = useTranslation('notices');
  const f = useFormat();
  const params = useLocalSearchParams<{ id: string }>();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/notices'));

  const [notice, setNotice] = useState<NoticeDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (params.id) {
      MockStudentServices.getNoticeDetail(params.id)
        .then(setNotice)
        .finally(() => setLoading(false));
    }
  }, [params.id]);

  if (loading) {
    return (
      <Screen header={<NoticeBar title={t('detail.title')} onBack={back} />}>
        <StateView state="loading" title={t('detail.loading')} />
      </Screen>
    );
  }

  if (!notice) {
    return (
      <Screen header={<NoticeBar title={t('detail.title')} onBack={back} />}>
        <StateView
          state="error"
          title={t('detail.notFound')}
          actionLabel={t('detail.goBack')}
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  return (
    <Screen
      header={<NoticeBar title={t('detail.details')} onBack={back} />}
      scrollable
      contentContainerStyle={{ padding: spacing.base }}
    >
      <Card variant="elevated" style={styles.card}>
        <View style={styles.cardTop}>
          <Badge label={notice.category.toUpperCase()} variant="info" size="sm" />
          {notice.isImportant ? <Badge label={t('important')} variant="error" size="sm" /> : null}
        </View>

        <Text
          style={[
            styles.title,
            {
              color: colors.text,
              fontSize: typography.fontSizes.lg,
              fontWeight: '700',
              marginVertical: spacing.sm,
            },
          ]}
        >
          {notice.title}
        </Text>

        <Text
          style={{
            color: colors.textSecondary,
            fontSize: typography.fontSizes.sm,
            lineHeight: typography.lineHeights.relaxed,
          }}
        >
          {notice.content}
        </Text>

        <View
          style={[
            styles.metaBox,
            {
              backgroundColor: colors.surfaceSubtle,
              marginTop: spacing.base,
              padding: spacing.md,
              borderRadius: 8,
            },
          ]}
        >
          <Text
            style={{
              color: colors.textSecondary,
              fontSize: typography.fontSizes.xs,
              marginBottom: 4,
            }}
          >
            {t('detail.publishedBy')}{' '}
            <Text style={{ color: colors.text, fontWeight: '600' }}>{notice.authorName}</Text>
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: typography.fontSizes.xs }}>
            {t('detail.date')}{' '}
            <Text style={{ color: colors.text, fontWeight: '600' }}>
              {f.date(notice.publishedAt, DATE_TIME)}
            </Text>
          </Text>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  title: {},
  metaBox: {},
});

/** Same top bar as the Notices list: boxed back button and the title. */
function NoticeBar({ title, onBack }: { title: string; onBack: () => void }) {
  const { t } = useTranslation('common');
  return (
    <View style={bar.bar}>
      <Pressable
        testID="notice-back"
        accessibilityRole="button"
        accessibilityLabel={t('actions.goBack')}
        onPress={onBack}
        style={bar.button}
      >
        <ChevronLeft size={scaled(22)} color="#111827" />
      </Pressable>
      <Text accessibilityRole="header" style={bar.title}>
        {title}
      </Text>
    </View>
  );
}

const bar = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F6F4FC',
  },
  button: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E4F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: '#111827', fontSize: 17, fontFamily: fonts.bold },
});
