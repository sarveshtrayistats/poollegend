import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { OPPONENTS, opponentNumber } from '../game/opponents';
import { useProgress } from '../context/ProgressContext';
import { colors } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function HomeScreen() {
  const { unlockedLevel } = useProgress();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.kicker}>8-BALL POOL</Text>
      <Text style={styles.title}>Pool Pro Master</Text>
      <Text style={styles.sub}>Three bots, one table. Rack up, run your group and sink the 8 last.</Text>
      <Pressable onPress={() => router.push('/settings')} style={styles.settingsBtn} hitSlop={10}>
        <Ionicons name="settings-outline" size={22} color={colors.foreground} />
      </Pressable>
      <Pressable onPress={() => router.push('/awards')} style={styles.awardsBtn} hitSlop={10}>
        <Ionicons name="trophy-outline" size={22} color={colors.foreground} />
      </Pressable>
      <Text style={styles.section}>Choose your table</Text>
      {OPPONENTS.map((o) => {
        const no = opponentNumber(o.id);
        const locked = no > unlockedLevel;
        return (
          <Pressable
            key={o.id}
            disabled={locked}
            onPress={() => router.push({ pathname: '/game', params: { level: o.id } })}
            style={[styles.row, locked && styles.locked]}
          >
            <View style={styles.badge}><Text style={styles.badgeText}>{no}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>vs {o.name}</Text>
              <Text style={styles.tag}>{o.tagline}</Text>
            </View>
            <Text style={styles.stars}>{'★'.repeat(o.stars)}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.stage },
  content: { padding: 24, paddingTop: 48, gap: 12 },
  kicker: { color: colors.primary, fontSize: 10, fontWeight: '700', letterSpacing: 3 },
  title: { color: colors.foreground, fontSize: 32, fontWeight: '800' },
  sub: { color: colors.mutedForeground, fontSize: 14, lineHeight: 20 },
  awardsBtn: { position: 'absolute', top: 48, right: 66, zIndex: 2 },
  section: { color: 'rgba(255,255,255,0.45)', fontSize: 11, fontWeight: '700', letterSpacing: 2, marginTop: 20 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14,
    borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: colors.card,
  },
  locked: { opacity: 0.4 },
  badge: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: colors.foreground, fontWeight: '800' },
  name: { color: colors.foreground, fontSize: 15, fontWeight: '700' },
  settingsBtn: { position: 'absolute', top: 48, right: 24, zIndex: 2 },
  tag: { color: colors.mutedForeground, fontSize: 12, marginTop: 2 },
  stars: { color: colors.gold, fontSize: 12 },
});