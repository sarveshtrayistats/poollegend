import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  visible: boolean;
  onSurvey: () => void;
  onAd: () => void;
  busy?: boolean;
  message?: string | null;
};

/** Reward popup shown after a win. It has no close button and ignores the back button. */
export default function RewardChoicePopup({ visible, onSurvey, onAd, busy = false, message = null }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={() => {}}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.gift}>🎁</Text>
          <Text style={styles.title}>Get Bonus Coins</Text>
          <Text style={styles.sub}>Choose how you want to earn extra coins</Text>

          <View style={styles.bestBanner}>
            <Text style={styles.bestBadge}>BEST VALUE</Text>
            <Text style={styles.bannerTitle}>Earn 50+ Coins</Text>
            <Text style={styles.bannerSub}>Just attempt the survey</Text>
          </View>

          <Pressable onPress={onSurvey} disabled={busy} style={({ pressed }) => [styles.btn, styles.surveyBtn, pressed && styles.pressed]}>
            <Ionicons name="clipboard-outline" size={22} color="#fff" />
            <Text style={styles.btnText}>Attempt Survey</Text>
          </Pressable>

          <View style={styles.orRow}>
            <View style={styles.orLine} />
            <View style={styles.orBadge}>
              <Text style={styles.orText}>OR</Text>
            </View>
            <View style={styles.orLine} />
          </View>

          <Pressable onPress={onAd} disabled={busy} style={({ pressed }) => [styles.btn, styles.adBtn, pressed && styles.pressed]}>
            <View style={styles.playCircle}>
              <Ionicons name="play" size={14} color="#1E5FE0" />
            </View>
            <Text style={styles.btnText}>{busy ? 'Loading...' : 'Watch Ad'}</Text>
          </Pressable>

          {message ? <Text style={styles.message}>{message}</Text> : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(10,30,80,0.6)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: {
    width: '100%', maxWidth: 360, borderRadius: 28, padding: 22, alignItems: 'center', gap: 10,
    backgroundColor: '#D3EEFF', borderWidth: 3, borderColor: '#8FD0FF',
  },
  gift: { fontSize: 56 },
  title: { color: '#1E3A6E', fontSize: 24, fontWeight: '900', textAlign: 'center' },
  sub: { color: '#1E3A6E', fontWeight: '700', textAlign: 'center' },
  bestBanner: {
    width: '100%', alignItems: 'center', padding: 12, borderRadius: 16, backgroundColor: '#FFFBEB',
    borderWidth: 2, borderColor: '#F5D77A',
  },
  bestBadge: { color: '#fff', backgroundColor: '#EF4444', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, fontSize: 10, fontWeight: '900', overflow: 'hidden' },
  bannerTitle: { color: '#1E293B', fontWeight: '900', fontSize: 18, marginTop: 6 },
  bannerSub: { color: '#64748B', fontWeight: '700', fontSize: 12 },
  btn: {
    width: '100%', height: 52, borderRadius: 26, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 10, borderWidth: 2, borderColor: 'rgba(255,255,255,0.55)',
  },
  surveyBtn: { backgroundColor: '#1FA84A' },
  adBtn: { backgroundColor: '#1E5FE0' },
  btnText: { color: '#fff', fontWeight: '900', fontSize: 18 },
  playCircle: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  orRow: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 10 },
  orLine: { flex: 1, height: 2, borderRadius: 2, backgroundColor: '#8CC8F5' },
  orBadge: { width: 46, height: 26, borderRadius: 13, backgroundColor: '#1E7BEA', alignItems: 'center', justifyContent: 'center' },
  orText: { color: '#fff', fontSize: 13, fontWeight: '900' },
  pressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
  message: { color: '#DC2626', fontWeight: '700', textAlign: 'center' },
});