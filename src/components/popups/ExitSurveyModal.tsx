import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

const ACCENT = '#0A84FF';

type Props = {
  visible: boolean;
  onStay: () => void;
  onExit: () => void;
};

/** Shown when the player presses close on the survey. */
export default function ExitSurveyModal({ visible, onStay, onExit }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onStay}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="alert" size={48} color={ACCENT} />
          </View>
          <Text style={styles.title}>Exit Survey?</Text>
          <Text style={styles.message}>
            Are you sure you want to exit the survey? Your progress may not be saved.
          </Text>
          <View style={styles.buttons}>
            <Pressable onPress={onStay} style={({ pressed }) => [styles.stayBtn, pressed && styles.pressed]}>
              <Text style={styles.stayText}>Stay</Text>
            </Pressable>
            <Pressable onPress={onExit} style={({ pressed }) => [styles.exitBtn, pressed && styles.pressed]}>
              <Text style={styles.exitText}>Exit Survey</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: {
    width: '86%', maxWidth: 380, backgroundColor: '#FFFFFF', borderRadius: 28,
    paddingHorizontal: 22, paddingTop: 28, paddingBottom: 22, alignItems: 'center',
  },
  iconCircle: {
    width: 96, height: 96, borderRadius: 48, borderWidth: 3, borderColor: ACCENT,
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  title: { color: '#0F172A', fontSize: 22, fontWeight: '900', textAlign: 'center' },
  message: { color: '#475569', fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 10, marginBottom: 24 },
  buttons: { flexDirection: 'row', gap: 12, width: '100%' },
  stayBtn: {
    flex: 1, height: 56, borderRadius: 16, borderWidth: 2, borderColor: ACCENT,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
  },
  exitBtn: { flex: 1, height: 56, borderRadius: 16, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center' },
  stayText: { color: ACCENT, fontSize: 17, fontWeight: '800' },
  exitText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  pressed: { opacity: 0.85 },
});