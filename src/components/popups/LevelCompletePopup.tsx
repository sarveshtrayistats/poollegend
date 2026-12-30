import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../constants/theme';
import type { RunResult } from '../../hooks/useGameFlow';

type Props = {
  result: RunResult & { level: number; rewardCoins: number };
  syncing: boolean;
  onNext: () => void;
  onHome: () => void;
};

export default function LevelCompletePopup({ result, syncing, onNext, onHome }: Props) {
  return (
    <View style={styles.backdrop}>
      <View style={styles.card}>
        <Text style={styles.title}>Level {result.level} complete!</Text>
        <Text style={styles.stars}>{'★'.repeat(result.stars)}</Text>
        <Text style={styles.detail}>Score {result.score}</Text>

        <Pressable
          onPress={onNext}
          disabled={syncing}
          style={[styles.btn, { backgroundColor: colors.primary }, syncing && styles.disabled]}
        >
          {syncing ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Next opponent</Text>}
        </Pressable>
        <Pressable onPress={onHome} style={[styles.btn, { backgroundColor: colors.border }]}>
          <Text style={styles.btnText}>Back to lobby</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, zIndex: 20, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0,0,0,0.7)' },
  card: { width: '100%', maxWidth: 320, borderRadius: 24, padding: 24, gap: 10, alignItems: 'center', backgroundColor: colors.card },
  title: { color: colors.foreground, fontSize: 22, fontWeight: '800', textAlign: 'center' },
  stars: { color: colors.gold, fontSize: 28 },
  detail: { color: colors.mutedForeground },
  btn: { alignSelf: 'stretch', height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#fff', fontWeight: '700' },
  disabled: { opacity: 0.6 },
});