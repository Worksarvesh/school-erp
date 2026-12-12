import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronDown, ChevronUp, Phone } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Linking, Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, scaled } from '@school-erp/ui';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAccount } from '@/api/account';
import { isLive } from '@/core/api/live';
import { ProfileTopBar } from '@/features/profile/components/ProfileTopBar';
import { EMERGENCY_NUMBERS, QUICK_DIAL, type QuickDialContact } from '@/mock/safety';
import { useSession } from '@/state/session';
import { fonts } from '@/theme/fonts';
import { safetyImages } from '@/theme/images';

const RED = '#E11D48';
const RED_SOFT = '#FDECEF';

/** Safety, built to the approved design: a Quick Dial list that opens the phone dialler. */
export function SafetyScreen() {
  const router = useRouter();
  const { t } = useTranslation('safety');
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'));
  const liveContacts = useLiveContacts();

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <StatusBar style="dark" />
      <ProfileTopBar title={t('title')} onBack={back} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.heading}>
          {t('quickDial')}
        </Text>
        <EmergencyDropdown />
        {(isLive ? liveContacts : QUICK_DIAL).map((c) => (
          <ContactRow key={c.id} contact={c} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * Live app: only real people a child may call (Families policy): the guardian and the school office
 * from the school record, and the emergency contact the student saved on this phone. A missing one
 * shows "Not added yet" with no call button. The sample people stay in sample mode only.
 */
function useLiveContacts(): QuickDialContact[] {
  const { t } = useTranslation('safety');
  const { t: tp } = useTranslation('profile');
  const card = useAccount().student;
  const saved = useSession((s) => s.optionalProfile);
  const row = (id: string, label: string, name?: string | null, phone?: string | null) => {
    const n = name?.trim();
    const p = phone?.trim();
    return {
      id,
      title: n || label,
      subtitle: p ? (n ? `${label} • ${p}` : p) : t('notAdded'),
      dial: p ?? '',
      avatar: 'man' as const,
    };
  };
  const relation = card?.guardianRelation ? tp(`relation.${card.guardianRelation}`) : t('guardian');
  return [
    row('guardian', relation, card?.guardianName, card?.guardianPhone),
    row(
      'emergency-contact',
      t('emergencyContact'),
      saved.emergencyContactName,
      saved.emergencyContactPhone,
    ),
    row('school', t('schoolOffice'), card?.school.name, card?.school.contactPhone),
  ];
}

/** Emergency card that opens to Police, Fire and Ambulance, each with its own call button. */
function EmergencyDropdown() {
  const { t } = useTranslation('safety');
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <View style={[styles.card, styles.dropdown]} testID="emergency-dropdown">
      <Pressable
        testID="emergency-toggle"
        accessibilityRole="button"
        accessibilityLabel={t('emergencyA11y')}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}
        style={styles.dropdownHead}
      >
        <View style={styles.emergency}>
          <Phone size={scaled(26)} color="#FFFFFF" strokeWidth={2.2} />
        </View>
        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={1}>
            {t('emergency')}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {t('emergencyList')}
          </Text>
        </View>
        <Chevron size={scaled(24)} color="#374151" />
      </Pressable>
      {open
        ? EMERGENCY_NUMBERS.map((n) => (
            <View key={n.id} style={styles.dropdownRow} testID={`quick-dial-${n.id}`}>
              <Text style={styles.dropdownTitle}>
                {t(`numbers.${n.id}`)} <Text style={styles.subtitle}>• {n.dial}</Text>
              </Text>
              <CallButton label={t(`numbers.${n.id}`)} dial={n.dial} id={n.id} />
            </View>
          ))
        : null}
    </View>
  );
}

/** Small round call button with an outline phone icon, used for every number on this screen. */
function CallButton({ label, dial, id }: { label: string; dial: string; id: string }) {
  const { t } = useTranslation('safety');
  const call = () => void Linking.openURL(`tel:${dial}`).catch(() => undefined);
  return (
    <Pressable
      testID={`call-${id}`}
      accessibilityRole="button"
      accessibilityLabel={t('callA11y', { name: label })}
      onPress={call}
      style={({ pressed }) => [styles.call, pressed && { opacity: 0.7 }]}
    >
      <Phone size={scaled(15)} color={RED} strokeWidth={2.2} />
    </Pressable>
  );
}

function ContactRow({ contact }: { contact: QuickDialContact }) {
  return (
    <View style={styles.card} testID={`quick-dial-${contact.id}`}>
      <Image
        source={safetyImages[contact.avatar ?? 'man']}
        style={styles.avatar}
        accessibilityIgnoresInvertColors
      />
      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={1}>
          {contact.title}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {contact.subtitle}
        </Text>
      </View>
      {contact.dial ? (
        <CallButton label={contact.title} dial={contact.dial} id={contact.id} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { paddingHorizontal: 18, paddingTop: 28, paddingBottom: 40 },
  heading: { color: '#111827', fontSize: 20, fontFamily: fonts.bold, marginBottom: 16 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 16,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F0F0F3',
    shadowColor: '#000000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  dropdown: { flexDirection: 'column', alignItems: 'stretch', padding: 0 },
  dropdownHead: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  dropdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F3',
  },
  dropdownTitle: { color: '#111827', fontSize: 15, fontFamily: fonts.bold },
  emergency: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: RED,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  text: { flex: 1, marginLeft: 12, marginRight: 8 },
  title: { color: '#111827', fontSize: 15, fontFamily: fonts.bold },
  subtitle: { color: '#8B8B94', fontSize: 13, fontFamily: fonts.medium, marginTop: 3 },
  call: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: RED_SOFT,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
