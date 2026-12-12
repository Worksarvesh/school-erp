import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronLeft, CornerUpLeft, Download, Search, Users, X } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Linking, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, scaled } from '@school-erp/ui';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isLive } from '@/core/api/live';
import { COMMUNITY_CHATS, COMMUNITY_THREADS, type ThreadMessage } from '@/mock/community';
import { fonts } from '@/theme/fonts';
import { communityImages } from '@/theme/images';

/** Removes the black focus ring the browser draws around inputs (web only). */
const NO_OUTLINE = { outlineStyle: 'none', outlineWidth: 0 } as object;
const DEEP = '#4B18AA';
const NAME = '#4B3AA8';
const SOFT = '#EDE9FD';

/**
 * One Community group, built to the approved design (Sports Department): header with members,
 * date chip and message cards with attachment and likes. MOCK data only.
 */
export function CommunityChatScreen() {
  const router = useRouter();
  const { t } = useTranslation('community');
  const { t: tc } = useTranslation('common');
  const { id } = useLocalSearchParams<{ id?: string }>();
  // Sample groups only in sample mode; the live app has no groups yet (a deep link shows "No messages yet").
  const thread = id && !isLive ? COMMUNITY_THREADS[id] : undefined;
  const chat = isLive ? undefined : COMMUNITY_CHATS.find((c) => c.id === id);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const messages = (thread?.messages ?? []).filter(
    (m) =>
      !q ||
      [m.sender, m.attachment?.name ?? '', ...m.lines].some((t) => t.toLowerCase().includes(q)),
  );
  const toggleSearch = () => {
    setSearching((v) => !v);
    setQuery('');
  };
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/messages'));

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Pressable
          testID="chat-back"
          accessibilityRole="button"
          accessibilityLabel={tc('actions.goBack')}
          onPress={back}
          style={styles.round}
        >
          <ChevronLeft size={scaled(26)} color={DEEP} />
        </Pressable>
        {chat ? (
          <Image
            source={communityImages[chat.avatar === 'sports' ? 'sportsHead' : chat.avatar]}
            style={styles.headAvatar}
          />
        ) : null}
        <View style={styles.headText}>
          <Text accessibilityRole="header" style={styles.headTitle} numberOfLines={1}>
            {thread?.title ?? chat?.title ?? t('title')}
          </Text>
          <Text style={styles.headSub} numberOfLines={1}>
            {thread?.subtitle ?? chat?.preview ?? ''}
          </Text>
        </View>
        <Pressable
          testID="chat-search-toggle"
          accessibilityRole="button"
          accessibilityLabel={searching ? tc('search.close') : t('searchMessages')}
          onPress={toggleSearch}
          style={styles.round}
        >
          {searching ? <X size={24} color={DEEP} /> : <Search size={24} color={DEEP} />}
        </Pressable>
      </View>

      {searching ? (
        <View style={styles.searchBox}>
          <Search size={20} color="#6B7280" />
          <TextInput
            testID="chat-search-input"
            autoFocus
            value={query}
            onChangeText={setQuery}
            placeholder={t('searchChat')}
            placeholderTextColor="#6B7280"
            style={[styles.searchInput, NO_OUTLINE]}
          />
        </View>
      ) : null}

      {thread ? (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.members}>
            <Users size={scaled(20)} color={NAME} fill={NAME} />
            <Text style={styles.membersText}>{t('members', { n: thread.members })}</Text>
          </View>
          <View style={styles.dateChip}>
            <Text style={styles.dateText}>{thread.dateLabel}</Text>
          </View>
          {messages.map((m) => (
            <Message key={m.id} message={m} />
          ))}
          {messages.length === 0 ? <Text style={styles.empty}>{t('noMessagesFound')}</Text> : null}
        </ScrollView>
      ) : (
        <Text style={styles.empty}>{t('noMessages')}</Text>
      )}
    </SafeAreaView>
  );
}

