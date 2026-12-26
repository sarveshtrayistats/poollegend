import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../constants/theme';

type Props = { won: boolean; botName: string; detail: string; onRestart: () => void; onExit: () => void };

export default function GameOverlay({ won, botName, detail, onRestart, onExit }: Props) {
  return (
    <View style={styles.backdrop}>
      <View style={styles.card}>
        <Ionicons name={won ? 'trophy' : 'sad-outline'} size={40} color={won ? colors.gold : colors.destructive} />
        <Text style={styles.title}>{won ? 'You win!' : `${botName} wins`}</Text>
        <Text style={styles.detail}>{detail}</Text>
        <Pressable onPress={onRestart} style={[styles.btn, { backgroundColor: colors.primary }]}><Text style={styles.btnText}>Rack again</Text></Pressable>
        <Pressable onPress={onExit} style={[styles.btn, { backgroundColor: colors.border }]}><Text style={styles.btnText}>Back to lobby</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, zIndex: 20, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0,0,0,0.7)' },
  card: { width: '100%', maxWidth: 320, borderRadius: 24, padding: 24, gap: 8, alignItems: 'center', backgroundColor: colors.card },
  title: { color: colors.foreground, fontSize: 24, fontWeight: '800' },
  detail: { color: colors.mutedForeground, textAlign: 'center' },
  btn: { alignSelf: 'stretch', height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#fff', fontWeight: '700' },
});
