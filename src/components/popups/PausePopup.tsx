import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  visible: boolean;
  soundOn: boolean;
  onToggleSound: () => void;
  onResume: () => void;
  onHome: () => void;
};

export default function PausePopup({ visible, soundOn, onToggleSound, onResume, onHome }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onResume}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>PAUSED</Text>
          <Text style={styles.sub}>Take a breather, then jump back in!</Text>

          <Pressable onPress={onToggleSound} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            <LinearGradient
              colors={soundOn ? ['#4cc2ff', '#1670e0'] : ['#7b8496', '#4b5563']}
              style={styles.rowIcon}
            >
              <Ionicons name={soundOn ? 'volume-high' : 'volume-mute'} size={20} color="#fff" />
            </LinearGradient>
            <Text style={styles.rowLabel}>Sound</Text>
            <View style={[styles.badge, { backgroundColor: soundOn ? '#22c55e' : '#6b7280' }]}>
              <Text style={styles.badgeText}>{soundOn ? 'ON' : 'OFF'}</Text>
            </View>
          </Pressable>

          <Pressable onPress={onHome} style={({ pressed }) => pressed && styles.pressed}>
            <LinearGradient colors={['#a78bfa', '#7c3aed']} style={styles.bigBtn}>
              <Ionicons name="home" size={20} color="#fff" />
              <Text style={styles.bigBtnText}>Home</Text>
            </LinearGradient>
          </Pressable>

          <Pressable onPress={onResume} style={({ pressed }) => pressed && styles.pressed}>
            <LinearGradient colors={['#4ade80', '#16a34a']} style={styles.bigBtn}>
              <Ionicons name="play" size={20} color="#fff" />
              <Text style={styles.bigBtnText}>Resume</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(4,10,30,0.7)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: {
    width: '100%', maxWidth: 340, padding: 22, borderRadius: 26, gap: 12,
    backgroundColor: '#0f1d4a', borderWidth: 3, borderColor: '#38bdf8',
  },
  title: { color: '#fde047', fontWeight: '900', fontSize: 28, textAlign: 'center', letterSpacing: 2 },
  sub: { color: 'rgba(255,255,255,0.7)', fontWeight: '600', fontSize: 13, textAlign: 'center', marginBottom: 6 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)',
  },
  rowIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { color: '#fff', fontWeight: '800', fontSize: 16, flex: 1 },
  badge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
  badgeText: { color: '#fff', fontWeight: '900', fontSize: 12 },
  bigBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 54,
    borderRadius: 16, borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)',
  },
  bigBtnText: { color: '#fff', fontWeight: '900', fontSize: 17, letterSpacing: 0.5 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
});