function Message({ message: m }: { message: ThreadMessage }) {
  const { t } = useTranslation('community');
  const [liked, setLiked] = useState(false);
  return (
    <View style={styles.row} testID={`message-${m.id}`}>
      <Image source={communityImages[m.avatar]} style={styles.avatar} />
      <View style={styles.flex}>
        <View style={styles.bubble}>
          <View style={styles.bubbleHead}>
            <Text style={styles.sender}>{m.sender}</Text>
            <Text style={styles.time}>{m.time}</Text>
          </View>
          <View style={styles.bodyRow}>
            <View style={styles.flex}>
              {m.lines.map((line) => (
                <Text key={line} style={styles.body}>
                  {line}
                </Text>
              ))}
            </View>
            {m.emoji ? <Text style={styles.emoji}>{m.emoji}</Text> : null}
          </View>
          {m.attachment ? (
            <Pressable
              testID={`attachment-${m.id}`}
              accessibilityRole="button"
              accessibilityLabel={t('downloadA11y', { name: m.attachment.name })}
              onPress={() => void Linking.openURL(m.attachment?.url ?? '').catch(() => undefined)}
              style={styles.file}
            >
              <View style={styles.pdf}>
                <Text style={styles.pdfText}>PDF</Text>
              </View>
              <View style={styles.flex}>
                <Text style={styles.fileName} numberOfLines={1}>
                  {m.attachment.name}
                </Text>
                <Text style={styles.fileSize}>{m.attachment.size}</Text>
              </View>
              <Download size={scaled(22)} color={NAME} />
            </Pressable>
          ) : null}
        </View>
        <View style={styles.reactions}>
          <Pressable
            testID={`like-${m.id}`}
            accessibilityRole="button"
            accessibilityLabel={liked ? t('unlike') : t('like')}
            accessibilityState={{ selected: liked }}
            onPress={() => setLiked((v) => !v)}
            style={[styles.like, liked && styles.likeActive]}
          >
            <Text style={styles.likeEmoji}>👍</Text>
            <Text style={[styles.likeCount, liked && styles.likeCountActive]}>
              {m.likes + (liked ? 1 : 0)}
            </Text>
          </Pressable>
          {m.canReply ? <CornerUpLeft size={scaled(20)} color="#5B5B6B" /> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  round: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: SOFT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headAvatar: { width: 44, height: 44, borderRadius: 22 },
  headText: { flex: 1 },
  headTitle: { color: '#111827', fontSize: 17, fontFamily: fonts.bold },
  headSub: { color: '#6B6B8A', fontSize: 13, fontFamily: fonts.medium, marginTop: 2 },
  content: { paddingHorizontal: 16, paddingBottom: 40, alignItems: 'stretch' },
  members: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
  },
  membersText: { color: NAME, fontSize: 15, fontFamily: fonts.medium },
  dateChip: {
    alignSelf: 'center',
    marginTop: 22,
    marginBottom: 22,
    paddingHorizontal: 22,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: SOFT,
  },
  dateText: { color: '#2D2A4A', fontSize: 14, fontFamily: fonts.medium },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 20 },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  bubble: {
    padding: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E4DDFB',
    backgroundColor: '#FFFFFF',
    shadowColor: DEEP,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  bubbleHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sender: { color: NAME, fontSize: 16, fontFamily: fonts.bold },
  time: { color: '#6B7280', fontSize: 12, fontFamily: fonts.medium },
  bodyRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 8 },
  body: {
    color: '#111827',
    fontSize: 14,
    lineHeight: 20,
    fontFamily: fonts.medium,
    marginBottom: 6,
  },
  emoji: { fontSize: 18, marginBottom: 6 },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 10,
    padding: 10,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#E4DDFB',
    backgroundColor: '#F7F5FE',
  },
  pdf: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#D62B2B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pdfText: { color: '#FFFFFF', fontSize: 12, fontFamily: fonts.bold },
  fileName: { color: '#111827', fontSize: 14, fontFamily: fonts.bold },
  fileSize: { color: '#6B7280', fontSize: 12, fontFamily: fonts.medium, marginTop: 2 },
  reactions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingRight: 8,
  },
  like: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: SOFT,
  },
  likeActive: { backgroundColor: DEEP },
  likeCountActive: { color: '#FFFFFF' },
  likeEmoji: { fontSize: 14 },
  likeCount: { color: '#2D2A4A', fontSize: 14, fontFamily: fonts.semibold },
  searchBox: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#C9BDF3',
    backgroundColor: '#FFFFFF',
  },
  searchInput: { flex: 1, color: '#111827', fontSize: 15, fontFamily: fonts.medium },
  empty: { textAlign: 'center', color: '#6B7280', marginTop: 40, fontFamily: fonts.medium },
});
