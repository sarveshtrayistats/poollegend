import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';

const NAVY = '#14235E';
const WEBSITE_URL = 'https://icashiq.com';

type Step = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  tile: readonly [string, string];
  badge: string;
  desc?: string;
  link?: boolean;
};

const STEPS: Step[] = [
  {
    icon: 'clipboard',
    title: 'Survey Rewards',
    tile: ['#58C6FF', '#1E7BEA'],
    badge: '#2F9BFF',
    desc: 'You can redeem 100% of your earned rewards from completing surveys.',
  },
  {
    icon: 'game-controller',
    title: 'Game Rewards',
    tile: ['#B07BFF', '#6D3FE0'],
    badge: '#8B5CF6',
    desc: 'You can redeem only 10% to 15% of your earned rewards from playing Pool Pro Master matches.',
  },
  { icon: 'globe-outline', title: 'Visit Website', tile: ['#4AA8FF', '#1D5FE0'], badge: '#2F7BEF', link: true },
  {
    icon: 'lock-closed',
    title: 'Login with Same Credentials',
    tile: ['#FFDD66', '#FFA41C'],
    badge: '#F5A623',
    desc: 'Login using the same email ID and password that you use here.',
  },
  {
    icon: 'gift',
    title: 'Claim Your Reward',
    tile: ['#5BEA95', '#14A653'],
    badge: '#22C55E',
    desc: 'Once logged in, go to the redeem section and claim your reward.',
  },
];

export default function DisclaimerScreen() {
  const openSite = () => Linking.openURL(WEBSITE_URL).catch(() => {});

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={NAVY} />
        </Pressable>
        <Text style={styles.headerTitle}>Rewards Disclaimer</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.warn}>
          <Ionicons name="warning" size={34} color="#F5A100" />
          <Text style={styles.warnTitle}>Important Disclaimer</Text>
          <Text style={styles.warnSub}>Please read carefully before redeeming.</Text>
        </View>

        {STEPS.map((step, i) => (
          <View key={step.title} style={styles.stepCard}>
            <View style={[styles.tile, { backgroundColor: step.tile[1] }]}>
              <Ionicons name={step.icon} size={26} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.titleRow}>
                <View style={[styles.num, { backgroundColor: step.badge }]}>
                  <Text style={styles.numText}>{i + 1}</Text>
                </View>
                <Text style={styles.stepTitle}>{step.title}</Text>
              </View>
              {step.link ? (
                <Text style={styles.desc}>
                  Go to{' '}
                  <Text style={styles.link} onPress={openSite}>
                    icashiq.com
                  </Text>{' '}
                  to redeem your rewards.
                </Text>
              ) : (
                <Text style={styles.desc}>{step.desc}</Text>
              )}
            </View>
          </View>
        ))}

        <Pressable onPress={openSite} style={styles.cta}>
          <Ionicons name="open-outline" size={22} color="#fff" />
          <Text style={styles.ctaText}>Open icashiq.com</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#E0F2FE' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingTop: 48 },
  back: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: NAVY, fontSize: 18, fontWeight: '900' },
  spacer: { width: 42 },
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  warn: {
    alignItems: 'center', gap: 4, padding: 16, borderRadius: 20,
    backgroundColor: '#FFF6D2', borderWidth: 1.5, borderColor: '#F2D272',
  },
  warnTitle: { color: NAVY, fontWeight: '900', fontSize: 20 },
  warnSub: { color: '#2A3F78', fontWeight: '700', fontSize: 13, textAlign: 'center' },
  stepCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20,
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DBEAFE',
  },
  tile: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  num: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#fff', fontWeight: '900', fontSize: 12 },
  stepTitle: { color: NAVY, fontWeight: '900', fontSize: 15, flex: 1 },
  desc: { color: '#475A86', fontWeight: '600', fontSize: 13, lineHeight: 18 },
  link: { color: '#1D6FE8', fontWeight: '800', textDecorationLine: 'underline' },
  cta: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 8,
    paddingVertical: 15, borderRadius: 20, backgroundColor: colors.primary,
  },
  ctaText: { color: '#fff', fontWeight: '900', fontSize: 18 },
});