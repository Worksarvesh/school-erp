import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Button, Screen, StyleSheet, Text, scaled, useTheme } from '@school-erp/ui';
import { fonts } from '@/theme/fonts';
import { QUIZ_LENGTH, makeQuestion, type MathQuestion } from '../mathQuiz';

/**
 * Maths quiz, the Puzzle tab's first real game (AUDIT.md finding 13): ten generated sums with four
 * choices each, played offline. Nothing is stored or sent.
 */
export function MathQuizScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useTranslation('puzzle');
  const { t: tc } = useTranslation('common');
  const [question, setQuestion] = useState<MathQuestion>(() => makeQuestion());
  const [number, setNumber] = useState(1);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  const pick = (choice: number) => {
    if (picked !== null) return;
    setPicked(choice);
    if (choice === question.answer) setScore((s) => s + 1);
  };
  const next = () => {
    if (number === QUIZ_LENGTH) return setDone(true);
    setNumber((n) => n + 1);
    setQuestion(makeQuestion());
    setPicked(null);
  };
  const again = () => {
    setNumber(1);
    setScore(0);
    setPicked(null);
    setDone(false);
    setQuestion(makeQuestion());
  };

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable
          testID="quiz-back"
          accessibilityRole="button"
          accessibilityLabel={tc('actions.goBack')}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/puzzle'))}
          style={styles.headerButton}
        >
          <ArrowLeft size={scaled(22)} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.primary }]} accessibilityRole="header">
          {t('quiz.title')}
        </Text>
        <View style={styles.headerButton} />
      </View>

      {done ? (
        <View style={styles.card} testID="quiz-result">
          <Text style={styles.big}>{t('quiz.result', { score, total: QUIZ_LENGTH })}</Text>
          <Text style={styles.note}>{t(score >= 8 ? 'quiz.great' : 'quiz.keepGoing')}</Text>
          <Button label={t('quiz.again')} onPress={again} testID="quiz-again" />
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.note}>
            {t('quiz.progress', { number, total: QUIZ_LENGTH })} · {t('quiz.score', { score })}
          </Text>
          <Text style={styles.big} testID="quiz-question">
            {`${question.a} ${question.op} ${question.b} = ?`}
          </Text>
          <View style={styles.choices}>
            {question.choices.map((c) => {
              const shown = picked !== null && (c === question.answer || c === picked);
              const right = c === question.answer;
              return (
                <Pressable
                  key={c}
                  testID={`quiz-choice-${c}`}
                  accessibilityRole="button"
                  accessibilityLabel={String(c)}
                  accessibilityState={{ disabled: picked !== null, selected: c === picked }}
                  onPress={() => pick(c)}
                  style={[styles.choice, shown && (right ? styles.right : styles.wrong)]}
                >
                  <Text style={styles.choiceText}>{c}</Text>
                </Pressable>
              );
            })}
          </View>
          {picked !== null ? (
            <>
              <Text style={styles.note} testID="quiz-feedback" accessibilityLiveRegion="polite">
                {picked === question.answer
                  ? t('quiz.correct')
                  : t('quiz.wrong', { answer: question.answer })}
              </Text>
              <Button
                label={number === QUIZ_LENGTH ? t('quiz.finish') : t('quiz.next')}
                onPress={next}
                testID="quiz-next"
              />
            </>
          ) : null}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 28 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F4F4F6',
  },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontFamily: fonts.semibold },
  card: {
    margin: 16,
    padding: 20,
    gap: 16,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: '#FFF4EB',
    borderColor: '#FFE2CC',
  },
  big: { fontSize: 34, textAlign: 'center', color: '#111827', fontFamily: fonts.bold },
  note: { fontSize: 15, textAlign: 'center', color: '#4B5563', fontFamily: fonts.regular },
  choices: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  choice: {
    width: '48%',
    minHeight: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  right: { backgroundColor: '#DCFCE7', borderColor: '#16A34A' },
  wrong: { backgroundColor: '#FEE2E2', borderColor: '#DC2626' },
  choiceText: { fontSize: 22, color: '#111827', fontFamily: fonts.bold },
});
