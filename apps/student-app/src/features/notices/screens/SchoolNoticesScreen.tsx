import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { Screen, Header, Card, Badge, StateView, useTheme, StyleSheet, Text } from '@school-erp/ui';
import type { NoticeDto } from '@school-erp/api-client';
import { MockStudentServices } from '../../../core/mocks/mock-services.js';
import { useFormat } from '@/i18n';

export function SchoolNoticesScreen() {
  const { colors, spacing, typography } = useTheme();
  const router = useRouter();
  const { t } = useTranslation('notices');
  const f = useFormat();

  const [notices, setNotices] = useState<NoticeDto[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotices = async () => {
    try {
      setLoading(true);
      const data = await MockStudentServices.getNotices();
      setNotices(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotices();
  }, []);

  return (
    <Screen
      header={<Header title={t('title')} showBack onBack={() => router.back()} />}
      scrollable
      contentContainerStyle={{ padding: spacing.base }}
      onRefresh={loadNotices}
      refreshing={loading}
    >
      <Text
        style={{
          color: colors.textSecondary,
          fontSize: typography.fontSizes.xs,
          marginBottom: spacing.md,
        }}
      >
        {t('intro')}
      </Text>

      {loading ? (
        <StateView state="loading" title={t('loading')} />
      ) : notices.length === 0 ? (
        <StateView state="empty" title={t('empty')} description={t('emptyBody')} />
      ) : (
        notices.map((notice) => (
          <Card
            key={notice.id}
            variant="elevated"
            onPress={() => router.push({ pathname: '/notices/[id]', params: { id: notice.id } })}
            style={styles.card}
          >
            <View style={styles.cardTop}>
              <Badge label={notice.category.toUpperCase()} variant="info" size="sm" />
              {notice.isImportant ? (
                <Badge label={t('important')} variant="error" size="sm" />
              ) : null}
            </View>

            <Text
              style={[
                styles.title,
                {
                  color: colors.text,
                  fontSize: typography.fontSizes.base,
                  fontWeight: '700',
                  marginTop: 6,
                },
              ]}
            >
              {notice.title}
            </Text>

            <Text
              style={{
                color: colors.textSecondary,
                fontSize: typography.fontSizes.xs,
                marginTop: 4,
              }}
              numberOfLines={2}
            >
              {notice.content}
            </Text>

            <View style={styles.cardBottom}>
              <Text style={{ color: colors.textMuted, fontSize: typography.fontSizes.xs }}>
                {t('by', { name: notice.authorName })}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: typography.fontSizes.xs }}>
                {f.date(notice.publishedAt)}
              </Text>
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {},
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E2E8F0',
  },
});
